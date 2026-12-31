import { PrismaClient } from "@prisma/client";
import type { CourseCard } from "@ielts/shared";
import { afterAll, describe, expect, it } from "vitest";
import { PrismaStore } from "../store/prisma-store";
import { PrismaCourseStore } from "./prisma-course-store";

// Runs only when DATABASE_URL points at a migrated Postgres (see docs/setup-local.md).
describe.skipIf(!process.env["DATABASE_URL"])("vocabulary course (postgres)", () => {
  const course = new PrismaCourseStore();
  const store = new PrismaStore();
  const db = new PrismaClient();
  const deckId = `zz-${Date.now().toString(36)}`;
  const id = `${deckId}-1`;
  const card = (word: string): CourseCard => ({ word, pos: "noun", ipa: "kæt", meaningVi: word, examples: [{ en: word, vi: word }] });
  const content = { title: "Bài 1", cards: ["a", "b", "c", "d"].map(card) };

  afterAll(async () => {
    await db.courseDeck.deleteMany({ where: { id: deckId } });
    await db.user.deleteMany({ where: { googleSub: deckId } });
    await db.auditLog.deleteMany({ where: { entity: "course" } });
    await Promise.all([db.$disconnect(), course.onModuleDestroy(), store.onModuleDestroy()]);
  });

  it("moves a draft to published and back to hidden", async () => {
    const deck = { id: deckId, level: "A1" as const, title: "Zz", order: 9 };
    await course.saveDrafts(deck, false, [{ id, order: 1, content }], "tester");
    expect(await course.getLesson(id)).toMatchObject({ draft: content, published: null, draftCards: 4, rowVersion: 1 });
    expect(await course.change(id, 9, "publish", "tester")).toBeNull();
    expect(await course.change(id, 1, "submit", "tester")).toMatchObject({ inReview: true, rowVersion: 2 });
    await course.saveDrafts(deck, false, [{ id, order: 1, content }], "tester");
    expect(await course.getLesson(id)).toMatchObject({ inReview: false, rowVersion: 3 });
    expect(await course.change(id, 3, "submit", "tester")).toMatchObject({ inReview: true });
    expect(await course.change(id, 4, "publish", "tester")).toMatchObject({ inReview: false, publishedCards: 4, draftCards: null, version: 1, rowVersion: 5 });
    expect(await course.getLesson(id)).toMatchObject({ draft: null, published: content });
    expect(await course.change(id, 5, "hide", "tester")).toMatchObject({ hidden: true, version: 1 });
    expect((await course.getDeck(deckId))?.lessons).toHaveLength(1);
  });

  it("awards a mode once, also when asked twice at the same time", async () => {
    const user = await store.upsertUserByGoogle(deckId, `${deckId}@example.com`, "Zz");
    const awards = await Promise.all([store.awardCourse(user.id, id, "cards"), store.awardCourse(user.id, id, "cards")]);
    expect(awards.map((a) => a.xpAwarded).sort((a, b) => a - b)).toEqual([0, 10]);
    await store.awardCourse(user.id, id, "hard");
    expect((await store.xpTotals(user.id)).totalXp).toBe(40);
    const rows = await store.listCourseProgress(user.id);
    expect(rows).toHaveLength(2);
    expect(rows.every((r) => r.passedAt instanceof Date)).toBe(true);
  });
});
