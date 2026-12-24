import {
  DUEL_CODE_ALPHABET, DUEL_CODE_LENGTH, duelConfigSchema, duelRoomRefSchema, duelTicketSchema,
  type DuelCreateRoom, type DuelRoomRef, type DuelSessionReply, type DuelSessionState, type DuelSocket, type DuelView,
} from "@ielts/shared";
import { io } from "socket.io-client";
import { DUEL_PATH } from "../gate";
import { GameApiError, gameCall, gamePost } from "./client";

/** Web side of the Ghép chữ duel (FEAT-024): HTTP through the BFF, the socket, and what the screens say. */

export { DUEL_PATH };

const NOT_IN_ALPHABET = new RegExp(`[^${DUEL_CODE_ALPHABET}]`, "g");

export const normalizeCode = (input: string): string => input.toUpperCase().replace(NOT_IN_ALPHABET, "").slice(0, DUEL_CODE_LENGTH);

/** The page of one room. Opening it joins the room, so it is both the invite link and what survives a reload. */
export const invitePath = (code: string | null): string =>
  code && normalizeCode(code).length === DUEL_CODE_LENGTH ? `${DUEL_PATH}?code=${normalizeCode(code)}` : DUEL_PATH;

export const realtimeUrl = (
  // Written out in full so that Next can put the public values into the browser bundle.
  realtime: string | undefined = process.env["NEXT_PUBLIC_REALTIME_URL"],
  api: string | undefined = process.env["NEXT_PUBLIC_API_URL"],
): string => (realtime || api || "http://localhost:3001").replace(/\/+$/, "");

export const openDuelSocket = (auth: { ticket: string; roomId: string }): DuelSocket =>
  io(`${realtimeUrl()}/duel`, { auth, transports: ["websocket"], reconnection: false });

/** False on any failure: without a clear yes there is no way into the duel. */
export const getDuelEnabled = async (): Promise<boolean> => {
  try {
    return duelConfigSchema.parse(await gameCall("duel/config")).enabled;
  } catch {
    return false;
  }
};
export const createRoom = async (input: DuelCreateRoom): Promise<DuelRoomRef> => duelRoomRefSchema.parse(await gamePost("duel/rooms", input));
export const joinRoom = async (code: string): Promise<DuelRoomRef> => duelRoomRefSchema.parse(await gamePost("duel/rooms/join", { code }));
export const getTicket = async (): Promise<string> => duelTicketSchema.parse(await gamePost("duel/ticket", {})).ticket;

const HTTP_TEXT: Record<string, string> = {
  ROOM_NOT_FOUND: "Không tìm thấy phòng. Bạn kiểm tra lại mã, hoặc nhờ bạn mình tạo phòng mới.",
  ROOM_FULL: "Phòng này đã đủ 2 người.",
  NOT_ENOUGH_WORDS: "Chủ đề này chưa đủ từ. Bạn chọn chủ đề khác nhé.",
  ALREADY_IN_ROOM: "Bạn đang ở một trận chưa xong. Nhập lại mã phòng đó để chơi tiếp, hoặc đợi trận kết thúc.",
};

export const duelErrorText = (error: unknown): string => {
  if (error instanceof GameApiError) {
    const known = error.code ? HTTP_TEXT[error.code] : undefined;
    if (known) return known;
    if (error.status === 429) return "Bạn nhập sai mã quá nhiều lần. Chờ 1 phút rồi thử lại nhé.";
    if (error.status === 404) return "Chế độ đấu đôi đang tạm đóng. Bạn quay lại sau nhé.";
  }
  return "Chưa kết nối được. Bạn kiểm tra mạng rồi thử lại.";
};

/** What to tell the player when the server refused an action; null when it went through. */
export const duelAckText = (reply: DuelSessionReply): string | null => {
  if (reply.ok) return null;
  if (reply.code === "OFFLINE") return "Chưa gửi được. Bạn kiểm tra mạng rồi bấm lại nhé.";
  if (reply.code === "NOT_READY") return "Chưa bắt đầu được. Bạn kia cần đang kết nối và bấm Sẵn sàng.";
  if (reply.code === "RATE_LIMITED") return "Bạn bấm nhanh quá. Chờ vài giây rồi thử lại.";
  return "Chưa làm được. Bạn thử lại nhé.";
};

export type DuelStage = "connecting" | "offline" | "gone" | "replaced" | "left" | "closed" | "waiting" | "countdown" | "match";

/** Which screen to show. A dropped connection keeps the last screen, which then says it is reconnecting. */
export const duelStage = ({ status, view }: DuelSessionState): DuelStage => {
  if (status === "gone" || status === "replaced" || status === "left") return status;
  if (!view) return status === "offline" ? "offline" : "connecting";
  if (view.roomStatus === "closed" || view.roomStatus === "expired") return "closed";
  if (!view.match) return "waiting";
  return view.match.status === "countdown" ? "countdown" : "match";
};

export const roomSeats = (view: DuelView) => {
  const me = view.players.find((player) => player.seat === view.you) ?? null;
  const other = view.players.find((player) => player.seat !== view.you) ?? null;
  const isOwner = me?.owner === true;
  return { me, other, isOwner, canStart: isOwner && other !== null && other.connected && other.ready };
};
