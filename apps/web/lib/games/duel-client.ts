import {
  DUEL_CODE_ALPHABET, DUEL_CODE_LENGTH, duelConfigSchema, duelRoomRefSchema, duelTicketSchema,
  type DuelAuth, type DuelCreateRoom, type DuelGame, type DuelReportInput, type DuelRoomRef, type DuelRoomView, type DuelSessionReply, type DuelSessionState, type DuelSocket,
} from "@ielts/shared";
import { io } from "socket.io-client";
import { DUEL_PATH, DUEL_PATHS } from "../gate";
import type { StorageLike } from "../local-store";
import { GameApiError, gameCall, gamePost } from "./client";

/** Web side of the duels (FEAT-024, FEAT-029): HTTP through the BFF, the socket, and what the screens say. */

export { DUEL_PATH };

const NOT_IN_ALPHABET = new RegExp(`[^${DUEL_CODE_ALPHABET}]`, "g");

const CODE_IN_LINK = /[?&]code=([^&#\s]*)/i;

/** The code from what was typed or pasted: a code, or a whole invite link (or the message carrying it). */
export const normalizeCode = (input: string): string => {
  const linked = CODE_IN_LINK.exec(input)?.[1];
  // A link without a code would otherwise turn into the letters of its address.
  const typed = linked ?? (input.includes("://") ? "" : input);
  return typed.toUpperCase().replace(NOT_IN_ALPHABET, "").slice(0, DUEL_CODE_LENGTH);
};

const LAST_ROOM_KEY = "ielts-duel-room";

/** Where this device was last seated, to offer the way back to a match that is still running. */
export const rememberRoom = (code: string, storage: StorageLike = window.localStorage): void => {
  try {
    storage.setItem(LAST_ROOM_KEY, code);
  } catch {
    // Private mode or a full disk: the player can still type the code.
  }
};

export const lastRoom = (storage: StorageLike = window.localStorage): string | null => {
  try {
    const code = storage.getItem(LAST_ROOM_KEY);
    return code && normalizeCode(code) === code && code.length === DUEL_CODE_LENGTH ? code : null;
  } catch {
    return null;
  }
};

/** The avatar is the first letter of the nickname (spec section 4). */
export const avatarText = (nickname: string): string => nickname.charAt(0).toUpperCase();

/** The page of one room. Opening it joins the room, so it is both the invite link and what survives a reload. */
export const invitePath = (code: string | null, game: DuelGame = "ghepchu"): string =>
  code && normalizeCode(code).length === DUEL_CODE_LENGTH ? `${DUEL_PATHS[game]}?code=${normalizeCode(code)}` : DUEL_PATHS[game];

export const realtimeUrl = (
  // Written out in full so that Next can put the public values into the browser bundle.
  realtime: string | undefined = process.env["NEXT_PUBLIC_REALTIME_URL"],
  api: string | undefined = process.env["NEXT_PUBLIC_API_URL"],
): string => (realtime || api || "http://localhost:3001").replace(/\/+$/, "");

export const openDuelSocket = (auth: DuelAuth): DuelSocket =>
  io(`${realtimeUrl()}/duel`, { auth, transports: ["websocket"], reconnection: false });

/** All off when the API says so (or does not know the duel yet). Throws when it cannot be asked: the caller tries again. */
export const getDuelGames = async (): Promise<Record<DuelGame, boolean>> => {
  try {
    return duelConfigSchema.parse(await gameCall("duel/config")).games;
  } catch (error) {
    if (error instanceof GameApiError && error.status === 404) return { ghepchu: false, memory: false, wordsearch: false };
    throw error;
  }
};
/** Whether Ghép chữ can be played as a duel. */
export const getDuelEnabled = async (): Promise<boolean> => (await getDuelGames()).ghepchu;
export const createRoom = async (input: DuelCreateRoom): Promise<DuelRoomRef> => duelRoomRefSchema.parse(await gamePost("duel/rooms", input));
/** `games` are the ones this build can show; left out, the server assumes only Ghép chữ. */
export const joinRoom = async (code: string, games?: readonly DuelGame[]): Promise<DuelRoomRef> =>
  duelRoomRefSchema.parse(await gamePost("duel/rooms/join", { code, ...(games ? { games } : {}) }));
export const reportOpponent = (input: DuelReportInput): Promise<void> => gamePost<void>("duel/reports", input);
export const getTicket = async (): Promise<string> => duelTicketSchema.parse(await gamePost("duel/ticket", {})).ticket;

const HTTP_TEXT: Record<string, string> = {
  ROOM_NOT_FOUND: "Không tìm thấy phòng. Bạn kiểm tra lại mã, hoặc nhờ bạn mình tạo phòng mới.",
  ROOM_FULL: "Phòng này đã đủ 2 người.",
  NOT_ENOUGH_WORDS: "Chủ đề này chưa đủ từ. Bạn chọn chủ đề khác nhé.",
  GAME_DISABLED: "Game đấu này đang tạm đóng. Bạn quay lại sau nhé.",
  ALREADY_IN_ROOM: "Bạn đang ở một trận chưa xong. Quay lại phòng đó để chơi tiếp, hoặc đợi trận kết thúc.",
};

export const isAlreadyInRoom = (error: unknown): boolean => error instanceof GameApiError && error.code === "ALREADY_IN_ROOM";

export const duelErrorText = (error: unknown): string => {
  if (error instanceof GameApiError) {
    const known = error.code ? HTTP_TEXT[error.code] : undefined;
    if (known) return known;
    if (error.status === 429) return "Bạn nhập sai mã quá nhiều lần. Chờ 1 phút rồi thử lại nhé.";
    if (error.status === 404) return "Chế độ đấu đôi đang tạm đóng. Bạn quay lại sau nhé.";
  }
  return "Chưa kết nối được. Bạn kiểm tra mạng rồi thử lại.";
};

const ACK_TEXT: Partial<Record<string, string>> = {
  OFFLINE: "Chưa gửi được. Bạn kiểm tra mạng rồi bấm lại nhé.",
  NOT_READY: "Chưa bắt đầu được. Bạn kia cần đang kết nối và bấm Sẵn sàng.",
  RATE_LIMITED: "Bạn bấm nhanh quá. Chờ vài giây rồi thử lại.",
  TOO_LATE: "Hết giờ rồi.",
  NO_HINTS: "Bạn đã hết gợi ý của trận này.",
  WORD_LIMIT: "Từ này không mở thêm được. Phần còn lại bạn tự ghép nhé.",
  ALREADY_SUBMITTED: "Bạn đã nộp từ này rồi.",
  INCOMPLETE: "Bạn điền đủ các ô rồi mới nộp được.",
  WRONG_ROUND: "Lượt này đã qua rồi.",
  GAME_DISABLED: "Game đấu này đang tạm đóng nên chưa bắt đầu được.",
  NOT_YOUR_TURN: "Chưa đến lượt của bạn.",
  CARD_UNAVAILABLE: "Thẻ này chưa lật được.",
  NO_WORD: "Đoạn này không phải từ cần tìm.",
  WORD_TAKEN: "Từ này vừa có người lấy rồi.",
};

/**
 * What to tell the player when the server refused an action; null when it went through. `own` holds the sentences a game
 * words its own way.
 */
export const duelAckText = (reply: DuelSessionReply, own: Partial<Record<string, string>> = {}): string | null => {
  if (reply.ok) return null;
  return own[reply.code] ?? ACK_TEXT[reply.code] ?? "Chưa làm được. Bạn thử lại nhé.";
};

export type DuelStage = "connecting" | "offline" | "gone" | "replaced" | "left" | "off" | "closed" | "waiting" | "countdown" | "match";

/** Which screen to show. A dropped connection keeps the last screen, which then says it is reconnecting. */
export const duelStage = ({ status, view }: DuelSessionState<DuelRoomView>): DuelStage => {
  if (status === "gone" || status === "replaced" || status === "left") return status;
  if (status === "closed") return "off";
  if (!view) return status === "offline" ? "offline" : "connecting";
  if (view.roomStatus === "closed" || view.roomStatus === "expired") return "closed";
  if (!view.match) return "waiting";
  return view.match.status === "countdown" ? "countdown" : "match";
};

export const roomSeats = <V extends DuelRoomView>(view: V) => {
  const players: V["players"][number][] = view.players;
  const me = players.find((player) => player.seat === view.you) ?? null;
  const other = players.find((player) => player.seat !== view.you) ?? null;
  const isOwner = me?.owner === true;
  return { me, other, isOwner, canStart: isOwner && other !== null && other.connected && other.ready };
};
