import { splitBold } from "../lib/inline-text";

describe("splitBold", () => {
  it("splits bold parts", () => {
    expect(splitBold("a **b** c")).toEqual([
      { text: "a ", bold: false },
      { text: "b", bold: true },
      { text: " c", bold: false },
    ]);
  });
  it("returns plain text unchanged", () => {
    expect(splitBold("hello")).toEqual([{ text: "hello", bold: false }]);
  });
  it("keeps an unclosed marker as plain text", () => {
    expect(splitBold("a **b")).toEqual([{ text: "a **b", bold: false }]);
  });
  it("handles text starting with bold", () => {
    expect(splitBold("**x** y")).toEqual([
      { text: "x", bold: true },
      { text: " y", bold: false },
    ]);
  });
});
