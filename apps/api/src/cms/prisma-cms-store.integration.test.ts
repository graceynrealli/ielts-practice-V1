import { afterAll, describe, expect, it } from "vitest";
import { PrismaStore } from "../store/prisma-store";
import { PrismaCmsStore } from "./prisma-cms-store";

// Runs only when DATABASE_URL points at a migrated Postgres (see docs/setup-local.md).
describe.skipIf(!process.env["DATABASE_URL"])("PrismaCmsStore (postgres)", () => {
  const store = new PrismaCmsStore();
  const users = new PrismaStore();
  const id = `t-${Date.now()}`;

  afterAll(async () => {
    await store.onModuleDestroy();
    await users.onModuleDestroy();
  });

  it("numbers versions, guards updates with rowVersion and publishes atomically", async () => {
    await store.insertLesson({ id, slug: id, level: "A1", order: 900, tracks: ["grammar"] });
    const v1 = await store.insertVersion({ lessonId: id, status: "draft", content: { title: "one" }, authorId: null });
    const v2 = await store.insertVersion({ lessonId: id, status: "draft", content: { title: "two" }, authorId: null });
    expect([v1.number, v2.number]).toEqual([1, 2]);

    expect(await store.updateVersion(id, 1, 5, { content: { title: "x" } }, null)).toBeNull();
    const saved = await store.updateVersion(id, 1, 0, { content: { title: "uno" } }, null);
    expect(saved?.rowVersion).toBe(1);

    await store.publishVersion(id, 1, new Date());
    await store.publishVersion(id, 2, new Date());
    expect((await store.listVersions(id)).map((v) => v.status)).toEqual(["superseded", "published"]);
    expect((await store.getLesson(id))?.publishedNumber).toBe(2);
    expect(await store.listPublished()).toContainEqual({ title: "two" });
    await store.setArchived(id, true);
    expect(await store.listPublished()).not.toContainEqual({ title: "two" });
  });

  it("rejects a duplicate slug", async () => {
    await expect(store.insertLesson({ id: `${id}-b`, slug: id, level: "A1", order: 901, tracks: [] })).rejects.toThrow();
  });

  it("collects permissions from roles and counts users per role", async () => {
    const user = await users.upsertUserByGoogle(`sub-${id}`, `${id}@example.com`, "T");
    const role = await store.createRole({ name: `role-${id}`, permissions: ["lesson.edit", "lesson.publish"] });
    await store.setUserRoles(user.id, [role.id]);
    expect((await store.permissionsOf(user.id)).sort()).toEqual(["lesson.edit", "lesson.publish"]);
    expect(await store.countUsersWithRole(role.id)).toBe(1);
    expect((await store.listUsers()).find((u) => u.id === user.id)?.roleIds).toEqual([role.id]);
    await expect(store.createRole({ name: `role-${id}`, permissions: [] })).rejects.toThrow();
  });

  it("lists the audit log newest first with a cursor", async () => {
    await store.appendAudit({ actorId: null, action: "a1", entity: "lesson", entityId: id });
    await new Promise((r) => setTimeout(r, 5));
    await store.appendAudit({ actorId: null, action: "a2", entity: "lesson", entityId: id });
    const [newest] = await store.listAudit(1);
    expect(newest?.action).toBe("a2");
    expect((await store.listAudit(5, newest?.createdAt)).map((a) => a.action)).toContain("a1");
  });
});
