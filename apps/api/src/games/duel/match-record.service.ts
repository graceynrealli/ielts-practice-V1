import { Inject, Injectable } from "@nestjs/common";
import {
  DUEL_STORED_GAME, SEATS, duelRulesOf, gameOf, rememberRecent, roundXp, settleGameXp,
  type BaseMatch, type DuelGame, type GameXpConfig, type DuelRoomState, type DuelSeatRecord, type DuelXp, type Seat,
} from "@ielts/shared";
import { DUEL_CLOCK, type DuelClock } from "./duel-clock";
import { DUEL_STORE, type DuelStore } from "./duel-store";
import { GAMES_STORE, type GamesStore } from "../games-store";
import { VIETNAM_OFFSET_MINUTES, localDayStart, vietnamDay } from "../local-day";
import { GameXpConfigService } from "../../xp/game-xp-config.service";

/** What a finished match leaves behind: the record, XP and the words each player met. */
@Injectable()
export class MatchRecordService {
  /** The last match of each room, so that it is written once however often it is asked for. */
  private readonly done = new Map<string, { matchId: string; xp: Promise<DuelXp[]> }>();

  constructor(
    @Inject(DUEL_STORE) private readonly duels: DuelStore,
    @Inject(GAMES_STORE) private readonly games: GamesStore,
    @Inject(DUEL_CLOCK) private readonly clock: DuelClock,
    private readonly gameXp: GameXpConfigService,
  ) {}

  /** XP of each seat. Safe to run again after a failure or a restart. */
  settle(room: DuelRoomState, match: BaseMatch): Promise<DuelXp[]> {
    const known = this.done.get(room.roomId);
    if (known?.matchId === match.matchId) return known.xp;
    const entry = { matchId: match.matchId, xp: this.write(room, match) };
    this.done.set(room.roomId, entry);
    entry.xp.catch(() => {
      if (this.done.get(room.roomId) === entry) this.done.delete(room.roomId);
    });
    return entry.xp;
  }

  forget(roomId: string): void {
    this.done.delete(roomId);
  }

  private async write(room: DuelRoomState, match: BaseMatch): Promise<DuelXp[]> {
    const now = new Date(match.endedAt ?? this.clock.now());
    const game = gameOf(room);
    const rules = duelRulesOf(room);
    const { words, seats } = rules.record(match);
    await this.duels.saveMatch({
      matchId: match.matchId,
      game,
      roomId: room.roomId,
      players: [match.players[0].userId, match.players[1].userId],
      winnerSeat: match.winnerSeat,
      endReason: match.endReason ?? "cancelled",
      words,
      startedAt: new Date(match.startedAt),
      endedAt: now,
    });
    const config = await this.gameXp.current();
    return Promise.all(SEATS.map((seat) => this.reward(game, config, match, seat, seats[seat], now)));
  }

  private async reward(game: DuelGame, { dailyCap, firstWin, games }: GameXpConfig, match: BaseMatch, seat: Seat, { score, seen, learned }: DuelSeatRecord, now: Date): Promise<DuelXp> {
    const { userId } = match.players[seat];
    const counts = match.status !== "cancelled" && match.forfeitedSeat !== seat;
    const eligible = counts && score > 0;
    const earned = counts ? roundXp(games[game].duel, { correct: score, eligible }) : 0;
    const { xpAwarded, xpBonus, xpToday } = await this.games.recordFinished(
      { id: `${match.matchId}:${userId}`, userId, game: DUEL_STORED_GAME[game], wordIds: seen, wordsDone: score, xpEarned: earned, reason: match.endReason, durationMs: now.getTime() - match.startedAt, completedAt: now },
      // The socket does not carry the player's time zone, so a duel is capped by Vietnam days.
      { since: localDayStart(now, VIETNAM_OFFSET_MINUTES), bonusDay: vietnamDay(now) },
      (day) => settleGameXp({ earned, eligible, dailyCap, firstWin, ...day }),
    );
    if (seen.length) await this.games.markSeen(userId, rememberRecent([], seen, seen.length), now);
    if (learned.length) await this.games.markLearned(userId, learned);
    // Clients read a cap of 0 as "XP not written yet".
    return { xpAwarded, xpBonus, dailyXpToday: Math.min(xpToday, dailyCap), dailyCap: Math.max(dailyCap, 1), capReached: xpToday >= dailyCap };
  }
}
