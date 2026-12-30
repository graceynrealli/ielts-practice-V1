import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { applyRoomAction, createDuelRoom } from "@ielts/shared";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaDuelStore } from "./prisma-duel-store";

// Runs only when DATABASE_URL points at a migrated Postgres (see docs/setup-local.md).
describe.skipIf(!process.env["DATABASE_URL"])("duel store (postgres)", () => {
  let db: PrismaClient;
  let store: PrismaDuelStore;
  const [a, b] = [randomUUID(), randomUUID()];
  const rooms: string[] = [];

  beforeAll(async () => {
    db = new PrismaClient();
    store = new PrismaDuelStore();
    for (const id of [a, b]) await db.user.create({ data: { id, googleSub: id, email: `${id}@example.com`, name: "Test" } });
  });
  afterAll(async () => {
    await db.duelRoom.deleteMany({ where: { id: { in: rooms } } });
    await db.duelMatch.deleteMany({ where: { playerA: a } });
    await db.user.deleteMany({ where: { id: { in: [a, b] } } });
    await db.$disconnect();
    await store.onModuleDestroy();
  });

  const room = (code: string) => {
    const roomId = randomUUID();
    rooms.push(roomId);
    return createDuelRoom({ roomId, code, topic: null, size: 10, userId: a, nickname: "Mầm 1" }, Date.now());
  };

  it("keeps a code unique among open rooms and frees it when the room closes", async () => {
    const first = room("AAAAAA");
    expect(await store.createRoom(first)).toBe(true);
    expect(await store.createRoom(room("AAAAAA"))).toBe(false);
    expect((await store.findRoomByCode("AAAAAA"))?.roomId).toBe(first.roomId);
    await store.mutateRoom(first.roomId, (current) => ({ room: applyRoomAction(current, { type: "leave", seat: 0 }, Date.now()).room, result: null }));
    expect(await store.findRoomByCode("AAAAAA")).toBeNull();
    expect(await store.createRoom(room("AAAAAA"))).toBe(true);
  });

  it("applies two changes to one room one after the other", async () => {
    const r = room("BBBBBB");
    await store.createRoom(r);
    const join = () => store.mutateRoom(r.roomId, (current) => ({ room: { ...current, version: current.version + 1 }, result: null }));
    await Promise.all([join(), join(), join()]);
    expect((await store.getRoom(r.roomId))?.version).toBe(r.version + 3);
  });

  it("finds a player's open room", async () => {
    const r = room("CCCCCC");
    await store.createRoom(r);
    expect((await store.roomOf(a))?.roomId).toBeDefined();
    expect(await store.roomOf(b)).toBeNull();
    expect(await store.openRoomIds()).toContain(r.roomId);
  });

  it("keeps the first nickname, a block in either direction, and a match once", async () => {
    expect(await store.nickname(a, "Mầm 1000")).toBe("Mầm 1000");
    expect(await store.nickname(a, "Mầm 2000")).toBe("Mầm 1000");
    await store.block(a, b);
    await store.block(a, b);
    expect(await store.isBlocked(b, a)).toBe(true);
    const matchId = randomUUID();
    const match = { matchId, game: "memory" as const, roomId: "r", players: [a, b] as [string, string], winnerSeat: null, endReason: "cancelled", words: [], startedAt: new Date(), endedAt: new Date() };
    await store.saveMatch(match);
    await store.saveMatch(match);
    expect(await store.matchPlayers(matchId)).toEqual([a, b]);
    expect(await db.duelMatch.findUnique({ where: { matchId }, select: { game: true } })).toEqual({ game: "memory" });
    // Rows written by the code before there were several games, as during a rolling deploy.
    const oldId = randomUUID();
    await db.$executeRaw`INSERT INTO duel_matches (match_id, room_id, player_a, player_b, end_reason, words, started_at, ended_at) VALUES (${oldId}, 'r', ${a}, ${b}, 'finished', '[]', now(), now())`;
    expect(await db.duelMatch.findUnique({ where: { matchId: oldId }, select: { game: true } })).toEqual({ game: "ghepchu" });
    await store.report({ reporterId: a, reportedId: b, matchId, reason: null });
  });
});
