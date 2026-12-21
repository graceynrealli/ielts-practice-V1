import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";
import { vocabSeedFileSchema } from "@ielts/shared";

const USAGE = "Usage: node dist/cli/vocab.js seed [--publish]";

const resolveVocabDir = (): string => process.env.VOCAB_DIR ?? join(process.cwd(), "../../content/vocab");

/**
 * `seed` imports content/vocab/*.json as `draft` words (existing words are skipped, edits are never overwritten).
 * `--publish` marks the new rows `published` (meanings are self-written; review them in /admin first when in doubt).
 */
const run = async (): Promise<void> => {
  if (process.argv[2] !== "seed") {
    console.error(USAGE);
    process.exitCode = 1;
    return;
  }
  const status = process.argv.includes("--publish") ? "published" : "draft";
  const dir = resolveVocabDir();
  const rows = readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .flatMap((name) => {
      const file = vocabSeedFileSchema.parse(JSON.parse(readFileSync(join(dir, name), "utf8")));
      return file.words.map((entry) => ({
        word: entry.word,
        pos: entry.pos,
        meaningVi: entry.meaningVi,
        level: file.level,
        topicKey: entry.topic,
        exampleEn: entry.exampleEn,
        wordLength: entry.word.length,
        status,
      }));
    });
  const prisma = new PrismaClient();
  try {
    const { count } = await prisma.vocabItem.createMany({ data: rows, skipDuplicates: true });
    console.log(`Seeded ${count} of ${rows.length} word(s) as ${status}.`);
  } finally {
    await prisma.$disconnect();
  }
};

void run();
