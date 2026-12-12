import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { lessonSchema } from "@ielts/shared";
import { PrismaCmsStore } from "../cms/prisma-cms-store";
import { loadConfig } from "../config";
import { LessonsService } from "../lessons/lessons.service";

const USAGE = "Usage: node dist/cli/content.js <seed | export <dir>>";

/** `seed` imports content/lessons into the database (lessons that already exist are skipped); `export` writes every published lesson as JSON. */
const run = async (): Promise<void> => {
  const [command, dir] = process.argv.slice(2);
  const store = new PrismaCmsStore();
  try {
    if (command === "seed") {
      const added = await new LessonsService(loadConfig(), store).seed(store);
      console.log(`Seeded ${added} lesson(s).`);
    } else if (command === "export" && dir) {
      mkdirSync(dir, { recursive: true });
      const published = (await store.listPublished()).map((content) => lessonSchema.parse(content));
      for (const lesson of published) {
        writeFileSync(join(dir, `${lesson.id}.json`), `${JSON.stringify(lesson, null, 2)}\n`);
      }
      console.log(`Exported ${published.length} lesson(s) to ${dir}.`);
    } else {
      console.error(USAGE);
      process.exitCode = 1;
    }
  } finally {
    await store.onModuleDestroy();
  }
};

void run();
