import { readFileSync, existsSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { audioIdSchema } from "../lesson";
import { audioSrc, soundAudioId, wordAudioId } from "./audio";
import { IPA_SOUNDS } from "./sounds";

const root = resolve(import.meta.dirname, "../../../..");
const WEB = resolve(root, "apps/web/public/audio/ipa");
const MOBILE = resolve(root, "apps/mobile/assets/audio/ipa");
const ids = IPA_SOUNDS.flatMap((s) => [soundAudioId(s.id), ...s.examples.map(wordAudioId)]);

describe("ipa audio files", () => {
  it("builds ids the lesson schema accepts", () => {
    expect(wordAudioId("Teacher")).toBe("ipa/teacher");
    expect(audioSrc("ipa/teacher")).toBe("/audio/ipa/teacher.mp3");
    for (const id of ids) expect(audioIdSchema.safeParse(id).success).toBe(true);
  });

  it("has a small file for every sound and every example word", () => {
    const bad = ids.map((id) => `${id.slice(4)}.mp3`).filter((f) => !existsSync(resolve(WEB, f)) || readFileSync(resolve(WEB, f)).length > 60_000);
    expect(bad).toEqual([]);
  });

  it("ships the same files to the app", () => {
    const files = readdirSync(WEB).sort();
    expect(readdirSync(MOBILE).sort()).toEqual(files);
    const differ = files.filter((f) => !readFileSync(resolve(WEB, f)).equals(readFileSync(resolve(MOBILE, f))));
    expect(differ).toEqual([]);
  });
});
