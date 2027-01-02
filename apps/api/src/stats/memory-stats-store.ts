import type { StatsData, StatsFilter, StatsStore } from "./stats-store";

/** Serves a fixed set of rows, filtered the way the database store filters. For tests. */
export class MemoryStatsStore implements StatsStore {
  constructor(public data: StatsData) {}

  async load({ since, userId }: StatsFilter): Promise<StatsData> {
    const attempts = this.data.attempts.filter((a) => (since === null || a.createdAt >= since) && (userId === null || a.userId === userId));
    return { ...this.data, attempts };
  }
}
