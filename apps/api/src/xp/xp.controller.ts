import { Controller, Get, Header, Inject } from "@nestjs/common";
import type { XpValues } from "@ielts/shared";
import { STORE, type Store } from "../store/store";

/** Public: the level picker shows "tối đa +X XP" and guests compute their XP with these values (AC45). Not sensitive. */
@Controller("xp-config")
export class XpController {
  constructor(@Inject(STORE) private readonly store: Store) {}

  @Get()
  @Header("Cache-Control", "public, max-age=30")
  async get(): Promise<XpValues> {
    const { easy, medium, hard } = await this.store.getXpConfig();
    return { easy, medium, hard };
  }
}
