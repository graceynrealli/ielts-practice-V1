import { describe, expect, it } from "vitest";
import { describeStyleDetail } from "./game-config-detail";

describe("describeStyleDetail", () => {
  it("names the old and new board style", () => {
    expect(describeStyleDetail({ old: { style: "cards" }, new: { style: "hive" } })).toEqual(["Kiểu: Lá bài → Tổ ong"]);
  });
  it("returns null for other entries", () => {
    expect(describeStyleDetail(null)).toBeNull();
    expect(describeStyleDetail({ old: { easy: 1 }, new: { easy: 2 } })).toBeNull();
  });
});
