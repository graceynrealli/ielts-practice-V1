import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import {
  DEFAULT_GAME_XP, DEFAULT_MEMORY_STYLE, MEMORY_WORD_COUNT, applyDailyCap, buildGhepChu, buildMemoryBoards, buildWordSearch, createRng, gameXpFor, isGhepChuSolved,
  learnerLevelFrom, memoryStage, memoryWordsShown, pickWords, rememberRecent, roundCheckSchema, roundCompleteSchema, roundStartSchema, WORD_SEARCH_LEVELS,
  type GameKind, type GameWord, type MemoryStyle, type GhepChuPuzzle, type RoundCheckResult, type RoundCreated, type RoundResult, type TopicsResult, type WordSearchLevel, type WordSearchRound,
} from "@ielts/shared";
import { LessonsService } from "../lessons/lessons.service";
import { STORE, type Store } from "../store/store";
import { GameConfigService } from "./game-config.service";
import { GAMES_STORE, type GamesStore, type RoundRow } from "./games-store";
import { pickSearchWords } from "./word-search-deal";

/** Tìm từ takes its word count and lengths from its level instead. */
const WORD_COUNT: Record<Exclude<GameKind, "wordsearch">, number> = { memory: MEMORY_WORD_COUNT, ghepchu: 3 };
const LENGTH: Record<Exclude<GameKind, "wordsearch">, { min: number; max: number }> = { memory: { min: 3, max: 9 }, ghepchu: { min: 4, max: 8 } };
const DEFAULT_SEARCH_LEVEL: WordSearchLevel = "easy";
/** A Tìm từ ván on a thin topic plays with fewer words, but never fewer than this. */
const MIN_SEARCH_WORDS = 3;
const GRID_BUILD_ATTEMPTS = 60;
/** Two Lật thẻ ván, so the next one does not repeat the last. */
const RECENT_LIMIT = 2 * MEMORY_WORD_COUNT;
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

/** Lật thẻ counts once the first board is cleared; the others need every word. */
const isCompleted = (game: string, wordsDone: number, total: number): boolean => (game === "memory" ? wordsDone >= memoryStage(0).pairs : wordsDone === total);

@Injectable()
export class GamesService {
  constructor(
    @Inject(GAMES_STORE) private readonly games: GamesStore,
    @Inject(STORE) private readonly store: Store,
    private readonly lessons: LessonsService,
    private readonly config: GameConfigService,
  ) {}

  async start(userId: string, body: unknown): Promise<RoundCreated> {
    const parsed = roundStartSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("Invalid game");
    const { game, level = DEFAULT_SEARCH_LEVEL, topic } = parsed.data;
    const [pool, recentIds, progress] = await Promise.all([this.games.listPublishedWords(), this.games.recentWordIds(userId, RECENT_LIMIT), this.store.listProgress(userId)]);
    const learnerLevel = learnerLevelFrom(progress.flatMap((p) => {
      const lessonLevel = this.lessons.findById(p.lessonId)?.level;
      return lessonLevel ? [lessonLevel] : [];
    }));
    const seed = Math.floor(Math.random() * 0x7fffffff);
    const roundId = randomUUID();
    const deal = { pool, recentIds, learnerLevel, rng: createRng(seed) };
    // The payload is built before the ván is stored, so a deal that fails leaves nothing behind.
    let dealt: GameWord[];
    let created: RoundCreated;
    if (game === "wordsearch") {
      const { size, count } = WORD_SEARCH_LEVELS[level];
      dealt = pickSearchWords({ ...deal, pool: topic ? pool.filter((w) => w.topic === topic) : pool, count, maxLength: size });
      if (dealt.length < MIN_SEARCH_WORDS) throw new ConflictException("Not enough words for this game yet");
      created = { roundId, game, grid: this.searchGrid(level, dealt, seed) };
    } else {
      const words = pickWords({ ...deal, count: WORD_COUNT[game], minLength: LENGTH[game].min, maxLength: LENGTH[game].max });
      // Lật thẻ plays with fewer boards when words run short; Ghép chữ needs its exact count.
      const needed = game === "memory" ? memoryStage(0).pairs : WORD_COUNT[game];
      if (words.length < needed) throw new ConflictException("Not enough words for this game yet");
      dealt = game === "memory" ? words.slice(0, buildMemoryBoards(words, createRng(seed + 1)).flat().length / 2) : words;
      created = this.payload(roundId, game, dealt, seed, game === "memory" ? await this.config.memoryStyle() : DEFAULT_MEMORY_STYLE);
    }
    await this.games.createRound({ id: roundId, userId, game, wordIds: dealt.map((w) => w.id), seed });
    // Lật thẻ deals more boards than most learners reach, so it records words when the ván ends.
    if (game !== "memory") await this.markSeen(userId, dealt.map((w) => w.id));
    return created;
  }

  /** Topics that have published words, with how many. */
  async topics(): Promise<TopicsResult> {
    const counts = new Map<string, number>();
    for (const { topic } of await this.games.listPublishedWords()) if (topic) counts.set(topic, (counts.get(topic) ?? 0) + 1);
    return { topics: [...counts].map(([key, count]) => ({ key, count })).sort((a, b) => a.key.localeCompare(b.key)) };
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
    const completed = isCompleted(round.game, wordsDone, total);
    // Lật thẻ ends on a clock, so only the pairs really matched need to be plausible.
    const tooFast = input.durationMs < (round.game === "memory" ? wordsDone : total) * MIN_MS_PER_WORD;
    const earned = completed && !tooFast ? gameXpFor(round.game, { completed, wordsDone }) : 0;
    const reason = !completed ? "incomplete" : tooFast ? "too_fast" : null;
    const result = await this.games.completeRound(
      userId, roundId,
      { wordsDone, moves: input.moves ?? null, durationMs: input.durationMs, xpEarned: earned, reason, completedAt: now },
      since, (xpToday) => applyDailyCap(earned, xpToday),
    );
    if (!result) throw new NotFoundException();
    const saved = result.round;
    if (round.game === "memory") await this.markSeen(userId, round.wordIds.slice(0, memoryWordsShown(saved.wordsDone, round.wordIds.length)));
    return {
      roundId, completed: isCompleted(round.game, saved.wordsDone, total), wordsDone: saved.wordsDone, wordsTotal: total,
      xpEarned: saved.xpEarned, xpAwarded: saved.xpAwarded, dailyXpToday: result.xpToday, dailyCap: DEFAULT_GAME_XP.dailyCap,
      ...(saved.reason === "too_fast" || saved.reason === "incomplete" ? { reason: saved.reason } : {}),
    };
  }

  private async markSeen(userId: string, wordIds: readonly string[]): Promise<void> {
    await this.games.markSeen(userId, rememberRecent([], wordIds, RECENT_LIMIT), new Date());
  }

  private payload(roundId: string, game: "memory" | "ghepchu", words: GameWord[], seed: number, style: MemoryStyle): RoundCreated {
    if (game === "memory") {
      const boards = buildMemoryBoards(words, createRng(seed + 1));
      return { roundId, game, style, boards, cards: boards[0] ?? [] };
    }
    return { roundId, game, puzzles: puzzlesFor(words, seed) };
  }

  private searchGrid(level: WordSearchLevel, words: readonly GameWord[], seed: number): WordSearchRound {
    const { size, directions } = WORD_SEARCH_LEVELS[level];
    const texts = words.map((w) => w.word);
    const rng = createRng(seed + 1);
    for (let attempt = 0; attempt < GRID_BUILD_ATTEMPTS; attempt += 1) {
      const grid = buildWordSearch(texts, size, rng, directions);
      if (!grid) continue;
      const entries = words.map(({ word, meaningVi, exampleEn = "" }) => {
        const placement = grid.placements.find((p) => p.word === word);
        if (!placement) throw new Error(`Word search grid is missing "${word}"`);
        return { word, meaningVi, exampleEn, row: placement.row, col: placement.col };
      });
      return { level, size, cells: grid.cells, words: texts, entries };
    }
    throw new ConflictException("Could not build the grid, try again");
  }

  /** How many words the learner really got, checked against the stored round (never the client's own count). */
  private countDone(round: RoundRow, words: readonly GameWord[], input: { answers?: string[][] | undefined; foundWords?: string[] | undefined; pairs?: number | undefined; moves?: number | undefined }): number {
    if (round.game === "memory") {
      // A web build from before boards sends no `pairs`; it reports only once its board is cleared.
      const first = memoryStage(0).pairs;
      const reported = input.pairs ?? ((input.moves ?? 0) >= first ? first : 0);
      const pairs = Math.min(reported, words.length);
      // Every pair takes at least one move.
      return (input.moves ?? 0) >= pairs ? pairs : 0;
    }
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

