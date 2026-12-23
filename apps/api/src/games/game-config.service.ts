import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import { DEFAULT_MEMORY_STYLE, memoryGameConfigSchema, memoryStyleSchema, type MemoryGameConfigAdmin, type MemoryStyle } from "@ielts/shared";
import { CMS_STORE, type CmsStore } from "../cms/cms-store";

const MEMORY = "memory";

/** Admin settings of the games. Today: which board style Lật thẻ uses. */
@Injectable()
export class GameConfigService {
  constructor(@Inject(CMS_STORE) private readonly store: CmsStore) {}

  async memoryStyle(): Promise<MemoryStyle> {
    const parsed = memoryStyleSchema.safeParse((await this.store.getGameConfig(MEMORY))?.style);
    return parsed.success ? parsed.data : DEFAULT_MEMORY_STYLE;
  }

  async memoryConfig(): Promise<MemoryGameConfigAdmin> {
    const row = await this.store.getGameConfig(MEMORY);
    return { style: await this.memoryStyle(), updatedBy: row?.updatedBy ?? null, updatedAt: row?.updatedAt.toISOString() ?? null };
  }

  /** Last write wins: it is one choice from a list. Saving the current value changes nothing. */
  async saveMemoryConfig(body: unknown, actorId: string): Promise<MemoryGameConfigAdmin> {
    const parsed = memoryGameConfigSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException({ errors: parsed.error.issues.map((i) => ({ path: i.path.join(".") || "body", message: i.message })) });
    const { style } = parsed.data;
    const current = await this.memoryStyle();
    if (current !== style) {
      await this.store.saveGameConfig(MEMORY, style, actorId, {
        actorId, action: "game.config.update", entity: "game_config", entityId: MEMORY, detail: { old: { style: current }, new: { style } },
      });
    }
    return this.memoryConfig();
  }
}
