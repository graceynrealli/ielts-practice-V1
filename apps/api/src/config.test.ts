import { describe, expect, it } from "vitest";
import { loadConfig } from "./config";

const base = { JWT_SECRET: "x".repeat(32) };

describe("loadConfig", () => {
  it("requires GOOGLE_CLIENT_ID when mock auth is off", () => {
    expect(() => loadConfig(base)).toThrow(/GOOGLE_CLIENT_ID/);
  });

  it("splits several client ids", () => {
    expect(loadConfig({ ...base, GOOGLE_CLIENT_ID: "a, b" }).googleClientIds).toEqual(["a", "b"]);
  });

  it("allows mock auth without a Google client id outside production", () => {
    const config = loadConfig({ ...base, AUTH_MOCK: "true", NODE_ENV: "development" });
    expect(config.mockAuth).toBe(true);
  });

  it.each(["production", "Production", "staging", undefined])("refuses mock auth when NODE_ENV is %s", (nodeEnv) => {
    expect(() => loadConfig({ ...base, AUTH_MOCK: "true", NODE_ENV: nodeEnv })).toThrow(/development or test/);
  });

  it("keeps mock auth off unless exactly 'true'", () => {
    expect(loadConfig({ ...base, GOOGLE_CLIENT_ID: "a", AUTH_MOCK: "1" }).mockAuth).toBe(false);
  });
});

describe("loadConfig admin login", () => {
  const env = { ...base, GOOGLE_CLIENT_ID: "a" };
  const hash = `scrypt$32768$8$1$${"A".repeat(22)}$${"B".repeat(86)}`;

  it("has no admin login unless both variables are set", () => {
    expect(loadConfig(env).adminLogin).toBeNull();
  });

  it("reads and lower-cases the username", () => {
    expect(loadConfig({ ...env, ADMIN_USERNAME: " Admin ", ADMIN_PASSWORD_HASH: hash }).adminLogin).toEqual({ username: "admin", passwordHash: hash });
  });

  it("refuses a half-set pair", () => {
    expect(() => loadConfig({ ...env, ADMIN_USERNAME: "admin" })).toThrow(/together/);
    expect(() => loadConfig({ ...env, ADMIN_PASSWORD_HASH: hash })).toThrow(/together/);
  });

  it("refuses a plain password where a hash belongs", () => {
    expect(() => loadConfig({ ...env, ADMIN_USERNAME: "admin", ADMIN_PASSWORD_HASH: "plain-text-password" })).toThrow(/not a hash/);
  });
});

describe("loadConfig duel switches", () => {
  const env = { ...base, GOOGLE_CLIENT_ID: "a" };

  it("keeps the new games off unless exactly 'true'", () => {
    expect(loadConfig(env)).toMatchObject({ duelMemoryEnabled: false, duelWordsearchEnabled: false });
    expect(loadConfig({ ...env, DUEL_MEMORY_ENABLED: "1", DUEL_WORDSEARCH_ENABLED: "true" })).toMatchObject({ duelMemoryEnabled: false, duelWordsearchEnabled: true });
  });
});
