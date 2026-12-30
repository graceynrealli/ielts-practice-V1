import { Inject, Logger, type OnModuleDestroy } from "@nestjs/common";
import {
  ConnectedSocket, MessageBody, OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit, SubscribeMessage, WebSocketGateway,
} from "@nestjs/websockets";
import {
  WORDSEARCH_DUEL_RULES, duelHandshakeSchema, duelHintSchema, duelReadySchema, duelSubmitSchema, gameOf, memoryFlipSchema, seatOf,
  supportedGames, wordSearchClaimSchema,
  type DuelGame, type DuelReply, type DuelRoomAction, type DuelRoomState, type Seat,
} from "@ielts/shared";
import type { Namespace, Socket } from "socket.io";
import { APP_CONFIG, type AppConfig } from "../../config";
import { DUEL_CLOCK, type DuelClock } from "./duel-clock";
import { DUEL_STORE, type DuelStore } from "./duel-store";
import { isGameEnabled } from "./game-switch";
import { KeyedQueue } from "./keyed-queue";
import { MatchService } from "./match.service";
import { TicketService } from "./ticket.service";

const FLOOD_WINDOW_MS = 5_000;
const FLOOD_LIMIT = 30;
/** A connection that died without closing is noticed within the two together: well inside one word. */
const PING_INTERVAL_MS = 8_000;
const PING_TIMEOUT_MS = 8_000;
/** How often the sockets held here are checked against the stored room; well inside the grace period. */
const SEAT_CHECK_MS = 5_000;
/** The window `claimsPerSecond` is counted over. */
const CLAIM_WINDOW_MS = 1_000;

/** `game` is kept here because a room never changes it. */
type Session = { userId: string; roomId: string; game: DuelGame; recent: number[]; seated?: boolean };

const sessionOf = (socket: Socket): Session => socket.data as Session;
const INVALID: DuelReply = { ok: false, code: "INVALID" };
const NOT_IN_ROOM: DuelReply = { ok: false, code: "NOT_IN_ROOM" };

/** No Origin (apps), our web app, or a client that names this server itself (React Native does). */
const allowedOrigin = (socket: Socket, webOrigin: string): boolean => {
  const { origin, host } = socket.handshake.headers;
  if (!origin || origin === webOrigin) return true;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
};

@WebSocketGateway({ namespace: "/duel", transports: ["websocket"], pingInterval: PING_INTERVAL_MS, pingTimeout: PING_TIMEOUT_MS })
export class DuelGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect, OnModuleDestroy {
  private readonly logger = new Logger(DuelGateway.name);
  /** One connection per player: a newer one replaces it. */
  private readonly sockets = new Map<string, Socket>();
  /** Connects and disconnects of one player are applied in the order they happened. */
  private readonly presence = new KeyedQueue();
  /** Times of each account's recent claims. Per account, so that reconnecting does not reset the limit. */
  private readonly claims = new Map<string, number[]>();
  private seatCheck?: ReturnType<typeof setInterval>;

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    @Inject(DUEL_STORE) private readonly duels: DuelStore,
    private readonly tickets: TicketService,
    private readonly matches: MatchService,
    @Inject(DUEL_CLOCK) private readonly clock: DuelClock,
  ) {}

  afterInit(namespace: Namespace): void {
    namespace.use((socket, next) => {
      this.authenticate(socket).then(
        (refusal) => next(refusal ? new Error(refusal) : undefined),
        () => next(new Error("UNAUTHORIZED")),
      );
    });
    this.matches.onChange((room) => this.broadcast(room));
    this.seatCheck = setInterval(() => void this.dropStrays(), SEAT_CHECK_MS);
    this.seatCheck.unref();
  }

  onModuleDestroy(): void {
    clearInterval(this.seatCheck);
  }

  /**
   * During a rolling deploy the new instance takes over the rooms while this one still holds the sockets. Its players
   * are stored as away without knowing it: cut them off, so that they reconnect to the instance now in charge.
   */
  private async dropStrays(): Promise<void> {
    for (const userId of this.claims.keys()) if (this.recentClaims(userId).length === 0) this.claims.delete(userId);
    for (const [userId, socket] of this.sockets) {
      await this.presence
        .run(userId, async () => {
          const { roomId, seated } = sessionOf(socket);
          if (!seated || this.sockets.get(userId) !== socket) return;
          const room = await this.duels.getRoom(roomId);
          const seat = room ? seatOf(room, userId) : null;
          if (room && seat !== null && room.players[seat]?.connected) return;
          // Forgotten first, so that this drop is not recorded as the player leaving.
          this.sockets.delete(userId);
          socket.disconnect(true);
        })
        .catch((error: unknown) => this.logger.error("Duel seat check failed", error instanceof Error ? error.stack : undefined));
    }
  }

  handleConnection(socket: Socket): Promise<void> {
    const { userId } = sessionOf(socket);
    const older = this.sockets.get(userId);
    this.sockets.set(userId, socket);
    if (older) {
      older.emit("duel:replaced");
      older.disconnect(true);
    }
    return this.presence.run(userId, async () => {
      try {
        const before = await this.duels.getRoom(sessionOf(socket).roomId);
        const done = await this.act(socket, (seat) => ({ type: "connect", seat }));
        // Nothing changed (a takeover): the newcomer still needs the state.
        if (done && before && done.room.version === before.version) await this.send(socket, done.room);
        sessionOf(socket).seated = true;
      } catch (error) {
        this.logger.error("Duel connection failed", error instanceof Error ? error.stack : undefined);
        // The client comes back with a new ticket.
        socket.disconnect(true);
      }
    });
  }

  handleDisconnect(socket: Socket): Promise<void> {
    const { userId } = sessionOf(socket);
    if (this.sockets.get(userId) !== socket) return Promise.resolve();
    this.sockets.delete(userId);
    // Shutting down drops everyone one by one; "recover" handles it on start.
    if (this.matches.stopping) return Promise.resolve();
    return this.presence.run(userId, () =>
      this.matches.retrying(async () => {
        // Back again before a retry: they are not away.
        if (!this.sockets.has(userId)) await this.act(socket, (seat) => ({ type: "disconnect", seat }));
      }),
    );
  }

  @SubscribeMessage("duel:ready")
  ready(@ConnectedSocket() socket: Socket, @MessageBody() body: unknown): Promise<DuelReply> {
    const parsed = duelReadySchema.safeParse(body);
    return this.handle(socket, parsed.success ? (seat) => ({ type: "ready", seat, ...parsed.data }) : null);
  }

  @SubscribeMessage("duel:submit")
  submit(@ConnectedSocket() socket: Socket, @MessageBody() body: unknown): Promise<DuelReply> {
    const parsed = duelSubmitSchema.safeParse(body);
    return this.move(socket, "ghepchu", parsed.success ? { type: "submit", ...parsed.data } : null);
  }

  @SubscribeMessage("duel:hint")
  hint(@ConnectedSocket() socket: Socket, @MessageBody() body: unknown): Promise<DuelReply> {
    const parsed = duelHintSchema.safeParse(body);
    return this.move(socket, "ghepchu", parsed.success ? { type: "hint", ...parsed.data } : null);
  }

  @SubscribeMessage("duel:flip")
  flip(@ConnectedSocket() socket: Socket, @MessageBody() body: unknown): Promise<DuelReply> {
    const parsed = memoryFlipSchema.safeParse(body);
    return this.move(socket, "memory", parsed.success ? parsed.data : null);
  }

  @SubscribeMessage("duel:claim")
  claim(@ConnectedSocket() socket: Socket, @MessageBody() body: unknown): Promise<DuelReply> {
    const parsed = wordSearchClaimSchema.safeParse(body);
    const { userId } = sessionOf(socket);
    const recent = this.recentClaims(userId);
    if (recent.length >= WORDSEARCH_DUEL_RULES.claimsPerSecond) return Promise.resolve({ ok: false, code: "RATE_LIMITED" });
    this.claims.set(userId, [...recent, this.clock.now()]);
    return this.move(socket, "wordsearch", parsed.success ? parsed.data : null);
  }

  @SubscribeMessage("duel:leave")
  async leave(@ConnectedSocket() socket: Socket): Promise<DuelReply> {
    const ack = await this.handle(socket, (seat) => ({ type: "leave", seat }));
    if (ack.ok) this.sockets.delete(sessionOf(socket).userId);
    return ack;
  }

  @SubscribeMessage("duel:start")
  start(@ConnectedSocket() socket: Socket): Promise<DuelReply> {
    return this.limited(socket, () => this.matches.start(sessionOf(socket).roomId, sessionOf(socket).userId));
  }

  /** The second "yes" starts the next match straight away. */
  @SubscribeMessage("duel:rematch")
  async rematch(@ConnectedSocket() socket: Socket): Promise<DuelReply> {
    return this.limited(socket, async () => {
      // Refused before anything is noted: a switched-off game starts no new match.
      if (!isGameEnabled(this.config, sessionOf(socket).game)) return { ok: false, code: "GAME_DISABLED" };
      const done = await this.act(socket, (seat) => ({ type: "rematch", seat }));
      if (!done) return NOT_IN_ROOM;
      const [a, b] = done.room.players;
      const owner = done.room.players[done.room.ownerSeat];
      if (done.ack.ok && a?.rematch && b?.rematch && owner) return this.matches.start(done.room.roomId, owner.userId);
      return done.ack;
    });
  }

  private async authenticate(socket: Socket): Promise<string | null> {
    if (!this.config.duelEnabled || !allowedOrigin(socket, this.config.webOrigin)) return "UNAUTHORIZED";
    const parsed = duelHandshakeSchema.safeParse(socket.handshake.auth);
    const userId = parsed.success ? this.tickets.redeem(parsed.data.ticket) : null;
    if (!parsed.success || !userId) return "UNAUTHORIZED";
    const room = await this.duels.getRoom(parsed.data.roomId);
    if (!room || seatOf(room, userId) === null || !supportedGames(parsed.data.games).includes(gameOf(room))) return "NOT_IN_ROOM";
    socket.data = { userId, roomId: room.roomId, game: gameOf(room), recent: [] } satisfies Session;
    return null;
  }

  /** Applies an action for the seat this socket's player holds now. */
  private async act(socket: Socket, action: (seat: Seat) => DuelRoomAction) {
    const { userId, roomId } = sessionOf(socket);
    const room = await this.duels.getRoom(roomId);
    const seat = room ? seatOf(room, userId) : null;
    return seat === null ? null : this.matches.apply(roomId, action(seat));
  }

  private handle(socket: Socket, action: ((seat: Seat) => DuelRoomAction) | null): Promise<DuelReply> {
    return this.limited(socket, async () => (action ? ((await this.act(socket, action))?.ack ?? NOT_IN_ROOM) : INVALID));
  }

  /** A move of one game: refused as INVALID in a room of another. */
  private move(socket: Socket, game: DuelGame, move: object | null): Promise<DuelReply> {
    return this.handle(socket, move && sessionOf(socket).game === game ? (seat) => ({ type: "act", seat, action: move }) : null);
  }

  private recentClaims(userId: string): number[] {
    const now = this.clock.now();
    return (this.claims.get(userId) ?? []).filter((at) => now - at < CLAIM_WINDOW_MS);
  }

  private async limited(socket: Socket, work: () => Promise<DuelReply>): Promise<DuelReply> {
    const session = sessionOf(socket);
    const now = Date.now();
    session.recent = [...session.recent.filter((at) => now - at < FLOOD_WINDOW_MS), now];
    if (session.recent.length > FLOOD_LIMIT) return { ok: false, code: "RATE_LIMITED" };
    return (await this.safely(work)) ?? INVALID;
  }

  private async safely<T>(work: () => Promise<T>): Promise<T | null> {
    try {
      return await work();
    } catch (error) {
      this.logger.error("Duel message failed", error instanceof Error ? error.stack : undefined);
      return null;
    }
  }

  private async send(socket: Socket, room: DuelRoomState): Promise<void> {
    const view = (await this.matches.views(room))(sessionOf(socket).userId);
    if (view) socket.emit("duel:state", view);
  }

  private async broadcast(room: DuelRoomState): Promise<void> {
    const viewOf = await this.matches.views(room);
    for (const player of room.players) {
      const socket = player ? this.sockets.get(player.userId) : undefined;
      if (!player || !socket || sessionOf(socket).roomId !== room.roomId) continue;
      const view = viewOf(player.userId);
      if (view) socket.emit("duel:state", view);
    }
  }
}
