import { PrismaCmsStore } from "../cms/prisma-cms-store";
import { loadConfig } from "../config";
import { exportPublished, migrateDifficulty } from "../lessons/content-tools";
import { LessonsService } from "../lessons/lessons.service";

const USAGE = "Usage: node dist/cli/content.js <seed | migrate-difficulty | export <dir>>";

/**
 * `seed` imports content/lessons into the database (lessons that already exist are skipped, edits are never overwritten);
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
