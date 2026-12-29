import { Injectable } from "@nestjs/common";
import { GHEPCHU_DUEL_RULES as RULES, type DuelTicket } from "@ielts/shared";
import { createHash, randomBytes } from "node:crypto";

const hashOf = (ticket: string): string => createHash("sha256").update(ticket).digest("hex");

/**
 * One-time tickets that let a socket say who it is, so no access token ever reaches web JavaScript (ADR 0006).
 * Kept in memory: there is one instance, and a ticket lives for a minute.
 */
@Injectable()
export class TicketService {
  private readonly tickets = new Map<string, { userId: string; expiresAt: number }>();

  issue(userId: string, now = Date.now()): DuelTicket {
    for (const [hash, entry] of this.tickets) if (entry.expiresAt <= now) this.tickets.delete(hash);
    const ticket = randomBytes(32).toString("base64url");
    const expiresAt = now + RULES.ticketTtlMs;
    this.tickets.set(hashOf(ticket), { userId, expiresAt });
    return { ticket, expiresAt: new Date(expiresAt).toISOString() };
  }

  /** The user id, once; null for an unknown, used or old ticket. */
  redeem(ticket: string, now = Date.now()): string | null {
    const hash = hashOf(ticket);
    const entry = this.tickets.get(hash);
    this.tickets.delete(hash);
    return entry && entry.expiresAt > now ? entry.userId : null;
  }
}
