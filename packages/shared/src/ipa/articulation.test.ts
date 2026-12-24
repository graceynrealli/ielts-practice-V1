import { IPA_PATTERN } from "../lesson";
import { describe, expect, it } from "vitest";
import { poseAt, tonguePath, type Frame } from "./articulation";
import { LEAD_MS, SPEEDS, TAIL_MS, progressAt, totalMs } from "./playback";
import { IPA_SOUNDS } from "./sounds";

const byId = (id: string) => IPA_SOUNDS.find((s) => s.id === id)!;

describe("poseAt", () => {
  const frames: Frame[] = [
    { at: 0, pose: { ...byId("i-long").frames[0]!.pose, jaw: 0 } },
    { at: 1, pose: { ...byId("i-long").frames[0]!.pose, jaw: 1 } },
  ];

  it("returns the end poses at and beyond the ends", () => {
    expect(poseAt(frames, -1).jaw).toBe(0);
    expect(poseAt(frames, 2).jaw).toBe(1);
  });

  it("eases between two poses", () => {
    expect(poseAt(frames, 0.5).jaw).toBeCloseTo(0.5);
    expect(poseAt(frames, 0.1).jaw).toBeLessThan(0.1);
  });
});

const symbolsOf = (group: string) => IPA_SOUNDS.filter((s) => s.group === group).map((s) => s.symbol).join(" ");

describe("the 41 sounds", () => {
  it("has the American set in three groups", () => {
    expect(symbolsOf("vowel")).toBe("iː ɪ ɛ æ ɑː ɔː ʊ uː ʌ ə ɝ ɚ");
    expect(symbolsOf("diphthong")).toBe("eɪ aɪ ɔɪ aʊ oʊ");
    expect(symbolsOf("consonant")).toBe("p b t d k ɡ tʃ dʒ f v θ ð s z ʃ ʒ h m n ŋ l r w j");
    expect(new Set(IPA_SOUNDS.map((s) => s.id)).size).toBe(41);
  });

  it("has complete text and well-formed frames", () => {
    for (const s of IPA_SOUNDS) {
      expect(s.symbol).toMatch(IPA_PATTERN);
      expect(s.steps.length).toBeGreaterThanOrEqual(2);
      expect(s.tip).not.toBe("");
      expect(s.examples).toHaveLength(3);
      const times = s.frames.map((f) => f.at);
      expect(times[0]).toBe(0);
      expect(times.at(-1)).toBe(1);
      expect([...times].sort((a, b) => a - b)).toEqual(times);
      for (const f of s.frames) {
        expect(f.pose.tongue).toHaveLength(6);
        for (const [, y] of f.pose.tongue) expect(y).toBeGreaterThanOrEqual(98); // never through the palate
      }
    }
  });

  it("vibrates the vocal folds only for voiced sounds", () => {
    const silent = IPA_SOUNDS.filter((s) => s.frames.every((f) => !f.pose.voiced)).map((s) => s.symbol);
    expect(silent.join(" ")).toBe("p t k tʃ f θ s ʃ h");
  });

  it("lowers the velum only for nasals", () => {
    const nasal = IPA_SOUNDS.filter((s) => s.frames.some((f) => f.pose.velum > 0)).map((s) => s.symbol);
    expect(nasal.join(" ")).toBe("m n ŋ");
  });

  it("closes the lips for p b m and tucks the lower lip for f v", () => {
    for (const id of ["p", "b", "m"]) expect(byId(id).frames.some((f) => f.at > 0 && f.pose.lipGap === 0)).toBe(true);
    for (const id of ["f", "v"]) expect(poseAt(byId(id).frames, 0.5).lipTuck).toBe(1);
  });

  it("closes the lips for /p/ and then releases air", () => {
    const { frames } = byId("p");
    expect(poseAt(frames, 0.35)).toMatchObject({ lipGap: 0, air: 0, voiced: false });
    expect(poseAt(frames, 0.65).air).toBeGreaterThan(0.5);
  });

  it("raises the tongue while gliding through /aɪ/", () => {
    const { frames } = byId("ai");
    expect(poseAt(frames, 0.75).tongue[2]![1]).toBeLessThan(poseAt(frames, 0.25).tongue[2]![1]);
  });
});

describe("drawing and timing", () => {
  it("draws a closed tongue outline", () => {
    const d = tonguePath(byId("th").frames[1]!.pose.tongue);
    expect(d.startsWith("M")).toBe(true);
    expect(d.endsWith("Z")).toBe(true);
    expect(d).not.toContain("NaN");
  });

  it("maps time to progress so the held position lasts as long as the audio", () => {
    expect(SPEEDS).toEqual([0.5, 0.75, 1, 1.5, 2]);
    const span = [0.25, 0.85] as const;
    expect(progressAt(0, span, 1000)).toBe(0);
    expect(progressAt(LEAD_MS, span, 1000)).toBeCloseTo(0.25);
    expect(progressAt(LEAD_MS + 500, span, 1000)).toBeCloseTo(0.55);
    expect(progressAt(LEAD_MS + 1000, span, 1000)).toBeCloseTo(0.85);
    expect(progressAt(totalMs(1000) + 50, span, 1000)).toBe(1);
    expect(totalMs(1000)).toBe(LEAD_MS + 1000 + TAIL_MS);
  });

  it("gives every sound a window inside the animation", () => {
    for (const { span: [from, to] } of IPA_SOUNDS) {
      expect(from).toBeGreaterThan(0);
      expect(to).toBeGreaterThan(from);
      expect(to).toBeLessThan(1);
    }
  });
});
