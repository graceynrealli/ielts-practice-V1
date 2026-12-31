import { afterAll, describe, expect, it } from "vitest";
import { PrismaCmsStore } from "../cms/prisma-cms-store";
import { PrismaProgramStore } from "./prisma-program-store";

// Runs only when DATABASE_URL points at a migrated Postgres (see docs/setup-local.md).
describe.skipIf(!process.env["DATABASE_URL"])("PrismaProgramStore (postgres)", () => {
  const store = new PrismaProgramStore();
  const cms = new PrismaCmsStore();
  const id = `zz-${Date.now().toString(36)}`;
  const lessonId = `${id}-lesson`;

  afterAll(async () => {
    await store.replacePlacements({ type: "lesson", id: lessonId }, []);
    await Promise.all([store.onModuleDestroy(), cms.onModuleDestroy()]);
  });

  it("creates a program once, saves its groups and guards them by row version", async () => {
    const program = { id, name: "Zz", description: "", levelScaleId: null, sortOrder: 90, status: "draft" as const };
    expect(await store.createProgram(program)).toBe(true);
    expect(await store.createProgram(program)).toBe(false);

    expect(await store.saveGroups(id, 1, [{ code: "a", name: "A", description: "" }, { code: "b", name: "B", description: "" }])).toBe(true);
    const [a, b] = await store.listGroups(id);
    expect(await store.saveGroups(id, 1, [])).toBe(false);
    expect(await store.saveGroups(id, 2, [{ ...b!, name: "B2" }, { code: "c", name: "C", description: "" }])).toBe(true);
    expect((await store.listGroups(id)).map((g) => g.name)).toEqual(["B2", "C"]);
    expect((await store.listGroups(id)).map((g) => g.id)).not.toContain(a!.id);
  });

  it("places a unit, orders a group and keeps the placements of other programs", async () => {
    await cms.insertLesson({ id: lessonId, slug: lessonId, level: "A1", order: 950, tracks: ["grammar"] });
    const unit = { type: "lesson" as const, id: lessonId };
    const [grammar] = await store.listUnits({ unit });
    const group = (await store.listGroups(id))[0]!;
    await store.replacePlacements(unit, [grammar!, { programId: id, groupId: group.id, levelCode: null, position: 4 }]);
    await store.setOrder(id, group.id, [unit]);
    expect(await store.listUnits({ programId: id })).toMatchObject([{ type: "lesson", unitId: lessonId, position: 1, levelCode: null }]);
    // The learner's tabs ignore a program without a CEFR scale, and moving the lesson there leaves it in place.
    await cms.placeLesson(lessonId, { level: "B1", order: 2, tracks: ["cefr"] });
    expect((await store.listUnits({ unit })).map((u) => u.programId).sort()).toEqual(["cefr", id].sort());
    await store.replacePlacements(unit, []);
    await store.deleteProgram(id);
    expect((await store.listPrograms()).map((p) => p.id)).not.toContain(id);
  });

  it("creates a scale once and replaces its levels", async () => {
    expect(await store.createScale({ id, name: "Zz", levels: [{ code: "1", name: "One" }] })).toBe(true);
    expect(await store.createScale({ id, name: "Zz", levels: [] })).toBe(false);
    expect(await store.updateScale(id, 1, { name: "Zz2", levels: [{ code: "2", name: "Two" }, { code: "1", name: "One" }] })).toBe(true);
    expect(await store.updateScale(id, 1, { name: "no", levels: [] })).toBe(false);
    expect((await store.listScales()).find((s) => s.id === id)).toMatchObject({ name: "Zz2", rowVersion: 2, levels: [{ code: "2" }, { code: "1" }] });
  });
});
