import { describe, expect, it } from "vitest";
import { lessonSchema } from "@ielts/shared";
import type { Lesson } from "@ielts/shared";
import { MemoryCmsStore } from "../cms/memory-cms-store";
import { updateFromFiles } from "./content-update";

const lesson = (id: string, version: number, title = id): Lesson =>
  lessonSchema.parse({
    id, slug: id, title, level: "A1", order: 1, version, tracks: ["grammar", "cefr"],
    sections: [{ type: "text", body: "x" }],
    exercises: [{ type: "fill", difficulty: "easy", title: "t", instruction: "i", items: [{ prompt: "p", answers: ["a"], explanation: "e" }] }],
  });

const publish = async (store: MemoryCmsStore, content: Lesson, authorId: string | null) => {
  await store.insertLesson({ id: content.id, slug: content.slug, level: content.level, order: content.order, tracks: content.tracks });
  const version = await store.insertVersion({ lessonId: content.id, status: "draft", content, authorId });
  await store.publishVersion(content.id, version.number, version.rowVersion, new Date());
};

describe("updateFromFiles", () => {
  it("publishes a newer file version, then counts the lesson as current (idempotent)", async () => {
    const store = new MemoryCmsStore();
    await publish(store, lesson("a1-01", 2), null);
    const first = await updateFromFiles(store, [lesson("a1-01", 3, "New")]);
    expect(first.updated).toEqual([{ id: "a1-01", from: 2, to: 3 }]);
    const versions = await store.listVersions("a1-01");
    expect(versions.map((v) => [v.number, v.status, v.authorId])).toEqual([[1, "superseded", null], [2, "published", null]]);
    expect(lessonSchema.parse(versions[1]?.content).title).toBe("New");
    const again = await updateFromFiles(store, [lesson("a1-01", 3, "New")]);
    expect(again).toEqual({ updated: [], current: ["a1-01"], edited: [], skipped: [] });
    expect(await store.listVersions("a1-01")).toHaveLength(2);
  });

  it("does not downgrade when the database is newer or equal", async () => {
    const store = new MemoryCmsStore();
    await publish(store, lesson("a1-01", 5), null);
    expect((await updateFromFiles(store, [lesson("a1-01", 3)])).current).toEqual(["a1-01"]);
  });

  it("leaves a version a person published in /admin alone unless force is set", async () => {
    const store = new MemoryCmsStore();
    await publish(store, lesson("a1-01", 2, "Edited by hand"), "an-admin");
    const skipped = await updateFromFiles(store, [lesson("a1-01", 3)]);
    expect(skipped.edited).toEqual(["a1-01"]);
    expect(await store.listVersions("a1-01")).toHaveLength(1);
    const forced = await updateFromFiles(store, [lesson("a1-01", 3)], { force: true });
    expect(forced.updated).toEqual([{ id: "a1-01", from: 2, to: 3 }]);
    expect(await store.listVersions("a1-01")).toHaveLength(2);
  });

  it("dry run reports without writing; missing and archived lessons are skipped", async () => {
    const store = new MemoryCmsStore();
    await publish(store, lesson("a1-01", 2), null);
    await publish(store, lesson("a1-02", 2), null);
    await store.setArchived("a1-02", true);
    const result = await updateFromFiles(store, [lesson("a1-01", 3), lesson("a1-02", 3), lesson("a1-03", 3)], { dryRun: true });
    expect(result.updated).toEqual([{ id: "a1-01", from: 2, to: 3 }]);
    expect(result.skipped).toEqual(["a1-02", "a1-03"]);
    expect(await store.listVersions("a1-01")).toHaveLength(1);
  });
});
