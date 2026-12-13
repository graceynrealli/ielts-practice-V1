import "reflect-metadata";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { join } from "node:path";
import { AppModule } from "../app.module";
import { CMS_STORE } from "../cms/cms-store";
import { MemoryCmsStore } from "../cms/memory-cms-store";
import { MemoryStore } from "../store/memory-store";
import { STORE } from "../store/store";
import { GOOGLE_VERIFIER } from "./google-verifier";
import { hashPassword } from "./password-hash";

const PASSWORD = "a-long-test-password";

describe("admin password login", () => {
  let app: INestApplication;
  let store: MemoryStore;

  beforeAll(async () => {
    process.env["JWT_SECRET"] = "test-secret-test-secret-test-secret-123";
    process.env["GOOGLE_CLIENT_ID"] = "test-client";
    process.env["LESSONS_DIR"] = join(__dirname, "../../../../content/lessons");
    process.env["ADMIN_USERNAME"] = "admin";
    process.env["ADMIN_PASSWORD_HASH"] = await hashPassword(PASSWORD);
  });

  afterAll(async () => {
    delete process.env["ADMIN_USERNAME"];
    delete process.env["ADMIN_PASSWORD_HASH"];
    await app?.close();
  });

  beforeEach(async () => {
    await app?.close();
    store = new MemoryStore();
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(STORE).useValue(store)
      .overrideProvider(CMS_STORE).useValue(new MemoryCmsStore(store))
      .overrideProvider(GOOGLE_VERIFIER).useValue({ verify: async () => null })
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  const attempt = (username: string, password: string) => request(app.getHttpServer()).post("/auth/password").send({ username, password });

  it("signs the bootstrapped admin in and the token reaches admin permissions", async () => {
    const res = await attempt("Admin", PASSWORD);
    expect(res.status).toBe(200);
    const permissions = await request(app.getHttpServer()).get("/admin/me").set("Authorization", `Bearer ${res.body.accessToken}`);
    expect(permissions.status).toBe(200);
    expect(permissions.body.permissions.length).toBeGreaterThan(0);
  });

  it.each([["admin", "wrong-password-here"], ["nobody", PASSWORD]])("gives one generic answer for %s / wrong credentials", async (name, password) => {
    const res = await attempt(name, password);
    expect(res.status).toBe(401);
    expect(JSON.stringify(res.body)).not.toContain(PASSWORD);
    expect(res.body.message).toBe("Tên đăng nhập hoặc mật khẩu không đúng");
  });

  it("locks the account after repeated failures, even for the right password, with the same answer", async () => {
    for (let i = 0; i < 5; i += 1) await attempt("admin", "wrong-password-here");
    const res = await attempt("admin", PASSWORD);
    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Tên đăng nhập hoặc mật khẩu không đúng");
  });

  it("a right password clears earlier failures", async () => {
    for (let i = 0; i < 4; i += 1) await attempt("admin", "wrong-password-here");
    expect((await attempt("admin", PASSWORD)).status).toBe(200);
    for (let i = 0; i < 4; i += 1) await attempt("admin", "wrong-password-here");
    expect((await attempt("admin", PASSWORD)).status).toBe(200);
  });

  it("rejects a body that is not a login", async () => {
    expect((await request(app.getHttpServer()).post("/auth/password").send({ username: "admin" })).status).toBe(400);
  });
});
