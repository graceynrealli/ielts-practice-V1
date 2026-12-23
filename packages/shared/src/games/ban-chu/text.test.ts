import { describe, expect, it } from "vitest";
import { BAN_CHU } from "./config";
import { BAN_CHU_TEXT, banChuMessage } from "./text";

describe("what the player is told", () => {
  it("says nothing when the creeping ceiling deals another row", () => {
    expect(banChuMessage([{ type: "rowPushed" }])).toBe("");
  });
  it("leaves a lost heart and broken rocks to what is on screen", () => {
    expect(banChuMessage([{ type: "deadline" }, { type: "rocksCrumbled" }])).toBe("");
  });
  it("praises a cleared board and announces the bomb", () => {
    expect(banChuMessage([{ type: "boardCleared", bonus: 500 }, { type: "bombReady" }])).toBe("Sạch bảng! +500  ·  Có bóng nổ!");
  });
});

describe("the warning after a lost heart", () => {
  it("comforts and says how many are left", () => {
    expect(BAN_CHU_TEXT.heartLost(2)).toEqual({ title: "Ối, mất 1 tim!", cheer: "Cố lên nhé!" });
  });
  it("asks for care on the last heart", () => {
    expect(BAN_CHU_TEXT.heartLost(1).cheer).toBe("Tim cuối rồi!");
  });
});

describe("before the ván starts", () => {
  it("has four short rules and a short aiming hint", () => {
    expect(BAN_CHU_TEXT.rules).toEqual([
      "Bắn vào từ tiếng Anh đúng nghĩa.",
      "Đúng thì nổ cả chùm cùng màu.",
      "Đúng 4 lần liền được bóng nổ.",
      "Bóng chạm vạch mất 1 tim. Trụ hết giờ là thắng.",
    ]);
    expect(BAN_CHU_TEXT.aimHint).toBe("Kéo để ngắm, thả để bắn");
  });
});

describe("the length of a ván", () => {
  it("is 120 seconds unless an admin says otherwise", () => {
    expect(BAN_CHU.time.defaultSec).toBe(120);
  });
});
