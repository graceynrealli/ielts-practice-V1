import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import {
  BAN_CHU, BAN_CHU_GAME, DEFAULT_GAME_DAILY_CAP, ROUND_MAX_DURATION_MS, applyDailyCap, banChuCompleteSchema, createRng, dealBanChuWords, scoreBanChuRound,
  type BanChuResult, type BanChuRound,
} from "@ielts/shared";
import { LessonsService } from "../../lessons/lessons.service";
import { STORE, type Store } from "../../store/store";
import { GAMES_STORE, type GamesStore } from "../games-store";
import { localDayStart } from "../games.service";
import { learnerLevelOf } from "../learner-level";
import { isBanChuEnabled } from "./flag";

/** Bắn chữ remembers fewer words than the board games: its batch is large and the word bank small (spec Q2). */
const RECENT_LIMIT = 30;

@Injectable()
export class BanChuService {
  constructor(
    @Inject(GAMES_STORE) private readonly games: GamesStore,
    @Inject(STORE) private readonly store: Store,
    private readonly lessons: LessonsService,
  ) {}

  async start(userId: string): Promise<BanChuRound> {
    if (!isBanChuEnabled()) throw new NotFoundException("Game is not available");
    const [pool, recentIds, learnerLevel] = await Promise.all([
      this.games.listPublishedWords(), this.games.recentWordIds(userId, RECENT_LIMIT), learnerLevelOf(userId, this.store, this.lessons),
    ]);
    const seed = Math.floor(Math.random() * 0x7fffffff);
    const words = dealBanChuWords({ pool: pool.filter((w) => /^[a-z]+$/.test(w.word)), recentIds, learnerLevel, rng: createRng(seed) });
    if (words.length < BAN_CHU.words.minBatch) throw new ConflictException("Not enough words for this game yet");
    const roundId = randomUUID();
    await this.games.createRound({ id: roundId, userId, game: BAN_CHU_GAME, wordIds: words.map((w) => w.id), seed });
    return { roundId, game: BAN_CHU_GAME, words };
  }

  /** Taken even with the game switched off: the ván was dealt while it was on. */
  async complete(userId: string, roundId: string, body: unknown): Promise<BanChuResult> {
    const parsed = banChuCompleteSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("Invalid result");
    const { correctWordIds, seenWordIds, tzOffsetMinutes } = parsed.data;
    const round = await this.games.getRound(userId, roundId);
    if (!round || round.game !== BAN_CHU_GAME) throw new NotFoundException();

    const now = new Date();
    const elapsedMs = now.getTime() - round.createdAt.getTime();
    const score = scoreBanChuRound({ claimedIds: correctWordIds, batchIds: round.wordIds, elapsedMs });
    const result = await this.games.completeRound(
      userId, roundId,
      {
        wordsDone: score.wordsCounted, moves: null, durationMs: Math.min(elapsedMs, ROUND_MAX_DURATION_MS),
        xpEarned: score.xpEarned, reason: score.reason ?? null, completedAt: now,
      },
      localDayStart(now, tzOffsetMinutes), (xpToday) => applyDailyCap(score.xpEarned, xpToday),
    );
    if (!result) throw new NotFoundException();
    if (round.status === "started") {
      const batch = new Set(round.wordIds);
      await this.games.markSeen(userId, seenWordIds.filter((id) => batch.has(id)), now);
    }
    const saved = result.round;
    return {
      roundId, wordsCounted: saved.wordsDone, xpEarned: saved.xpEarned, xpAwarded: saved.xpAwarded, xpMaxPerRound: BAN_CHU.xp.maxPerRound,
      dailyXpToday: result.xpToday, dailyCap: DEFAULT_GAME_DAILY_CAP, ...(saved.reason === "too_fast" ? { reason: "too_fast" as const } : {}),
    };
  }
}
