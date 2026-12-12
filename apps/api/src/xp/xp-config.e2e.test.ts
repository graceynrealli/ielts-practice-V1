import "reflect-metadata";
import { join } from "node:path";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { ALL_PERMISSIONS } from "@ielts/shared";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../app.module";
import { GOOGLE_VERIFIER } from "../auth/google-verifier";
import { CMS_STORE } from "../cms/cms-store";
import { MemoryCmsStore } from "../cms/memory-cms-store";
import { MemoryStore } from "../store/memory-store";
import { STORE } from "../store/store";

const lessonsDir = join(__dirname, "../../../../content/lessons");
const profiles: Record<string, { sub: string; email: string; name: string }> = {
  boss: { sub: "g-boss", email: "boss@example.com", name: "Boss" },
  editor: { sub: "g-editor", email: "editor@example.com", name: "Editor" },
  reviewer: { sub: "g-reviewer", email: "reviewer@example.com", name: "Reviewer" },
  custom: { sub: "g-custom", email: "custom@example.com", name: "Custom" },
  nobody: { sub: "g-nobody", email: "nobody@example.com", name: "Nobody" },
};

describe("admin XP config api", () => {
  let app: INestApplication;
  let store: MemoryStore;
  let cms: MemoryCmsStore;

  const build = async (preset?: (cms: MemoryCmsStore) => Promise<void>) => {
    process.env["JWT_SECRET"] = "test-secret-test-secret-test-secret-123";
    process.env["GOOGLE_CLIENT_ID"] = "test-client";
    process.env["LESSONS_DIR"] = lessonsDir;
    process.env["ADMIN_EMAILS"] = "boss@example.com";
    store = new MemoryStore();
    cms = new MemoryCmsStore(store);
    await preset?.(cms);
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(STORE).useValue(store)
      .overrideProvider(CMS_STORE).useValue(cms)
      .overrideProvider(GOOGLE_VERIFIER).useValue({ verify: async (t: string) => profiles[t] ?? null })
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
  };

  beforeEach(() => build());
  afterEach(async () => {
    await app.close();
    delete process.env["ADMIN_EMAILS"];
  });

  const http = () => request(app.getHttpServer());
  const login = async (who: string): Promise<{ Authorization: string }> => {
    const res = await http().post("/auth/google").send({ idToken: who });
    return { Authorization: `Bearer ${(res.body as { accessToken: string }).accessToken}` };
  };
  const userId = (email: string): string => {
    const user = [...store.users.values()].find((u) => u.email === email);
    if (!user) throw new Error("no such user");
    return user.id;
  };
  const grant = async (admin: { Authorization: string }, who: string, ...keys: string[]) => {
    const roles = await cms.listRoles();
    const roleIds = keys.map((k) => roles.find((r) => r.key === k)?.id ?? k);
    await http().put(`/admin/users/${userId(profiles[who]?.email ?? "")}/roles`).set(admin).send({ roleIds });
  };
  const current = async (auth: { Authorization: string }) => (await http().get("/admin/xp-config").set(auth)).body as { easy: number; medium: number; hard: number; rowVersion: number; updatedBy: string | null };
  const put = (auth: { Authorization: string }, body: unknown) => http().put("/admin/xp-config").set(auth).send(body as object);

  describe("permissions on each endpoint", () => {
    it("answers 401 with no token and with a bad token", async () => {
      for (const send of [
        () => http().get("/admin/xp-config"),
        () => http().put("/admin/xp-config").send({ easy: 1, medium: 2, hard: 3, rowVersion: 0 }),
        () => http().get("/admin/xp-config").set("Authorization", "Bearer nonsense"),
      ]) {
        expect((await send()).status).toBe(401);
      }
    });

    it("answers 403 to a signed-in user with no role, to Biên tập and to Duyệt bài, and changes nothing", async () => {
      const boss = await login("boss");
      const people = { nobody: await login("nobody"), editor: await login("editor"), reviewer: await login("reviewer") };
      await grant(boss, "editor", "editor");
      await grant(boss, "reviewer", "reviewer");
      for (const auth of Object.values(people)) {
        expect((await http().get("/admin/xp-config").set(auth)).status).toBe(403);
        expect((await put(auth, { easy: 1, medium: 2, hard: 3, rowVersion: 0 })).status).toBe(403);
      }
      expect(await current(boss)).toMatchObject({ easy: 10, medium: 20, hard: 30, rowVersion: 0 });
      expect(cms.audit.filter((a) => a.action === "xp.config.update")).toHaveLength(0);
    });

    it("lets Quản trị and a custom role with xp.manage read and write", async () => {
      const boss = await login("boss");
      const custom = await login("custom");
      const role = await http().post("/admin/roles").set(boss).send({ name: "Người cấu hình XP", permissions: ["xp.manage"] });
      expect(role.status).toBe(201);
      await grant(boss, "custom", role.body.id as string);
      expect((await http().get("/admin/xp-config").set(custom)).status).toBe(200);
      const saved = await put(custom, { easy: 11, medium: 21, hard: 31, rowVersion: 0 });
      expect(saved.status).toBe(200);
      expect(saved.body).toMatchObject({ easy: 11, medium: 21, hard: 31, rowVersion: 1, updatedBy: userId("custom@example.com") });
      // that role has no other power
      expect((await http().get("/admin/lessons").set(custom)).status).toBe(403);
      expect((await http().get("/admin/audit").set(custom)).status).toBe(403);
      expect((await put(boss, { easy: 12, medium: 21, hard: 31, rowVersion: 1 })).status).toBe(200);
    });

    it("gives the default roles the right permissions, xp.manage for Quản trị only", async () => {
      const roles = await cms.listRoles();
      const byKey = Object.fromEntries(roles.map((r) => [r.key, r.permissions]));
      expect(byKey["admin"]).toEqual([...ALL_PERMISSIONS]);
      expect(byKey["editor"]).not.toContain("xp.manage");
      expect(byKey["reviewer"]).not.toContain("xp.manage");
    });
  });

  describe("an admin role created before xp.manage existed", () => {
    it("gets xp.manage on start, keeping its users", async () => {
      await app.close();
      const old = ALL_PERMISSIONS.filter((p) => p !== "xp.manage");
      await build(async (c) => {
        await c.createRole({ key: "admin", name: "Quản trị", permissions: old });
      });
      const [admin] = await cms.listRoles();
      expect(admin?.permissions).toContain("xp.manage");
      const boss = await login("boss");
      expect((await http().get("/admin/me").set(boss)).body.permissions).toContain("xp.manage");
      expect((await http().get("/admin/xp-config").set(boss)).status).toBe(200);
    });
  });

  describe("validation (400, nothing saved)", () => {
    const bad: [string, unknown, string][] = [
      ["a string", { easy: "10", medium: 20, hard: 30, rowVersion: 0 }, "easy"],
      ["a decimal", { easy: 10.5, medium: 20, hard: 30, rowVersion: 0 }, "easy"],
      ["a negative", { easy: 10, medium: -1, hard: 30, rowVersion: 0 }, "medium"],
      ["above 1000", { easy: 10, medium: 20, hard: 1001, rowVersion: 0 }, "hard"],
      ["null", { easy: null, medium: 20, hard: 30, rowVersion: 0 }, "easy"],
      ["a missing level", { easy: 10, medium: 20, rowVersion: 0 }, "hard"],
      ["a missing rowVersion", { easy: 10, medium: 20, hard: 30 }, "rowVersion"],
      ["an unknown field", { easy: 10, medium: 20, hard: 30, rowVersion: 0, extra: 1 }, "extra"],
    ];
    it.each(bad)("rejects %s with an error on the field", async (_name, body, field) => {
      const boss = await login("boss");
      const res = await put(boss, body);
      expect(res.status).toBe(400);
      expect((res.body.errors as { path: string }[]).map((e) => e.path)).toContain(field);
      expect(await current(boss)).toMatchObject({ easy: 10, medium: 20, hard: 30, rowVersion: 0 });
      expect(cms.audit.filter((a) => a.action === "xp.config.update")).toHaveLength(0);
    });

    it("lists every wrong field at once and accepts the 0 and 1000 edges", async () => {
      const boss = await login("boss");
      const res = await put(boss, { easy: -1, medium: 2000, hard: 1.5, rowVersion: 0 });
      expect((res.body.errors as { path: string }[]).map((e) => e.path).sort()).toEqual(["easy", "hard", "medium"]);
      expect((await put(boss, { easy: 0, medium: 1000, hard: 1, rowVersion: 0 })).status).toBe(200);
      expect((await http().put("/admin/xp-config").set(boss).send("not json")).status).toBe(400);
    });
  });

  describe("saving", () => {
    it("bumps the version, records who and when, and writes one audit line with old and new values", async () => {
      const boss = await login("boss");
      const res = await put(boss, { easy: 15, medium: 20, hard: 30, rowVersion: 0 });
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ easy: 15, medium: 20, hard: 30, rowVersion: 1, updatedBy: userId("boss@example.com") });
      const audit = (await http().get("/admin/audit").set(boss)).body.items as { action: string; entity: string; entityId: string; actorId: string; detail: unknown }[];
      const lines = audit.filter((a) => a.action === "xp.config.update");
      expect(lines).toHaveLength(1);
      expect(lines[0]).toMatchObject({ entity: "xp_config", entityId: "1", actorId: userId("boss@example.com"), detail: { old: { easy: 10, medium: 20, hard: 30 }, new: { easy: 15, medium: 20, hard: 30 } } });
      // other audit lines have no detail
      expect(audit.filter((a) => a.action !== "xp.config.update").every((a) => a.detail === null)).toBe(true);
    });

    it("changes nothing for identical values: no new version, no audit line", async () => {
      const boss = await login("boss");
      const res = await put(boss, { easy: 10, medium: 20, hard: 30, rowVersion: 0 });
      expect(res.status).toBe(200);
      expect(res.body.rowVersion).toBe(0);
      expect(cms.audit.filter((a) => a.action === "xp.config.update")).toHaveLength(0);
    });

    it("returns 409 with the newer config for a stale rowVersion and does not overwrite", async () => {
      const boss = await login("boss");
      expect((await put(boss, { easy: 15, medium: 20, hard: 30, rowVersion: 0 })).status).toBe(200);
      const stale = await put(boss, { easy: 99, medium: 20, hard: 30, rowVersion: 0 });
      expect(stale.status).toBe(409);
      expect(stale.body).toMatchObject({ easy: 15, medium: 20, hard: 30, rowVersion: 1 });
      expect(await current(boss)).toMatchObject({ easy: 15, rowVersion: 1 });
      expect(cms.audit.filter((a) => a.action === "xp.config.update")).toHaveLength(1);
    });

    it("answers 200, not 409, when a stale request asks for what is already saved", async () => {
      const boss = await login("boss");
      await put(boss, { easy: 15, medium: 20, hard: 30, rowVersion: 0 });
      const same = await put(boss, { easy: 15, medium: 20, hard: 30, rowVersion: 0 });
      expect(same.status).toBe(200);
      expect(same.body.rowVersion).toBe(1);
    });

    it("with two simultaneous edits from the same version exactly one wins", async () => {
      const boss = await login("boss");
      const results = await Promise.all([1, 2, 3, 4].map((n) => put(boss, { easy: 10 + n, medium: 20, hard: 30, rowVersion: 0 })));
      expect(results.filter((r) => r.status === 200)).toHaveLength(1);
      expect(results.filter((r) => r.status === 409)).toHaveLength(3);
      expect((await current(boss)).rowVersion).toBe(1);
      expect(cms.audit.filter((a) => a.action === "xp.config.update")).toHaveLength(1);
    });

    it("applies to later learners at once and is public through GET /xp-config", async () => {
      const boss = await login("boss");
      await put(boss, { easy: 15, medium: 25, hard: 35, rowVersion: 0 });
      expect((await http().get("/xp-config")).body).toEqual({ easy: 15, medium: 25, hard: 35 });
    });
  });
});
