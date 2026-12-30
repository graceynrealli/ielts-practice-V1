import { BadRequestException, ConflictException, HttpException, HttpStatus, Inject, Injectable, NotFoundException } from "@nestjs/common";
import {
  DUEL_CODE_ALPHABET, DUEL_CODE_LENGTH, DUEL_RULES as RULES, createGameRoom, duelCreateRoomSchema, duelJoinSchema, duelReportSchema,
  gameOf, supportedGames, type DuelGame, type DuelRoomRef, type DuelRoomState, type RoomSettings,
} from "@ielts/shared";
import { randomInt, randomUUID } from "node:crypto";
import { APP_CONFIG, type AppConfig } from "../../config";
import { DealService } from "./deal.service";
import { DUEL_CLOCK, type DuelClock } from "./duel-clock";
import { DUEL_STORE, type DuelStore } from "./duel-store";
import { isGameEnabled } from "./game-switch";
import { KeyedQueue } from "./keyed-queue";
import { MatchService } from "./match.service";

const CODE_TRIES = 5;
const MINUTE_MS = 60_000;

const conflict = (code: string): ConflictException => new ConflictException({ code, message: code });
const roomNotFound = (): NotFoundException => new NotFoundException({ code: "ROOM_NOT_FOUND", message: "ROOM_NOT_FOUND" });
const newCode = (): string => Array.from({ length: DUEL_CODE_LENGTH }, () => DUEL_CODE_ALPHABET[randomInt(DUEL_CODE_ALPHABET.length)]).join("");
const newNickname = (): string => `Mầm ${randomInt(1000, 10_000)}`;
const refOf = (room: DuelRoomState): DuelRoomRef => ({ roomId: room.roomId, code: room.code, game: gameOf(room) });

@Injectable()
export class RoomsService {
  /** Times of each account's wrong codes. Per account, because every web player arrives from the web server's address. */
  private readonly misses = new Map<string, number[]>();
  /** One create or join at a time per account, so that a player ends up in one room. */
  private readonly perUser = new KeyedQueue();

  constructor(
    @Inject(DUEL_STORE) private readonly duels: DuelStore,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly dealer: DealService,
    @Inject(DUEL_CLOCK) private readonly clock: DuelClock,
    private readonly matches: MatchService,
  ) {}

  async create(userId: string, body: unknown): Promise<DuelRoomRef> {
    const parsed = duelCreateRoomSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("Invalid room");
    const input = parsed.data;
    const topic = input.topic ?? null;
    // Ghép chữ alone has a number of words to choose.
    const settings: RoomSettings = "size" in input ? { topic, size: input.size } : { topic };
    return this.perUser.run(userId, () => this.open(userId, input.game ?? "ghepchu", settings));
  }

  private async open(userId: string, game: DuelGame, settings: RoomSettings): Promise<DuelRoomRef> {
    this.requireEnabled(game);
    if (!(await this.dealer.canDeal(game, settings.topic))) throw conflict("NOT_ENOUGH_WORDS");
    await this.leaveWaitingRoom(userId);
    const nickname = await this.duels.nickname(userId, newNickname());
    for (let i = 0; i < CODE_TRIES; i += 1) {
      const room = createGameRoom({ game, roomId: randomUUID(), code: newCode(), settings, userId, nickname }, this.clock.now());
      if (await this.duels.createRoom(room)) {
        this.matches.track(room);
        return refOf(room);
      }
    }
    throw new Error("Could not find a free room code");
  }

  join(userId: string, body: unknown): Promise<DuelRoomRef> {
    return this.perUser.run(userId, () => this.enter(userId, body));
  }

  private async enter(userId: string, body: unknown): Promise<DuelRoomRef> {
    const now = this.clock.now();
    const recent = (this.misses.get(userId) ?? []).filter((at) => now - at < MINUTE_MS);
    if (recent.length >= RULES.joinTriesPerMinute) throw new HttpException("Too many wrong codes", HttpStatus.TOO_MANY_REQUESTS);
    const parsed = duelJoinSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("Invalid code");
    const found = await this.duels.findRoomByCode(parsed.data.code);
    const room = found ? (await this.matches.apply(found.roomId, { type: "tick" }))?.room : null;
    const miss = () => {
      this.misses.set(userId, [...recent, now]);
      return roomNotFound();
    };
    if (!room || room.status === "closed" || room.status === "expired") throw miss();
    // A client that cannot show this game is told there is no room, and it costs nothing: its player typed a real code.
    if (!supportedGames(parsed.data.games).includes(gameOf(room))) throw roomNotFound();
    if (await this.isBlockedIn(userId, room)) throw miss();
    if (room.players.some((p) => p?.userId === userId)) return refOf(room);
    this.requireEnabled(gameOf(room));
    // Before leaving your own room: a code that cannot be joined must cost nothing.
    if (room.status === "in_match" || room.players.every((p) => p !== null)) throw conflict("ROOM_FULL");
    await this.leaveWaitingRoom(userId);
    const joined = await this.matches.apply(room.roomId, { type: "join", userId, nickname: await this.duels.nickname(userId, newNickname()) });
    if (!joined) throw roomNotFound();
    if (!joined.ack.ok) throw conflict(joined.ack.code);
    return refOf(joined.room);
  }

  async report(userId: string, body: unknown): Promise<void> {
    const parsed = duelReportSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("Invalid report");
    const { matchId, block, reason = null } = parsed.data;
    const players = await this.duels.matchPlayers(matchId);
    if (!players?.includes(userId)) throw new NotFoundException();
    const other = players[0] === userId ? players[1] : players[0];
    await this.duels.report({ reporterId: userId, reportedId: other, matchId, reason });
    if (block) await this.duels.block(userId, other);
  }

  private async isBlockedIn(userId: string, room: DuelRoomState): Promise<boolean> {
    for (const player of room.players) if (player && player.userId !== userId && (await this.duels.isBlocked(userId, player.userId))) return true;
    return false;
  }

  /** A player is in one room at a time: a waiting one is left silently, a running match is not. */
  private async leaveWaitingRoom(userId: string): Promise<void> {
    const current = await this.duels.roomOf(userId);
    if (!current) return;
    const settled = (await this.matches.apply(current.roomId, { type: "tick" }))?.room;
    const seat = settled?.players.findIndex((p) => p?.userId === userId);
    if (!settled || (seat !== 0 && seat !== 1)) return;
    if (settled.status === "in_match") throw conflict("ALREADY_IN_ROOM");
    await this.matches.apply(settled.roomId, { type: "leave", seat });
  }

  private requireEnabled(game: DuelGame): void {
    if (!isGameEnabled(this.config, game)) throw conflict("GAME_DISABLED");
  }
}
