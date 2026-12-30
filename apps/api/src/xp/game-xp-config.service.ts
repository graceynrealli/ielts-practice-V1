import { BadRequestException, ConflictException, Inject, Injectable, Logger } from "@nestjs/common";
import { isDeepStrictEqual } from "node:util";
import { DEFAULT_GAME_XP_CONFIG, gameXpConfigSchema, gameXpConfigUpdateSchema, type GameXpConfig, type GameXpConfigAdmin } from "@ielts/shared";
import { CMS_STORE, type CmsStore, type GameXpConfigRow } from "../cms/cms-store";

/** How long a ván may be paid with a config another process already replaced. */
const CACHE_MS = 30_000;

/** Reading and changing the XP of the games (FEAT-032). The guard checks `xp.manage` on the admin routes. */
@Injectable()
export class GameXpConfigService {
  private readonly logger = new Logger(GameXpConfigService.name);
  private cache: { config: GameXpConfig; at: number } | null = null;
  /** Bumped by every save, so a read that started before it is not cached. */
  private version = 0;

  constructor(@Inject(CMS_STORE) private readonly store: CmsStore) {}

  /** The config a ván ending now is paid by. */
  async current(): Promise<GameXpConfig> {
    if (this.cache && Date.now() - this.cache.at < CACHE_MS) return this.cache.config;
    const { version } = this;
    const config = this.configOf(await this.store.getGameXpConfig());
    if (version === this.version) this.cache = { config, at: Date.now() };
    return config;
  }

  async get(): Promise<GameXpConfigAdmin> {
    return this.toDto(await this.store.getGameXpConfig());
  }

  /** Same answers as PUT /admin/xp-config: 400 per field, 409 when stale, nothing written when nothing changes. */
  async update(body: unknown, actorId: string): Promise<GameXpConfigAdmin> {
    const parsed = gameXpConfigUpdateSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        errors: parsed.error.issues.flatMap((issue) =>
          (issue.code === "unrecognized_keys" ? issue.keys.map((key) => [...issue.path, key]) : [issue.path]).map((path) => ({
            path: path.join(".") || "body",
            message: issue.message,
          })),
        ),
      });
    }
    const { rowVersion, config } = parsed.data;
    const row = await this.store.getGameXpConfig();
    const old = this.configOf(row);
    if (isDeepStrictEqual(old, config)) return this.toDto(row);
    if ((row?.rowVersion ?? 0) !== rowVersion) throw new ConflictException(this.toDto(row));
    const saved = await this.store.updateGameXpConfig(rowVersion, config, actorId, {
      actorId, action: "game_xp.config.update", entity: "game_xp_config", entityId: "1", detail: { old, new: config },
    });
    this.version += 1;
    this.cache = null;
    if (!saved) {
      // Someone saved between our read and our write.
      const latest = await this.store.getGameXpConfig();
      if (isDeepStrictEqual(this.configOf(latest), config)) return this.toDto(latest);
      throw new ConflictException(this.toDto(latest));
    }
    return this.toDto(saved);
  }

  /** A stored value this version cannot read must not stop anyone from playing. */
  private configOf(row: GameXpConfigRow | null): GameXpConfig {
    if (!row) return DEFAULT_GAME_XP_CONFIG;
    const parsed = gameXpConfigSchema.safeParse(row.config);
    if (parsed.success) return parsed.data;
    this.logger.error("game_xp_config is not valid, using the defaults");
    return DEFAULT_GAME_XP_CONFIG;
  }

  private toDto(row: GameXpConfigRow | null): GameXpConfigAdmin {
    return {
      config: this.configOf(row),
      rowVersion: row?.rowVersion ?? 0,
      updatedBy: row?.updatedBy ?? null,
      updatedAt: row?.updatedAt.toISOString() ?? null,
    };
  }
}
