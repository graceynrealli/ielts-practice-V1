import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import {
  BAN_CHU_GAME, MEMORY_WORD_COUNT, buildMemoryBoards, buildWordSearch, createRng, isDuelStoredGame,
  isSpellable, memoryStage, memoryWordsShown, pickWords, rememberRecent, roundCompleteSchema, roundStartSchema, roundXp, settleGameXp, wordSearchLevelSchema, WORD_SEARCH_LEVELS,
  type FirstWin, type GameWord, type MemoryStyle, type RoundCreated, type RoundResult, type TopicsResult, type WordSearchLevel, type WordSearchRound,
} from "@ielts/shared";
import { LessonsService } from "../lessons/lessons.service";
import { STORE, type Store } from "../store/store";
import { GameXpConfigService } from "../xp/game-xp-config.service";
import { GameConfigService } from "./game-config.service";
import { GAMES_STORE, type GamesStore, type RoundRow } from "./games-store";
import { GhepChuService } from "./ghepchu/service";
import { learnerLevelOf } from "./learner-level";
import { localDayStart, vietnamDay } from "./local-day";
import { pickSearchWords } from "./word-search-deal";

/** Lật thẻ; Tìm từ takes its word count and lengths from its level instead, Ghép chữ has its own service. */
const MEMORY_LENGTH = { min: 1, max: 16 };
const DEFAULT_SEARCH_LEVEL: WordSearchLevel = "easy";
/** A Tìm từ ván on a thin topic plays with fewer words, but never fewer than this. */
const MIN_SEARCH_WORDS = 3;
const GRID_BUILD_ATTEMPTS = 60;
/** Two Lật thẻ ván, so the next one does not repeat the last. */
const RECENT_LIMIT = 2 * MEMORY_WORD_COUNT;
/** Fewer milliseconds per word than this is not a human playing. */
const MIN_MS_PER_WORD = 1000;
/** Lật thẻ counts once the first board is cleared; the others need every word. */
const isCompleted = (game: string, wordsDone: number, total: number): boolean => (game === "memory" ? wordsDone >= memoryStage(0).pairs : wordsDone === total);

@Injectable()
export class GamesService {
  constructor(
    @Inject(GAMES_STORE) private readonly games: GamesStore,
    @Inject(STORE) private readonly store: Store,
    private readonly lessons: LessonsService,
    private readonly config: GameConfigService,
    private readonly ghepChu: GhepChuService,
    private readonly xp: GameXpConfigService,
  ) {}

  async start(userId: string, body: unknown): Promise<RoundCreated> {
    const parsed = roundStartSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("Invalid game");
    const { game, level = DEFAULT_SEARCH_LEVEL, topic } = parsed.data;
    if (game === "ghepchu") return this.ghepChu.start(userId, parsed.data);
    const [pool, recentIds, learnerLevel] = await Promise.all([this.games.listPublishedWords(), this.games.recentWordIds(userId, RECENT_LIMIT), learnerLevelOf(userId, this.store, this.lessons)]);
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
      const words = pickWords({ ...deal, count: MEMORY_WORD_COUNT, minLength: MEMORY_LENGTH.min, maxLength: MEMORY_LENGTH.max, anyCharacters: true });
      // Lật thẻ plays with fewer boards when words run short, but never with less than one.
      if (words.length < memoryStage(0).pairs) throw new ConflictException("Not enough words for this game yet");
      dealt = words.slice(0, buildMemoryBoards(words, createRng(seed + 1)).flat().length / 2);
      created = this.memoryRound(roundId, dealt, seed, await this.config.memoryStyle());
    }
    // The level is kept so that XP by level never depends on what the client says.
    await this.games.createRound({ id: roundId, userId, game, wordIds: dealt.map((w) => w.id), seed, ...(game === "wordsearch" ? { state: { level } } : {}) });
    // Lật thẻ deals more boards than most learners reach, so it records words when the ván ends.
    if (game === "wordsearch") await this.markSeen(userId, dealt.map((w) => w.id));
    return created;
  }

  /** Topics that have published words, with how many. */
  async topics(): Promise<TopicsResult> {
    const counts = new Map<string, number>();
    for (const { word, topic } of await this.games.listPublishedWords()) if (topic && isSpellable(word)) counts.set(topic, (counts.get(topic) ?? 0) + 1);
    return { topics: [...counts].map(([key, count]) => ({ key, count })).sort((a, b) => a.key.localeCompare(b.key)) };
  }

  /** Whether today's first-ván bonus is still to be won, and how much it is. */
  async firstWin(userId: string): Promise<FirstWin> {
    const [{ firstWin }, claimed] = await Promise.all([this.xp.current(), this.games.hasBonusOn(userId, vietnamDay(new Date()))]);
    return { xp: firstWin.xp, claimed };
  }

  async complete(userId: string, roundId: string, body: unknown): Promise<RoundResult> {
    const parsed = roundCompleteSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("Invalid result");
    const input = parsed.data;
    const round = await this.games.getRound(userId, roundId);
    // Bắn chữ and duels are scored by their own services.
    if (!round || round.game === BAN_CHU_GAME || isDuelStoredGame(round.game)) throw new NotFoundException();
    if (round.game === "ghepchu") return this.ghepChu.complete(userId, round, input);
    const game = round.game;
    const now = new Date();
    const since = localDayStart(now, input.tzOffsetMinutes);
    const words = await this.games.getWordsByIds(round.wordIds);
    const wordsDone = this.countDone(round, words, input);
    const total = words.length;
    const completed = isCompleted(round.game, wordsDone, total);
    // Lật thẻ ends on a clock, so only the pairs really matched need to be plausible.
    const tooFast = input.durationMs < (round.game === "memory" ? wordsDone : total) * MIN_MS_PER_WORD;
    const { dailyCap, firstWin, games } = await this.xp.current();
    // A ván from before FEAT-032 has no level stored and counts as easy.
    const dealtLevel = wordSearchLevelSchema.safeParse((round.state as { level?: unknown } | null | undefined)?.level).data;
    const counts = completed && !tooFast;
    const eligible = counts && wordsDone > 0;
    const earned = counts ? roundXp(games[game].solo, { correct: wordsDone, eligible, level: dealtLevel }) : 0;
    const reason = !completed ? "incomplete" : tooFast ? "too_fast" : null;
    const result = await this.games.completeRound(
      userId, roundId,
      { wordsDone, moves: input.moves ?? null, durationMs: input.durationMs, xpEarned: earned, reason, completedAt: now },
      { since, bonusDay: vietnamDay(now) }, (day) => settleGameXp({ earned, eligible, dailyCap, firstWin, ...day }),
    );
    if (!result) throw new NotFoundException();
    const saved = result.round;
    if (round.game === "memory") await this.markSeen(userId, round.wordIds.slice(0, memoryWordsShown(saved.wordsDone, round.wordIds.length)));
    return {
      roundId, completed: isCompleted(round.game, saved.wordsDone, total), wordsDone: saved.wordsDone, wordsTotal: total,
      xpEarned: saved.xpEarned, xpAwarded: saved.xpAwarded, xpBonus: saved.xpBonus, dailyXpToday: Math.min(result.xpToday, dailyCap), dailyCap, capReached: result.xpToday >= dailyCap,
      ...(saved.reason === "too_fast" || saved.reason === "incomplete" ? { reason: saved.reason } : {}),
    };
  }

  private async markSeen(userId: string, wordIds: readonly string[]): Promise<void> {
    await this.games.markSeen(userId, rememberRecent([], wordIds, RECENT_LIMIT), new Date());
  }

  private memoryRound(roundId: string, words: GameWord[], seed: number, style: MemoryStyle): RoundCreated {
    const boards = buildMemoryBoards(words, createRng(seed + 1));
    return { roundId, game: "memory", style, boards, cards: boards[0] ?? [] };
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
  private countDone(round: RoundRow, words: readonly GameWord[], input: { foundWords?: string[] | undefined; pairs?: number | undefined; moves?: number | undefined }): number {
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
    return 0;
  }
}
