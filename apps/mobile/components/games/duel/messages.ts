import { DUEL_CODE_LENGTH, type DuelSessionReply } from "@ielts/shared";

export const DUEL_OFF_MESSAGE = "Đấu online đang tạm tắt.";
export const NOT_IN_ROOM_MESSAGE = "Bạn không còn ở trong phòng này. Thường là do mất mạng quá lâu.";
export const BAD_CODE_MESSAGE = `Mã phòng gồm ${DUEL_CODE_LENGTH} ký tự, không có chữ I, O và số 0, 1.`;
const NETWORK_MESSAGE = "Không làm được. Kiểm tra mạng rồi thử lại.";

const HTTP_CODES: Record<string, string> = {
  ROOM_NOT_FOUND: "Không tìm thấy phòng. Kiểm tra lại mã, hoặc phòng đã hết hạn.",
  ROOM_FULL: "Phòng đã đủ 2 người.",
  NOT_ENOUGH_WORDS: "Chủ đề này chưa đủ từ. Bạn chọn chủ đề khác nhé.",
  GAME_DISABLED: "Game đấu này đang tạm đóng. Bạn quay lại sau nhé.",
  ALREADY_IN_ROOM: "Bạn đang ở trong một trận chưa xong. Bấm “Quay lại phòng” hoặc nhập mã phòng đó để chơi tiếp.",
};

const HTTP_STATUSES: Record<number, string> = {
  400: BAD_CODE_MESSAGE,
  401: "Bạn cần đăng nhập lại.",
  404: DUEL_OFF_MESSAGE,
  429: "Bạn nhập sai mã quá nhiều lần. Đợi 1 phút rồi thử lại.",
};

export const httpMessage = (error: unknown): string => {
  const { status, code } = (error ?? {}) as { status?: number; code?: string };
  return (code ? HTTP_CODES[code] : undefined) ?? (status ? HTTP_STATUSES[status] : undefined) ?? NETWORK_MESSAGE;
};

const ACK_CODES: Record<string, string> = {
  OFFLINE: "Mất kết nối nên chưa gửi được. Bạn thử lại nhé.",
  NOT_READY: "Chưa bắt đầu được: cần đủ 2 người đang kết nối và bạn kia đã sẵn sàng.",
  NOT_OWNER: "Chỉ chủ phòng mới bắt đầu được.",
  NOT_IN_ROOM: NOT_IN_ROOM_MESSAGE,
  ROOM_CLOSED: "Phòng đã đóng.",
  TOO_LATE: "Hết giờ rồi, không kịp nữa.",
  WRONG_ROUND: "Lượt này đã qua rồi.",
  ALREADY_SUBMITTED: "Bạn đã nộp từ này rồi.",
  NO_HINTS: "Bạn đã hết gợi ý trong trận này.",
  WORD_LIMIT: "Từ này không mở thêm được. Phần còn lại bạn tự ghép nhé.",
  RATE_LIMITED: "Bạn bấm nhanh quá. Đợi vài giây rồi thử lại.",
  GAME_DISABLED: "Game đấu này đang tạm đóng nên chưa bắt đầu được.",
  NOT_YOUR_TURN: "Chưa đến lượt của bạn.",
  CARD_UNAVAILABLE: "Thẻ này chưa lật được.",
  NO_WORD: "Đoạn này không phải từ cần tìm.",
  WORD_TAKEN: "Từ này vừa có người lấy rồi.",
};

/** A hint asked for when at most one blank is not right yet opens nothing, and the server still takes it. */
export const WASTED_HINT_MESSAGE = "Từ này còn nhiều nhất 1 ô chưa đúng nên không mở chữ. Bạn tự kiểm tra nhé. Bạn đã mất 1 gợi ý.";

/** What to say when an action was refused; null when it went through. `own` holds the sentences a game words its own way. */
export const ackMessage = (reply: DuelSessionReply, own: Partial<Record<string, string>> = {}): string | null =>
  reply.ok ? null : (own[reply.code] ?? ACK_CODES[reply.code] ?? "Chưa làm được. Bạn thử lại nhé.");
