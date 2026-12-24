import { Inject, Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy } from "@nestjs/common";
import { applyDuel, isRunning, nextDeadline, seatOf, viewFor, type DuelAck, type DuelAction, type DuelRoom, type DuelView } from "@ielts/shared";
import { randomUUID } from "node:crypto";
import { APP_CONFIG, type AppConfig } from "../../config";
import { DealService } from "./deal.service";
import { DUEL_CLOCK, type DuelClock } from "./duel-clock";
import { DUEL_STORE, type DuelStore } from "./duel-store";
import { MatchRecordService } from "./match-record.service";

export type DuelChange = { room: DuelRoom; ack: DuelAck };

/** The one way a room changes on the server: apply, store, set the next timer, tell whoever listens. */
@Injectable()
export class MatchService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(MatchService.name);
  private readonly timers = new Map<string, () => void>();
  private listener: (room: DuelRoom) => Promise<void> = async () => undefined;
  private closing = false;

  constructor(
    @Inject(DUEL_STORE) private readonly duels: DuelStore,
    @Inject(DUEL_CLOCK) private readonly clock: DuelClock,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly dealer: DealService,
    private readonly records: MatchRecordService,
  ) {}

  /** After a restart every stored room has lost its sockets and its timer. */
  async onApplicationBootstrap(): Promise<void> {
    if (!this.config.duelEnabled) return;
    try {
      for (const roomId of await this.duels.openRoomIds()) await this.apply(roomId, { type: "recover" });
    } catch (error) {
      // The rest of the API must start even when rooms cannot be read.
      this.logger.error("Could not recover duel rooms", error instanceof Error ? error.stack : undefined);
    }
  }

  /** True while the server closes: the sockets it drops are not players leaving. */
  get stopping(): boolean {
    return this.closing;
  }

  onModuleDestroy(): void {
    this.closing = true;
    for (const cancel of this.timers.values()) cancel();
    this.timers.clear();
  }

  onChange(listener: (room: DuelRoom) => Promise<void>): void {
    this.listener = listener;
  }

  async apply(roomId: string, action: DuelAction): Promise<DuelChange | null> {
    const done = await this.duels.mutateRoom(roomId, (current) => {
      const now = this.clock.now();
      // Whatever time has made due happens first; not on recover, which decides that itself.
      const due = action.type === "recover" ? current : applyDuel(current, { type: "tick" }, now).room;
      const step = applyDuel(due, action, now);
      return { room: step.room, result: step.ack };
    });
    if (!done) return null;
    this.track(done.room);
    await this.publish(done.room);
    return { room: done.room, ack: done.result };
  }

  /** Deals the words and starts a match; `seat` must be the owner's. */
  async start(roomId: string, userId: string): Promise<DuelAck> {
    const room = await this.duels.getRoom(roomId);
    const seat = room ? seatOf(room, userId) : null;
    if (!room || seat === null) return { ok: false, code: "NOT_IN_ROOM" };
    const [a, b] = room.players;
    if (seat !== room.ownerSeat) return { ok: false, code: "NOT_OWNER" };
    if (!a || !b) return { ok: false, code: "NOT_READY" };
    const puzzles = await this.dealer.deal(room.settings, [a.userId, b.userId]);
    const done = await this.apply(roomId, { type: "start", seat, matchId: randomUUID(), puzzles });
    return done?.ack ?? { ok: false, code: "NOT_IN_ROOM" };
  }

  /** What one seat is sent. XP is added once the match is over. */
  async views(room: DuelRoom): Promise<(userId: string) => DuelView | null> {
    const match = room.match;
    const xp = match && !isRunning(match) ? await this.records.settle(room, match) : null;
    const now = this.clock.now();
    return (userId) => {
      const seat = seatOf(room, userId);
      return seat === null ? null : viewFor(room, seat, now, xp?.[seat]);
    };
  }

  /** Sets the timer for the next thing that happens by itself. */
  track(room: DuelRoom): void {
    this.timers.get(room.roomId)?.();
    this.timers.delete(room.roomId);
    const at = nextDeadline(room);
    if (at === null || this.closing) {
      if (room.match) this.records.forget(room.match.matchId);
      return;
    }
    this.timers.set(
      room.roomId,
      this.clock.schedule(Math.max(0, at - this.clock.now()), async () => {
        await this.apply(room.roomId, { type: "tick" }).catch((error: unknown) => this.logger.error("Duel timer failed", error instanceof Error ? error.stack : undefined));
      }),
    );
  }

  private async publish(room: DuelRoom): Promise<void> {
    try {
      // Settle even when nobody is connected to be told.
      if (room.match && !isRunning(room.match)) await this.records.settle(room, room.match);
      await this.listener(room);
    } catch (error) {
      // The change is stored; a failure here must not turn it into an error for the player.
      this.logger.error("Could not publish a duel room", error instanceof Error ? error.stack : undefined);
    }
  }
}
