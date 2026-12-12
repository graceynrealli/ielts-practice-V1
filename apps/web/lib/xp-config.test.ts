import { DEFAULT_XP_CONFIG } from "@ielts/shared";
import { describe, expect, it } from "vitest";
import { createMemoryStorage } from "./memory-storage";
import { XP_CONFIG_KEY, cacheXpConfig, currentXpConfig, loadXpConfig, readCachedXpConfig } from "./xp-config";

const json = (status: number, body: unknown) => async () => new Response(JSON.stringify(body), { status });

describe("loadXpConfig", () => {
  it("returns and caches the server config", async () => {
    const s = createMemoryStorage();
    expect(await loadXpConfig(s, json(200, { easy: 15, medium: 25, hard: 35 }))).toEqual({ easy: 15, medium: 25, hard: 35 });
    expect(readCachedXpConfig(s)).toEqual({ easy: 15, medium: 25, hard: 35 });
  });

  it("404 falls back to the default when nothing is cached", async () => {
    expect(await loadXpConfig(createMemoryStorage(), json(404, {}))).toEqual(DEFAULT_XP_CONFIG);
  });

  it("network error and bad body fall back to the cached config", async () => {
    const s = createMemoryStorage();
    cacheXpConfig(s, { easy: 1, medium: 2, hard: 3 });
    expect(await loadXpConfig(s, async () => { throw new Error("offline"); })).toEqual({ easy: 1, medium: 2, hard: 3 });
    expect(await loadXpConfig(s, json(200, { easy: -1 }))).toEqual({ easy: 1, medium: 2, hard: 3 });
  });

  it("ignores a damaged cache", () => {
    const s = createMemoryStorage();
    s.setItem(XP_CONFIG_KEY, "{oops");
    expect(readCachedXpConfig(s)).toBeNull();
    expect(currentXpConfig(s)).toEqual(DEFAULT_XP_CONFIG);
  });
});
