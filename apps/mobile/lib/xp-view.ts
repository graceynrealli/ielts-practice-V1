/** What the result screen knows about the XP of one run. */
export type XpReceipt =
  /** The server (or this device, for a guest) decided. */
  | { kind: "got"; xpAwarded: number; firstPass: boolean }
  /** Signed in, saved on the device, not sent yet: the number comes later. */
  | { kind: "later" }
  /** An old server that sends no XP, or a result the server refused: say nothing. */
  | { kind: "unknown" };

export interface XpLine {
  text: string;
  /** Spoken version ("Nhận thêm 20 điểm XP"). */
  accessibilityLabel: string;
  /** true for the "+X XP" line that gets the highlight. */
  gain: boolean;
}

/**
 * The XP line under the verdict (spec section 7). null = no line.
 * `receipt` null means the run is still being saved. Only a full run that passed can show XP.
 */
export const xpLine = (run: { passed: boolean; retry: boolean }, receipt: XpReceipt | null): XpLine | null => {
  if (run.retry || !run.passed) return null;
  if (receipt === null) return { text: "Đang tính XP...", accessibilityLabel: "Đang tính điểm XP", gain: false };
  switch (receipt.kind) {
    case "unknown":
      return null;
    case "later":
      return { text: "XP sẽ cập nhật khi đồng bộ", accessibilityLabel: "Điểm XP sẽ cập nhật khi đồng bộ", gain: false };
    case "got":
      if (receipt.xpAwarded > 0) {
        return { text: `+${receipt.xpAwarded} XP`, accessibilityLabel: `Nhận thêm ${receipt.xpAwarded} điểm XP`, gain: true };
      }
      if (receipt.firstPass) return null; // the level is worth 0 XP (D11)
      return {
        text: "Bạn đã nhận XP của mức này rồi",
        accessibilityLabel: "Bạn đã nhận điểm XP của mức này rồi",
        gain: false,
      };
  }
};

/** Header chip "120 XP". */
export const xpChipText = (total: number): string => `${total} XP`;
export const xpChipLabel = (total: number): string => `Tổng ${total} điểm XP`;
