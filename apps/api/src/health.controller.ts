import { Controller, Get, Inject, ServiceUnavailableException } from "@nestjs/common";
import type { Health } from "@ielts/shared";
import { STORE, type Store } from "./store/store";

@Controller("health")
export class HealthController {
  constructor(@Inject(STORE) private readonly store: Store) {}

  @Get()
  check(): Health {
    return { status: "ok" };
  }

  /** Runs one query so a scheduled ping keeps the free database awake. Same body as /health; 503 when the database is unreachable. */
  @Get("db")
  async checkDb(): Promise<Health> {
    try {
      await this.store.ping();
    } catch {
      throw new ServiceUnavailableException();
    }
    return { status: "ok" };
  }
}
