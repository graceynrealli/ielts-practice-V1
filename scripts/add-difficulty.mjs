// One-off (FEAT-014 T014-2): add `difficulty` to every exercise of content/lessons/*.json by rule D1.
// Text insertion, not re-serialising, so formatting and every other byte stay identical.
// Run: node scripts/add-difficulty.mjs   (Node >= 22.18, runs the .ts source directly)
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { console } from "node:console";
import { fileURLToPath, URL } from "node:url";
import { assignDifficultyByRule } from "../packages/shared/src/difficulty.ts";

const dir = join(fileURLToPath(new URL(".", import.meta.url)), "../content/lessons");

for (const name of readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
  const path = join(dir, name);
  const text = readFileSync(path, "utf8");
  const lesson = JSON.parse(text);
  if (lesson.exercises.some((e) => "difficulty" in e)) {
    console.log(`skip ${name} (already has difficulty)`);
    continue;
  }
  const assigned = assignDifficultyByRule(lesson.exercises);
  const lines = text.split("\n");
  const start = lines.findIndex((l) => l === '  "exercises": [');
  if (start < 0) throw new Error(`${name}: no exercises array`);
  const out = lines.slice(0, start + 1);
  let next = 0;
  for (const line of lines.slice(start + 1)) {
    out.push(line);
    // An exercise's own keys sit at 6 spaces; its items' keys are deeper.
    const m = /^ {6}"type": "[a-z]+",$/.exec(line);
    if (m) {
      const exercise = assigned[next++];
      if (!exercise) throw new Error(`${name}: more type lines than exercises`);
      out.push(`      "difficulty": "${exercise.difficulty}",`);
    }
  }
  if (next !== assigned.length) throw new Error(`${name}: inserted ${next}, expected ${assigned.length}`);
  writeFileSync(path, out.join("\n"));
  const counts = { easy: 0, medium: 0, hard: 0 };
  for (const e of assigned) counts[e.difficulty]++;
  console.log(`${name}: ${JSON.stringify(counts)}`);
}
