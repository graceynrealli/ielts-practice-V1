import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import {
  BAN_CHU, BAN_CHU_GAME, ROUND_MAX_DURATION_MS, banChuCompleteSchema, createRng, dealBanChuWords, scoreBanChuRound, roundXp, settleGameXp,
  type BanChuResult, type BanChuRound,
} from "@ielts/shared";
import { GameXpConfigService } from "../../xp/game-xp-config.service";
import { LessonsService } from "../../lessons/lessons.service";
import { STORE, type Store } from "../../store/store";
import { GAMES_STORE, type GamesStore } from "../games-store";
import { localDayStart, vietnamDay } from "../local-day";
import { learnerLevelOf } from "../learner-level";

/** Bắn chữ remembers fewer words than the board games: its batch is large and the word bank small (spec Q2). */
const RECENT_LIMIT = 30;

/** What an unlimited per-word rule reports as the most one ván can pay. */
const MAX_UNCAPPED_XP = 1000;

@Injectable()
export class BanChuService {
  constructor(
    @Inject(GAMES_STORE) private readonly games: GamesStore,
    @Inject(STORE) private readonly store: Store,
    private readonly lessons: LessonsService,
    private readonly xp: GameXpConfigService,
  ) {}

  async start(userId: string): Promise<BanChuRound> {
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

  async complete(userId: string, roundId: string, body: unknown): Promise<BanChuResult> {
    const parsed = banChuCompleteSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("Invalid result");
    const { correctWordIds, seenWordIds, tzOffsetMinutes, supportsConfiguredXp } = parsed.data;
    const round = await this.games.getRound(userId, roundId);
    if (!round || round.game !== BAN_CHU_GAME) throw new NotFoundException();

    const now = new Date();
    const elapsedMs = now.getTime() - round.createdAt.getTime();
    const score = scoreBanChuRound({ claimedIds: correctWordIds, batchIds: round.wordIds, elapsedMs });
    const { dailyCap, firstWin, games } = await this.xp.current();
    const rule = games.banchu.solo;
    const eligible = score.wordsCounted >= BAN_CHU.xp.minWordsForRound;
    const earned = roundXp(rule, { correct: score.wordsCounted, eligible });
    const result = await this.games.completeRound(
      userId, roundId,
      {
        wordsDone: score.wordsCounted, moves: null, durationMs: Math.min(elapsedMs, ROUND_MAX_DURATION_MS),
        xpEarned: earned, reason: score.reason ?? null, completedAt: now,
      },
      { since: localDayStart(now, tzOffsetMinutes), bonusDay: vietnamDay(now) }, (day) => settleGameXp({ earned, eligible, dailyCap, firstWin, ...day }),
    );
    if (!result) throw new NotFoundException();
    if (round.status === "started") {
      const batch = new Set(round.wordIds);
      await this.games.markSeen(userId, seenWordIds.filter((id) => batch.has(id)), now);
    }
    const saved = result.round;
    const maxPerRound = rule.mode === "per_round" ? rule.xp : rule.max ?? MAX_UNCAPPED_XP;
    // A client from before FEAT-032 refuses an answer with more than 8 XP in these three fields.
    const readable = (xp: number): number => (supportsConfiguredXp ? xp : Math.min(xp, BAN_CHU.xp.maxPerRound));
    return {
      roundId, wordsCounted: saved.wordsDone, xpEarned: readable(saved.xpEarned), xpAwarded: readable(saved.xpAwarded),
      xpMaxPerRound: supportsConfiguredXp ? maxPerRound : BAN_CHU.xp.maxPerRound,
      xpBonus: saved.xpBonus, dailyXpToday: Math.min(result.xpToday, dailyCap), dailyCap, capReached: result.xpToday >= dailyCap, ...(saved.reason === "too_fast" ? { reason: "too_fast" as const } : {}),
    };
  }
}
