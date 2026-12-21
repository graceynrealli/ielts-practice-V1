import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import {
  DEFAULT_GAME_XP, applyDailyCap, buildGhepChu, buildMemoryDeck, buildWordSearch, createRng, gameXpFor, isGhepChuSolved,
  learnerLevelFrom, pickWords, rememberRecent, roundCheckSchema, roundCompleteSchema, roundStartSchema,
  type GameKind, type GameWord, type GhepChuPuzzle, type RoundCheckResult, type RoundCreated, type RoundResult,
} from "@ielts/shared";
import { LessonsService } from "../lessons/lessons.service";
import { STORE, type Store } from "../store/store";
import { GAMES_STORE, type GamesStore, type RoundRow } from "./games-store";

const WORD_COUNT: Record<GameKind, number> = { memory: 6, ghepchu: 3, wordsearch: 5 };
const LENGTH: Record<GameKind, { min: number; max: number }> = { memory: { min: 3, max: 12 }, ghepchu: { min: 4, max: 8 }, wordsearch: { min: 3, max: 7 } };
const GRID_SIZE = 8;
const RECENT_LIMIT = 30;
/** Fewer milliseconds per word than this is not a human playing. */
const MIN_MS_PER_WORD = 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Start of the learner's local day, as an instant. */
export const localDayStart = (now: Date, tzOffsetMinutes: number): Date => {
  const shifted = now.getTime() + tzOffsetMinutes * 60_000;
  return new Date(Math.floor(shifted / DAY_MS) * DAY_MS - tzOffsetMinutes * 60_000);
};

const puzzlesFor = (words: readonly GameWord[], seed: number): GhepChuPuzzle[] => {
  const rng = createRng(seed + 1);
  return words.map((w) => buildGhepChu(w, rng));
};

@Injectable()
export class GamesService {
  constructor(
    @Inject(GAMES_STORE) private readonly games: GamesStore,
    @Inject(STORE) private readonly store: Store,
    private readonly lessons: LessonsService,
  ) {}

  async start(userId: string, body: unknown): Promise<RoundCreated> {
    const parsed = roundStartSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("Invalid game");
    const { game } = parsed.data;
    const [pool, recentIds, progress] = await Promise.all([this.games.listPublishedWords(), this.games.recentWordIds(userId, RECENT_LIMIT), this.store.listProgress(userId)]);
    const learnerLevel = learnerLevelFrom(progress.flatMap((p) => {
      const level = this.lessons.findById(p.lessonId)?.level;
      return level ? [level] : [];
    }));
    const seed = Math.floor(Math.random() * 0x7fffffff);
    const words = pickWords({ pool, recentIds, learnerLevel, count: WORD_COUNT[game], rng: createRng(seed), minLength: LENGTH[game].min, maxLength: LENGTH[game].max });
    if (words.length < WORD_COUNT[game]) throw new ConflictException("Not enough words for this game yet");
    const roundId = randomUUID();
    await this.games.createRound({ id: roundId, userId, game, wordIds: words.map((w) => w.id), seed });
    await this.games.markSeen(userId, rememberRecent([], words.map((w) => w.id), RECENT_LIMIT), new Date());
    return this.payload(roundId, game, words, seed);
  }

  /** Ghép chữ feedback: is this word right? Free to retry; only the final `complete` counts for XP. */
  async check(userId: string, roundId: string, body: unknown): Promise<RoundCheckResult> {
    const parsed = roundCheckSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("Invalid check");
    const round = await this.games.getRound(userId, roundId);
    if (!round || round.game !== "ghepchu") throw new NotFoundException();
    const words = await this.games.getWordsByIds(round.wordIds);
    const word = words[parsed.data.index];
    const puzzle = puzzlesFor(words, round.seed)[parsed.data.index];
    if (!word || !puzzle) throw new NotFoundException();
    return { correct: isGhepChuSolved(puzzle, word.word, parsed.data.letters) };
  }

  async complete(userId: string, roundId: string, body: unknown): Promise<RoundResult> {
    const parsed = roundCompleteSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("Invalid result");
    const input = parsed.data;
    const round = await this.games.getRound(userId, roundId);
    if (!round) throw new NotFoundException();
    const now = new Date();
    const since = localDayStart(now, input.tzOffsetMinutes);
    const words = await this.games.getWordsByIds(round.wordIds);
    const wordsDone = this.countDone(round, words, input);
    const total = words.length;
    const completed = wordsDone === total;
    const tooFast = input.durationMs < total * MIN_MS_PER_WORD;
    const earned = completed && !tooFast ? gameXpFor(round.game, { completed, wordsDone, moves: input.moves }) : 0;
    const reason = !completed ? "incomplete" : tooFast ? "too_fast" : null;
    const result = await this.games.completeRound(
      userId, roundId,
      { wordsDone, moves: input.moves ?? null, durationMs: input.durationMs, xpEarned: earned, reason, completedAt: now },
      since, (xpToday) => applyDailyCap(earned, xpToday),
    );
    if (!result) throw new NotFoundException();
    const saved = result.round;
    return {
      roundId, completed: saved.wordsDone === total, wordsDone: saved.wordsDone, wordsTotal: total,
      xpEarned: saved.xpEarned, xpAwarded: saved.xpAwarded, dailyXpToday: result.xpToday, dailyCap: DEFAULT_GAME_XP.dailyCap,
      ...(saved.reason === "too_fast" || saved.reason === "incomplete" ? { reason: saved.reason } : {}),
    };
  }

  private payload(roundId: string, game: GameKind, words: GameWord[], seed: number): RoundCreated {
    if (game === "memory") return { roundId, game, cards: buildMemoryDeck(words, createRng(seed + 1)) };
    if (game === "ghepchu") return { roundId, game, puzzles: puzzlesFor(words, seed) };
    const grid = buildWordSearch(words.map((w) => w.word), GRID_SIZE, createRng(seed + 1));
    if (!grid) throw new ConflictException("Could not build the grid, try again");
    return { roundId, game, grid: { size: grid.size, cells: grid.cells, words: words.map((w) => w.word) } };
  }

  /** How many words the learner really got, checked against the stored round (never the client's own count). */
  private countDone(round: RoundRow, words: readonly GameWord[], input: { answers?: string[][] | undefined; foundWords?: string[] | undefined; moves?: number | undefined }): number {
    if (round.game === "memory") return input.moves !== undefined && input.moves >= words.length ? words.length : 0;
    if (round.game === "wordsearch") {
      const found = new Set(input.foundWords ?? []);
      return words.filter((w) => found.has(w.word)).length;
    }
    const puzzles = puzzlesFor(words, round.seed);
    return words.filter((w, i) => {
      const puzzle = puzzles[i];
      const filled = input.answers?.[i];
      return puzzle !== undefined && filled !== undefined && isGhepChuSolved(puzzle, w.word, filled);
    }).length;
  }
}

