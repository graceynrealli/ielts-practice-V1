import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS, SOUND_EVENTS, answerSound, comboEvent, correctRunLength, finishSound, motionEnabled, parseSettings, soundFileName, soundGain,
} from "./sound";

describe("parseSettings (AC7)", () => {
  it("uses the defaults for missing or corrupt input", () => {
    for (const raw of [undefined, null, "x", 3, [], {}]) expect(parseSettings(raw)).toEqual(DEFAULT_SETTINGS);
  });
  it("keeps valid fields and repairs bad ones one by one", () => {
    expect(parseSettings({ soundEnabled: false, volume: 30, motion: "off" })).toEqual({ soundEnabled: false, volume: 30, motion: "off" });
    expect(parseSettings({ soundEnabled: "yes", volume: 500, motion: "fast" })).toEqual({ soundEnabled: true, volume: 100, motion: "system" });
    expect(parseSettings({ volume: -5 }).volume).toBe(0);
    expect(parseSettings({ volume: 33.6 }).volume).toBe(34);
    expect(parseSettings({ volume: Number.NaN }).volume).toBe(DEFAULT_SETTINGS.volume);
  });
});

describe("soundGain and motionEnabled", () => {
  it("is 0 when sound is off, else the volume as a fraction", () => {
    expect(soundGain({ ...DEFAULT_SETTINGS, soundEnabled: false })).toBe(0);
    expect(soundGain({ ...DEFAULT_SETTINGS, volume: 50 })).toBe(0.5);
  });
  it("follows the device only when the preference is system", () => {
    expect(motionEnabled({ ...DEFAULT_SETTINGS, motion: "system" }, true)).toBe(false);
    expect(motionEnabled({ ...DEFAULT_SETTINGS, motion: "system" }, false)).toBe(true);
    expect(motionEnabled({ ...DEFAULT_SETTINGS, motion: "on" }, true)).toBe(true);
    expect(motionEnabled({ ...DEFAULT_SETTINGS, motion: "off" }, false)).toBe(false);
  });
});

describe("combo", () => {
  it("fires at 5, 10, 15, 20 only", () => {
    expect([1, 4, 5, 6, 9, 10, 15, 20].map(comboEvent)).toEqual([null, null, "combo5", null, null, "combo10", "combo5", "combo10"]);
  });
  it("counts the correct run at the end and skips ungraded items", () => {
    expect(correctRunLength([])).toBe(0);
    expect(correctRunLength([{ correct: false }, { correct: true }, { correct: true }])).toBe(2);
    expect(correctRunLength([{ correct: true }, { correct: null }, { correct: true }])).toBe(2);
    expect(correctRunLength([{ correct: true }, { correct: false }])).toBe(0);
  });
});

describe("answerSound and finishSound (AC5)", () => {
  it("picks the sound for a checked answer", () => {
    expect(answerSound({ correct: false, timedOut: true, correctInARow: 0 })).toBe("timeout");
    expect(answerSound({ correct: false, timedOut: false, correctInARow: 0 })).toBe("wrong");
    expect(answerSound({ correct: true, timedOut: false, correctInARow: 2 })).toBe("correct");
    expect(answerSound({ correct: true, timedOut: false, correctInARow: 5 })).toBe("combo5");
    expect(answerSound({ correct: true, timedOut: false, correctInARow: 10 })).toBe("combo10");
    expect(answerSound({ correct: null, timedOut: false, correctInARow: 0 })).toBeNull();
  });
  it("picks the sound for the end of a run", () => {
    expect(finishSound({ passed: true, mode: "full", firstTry: true })).toBe("perfect");
    expect(finishSound({ passed: true, mode: "full", firstTry: false })).toBe("levelPass");
    expect(finishSound({ passed: true, mode: "retry", firstTry: true })).toBe("levelPass");
    expect(finishSound({ passed: false, mode: "full", firstTry: true })).toBe("levelFail");
  });
});

describe("files", () => {
  it("has one fixed file name per event", () => {
    expect(SOUND_EVENTS.map(soundFileName)).toEqual(SOUND_EVENTS.map((e) => `${e}.mp3`));
    expect(new Set(SOUND_EVENTS).size).toBe(SOUND_EVENTS.length);
  });
});
