import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";
import type { DuelRoomState } from "@ielts/shared";
import type { DuelMatchRecord, DuelReportRecord, DuelStore } from "./duel-store";

const CLOSED = ["closed", "expired"];

/** The columns beside `state` only exist to find a room. */
const columns = (room: DuelRoomState) => ({
  code: room.code,
  status: room.status,
  playerA: room.players[0]?.userId ?? null,
  playerB: room.players[1]?.userId ?? null,
  state: room as unknown as Prisma.InputJsonValue,
});

/** Only this API writes `state`, so it is read back as it was written. */
const toRoom = (row: { state: Prisma.JsonValue } | null): DuelRoomState | null => (row ? (row.state as unknown as DuelRoomState) : null);

const isDuplicate = (error: unknown): boolean => error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";

@Injectable()
export class PrismaDuelStore implements DuelStore, OnModuleDestroy {
  private readonly db = new PrismaClient();

  async onModuleDestroy(): Promise<void> {
    await this.db.$disconnect();
  }

  async createRoom(room: DuelRoomState): Promise<boolean> {
    try {
      await this.db.duelRoom.create({ data: { id: room.roomId, ...columns(room) } });
      return true;
    } catch (error) {
      if (isDuplicate(error)) return false;
      throw error;
    }
  }

  async getRoom(roomId: string): Promise<DuelRoomState | null> {
    return toRoom(await this.db.duelRoom.findUnique({ where: { id: roomId } }));
  }

  async findRoomByCode(code: string): Promise<DuelRoomState | null> {
    return toRoom(await this.db.duelRoom.findFirst({ where: { code, status: { notIn: CLOSED } } }));
  }

  async roomOf(userId: string): Promise<DuelRoomState | null> {
    return toRoom(await this.db.duelRoom.findFirst({ where: { OR: [{ playerA: userId }, { playerB: userId }], status: { notIn: CLOSED } }, orderBy: { createdAt: "desc" } }));
  }

  async openRoomIds(): Promise<string[]> {
    return (await this.db.duelRoom.findMany({ where: { status: { notIn: CLOSED } }, select: { id: true } })).map((r) => r.id);
  }

  async mutateRoom<T>(roomId: string, change: (room: DuelRoomState) => { room: DuelRoomState; result: T }): Promise<{ room: DuelRoomState; result: T } | null> {
    return this.db.$transaction(async (tx) => {
      // Two players act on one row: the second waits for the first.
      await tx.$queryRaw`SELECT id FROM duel_rooms WHERE id = ${roomId} FOR UPDATE`;
      const current = toRoom(await tx.duelRoom.findUnique({ where: { id: roomId } }));
      if (!current) return null;
      const next = change(current);
      if (next.room !== current) await tx.duelRoom.update({ where: { id: roomId }, data: columns(next.room) });
      return next;
    });
  }

  async nickname(userId: string, candidate: string): Promise<string> {
    return (await this.db.duelProfile.upsert({ where: { userId }, create: { userId, nickname: candidate }, update: {} })).nickname;
  }

  async block(blockerId: string, blockedId: string): Promise<void> {
    await this.db.duelBlock.upsert({ where: { blockerId_blockedId: { blockerId, blockedId } }, create: { blockerId, blockedId }, update: {} });
  }

  async isBlocked(a: string, b: string): Promise<boolean> {
    return (await this.db.duelBlock.count({ where: { OR: [{ blockerId: a, blockedId: b }, { blockerId: b, blockedId: a }] } })) > 0;
  }

  async report(report: DuelReportRecord): Promise<void> {
    await this.db.duelReport.create({ data: report });
  }

  async saveMatch({ players, words, ...match }: DuelMatchRecord): Promise<void> {
    const data = { ...match, playerA: players[0], playerB: players[1], words: words as unknown as Prisma.InputJsonValue };
    await this.db.duelMatch.upsert({ where: { matchId: match.matchId }, create: data, update: {} });
  }

  async matchPlayers(matchId: string): Promise<[string, string] | null> {
    const row = await this.db.duelMatch.findUnique({ where: { matchId } });
    return row ? [row.playerA, row.playerB] : null;
  }
}
