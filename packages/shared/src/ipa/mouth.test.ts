import { describe, expect, it } from "vitest";
import { mouthShapes } from "./mouth";
import { IPA_SOUNDS } from "./sounds";

describe("mouthShapes", () => {
  it("draws every frame of every sound with valid path data and stable ids", () => {
    const ids = mouthShapes(IPA_SOUNDS[0]!.frames[0]!.pose).map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const sound of IPA_SOUNDS) {
      for (const { pose } of sound.frames) {
        const shapes = mouthShapes(pose);
        expect(shapes.map((s) => s.id)).toEqual(ids);
        for (const s of shapes) expect(s.d).not.toContain("NaN");
      }
    }
  });
});
