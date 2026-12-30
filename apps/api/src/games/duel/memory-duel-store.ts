import type { DuelRoomState } from "@ielts/shared";
import type { DuelMatchRecord, DuelReportRecord, DuelStore } from "./duel-store";

const copy = <T>(value: T): T => structuredClone(value);
const isOpen = (room: DuelRoomState): boolean => room.status !== "closed" && room.status !== "expired";

/** In-memory DuelStore for tests. */
export class MemoryDuelStore implements DuelStore {
  private readonly rooms = new Map<string, DuelRoomState>();
  private readonly nicknames = new Map<string, string>();
  private readonly blocks = new Set<string>();
  private readonly matches = new Map<string, DuelMatchRecord>();
  readonly reports: DuelReportRecord[] = [];
  private queue: Promise<unknown> = Promise.resolve();

  async createRoom(room: DuelRoomState): Promise<boolean> {
    if (await this.findRoomByCode(room.code)) return false;
    this.rooms.set(room.roomId, copy(room));
    return true;
  }

  async getRoom(roomId: string): Promise<DuelRoomState | null> {
    const room = this.rooms.get(roomId);
    return room ? copy(room) : null;
  }

  async findRoomByCode(code: string): Promise<DuelRoomState | null> {
    const room = [...this.rooms.values()].find((r) => r.code === code && isOpen(r));
    return room ? copy(room) : null;
  }

  async roomOf(userId: string): Promise<DuelRoomState | null> {
    const room = [...this.rooms.values()].find((r) => isOpen(r) && r.players.some((p) => p?.userId === userId));
    return room ? copy(room) : null;
  }

  async openRoomIds(): Promise<string[]> {
    return [...this.rooms.values()].filter(isOpen).map((r) => r.roomId);
  }

  mutateRoom<T>(roomId: string, change: (room: DuelRoomState) => { room: DuelRoomState; result: T }): Promise<{ room: DuelRoomState; result: T } | null> {
    const run = async () => {
      const current = await this.getRoom(roomId);
      if (!current) return null;
      const next = change(current);
      this.rooms.set(roomId, copy(next.room));
      return next;
    };
    const done = this.queue.then(run);
    this.queue = done.catch(() => undefined);
    return done;
  }

  async nickname(userId: string, candidate: string): Promise<string> {
    const kept = this.nicknames.get(userId) ?? candidate;
    this.nicknames.set(userId, kept);
    return kept;
  }

  async block(blockerId: string, blockedId: string): Promise<void> {
    this.blocks.add(`${blockerId}:${blockedId}`);
  }

  async isBlocked(a: string, b: string): Promise<boolean> {
    return this.blocks.has(`${a}:${b}`) || this.blocks.has(`${b}:${a}`);
  }

  async report(report: DuelReportRecord): Promise<void> {
    this.reports.push(report);
  }

  async saveMatch(match: DuelMatchRecord): Promise<void> {
    this.matches.set(match.matchId, copy(match));
  }

  async matchPlayers(matchId: string): Promise<[string, string] | null> {
    return this.matches.get(matchId)?.players ?? null;
  }
}
