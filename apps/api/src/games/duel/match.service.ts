import { Inject, Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy } from "@nestjs/common";
import {
  applyRoomAction, gameOf, isRunning, nextRoomDeadline, roomViewFor, seatOf,
  type BaseMatch, type BaseRoomView, type DuelAck, type DuelRoomAction, type DuelRoomState, type DuelXp,
} from "@ielts/shared";
import { randomUUID } from "node:crypto";
import { APP_CONFIG, type AppConfig } from "../../config";
import { retryDelay } from "./backoff";
import { DealService } from "./deal.service";
import { DUEL_CLOCK, type DuelClock } from "./duel-clock";
import { DUEL_STORE, type DuelStore } from "./duel-store";
import { isGameEnabled } from "./game-switch";
import { MatchRecordService } from "./match-record.service";

export type DuelChange = { room: DuelRoomState; ack: DuelAck };

/** The one way a room changes on the server: apply, store, set the next timer, tell whoever listens. */
@Injectable()
export class MatchService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(MatchService.name);
  private readonly timers = new Map<string, () => void>();
  /** Newest version each open room's timer was set from. */
  private readonly tracked = new Map<string, number>();
  private readonly retries = new Set<() => void>();
  private listener: (room: DuelRoomState) => Promise<void> = async () => undefined;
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
      // One by one, so a room that cannot be read does not leave the others without a timer.
      for (const roomId of await this.duels.openRoomIds()) await this.retrying(() => this.apply(roomId, { type: "recover" }));
    } catch (error) {
      // The rest of the API must start even when rooms cannot be read.
      this.log("Could not list duel rooms", error);
    }
  }

  /** Does `work` now and, if it fails, again later until it succeeds or the server closes. */
  async retrying(work: () => Promise<unknown>, failures = 0): Promise<void> {
    if (this.closing) return;
    try {
      await work();
    } catch (error) {
      this.log("Duel work failed, will try again", error);
      if (this.closing) return;
      const cancel = this.clock.schedule(retryDelay(failures + 1), async () => {
        this.retries.delete(cancel);
        await this.retrying(work, failures + 1);
      });
      this.retries.add(cancel);
    }
  }

  /** True while the server closes: the sockets it drops are not players leaving. */
  get stopping(): boolean {
    return this.closing;
  }

  onModuleDestroy(): void {
    this.closing = true;
    for (const cancel of [...this.timers.values(), ...this.retries]) cancel();
    this.timers.clear();
    this.retries.clear();
  }

  onChange(listener: (room: DuelRoomState) => Promise<void>): void {
    this.listener = listener;
  }

  async apply(roomId: string, action: DuelRoomAction): Promise<DuelChange | null> {
    const done = await this.duels.mutateRoom(roomId, (current) => {
      const now = this.clock.now();
      // Whatever time has made due happens first; not on recover, which decides that itself.
      const due = action.type === "recover" ? current : applyRoomAction(current, { type: "tick" }, now).room;
      const step = applyRoomAction(due, action, now);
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
    // A switched-off game starts no new match; the running one plays on.
    if (!isGameEnabled(this.config, gameOf(room))) return { ok: false, code: "GAME_DISABLED" };
    const [a, b] = room.players;
    if (seat !== room.ownerSeat) return { ok: false, code: "NOT_OWNER" };
    if (!a || !b) return { ok: false, code: "NOT_READY" };
    // A block made in this room after they met also ends rematches.
    if (await this.duels.isBlocked(a.userId, b.userId)) return { ok: false, code: "NOT_READY" };
    const deal = await this.dealer.deal(room.settings, [a.userId, b.userId], gameOf(room));
    const done = await this.apply(roomId, { type: "start", seat, matchId: randomUUID(), deal });
    return done?.ack ?? { ok: false, code: "NOT_IN_ROOM" };
  }

  /** What one seat is sent. XP is added once the match is over and written. */
  async views(room: DuelRoomState): Promise<(userId: string) => BaseRoomView | null> {
    const match = room.match;
    let xp: DuelXp[] | null = null;
    // A failed write must not hide the result; `publish` keeps trying and sends the XP when it has it.
    if (match && !isRunning(match)) xp = await this.records.settle(room, match).catch(() => null);
    const now = this.clock.now();
    return (userId) => {
      const seat = seatOf(room, userId);
      return seat === null ? null : roomViewFor(room, seat, now, xp?.[seat]);
    };
  }

  /** Sets the timer for the next thing that happens by itself. A state older than the last one is ignored. */
  track(room: DuelRoomState): void {
    if ((this.tracked.get(room.roomId) ?? 0) > room.version) return;
    this.timers.get(room.roomId)?.();
    this.timers.delete(room.roomId);
    const at = nextRoomDeadline(room);
    if (at === null || this.closing) {
      this.tracked.delete(room.roomId);
      return;
    }
    this.tracked.set(room.roomId, room.version);
    this.schedule(room.roomId, Math.max(0, at - this.clock.now()), 0);
  }

  private schedule(roomId: string, ms: number, failures: number): void {
    this.timers.set(
      roomId,
      this.clock.schedule(ms, async () => {
        try {
          await this.apply(roomId, { type: "tick" });
        } catch (error) {
          this.log("Duel timer failed", error);
          // Nothing else would wake this room up.
          if (!this.closing) this.schedule(roomId, retryDelay(failures + 1), failures + 1);
        }
      }),
    );
  }

  private async publish(room: DuelRoomState): Promise<void> {
    const match = room.match;
    if (match && !isRunning(match)) {
      // Settle even when nobody is connected to be told.
      const settled = await this.records.settle(room, match).then(() => true, () => false);
      // Keeps the finished match even if the room moves on to another one meanwhile.
      if (!settled) void this.settleLater(room, match);
    }
    await this.tell(room);
    // Nobody will ask about a closed room again.
    if (room.status === "closed" || room.status === "expired") this.records.forget(room.roomId);
  }

  private async settleLater(room: DuelRoomState, match: BaseMatch): Promise<void> {
    let first = true;
    await this.retrying(async () => {
      // The attempt in `publish` has only just failed: wait before the next one.
      if (first) {
        first = false;
        throw new Error("Match not settled yet");
      }
      await this.records.settle(room, match);
      const current = await this.duels.getRoom(room.roomId);
      if (current?.match?.matchId === match.matchId) await this.tell(current);
    });
  }

  private async tell(room: DuelRoomState): Promise<void> {
    try {
      await this.listener(room);
    } catch (error) {
      // The change is stored; a failure here must not turn it into an error for the player.
      this.log("Could not publish a duel room", error);
    }
  }

  private log(message: string, error: unknown): void {
    this.logger.error(message, error instanceof Error ? error.stack : undefined);
  }
}
