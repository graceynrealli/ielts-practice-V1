import { PrismaCmsStore } from "../cms/prisma-cms-store";
import { loadConfig, resolveLessonsDir } from "../config";
import { updateFromFiles } from "../lessons/content-update";
import { exportPublished, migrateDifficulty } from "../lessons/content-tools";
import { LessonsService, readLessonFiles } from "../lessons/lessons.service";

const USAGE = "Usage: node dist/cli/content.js <seed | update [--dry-run] [--force] | migrate-difficulty | export <dir>>";

/**
 * `seed` imports content/lessons into the database (lessons that already exist are skipped, edits are never overwritten);
 * `update` publishes the file content as a new version for lessons whose file `version` is higher than the database's
 * (lessons saved by a person in /admin are skipped unless `--force`; `--dry-run` only reports);
 * `migrate-difficulty` publishes a new version with `difficulty` for published lessons that lack it (run it before the web release);
 * `export` writes every published lesson as JSON.
 */
const run = async (): Promise<void> => {
  const [command, dir] = process.argv.slice(2);
  const store = new PrismaCmsStore();
  try {
    if (command === "seed") {
      const added = await new LessonsService(loadConfig(), store).seed(store);
      console.log(`Seeded ${added} lesson(s).`);
    } else if (command === "update") {
      const flags = process.argv.slice(3);
      const dryRun = flags.includes("--dry-run");
      const result = await updateFromFiles(store, readLessonFiles(resolveLessonsDir()), { dryRun, force: flags.includes("--force") });
      const verb = dryRun ? "Would update" : "Updated";
      console.log(`${verb} ${result.updated.length} lesson(s)${result.updated.length > 0 ? `: ${result.updated.map((u) => `${u.id} (v${u.from} -> v${u.to})`).join(", ")}` : ""}.`);
      if (result.edited.length > 0) console.log(`Skipped ${result.edited.length} lesson(s) edited in /admin (use --force to replace): ${result.edited.join(", ")}`);
    } else if (command === "migrate-difficulty") {
      const { migrated, invalid } = await migrateDifficulty(store);
      console.log(`Added difficulty to ${migrated.length} lesson(s)${migrated.length > 0 ? `: ${migrated.join(", ")}` : ""}.`);
      if (invalid.length > 0) {
        console.error(`Skipped ${invalid.length} lesson(s) that still do not match the schema: ${invalid.join(", ")}`);
        process.exitCode = 1;
      }
    } else if (command === "export" && dir) {
      const ids = await exportPublished(store, dir);
      console.log(`Exported ${ids.length} lesson(s) to ${dir}.`);
    } else {
      console.error(USAGE);
      process.exitCode = 1;
    }
  } finally {
    await store.onModuleDestroy();
  }
};

void run();
