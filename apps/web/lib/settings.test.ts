import { DEFAULT_SETTINGS } from "@ielts/shared";
import { describe, expect, it } from "vitest";
import { readSettings, SETTINGS_KEY, writeSettings } from "./settings";

const store = (initial?: string) => {
  const data = new Map<string, string>();
  if (initial !== undefined) data.set(SETTINGS_KEY, initial);
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
};

describe("settings storage (AC6, AC7)", () => {
  it("defaults when nothing is stored", () => {
    expect(readSettings(store())).toEqual(DEFAULT_SETTINGS);
  });
  it("defaults on corrupt JSON instead of throwing", () => {
    expect(readSettings(store("{not json"))).toEqual(DEFAULT_SETTINGS);
  });
  it("round-trips a saved value", () => {
    const s = store();
    writeSettings(s, { soundEnabled: false, volume: 40, motion: "off" });
    expect(readSettings(s)).toEqual({ soundEnabled: false, volume: 40, motion: "off" });
  });
  it("survives a storage that throws", () => {
    expect(readSettings({ getItem: () => { throw new Error("blocked"); } })).toEqual(DEFAULT_SETTINGS);
    expect(() => writeSettings({ setItem: () => { throw new Error("full"); } }, DEFAULT_SETTINGS)).not.toThrow();
  });
});
