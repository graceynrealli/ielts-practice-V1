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
