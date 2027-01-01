import { DEFAULT_GAME_XP_CONFIG, type GameXpConfig } from "@ielts/shared";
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

  it("searches accounts by name or email ignoring case, one page at a time", async () => {
    const email = `find-${id}@example.com`;
    const user = await users.upsertUserByGoogle(`find-${id}`, email, "Tìm Thấy");
    const byEmail = await store.searchUsers({ q: email.toUpperCase(), page: 1 }, 25);
    expect(byEmail).toMatchObject({ total: 1, items: [{ id: user.id, email, roleIds: [] }] });
    expect((await store.searchUsers({ q: "tìm thấy", page: 1 }, 25)).total).toBeGreaterThan(0);
    expect((await store.searchUsers({ q: email, page: 2 }, 25)).items).toEqual([]);
    expect((await store.searchUsers({ q: email, roleId: "none", page: 1 }, 25)).total).toBe(0);
  });

  it("searches the audit log and names the actor", async () => {
    const actor = await users.upsertUserByGoogle(`audit-${id}`, `audit-${id}@example.com`, "Người Ghi");
    const entityId = `Audit-${id}`;
    await store.appendAudit({ actorId: actor.id, action: "lesson.publish", entity: "lesson", entityId });
    const day = 24 * 60 * 60 * 1000;
    const now = Date.now();
    const found = await store.searchAudit({ action: "lesson.", q: entityId.toLowerCase(), from: new Date(now - day), before: new Date(now + day), page: 1 }, 25);
    expect(found).toMatchObject({ total: 1, items: [{ entityId, actorName: "Người Ghi" }] });
    expect((await store.searchAudit({ action: "vocab.", q: entityId, page: 1 }, 25)).total).toBe(0);
    expect((await store.searchAudit({ action: "", q: entityId, before: new Date(now - day), page: 1 }, 25)).total).toBe(0);
  });

  it("numbers versions, guards updates with rowVersion and publishes atomically", async () => {
    await store.insertLesson({ id, slug: id, level: "A1", order: 900, tracks: ["grammar"] });
    const v1 = await store.insertVersion({ lessonId: id, status: "draft", content: { title: "one" }, authorId: null });
    const v2 = await store.insertVersion({ lessonId: id, status: "draft", content: { title: "two" }, authorId: null });
    expect([v1.number, v2.number]).toEqual([1, 2]);

    expect(await store.updateVersion(id, 1, 5, { content: { title: "x" } }, null)).toBeNull();
    const saved = await store.updateVersion(id, 1, 0, { content: { title: "uno" } }, null);
    expect(saved?.rowVersion).toBe(1);

    expect(await store.publishVersion(id, 1, 0, new Date())).toBeNull();
    await store.publishVersion(id, 1, 1, new Date());
    // A published version cannot be edited, even with its current rowVersion.
    expect(await store.updateVersion(id, 1, 2, { content: { title: "late" } }, null)).toBeNull();
    const revision = await store.publishedRevision();
    expect(await store.publishedRevision()).toBe(revision);
    await store.publishVersion(id, 2, 0, new Date());
    expect(await store.publishedRevision()).not.toBe(revision);
    expect((await store.listVersions(id)).map((v) => v.status)).toEqual(["superseded", "published"]);
    expect((await store.getLesson(id))?.publishedNumber).toBe(2);
    expect(await store.listPublished()).toContainEqual({ title: "two" });
    await store.setArchived(id, true);
    expect(await store.listPublished()).not.toContainEqual({ title: "two" });
    expect(await store.publishedRevision()).not.toContain(`${id}:`);
  });

  it("records each editor once, in the write that saves the draft", async () => {
    const lessonId = `${id}-editors`;
    await store.insertLesson({ id: lessonId, slug: lessonId, level: "A1", order: 903, tracks: [] });
    const v = await store.insertVersion({ lessonId, status: "draft", content: {}, authorId: "a", editorIds: ["a"] });
    expect(v.editorIds).toEqual(["a"]);
    const again = await store.updateVersion(lessonId, v.number, 0, { content: {}, editorId: "a" }, "a");
    const other = await store.updateVersion(lessonId, v.number, 1, { content: {}, editorId: "b" }, "b");
    expect(again?.editorIds).toEqual(["a"]);
    expect(other?.editorIds).toEqual(["a", "b"]);
    expect(await store.updateVersion(lessonId, v.number, 0, { content: {}, editorId: "c" }, "c")).toBeNull();
    const submitted = await store.updateVersion(lessonId, v.number, 2, { status: "in_review" }, "d");
    expect(submitted?.editorIds).toEqual(["a", "b"]);
    expect((await store.insertVersion({ lessonId, status: "draft", content: {}, authorId: "e" })).editorIds).toEqual([]);
    const role = await store.createRole({ key: `k-${id}`, name: `keyed-${id}`, permissions: [] });
    const user = await users.upsertUserByGoogle(`keys-${id}`, `keys-${id}@example.com`, "K");
    await store.setUserRoles(user.id, [role.id]);
    expect(await store.roleKeysOf(user.id)).toEqual([`k-${id}`]);
  });

  it("moves placements and changes the revision, keeping the IELTS group", async () => {
    const lessonId = `${id}-placed`;
    await store.insertLesson({ id: lessonId, slug: lessonId, level: "A1", order: 902, tracks: ["grammar", "ielts"] });
    const version = await store.insertVersion({ lessonId, status: "draft", content: { title: "placed" }, authorId: null });
    await store.publishVersion(lessonId, version.number, version.rowVersion, new Date());
    const placed = async () => (await store.listPlacements()).filter((p) => p.lessonId === lessonId).sort((a, b) => a.track.localeCompare(b.track));
    expect(await placed()).toMatchObject([{ track: "grammar", level: "A1", position: 902 }, { track: "ielts", level: "A1", position: 902 }]);

    const before = await store.publishedRevision();
    await store.placeLesson(lessonId, { level: "B2", order: 3, tracks: ["cefr", "ielts"] });
    expect(await store.publishedRevision()).not.toBe(before);
    expect(await placed()).toMatchObject([{ track: "cefr", level: "B2", position: 3 }, { track: "ielts", level: "B2", position: 3 }]);
    await store.setArchived(lessonId, true);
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

  describe("xp config", () => {
    const entry = (n: number) => ({ actorId: null, action: "xp.config.update", entity: "xp_config", entityId: "1", detail: { old: { easy: 10 }, new: { easy: n } } });

    afterAll(async () => {
      // Put the default row back for the other suites that share this database.
      const row = await store.getXpConfig();
      await store.updateXpConfig(row.rowVersion, { easy: 10, medium: 20, hard: 30 }, "restore", { actorId: null, action: "test.restore", entity: "xp_config", entityId: "1" });
    });

    it("reads the migrated row", async () => {
      expect(await store.getXpConfig()).toMatchObject({ rowVersion: expect.any(Number) });
    });

    it("applies only at the expected version, bumps it, and writes the audit line with detail in the same transaction", async () => {
      const before = await store.getXpConfig();
      expect(await store.updateXpConfig(before.rowVersion + 5, { easy: 1, medium: 2, hard: 3 }, "u1", entry(1))).toBeNull();
      expect(await store.getXpConfig()).toEqual(before);

      const saved = await store.updateXpConfig(before.rowVersion, { easy: 11, medium: 22, hard: 33 }, "u1", entry(11));
      expect(saved).toMatchObject({ easy: 11, medium: 22, hard: 33, rowVersion: before.rowVersion + 1, updatedBy: "u1" });
      const newest = (await store.listAudit(50)).find((a) => a.action === "xp.config.update" && a.detail?.["new"] !== undefined && (a.detail["new"] as { easy: number }).easy === 11);
      expect(newest?.detail).toEqual({ old: { easy: 10 }, new: { easy: 11 } });
    });

    it("rolls the config back when the audit line cannot be written", async () => {
      const before = await store.getXpConfig();
      const circular: Record<string, unknown> = {};
      circular["self"] = circular;
      await expect(
        store.updateXpConfig(before.rowVersion, { easy: 7, medium: 7, hard: 7 }, "u1", { actorId: null, action: "xp.config.update", entity: "xp_config", entityId: "1", detail: circular }),
      ).rejects.toThrow();
      expect(await store.getXpConfig()).toEqual(before);
    });

    it("lets exactly one of several simultaneous updates from the same version win", async () => {
      const before = await store.getXpConfig();
      const results = await Promise.all([21, 22, 23, 24, 25, 26].map((n) => store.updateXpConfig(before.rowVersion, { easy: n, medium: 20, hard: 30 }, "u1", entry(n))));
      expect(results.filter((r) => r !== null)).toHaveLength(1);
      expect((await store.getXpConfig()).rowVersion).toBe(before.rowVersion + 1);
    });

    it("keeps plain audit lines without detail as null", async () => {
      await store.appendAudit({ actorId: null, action: "plain", entity: "lesson", entityId: id });
      expect((await store.listAudit(5))[0]).toMatchObject({ action: "plain", detail: null });
    });
  });

  it("creates the game XP config on the first save and lets one of two racing saves win", async () => {
    const entry = { actorId: null, action: "game_xp.config.update", entity: "game_xp_config", entityId: "1", detail: {} };
    const before = await store.getGameXpConfig();
    const from = before?.rowVersion ?? 0;
    const results = await Promise.all([30, 40].map((dailyCap) => store.updateGameXpConfig(from, { ...DEFAULT_GAME_XP_CONFIG, dailyCap }, "u1", entry)));
    expect(results.filter((r) => r !== null)).toHaveLength(1);
    expect((await store.getGameXpConfig())?.rowVersion).toBe(from + 1);
    expect(await store.updateGameXpConfig(from, DEFAULT_GAME_XP_CONFIG, "u1", entry)).toBeNull();
    // Leave the database paying what it paid before.
    await store.updateGameXpConfig(from + 1, (before?.config ?? DEFAULT_GAME_XP_CONFIG) as GameXpConfig, "u1", entry);
  });
});
