import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DIFFICULTIES, difficultySplit, difficultySummary } from "./difficulty";
import { lessonSchema } from "./lesson";

const root = join(__dirname, "../../..");
const lessonsDir = join(root, "content/lessons");
const files = readdirSync(lessonsDir).filter((f) => f.endsWith(".json")).sort();

/** Last commit on main before FEAT-014 added `difficulty` to the lesson files (T014-2). */
const BASE_COMMIT = "532a955";

const baseText = (file: string): string | null => {
  try {
    return execFileSync("git", ["show", `${BASE_COMMIT}:content/lessons/${file}`], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch {
    return null; // shallow clone or no git: the comparison cannot run
  }
};

type Raw = { version: number; exercises: Record<string, unknown>[] } & Record<string, unknown>;
const parse = (text: string): Raw => JSON.parse(text) as Raw;

describe("content/lessons difficulty (FEAT-014 AC28)", () => {
  it("has at least the 14 original lesson files", () => {
    expect(files.length).toBeGreaterThanOrEqual(14);
  });

  it.each(files)("%s parses with the lesson schema and every exercise has a difficulty", (file) => {
    const raw = parse(readFileSync(join(lessonsDir, file), "utf8"));
    const result = lessonSchema.safeParse(raw);
    expect(result.success, result.success ? "" : result.error.message).toBe(true);
    for (const e of raw.exercises) expect(DIFFICULTIES).toContain(e["difficulty"]);
  });

  it.each(files)("%s has all three difficulties when it has 3 or more levels", (file) => {
    const lesson = lessonSchema.parse(parse(readFileSync(join(lessonsDir, file), "utf8")));
    if (lesson.exercises.length < 3) return;
    expect(difficultySummary(lesson).map((s) => s.difficulty)).toEqual(["easy", "medium", "hard"]);
  });

  it.each(files)("%s follows the D1 split of its exercise order as first assigned", (file) => {
    const lesson = lessonSchema.parse(parse(readFileSync(join(lessonsDir, file), "utf8")));
    const split = difficultySplit(lesson.exercises.length);
    const counts = { easy: 0, medium: 0, hard: 0 };
    for (const e of lesson.exercises) counts[e.difficulty]++;
    // Authors may rebalance later in the CMS; until then the file counts match D1 exactly.
    expect(counts).toEqual(split);
  });
});

describe("content/lessons before/after (FEAT-014 AC30)", () => {
  it.each(files)("%s differs from the pre-change version only by exercises[].difficulty", (file) => {
    const before = baseText(file);
    if (before === null) return;
    const now = parse(readFileSync(join(lessonsDir, file), "utf8"));
    const old = parse(before);
    // Later content edits bump `version`; this check only guards the migration itself.
    if (now.version !== old.version) return;
    const withoutDifficulty = (e: Record<string, unknown>): Record<string, unknown> =>
      Object.fromEntries(Object.entries(e).filter(([key]) => key !== "difficulty"));
    const stripped: Raw = { ...now, exercises: now.exercises.map(withoutDifficulty) };
    expect(stripped).toEqual(old);
    expect(now.exercises.every((e) => "difficulty" in e)).toBe(true);
  });

  it.each(files)("%s keeps its text layout: removing the added lines restores the old file byte for byte", (file) => {
    const before = baseText(file);
    if (before === null) return;
    const now = readFileSync(join(lessonsDir, file), "utf8");
    if (parse(now).version !== parse(before).version) return;
    const restored = now
      .split("\n")
      .filter((line) => !/^ {6}"difficulty": "(easy|medium|hard)",$/.test(line))
      .join("\n");
    expect(restored).toBe(before);
  });
});
