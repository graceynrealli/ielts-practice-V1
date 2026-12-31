import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import {
  GHEPCHU_ERRORS, GHEPCHU_RULES, addHints, buildGhepChu, cleanStreak, createRng, ghepChuGiftSchema, ghepChuHintSchema, roundXp, settleGameXp,
  ghepChuRevealSchema, ghepChuStars, giftAvailable, giftDay, hintTarget, isGhepChuSolved, isSpellable, learnerLevelFrom, outcomeOf, pickWords, rememberRecent,
  roundBonus, roundCheckSchema, type GameWord, type GhepChuGiftResult, type GhepChuHintResult, type GhepChuProgress, type GhepChuPuzzle,
  type GhepChuSummary, type Outcome, type RoundCheckResult, type RoundComplete, type RoundCreated, type RoundResult, type RoundStart,
} from "@ielts/shared";
import { LessonsService } from "../../lessons/lessons.service";
import { STORE, type Store } from "../../store/store";
import { GAMES_STORE, type GamesStore, type RoundContext, type RoundMutation, type RoundRow } from "../games-store";
import { localDayStart, vietnamDay } from "../local-day";
import { freshState, outcomes, parseState, type GhepChuRoundState, type GhepChuWordState } from "./state";
import { GameXpConfigService } from "../../xp/game-xp-config.service";

const DEFAULT_SIZE = GHEPCHU_RULES.sizes[0];
/** Recently played words skipped by the next ván: four of the biggest. */
const RECENT_LIMIT = 80;

const puzzlesFor = (words: readonly GameWord[], seed: number): GhepChuPuzzle[] => {
  const rng = createRng(seed + 1);
  return words.map((w) => buildGhepChu(w, rng));
};

const playable = (word: GameWord): boolean => isSpellable(word.word) && word.word.length >= GHEPCHU_RULES.minLength && word.word.length <= GHEPCHU_RULES.maxLength;

const conflict = (code: (typeof GHEPCHU_ERRORS)[keyof typeof GHEPCHU_ERRORS]): ConflictException => new ConflictException({ code, message: code });

/** The word being changed, with the state of its ván. */
type WordTurn = { context: RoundContext; state: GhepChuRoundState; word: GhepChuWordState; done: boolean };

@Injectable()
export class GhepChuService {
  constructor(
    @Inject(GAMES_STORE) private readonly games: GamesStore,
    @Inject(STORE) private readonly store: Store,
    private readonly lessons: LessonsService,
    private readonly xp: GameXpConfigService,
  ) {}

  async start(userId: string, { topic, size = DEFAULT_SIZE, reviewOf }: RoundStart): Promise<RoundCreated> {
    const seed = Math.floor(Math.random() * 0x7fffffff);
    const { words, state } = reviewOf ? await this.reviewDeal(userId, reviewOf) : await this.topicDeal(userId, topic ?? null, size, seed);
    const roundId = randomUUID();
    await this.games.createRound({ id: roundId, userId, game: "ghepchu", wordIds: words.map((w) => w.id), seed, state });
    await this.games.markSeen(userId, rememberRecent([], words.map((w) => w.id), RECENT_LIMIT), new Date());
    const { balance } = await this.games.hintWallet(userId);
    return { roundId, game: "ghepchu", puzzles: puzzlesFor(words, seed), hints: balance };
  }

  async check(userId: string, roundId: string, body: unknown): Promise<RoundCheckResult> {
    const parsed = roundCheckSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("Invalid check");
    const { index, letters, attempt } = parsed.data;
    const { word, puzzle } = await this.wordOf(userId, roundId, index);
    return this.mutate(userId, roundId, index, ({ context, state, word: progress, done }) => {
      const answer = (correct: boolean, balance: number, added: number): RoundCheckResult => ({
        correct, added, hints: balance, wrongCount: progress.wrong,
        canReveal: !progress.solved && progress.wrong >= GHEPCHU_RULES.revealAfterWrong,
        streak: cleanStreak(state.words, state.order),
      });
      // A resend of a try already counted.
      if (attempt !== undefined && attempt <= progress.attempt) return { state, result: answer(progress.solved, context.balance, progress.lastAdded) };
      // A web build from before FEAT-022 sends no attempt and resends a solved word after a lost answer.
      if (attempt === undefined && progress.solved) return { state, result: answer(isGhepChuSolved(puzzle, word.word, letters), context.balance, 0) };
      if (done) throw conflict(GHEPCHU_ERRORS.wordDone);
      progress.attempt = attempt ?? progress.attempt;
      progress.lastAdded = 0;
      if (!isGhepChuSolved(puzzle, word.word, letters)) {
        progress.wrong += 1;
        return { state, result: answer(false, context.balance, 0) };
      }
      progress.solved = true;
      state.order.push(index);
      const streak = cleanStreak(state.words, state.order);
      const milestone = outcomeOf(progress) === "clean" && streak % GHEPCHU_RULES.streakEvery === 0;
      const { balance, added } = addHints(context.balance, milestone ? GHEPCHU_RULES.streakBonus : 0);
      progress.lastAdded = added;
      return { state, balance, learnedWordIds: [word.id], result: answer(true, balance, added) };
    });
  }

  async hint(userId: string, roundId: string, body: unknown): Promise<GhepChuHintResult> {
    const parsed = ghepChuHintSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("Invalid hint");
    const { index, filled, use } = parsed.data;
    const { word, puzzle } = await this.wordOf(userId, roundId, index);
    return this.mutate(userId, roundId, index, ({ context, state, word: progress, done }) => {
      const answer = (target: { position: number; letter: string }, balance: number): GhepChuHintResult => ({ ...target, hints: balance, used: progress.hints.length, max: puzzle.maxHints });
      const given = progress.hints[use - 1];
      if (given) return { state, result: answer(given, context.balance) };
      if (done) throw conflict(GHEPCHU_ERRORS.wordDone);
      if (progress.hints.length >= puzzle.maxHints) throw conflict(GHEPCHU_ERRORS.wordLimit);
      // Letters already opened count as placed, whatever the client says is there.
      const blanks = puzzle.slots.flatMap((shown, position) => (shown === null ? [position] : []));
      const placed = blanks.map((position, i) => progress.hints.find((h) => h.position === position)?.letter ?? filled[i] ?? null);
      const target = hintTarget(word.word, puzzle.slots, placed);
      if (!target) throw conflict(GHEPCHU_ERRORS.wordLimit);
      if (context.balance < 1) throw conflict(GHEPCHU_ERRORS.noHints);
      progress.hints.push(target);
      return { state, balance: context.balance - 1, result: answer(target, context.balance - 1) };
    });
  }

  async reveal(userId: string, roundId: string, body: unknown): Promise<{ revealed: true }> {
    const parsed = ghepChuRevealSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("Invalid reveal");
    const { index } = parsed.data;
    await this.wordOf(userId, roundId, index);
    return this.mutate(userId, roundId, index, ({ state, word: progress, done }) => {
      const result = { revealed: true } as const;
      if (progress.revealed) return { state, result };
      if (done || progress.wrong < GHEPCHU_RULES.revealAfterWrong) throw conflict(GHEPCHU_ERRORS.wordDone);
      progress.revealed = true;
      state.order.push(index);
      return { state, result };
    });
  }

  /** Ends the ván from what the server saw; the client's own count is ignored. A second call changes nothing. */
  async complete(userId: string, round: RoundRow, input: RoundComplete): Promise<RoundResult> {
    const now = new Date();
    const total = round.wordIds.length;
    const { dailyCap, firstWin, games } = await this.xp.current();
    const done = await this.games.mutateRound(userId, round.id, { since: localDayStart(now, input.tzOffsetMinutes), bonusDay: vietnamDay(now) }, (context): RoundMutation<{ row: Pick<RoundRow, "wordsDone" | "xpEarned" | "xpAwarded" | "xpBonus" | "reason">; summary: GhepChuSummary; completed: boolean }> => {
      const state = parseState(context.round.state, total);
      const results = outcomes(state);
      const completed = results.every((o) => o !== null);
      // Never scored twice, also when the API from before FEAT-022 finished it and left no summary.
      if (context.round.status === "completed") {
        const stored = state.summary ?? { stars: 0, hints: context.balance, added: 0, words: [] };
        return { state: context.round.state ?? state, result: { row: context.round, summary: stored, completed: state.summary ? completed : context.round.wordsDone === total } };
      }
      const finished: Outcome[] = results.map((o) => o ?? "revealed");
      const wordsDone = results.filter((o) => o === "clean" || o === "helped").length;
      const tooFast = input.durationMs < total * GHEPCHU_RULES.msPerWord;
      const counts = completed && !tooFast;
      const isReview = state.reviewOf !== null;
      const bonus = counts && !(isReview && context.reviewRewarded) ? roundBonus({ outcomes: finished, isReview, tooFast }) : 0;
      const { balance, added } = addHints(context.balance, bonus);
      const stars = completed ? ghepChuStars(finished) : 0;
      const summary: GhepChuSummary = { stars, hints: balance, added, words: round.wordIds.map((wordId, i) => ({ wordId, outcome: finished[i] ?? "revealed" })) };
      state.summary = summary;
      state.reviewPaid = isReview && bonus > 0;
      const xpEarned = counts ? roundXp(games.ghepchu.solo, { correct: wordsDone, eligible: wordsDone > 0 }) : 0;
      const reason = !completed ? "incomplete" : tooFast ? "too_fast" : null;
      const completion = { wordsDone, moves: null, durationMs: input.durationMs, xpEarned, ...settleGameXp({ earned: xpEarned, eligible: counts && wordsDone > 0, dailyCap, firstWin, cappedToday: context.cappedToday, bonusClaimed: context.bonusClaimed }),
        reason, completedAt: now };
      return {
        state, balance, completion,
        // A mixed or review ván has no topic of its own to put stars on.
        ...(counts && !isReview && state.topic ? { topicStars: { topic: state.topic, stars } } : {}),
        result: { row: completion, summary, completed },
      };
    });
    if (!done) throw new NotFoundException();
    const { row, summary, completed } = done.result;
    return {
      roundId: round.id, completed, wordsDone: row.wordsDone, wordsTotal: total, xpEarned: row.xpEarned, xpAwarded: row.xpAwarded,
      xpBonus: row.xpBonus, dailyXpToday: Math.min(done.xpToday, dailyCap), dailyCap, capReached: done.xpToday >= dailyCap, ghepchu: summary,
      ...(row.reason === "too_fast" || row.reason === "incomplete" ? { reason: row.reason } : {}),
    };
  }

  async progress(userId: string, query: unknown): Promise<GhepChuProgress> {
    const parsed = ghepChuGiftSchema.safeParse(query);
    if (!parsed.success) throw new BadRequestException("Invalid query");
    const [pool, wallet, stars, learnedIds] = await Promise.all([this.games.listPublishedWords(), this.games.hintWallet(userId), this.games.topicStars(userId), this.games.learnedWordIds(userId)]);
    const learned = new Set(learnedIds);
    const topics = new Map<string, { total: number; learned: number }>();
    for (const word of pool.filter(playable)) {
      if (!word.topic) continue;
      const entry = topics.get(word.topic) ?? { total: 0, learned: 0 };
      topics.set(word.topic, { total: entry.total + 1, learned: entry.learned + (learned.has(word.id) ? 1 : 0) });
    }
    return {
      hints: wallet.balance,
      hintCap: GHEPCHU_RULES.hintCap,
      giftAvailable: giftAvailable(wallet.lastGift, new Date(), parsed.data.tzOffsetMinutes),
      topics: [...topics].map(([key, entry]) => ({ key, ...entry, stars: stars[key] ?? 0 })).sort((a, b) => a.key.localeCompare(b.key)),
    };
  }

  async gift(userId: string, body: unknown): Promise<GhepChuGiftResult> {
    const parsed = ghepChuGiftSchema.safeParse(body ?? {});
    if (!parsed.success) throw new BadRequestException("Invalid gift");
    const { tzOffsetMinutes } = parsed.data;
    const now = new Date();
    let added = 0;
    const wallet = await this.games.claimGift(userId, (current) => {
      if (!giftAvailable(current.lastGift, now, tzOffsetMinutes)) return null;
      const next = addHints(current.balance, GHEPCHU_RULES.giftBonus);
      added = next.added;
      return { balance: next.balance, lastGift: { at: now, day: giftDay(now, tzOffsetMinutes) } };
    });
    if (!wallet) throw new ConflictException("Gift already claimed");
    return { hints: wallet.balance, added };
  }

  private async topicDeal(userId: string, topic: string | null, size: number, seed: number): Promise<{ words: GameWord[]; state: GhepChuRoundState }> {
    const [pool, recentIds, progress] = await Promise.all([this.games.listPublishedWords(), this.games.recentWordIds(userId, RECENT_LIMIT), this.store.listProgress(userId)]);
    const learnerLevel = learnerLevelFrom(progress.flatMap((p) => {
      const level = this.lessons.findById(p.lessonId)?.level;
      return level ? [level] : [];
    }));
    const words = pickWords({
      pool: topic ? pool.filter((w) => w.topic === topic) : pool,
      recentIds, learnerLevel, count: size, rng: createRng(seed), minLength: GHEPCHU_RULES.minLength, maxLength: GHEPCHU_RULES.maxLength,
    });
    if (words.length < GHEPCHU_RULES.minWords) throw new ConflictException("Not enough words for this game yet");
    return { words, state: freshState(words.length, topic) };
  }

  /** The words of a finished ván that were not right first time. */
  private async reviewDeal(userId: string, roundId: string): Promise<{ words: GameWord[]; state: GhepChuRoundState }> {
    const source = await this.games.getRound(userId, roundId);
    if (!source || source.game !== "ghepchu" || source.status !== "completed") throw new NotFoundException();
    const before = parseState(source.state, source.wordIds.length);
    if (before.words.some((w) => outcomeOf(w) === null)) throw new NotFoundException();
    const weak = source.wordIds.filter((_, i) => before.words[i] && outcomeOf(before.words[i]) !== "clean");
    // A review is a new deal, so a word hidden since then is left out (FEAT-027 AC5).
    const published = new Map((await this.games.listPublishedWords()).map((w) => [w.id, w]));
    const words = weak.flatMap((id) => published.get(id) ?? []);
    if (words.length === 0) throw new ConflictException("No words to review");
    return { words, state: freshState(words.length, before.topic, before.reviewOf ?? source.id) };
  }

  /** The word and its puzzle, rebuilt from the stored seed; 404 for anything that is not this learner's Ghép chữ ván. */
  private async wordOf(userId: string, roundId: string, index: number): Promise<{ word: GameWord; puzzle: GhepChuPuzzle }> {
    const round = await this.games.getRound(userId, roundId);
    if (!round || round.game !== "ghepchu") throw new NotFoundException();
    const words = await this.games.getWordsByIds(round.wordIds);
    const word = words[index];
    const puzzle = puzzlesFor(words, round.seed)[index];
    if (!word || !puzzle) throw new NotFoundException();
    return { word, puzzle };
  }

  private async mutate<T>(userId: string, roundId: string, index: number, change: (turn: WordTurn) => RoundMutation<T>): Promise<T> {
    const now = new Date();
    // Nothing is paid here; the day only fills the context the ván is changed with.
    const done = await this.games.mutateRound(userId, roundId, { since: now, bonusDay: vietnamDay(now) }, (context) => {
      const state = parseState(context.round.state, context.round.wordIds.length);
      const word = state.words[index];
      if (!word) throw new NotFoundException();
      return change({ context, state, word, done: context.round.status === "completed" || outcomeOf(word) !== null });
    });
    if (!done) throw new NotFoundException();
    return done.result;
  }
}
