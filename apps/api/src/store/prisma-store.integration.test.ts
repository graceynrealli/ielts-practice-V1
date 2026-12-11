import { afterAll, describe, expect, it } from "vitest";
import { PrismaStore } from "./prisma-store";

// Runs only when DATABASE_URL points at a migrated Postgres (see docs/setup-local.md).
describe.skipIf(!process.env["DATABASE_URL"])("PrismaStore (postgres)", () => {
  const store = new PrismaStore();
  const sub = `sub-${Date.now()}`;

  afterAll(async () => {
    await store.onModuleDestroy();
  });

  it("upserts users by google sub", async () => {
    const a = await store.upsertUserByGoogle(sub, "a@example.com", "A");
    const b = await store.upsertUserByGoogle(sub, "a2@example.com", "A2");
    expect(b.id).toBe(a.id);
    expect(b.email).toBe("a2@example.com");
  });

  it("consumes a refresh token exactly once and ignores expired ones", async () => {
    const user = await store.upsertUserByGoogle(sub, "a@example.com", "A");
    await store.saveRefreshToken(user.id, `hash-ok-${sub}`, new Date(Date.now() + 60_000));
    await store.saveRefreshToken(user.id, `hash-old-${sub}`, new Date(Date.now() - 60_000));
    expect(await store.consumeRefreshToken(`hash-ok-${sub}`, new Date())).toBe(user.id);
    expect(await store.consumeRefreshToken(`hash-ok-${sub}`, new Date())).toBeNull();
    expect(await store.consumeRefreshToken(`hash-old-${sub}`, new Date())).toBeNull();
  });

  it("stores progress and attempts", async () => {
    const user = await store.upsertUserByGoogle(sub, "a@example.com", "A");
    await store.upsertProgress(user.id, "a1-05-so-huu", "in_progress", null);
    await store.upsertProgress(user.id, "a1-05-so-huu", "completed", 40);
    const rows = await store.listProgress(user.id);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ status: "completed", score: 40 });
    const attempt = await store.createAttempt(user.id, "a1-05-so-huu", { a: 1 }, 40);
    expect(attempt.id).toBeTruthy();
  });
});
