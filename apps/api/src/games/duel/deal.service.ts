import { ConflictException, Inject, Injectable } from "@nestjs/common";
import { GHEPCHU_RULES, VOCAB_LEVELS, buildGhepChu, createRng, pickWords, type DuelSettings, type GhepChuPuzzle } from "@ielts/shared";
import { randomInt } from "node:crypto";
import { LessonsService } from "../../lessons/lessons.service";
import { STORE, type Store } from "../../store/store";
import { GAMES_STORE, type GamesStore } from "../games-store";
import { learnerLevelOf } from "../learner-level";

/** Words of each player skipped by the next match, as in the single-player game. */
const RECENT_LIMIT = 80;

/** Picks the words of a match: the same for both, at the level of the one who is further behind. */
@Injectable()
export class DealService {
  constructor(
    @Inject(GAMES_STORE) private readonly games: GamesStore,
    @Inject(STORE) private readonly store: Store,
    private readonly lessons: LessonsService,
  ) {}

  async deal({ topic, size }: DuelSettings, userIds: readonly string[]): Promise<GhepChuPuzzle[]> {
    const [pool, levels, recent] = await Promise.all([
      this.games.listPublishedWords(),
      Promise.all(userIds.map((id) => learnerLevelOf(id, this.store, this.lessons))),
      Promise.all(userIds.map((id) => this.games.recentWordIds(id, RECENT_LIMIT))),
    ]);
    const seed = randomInt(0x7fffffff);
    const words = pickWords({
      pool: topic ? pool.filter((w) => w.topic === topic) : pool,
      recentIds: recent.flat(),
      learnerLevel: VOCAB_LEVELS[Math.min(...levels.map((level) => VOCAB_LEVELS.indexOf(level)))] ?? "A1",
      count: size,
      rng: createRng(seed),
      minLength: GHEPCHU_RULES.minLength,
      maxLength: GHEPCHU_RULES.maxLength,
    });
    if (words.length < GHEPCHU_RULES.minWords) throw new ConflictException("Not enough words for this game yet");
    const rng = createRng(seed + 1);
    return words.map((word) => buildGhepChu(word, rng));
  }
}
