/** What the server (or this device, for a guest) granted for one attempt. */
export interface XpReceipt {
  xpAwarded: number;
  firstPass: boolean;
  /** Total XP after this attempt, when known. */
  totalXp: number | null;
}

/** The XP part of the result screen (spec section 7). */
export type XpLine =
  | { kind: "none" }
  | { kind: "saving" }
  | { kind: "earned"; xp: number }
  | { kind: "already" }
  | { kind: "pending" };

/**
 * Reads the body of `POST /me/attempts`. An older API sends only `id`: that is "no receipt" (null), not
 * "already received", so the result screen stays quiet instead of showing a wrong line.
 */
export const parseReceipt = (raw: unknown): XpReceipt | null => {
  if (typeof raw !== "object" || raw === null) return null;
  const body = raw as Record<string, unknown>;
  const { xpAwarded, firstPass, totalXp } = body;
  if (typeof firstPass !== "boolean" || typeof xpAwarded !== "number" || !Number.isInteger(xpAwarded) || xpAwarded < 0) return null;
  return { xpAwarded, firstPass, totalXp: typeof totalXp === "number" && Number.isInteger(totalXp) && totalXp >= 0 ? totalXp : null };
};

export const NO_XP_LINE: XpLine = { kind: "none" };

/**
 * Only a full run that passed can show XP. With a receipt the server decides: first pass with XP > 0 shows
 * "+X XP", first pass with 0 shows nothing (D11), a repeat says it was already received. Without a receipt
 * the line waits ("saving") or says it will update after sync ("pending").
 */
export const xpLineFor = (input: {
  mode: "full" | "retry";
  passed: boolean;
  receipt: XpReceipt | null;
  sync: "saving" | "pending" | "idle";
}): XpLine => {
  const { mode, passed, receipt, sync } = input;
  if (mode !== "full" || !passed) return NO_XP_LINE;
  if (receipt) {
    if (!receipt.firstPass) return { kind: "already" };
    return receipt.xpAwarded > 0 ? { kind: "earned", xp: receipt.xpAwarded } : NO_XP_LINE;
  }
  if (sync === "saving") return { kind: "saving" };
  if (sync === "pending") return { kind: "pending" };
  return NO_XP_LINE;
};

export const xpLineText = (line: XpLine): string | null => {
  switch (line.kind) {
    case "earned":
      return `Nhận thêm ${line.xp} điểm XP`;
    case "already":
      return "Bạn đã nhận XP của cấp này rồi";
    case "saving":
      return "Đang tính XP...";
    case "pending":
      return "XP sẽ cập nhật khi đồng bộ";
    case "none":
      return null;
  }
};
