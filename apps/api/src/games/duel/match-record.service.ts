import { Inject, Injectable } from "@nestjs/common";
import {
  DEFAULT_GAME_XP, GHEPCHU_DUEL_GAME, GHEPCHU_DUEL_RULES as RULES, SEATS, applyDailyCap, closedRounds, duelScoreOf, rememberRecent,
  type DuelMatch, type DuelRoom, type DuelXp, type Seat,
} from "@ielts/shared";
import { DUEL_CLOCK, type DuelClock } from "./duel-clock";
import { DUEL_STORE, type DuelStore } from "./duel-store";
import { GAMES_STORE, type GamesStore } from "../games-store";
import { localDayStart } from "../local-day";

/** The daily cap turns over at midnight in Vietnam: the socket does not carry the player's time zone. */
const TZ_OFFSET_MINUTES = 420;

/** What a finished match leaves behind: the record, XP and the words each player met. */
@Injectable()
export class MatchRecordService {
  /** One write per match, whoever asks first; safe to run again after a restart. */
  private readonly done = new Map<string, Promise<DuelXp[]>>();

  constructor(
    @Inject(DUEL_STORE) private readonly duels: DuelStore,
    @Inject(GAMES_STORE) private readonly games: GamesStore,
    @Inject(DUEL_CLOCK) private readonly clock: DuelClock,
  ) {}

  /** XP of each seat. */
  settle(room: DuelRoom, match: DuelMatch): Promise<DuelXp[]> {
    const known = this.done.get(match.matchId);
    if (known) return known;
    const work = this.write(room, match);
    this.done.set(match.matchId, work);
    // A failed write is tried again the next time the room changes.
    work.catch(() => this.done.delete(match.matchId));
    return work;
  }

  forget(matchId: string): void {
    this.done.delete(matchId);
  }

  private async write(room: DuelRoom, match: DuelMatch): Promise<DuelXp[]> {
    const now = new Date(match.endedAt ?? this.clock.now());
    const closed = match.rounds.slice(0, closedRounds(match));
    const wordIds = match.puzzles.map((p) => p.wordId);
    await this.duels.saveMatch({
      matchId: match.matchId,
      roomId: room.roomId,
      players: [match.players[0].userId, match.players[1].userId],
      winnerSeat: match.winnerSeat,
      endReason: match.endReason ?? "cancelled",
      words: closed.map((round, i) => ({ wordId: wordIds[i]!, correct: SEATS.map((seat) => round.submissions[seat]?.correct ?? false) })),
      startedAt: new Date(match.startedAt),
      endedAt: now,
    });
    return Promise.all(SEATS.map((seat) => this.reward(match, seat, wordIds, now)));
  }

  private async reward(match: DuelMatch, seat: Seat, wordIds: string[], now: Date): Promise<DuelXp> {
    const { userId } = match.players[seat];
    const score = duelScoreOf(match, seat);
    const earned = match.status === "cancelled" || match.forfeitedSeat === seat ? 0 : score * RULES.xpPerWord;
    const played = wordIds.slice(0, closedRounds(match));
    const learned = played.filter((_, i) => match.rounds[i]?.submissions[seat]?.correct);
    const { xpAwarded, xpToday } = await this.games.recordFinished(
      { id: `${match.matchId}:${userId}`, userId, game: GHEPCHU_DUEL_GAME, wordIds: played, wordsDone: score, xpEarned: earned, reason: match.endReason, durationMs: now.getTime() - match.startedAt, completedAt: now },
      localDayStart(now, TZ_OFFSET_MINUTES),
      (today) => applyDailyCap(earned, today),
    );
    if (played.length) await this.games.markSeen(userId, rememberRecent([], played, played.length), now);
    if (learned.length) await this.games.markLearned(userId, learned);
    return { xpAwarded, dailyXpToday: xpToday, dailyCap: DEFAULT_GAME_XP.dailyCap };
  }
}
