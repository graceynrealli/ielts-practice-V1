import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { vocabNewWordSchema } from "@ielts/shared";
import { afterAll, describe, expect, it } from "vitest";

// Runs only when DATABASE_URL points at a migrated Postgres (see docs/setup-local.md).
describe.skipIf(!process.env["DATABASE_URL"])("vocab_items_word_check (postgres)", () => {
  const db = new PrismaClient();
  // Letters only, so the words pass for real ones and stay apart from seeded words.
  const tag = `wc${Date.now().toString(26).replace(/[0-9]/g, (d) => "qrstuvwxyz"[Number(d)] ?? "q").slice(-6)}`;
  const insert = (word: string) => db.vocabItem.create({ data: { id: randomUUID(), word, meaningVi: "Nghĩa", wordLength: word.length } });
  const allowedByApi = (word: string) => vocabNewWordSchema.safeParse({ word, meaningVi: "Nghĩa" }).success;

  afterAll(async () => {
    await db.vocabItem.deleteMany({ where: { word: { contains: tag } } });
    await db.$disconnect();
  });

  it.each([`${tag} cream`, `${tag}-in`, `${tag}'clock`, `${tag} up-to o'date`, tag.padEnd(40, "a")])("stores %j, as the shared schema allows it", async (word) => {
    expect(allowedByApi(word)).toBe(true);
    await expect(insert(word)).resolves.toMatchObject({ word });
  });

  it.each([
    tag.padEnd(41, "a"), `${tag}A`, `${tag}1`, ` ${tag}`, `${tag} `, `${tag}  two`, `${tag}--two`, `${tag}-`, `'${tag}`, `${tag}\ttwo`, `${tag}\n`, `${tag}é`, `${tag}_two`,
  ])("refuses %j", async (word) => {
    // The API trims before it checks, so padded text never reaches the database through it.
    if (word.trim() === word) expect(allowedByApi(word)).toBe(false);
    await expect(insert(word)).rejects.toThrow("vocab_items_word_check");
  });
});
