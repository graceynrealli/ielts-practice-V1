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

  it("revokes a refresh token idempotently", async () => {
    const sub = `sub-${Date.now()}-rv`;
    const user = await store.upsertUserByGoogle(sub, "rv@example.com", "Rv");
    await store.saveRefreshToken(user.id, `hash-rv-${sub}`, new Date(Date.now() + 60_000));
    await store.revokeRefreshToken(`hash-rv-${sub}`, new Date());
    await store.revokeRefreshToken(`hash-rv-${sub}`, new Date());
    await store.revokeRefreshToken(`hash-none-${sub}`, new Date());
    expect(await store.consumeRefreshToken(`hash-rv-${sub}`, new Date())).toBeNull();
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

  it("keeps progress monotonic: completed stays, score is the max, null keeps old", async () => {
    const user = await store.upsertUserByGoogle(`${sub}-mono`, "m@example.com", "M");
    const lesson = "a1-05-so-huu";
    expect(await store.upsertProgress(user.id, lesson, "in_progress", null)).toMatchObject({ status: "in_progress", score: null });
    expect(await store.upsertProgress(user.id, lesson, "in_progress", 60)).toMatchObject({ score: 60 });
    expect(await store.upsertProgress(user.id, lesson, "completed", 40)).toMatchObject({ status: "completed", score: 60 });
    expect(await store.upsertProgress(user.id, lesson, "in_progress", null)).toMatchObject({ status: "completed", score: 60 });
    expect(await store.upsertProgress(user.id, lesson, "in_progress", 90)).toMatchObject({ status: "completed", score: 90 });
    expect((await store.listProgress(user.id))[0]).toMatchObject({ status: "completed", score: 90 });
  });

  it("returns the existing attempt for a repeated clientAttemptId, per user", async () => {
    const user = await store.upsertUserByGoogle(`${sub}-cid`, "c@example.com", "C");
    const other = await store.upsertUserByGoogle(`${sub}-cid2`, "c2@example.com", "C2");
    const cid = "7b1f3c52-0a3e-4a43-9b7e-2f6f4f0d9c22";
    const a = await store.createAttempt(user.id, "a1-05-so-huu", {}, 10, cid);
    const b = await store.createAttempt(user.id, "a1-05-so-huu", {}, 10, cid);
    const c = await store.createAttempt(other.id, "a1-05-so-huu", {}, 10, cid);
    expect(b.id).toBe(a.id);
    expect(c.id).not.toBe(a.id);
    const [x, y] = await Promise.all([
      store.createAttempt(user.id, "a1-05-so-huu", {}, 10, "7b1f3c52-0a3e-4a43-9b7e-2f6f4f0d9c33"),
      store.createAttempt(user.id, "a1-05-so-huu", {}, 10, "7b1f3c52-0a3e-4a43-9b7e-2f6f4f0d9c33"),
    ]);
    expect(x.id).toBe(y.id);
  });

  it("lists attempts newest first per user, filters by lesson, counts activity", async () => {
    const mine = await store.upsertUserByGoogle(`${sub}-l1`, "l1@example.com", "L1");
    const other = await store.upsertUserByGoogle(`${sub}-l2`, "l2@example.com", "L2");
    expect(await store.listAttempts(mine.id, { limit: 20 })).toEqual([]);
    const a = await store.createAttempt(mine.id, "lesson-x", {}, 10);
    await new Promise((r) => setTimeout(r, 5));
    const b = await store.createAttempt(mine.id, "lesson-y", {}, 20);
    await store.createAttempt(other.id, "lesson-x", {}, 99);
    expect((await store.listAttempts(mine.id, { limit: 20 })).map((r) => r.id)).toEqual([b.id, a.id]);
    expect((await store.listAttempts(mine.id, { limit: 1 })).map((r) => r.id)).toEqual([b.id]);
    expect((await store.listAttempts(mine.id, { limit: 20, lessonId: "lesson-x" })).map((r) => r.id)).toEqual([a.id]);
    expect(await store.listAttemptDates(mine.id)).toHaveLength(2);
    await store.upsertProgress(mine.id, "lesson-x", "completed", 10);
    await store.upsertProgress(mine.id, "lesson-y", "in_progress", null);
    expect(await store.countUserActivity(mine.id)).toEqual({ attemptsCount: 2, completedLessons: 1 });
  });
});
