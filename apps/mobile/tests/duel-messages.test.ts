import { ApiError } from "@ielts/shared";

import { extractCode, inviteMessage } from "../components/games/ghepchu/duel/invite";
import { ackMessage, httpMessage } from "../components/games/ghepchu/duel/messages";

describe("duel messages", () => {
  it.each([
    [new ApiError(404, "x", "ROOM_NOT_FOUND"), "Không tìm thấy phòng"],
    [new ApiError(409, "x", "ROOM_FULL"), "đủ 2 người"],
    [new ApiError(409, "x", "NOT_ENOUGH_WORDS"), "chưa đủ từ"],
    [new ApiError(409, "x", "ALREADY_IN_ROOM"), "trận chưa xong"],
    [new ApiError(429, "x"), "1 phút"],
    [new ApiError(404, "x"), "tạm tắt"],
    [new ApiError(401, "x"), "đăng nhập lại"],
    [new TypeError("offline"), "Kiểm tra mạng"],
  ])("explains %p in Vietnamese", (error, text) => {
    expect(httpMessage(error)).toContain(text);
  });

  it("explains a refused socket action", () => {
    expect(ackMessage({ ok: true })).toBeNull();
    expect(ackMessage({ ok: false, code: "OFFLINE" })).toContain("Mất kết nối");
    expect(ackMessage({ ok: false, code: "NOT_READY" })).toContain("sẵn sàng");
  });

  it.each([
    ["k7m 2qx", "K7M2QX"],
    ["K7M-2QX", "K7M2QX"],
    ["https://ielts.example/games/ghepchu/duel?code=k7m2qx", "K7M2QX"],
    ["Đấu Ghép chữ với mình nhé! Mã phòng: K7M2QX\nChơi trên web: https://ielts.example/games/ghepchu/duel?code=K7M2QX", "K7M2QX"],
    ["abc", "ABC"],
  ])("reads the code from %p", (text, code) => {
    expect(extractCode(text)).toBe(code);
  });

  it("invites with a web link when the web address is set, with the code alone otherwise", () => {
    expect(inviteMessage("K7M2QX", "https://ielts.example/")).toContain("https://ielts.example/games/ghepchu/duel?code=K7M2QX");
    expect(inviteMessage("K7M2QX", "https://ielts.example/")).toContain("K7M2QX");
    expect(inviteMessage("K7M2QX", undefined)).toContain("K7M2QX");
    expect(inviteMessage("K7M2QX", "  ")).not.toContain("/games/");
  });
});
