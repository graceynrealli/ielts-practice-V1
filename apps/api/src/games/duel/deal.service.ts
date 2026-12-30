import { Inject, Injectable } from "@nestjs/common";
import type { DuelGame, GhepChuPuzzle, RoomSettings } from "@ielts/shared";
import { randomInt } from "node:crypto";
import { LessonsService } from "../../lessons/lessons.service";
import { STORE, type Store } from "../../store/store";
import { GameConfigService } from "../game-config.service";
import { GAMES_STORE, type GamesStore } from "../games-store";
import { learnerLevelOf } from "../learner-level";
import { DUEL_DEALERS } from "./deals";

/** Words of each player skipped by the next match, as in the single-player game. */
const RECENT_LIMIT = 80;

/** Gathers what a match is dealt from and hands it to the dealer of the game. */
@Injectable()
export class DealService {
  constructor(
    @Inject(GAMES_STORE) private readonly games: GamesStore,
    @Inject(STORE) private readonly store: Store,
    private readonly lessons: LessonsService,
    private readonly config: GameConfigService,
  ) {}

  async canDeal(game: DuelGame, topic: string | null): Promise<boolean> {
    return DUEL_DEALERS[game].canDeal(await this.wordsOf(topic));
  }

  deal(settings: RoomSettings, userIds: readonly string[]): Promise<GhepChuPuzzle[]>;
  deal(settings: RoomSettings, userIds: readonly string[], game: DuelGame): Promise<unknown>;
  async deal(settings: RoomSettings, userIds: readonly string[], game: DuelGame = "ghepchu"): Promise<unknown> {
    const [pool, levels, recent] = await Promise.all([
      this.wordsOf(settings.topic),
      Promise.all(userIds.map((id) => learnerLevelOf(id, this.store, this.lessons))),
      Promise.all(userIds.map((id) => this.games.recentWordIds(id, RECENT_LIMIT))),
    ]);
    return DUEL_DEALERS[game].deal({
      settings,
      pool,
      levels,
      recentIds: recent.flat(),
      memoryStyle: () => this.config.memoryStyle(),
      seed: randomInt(0x7fffffff),
    });
  }

  private async wordsOf(topic: string | null) {
    const pool = await this.games.listPublishedWords();
    return topic ? pool.filter((w) => w.topic === topic) : pool;
  }
}
