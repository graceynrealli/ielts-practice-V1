import { describe, expect, it } from "vitest";
import { bulkReport, EMPTY_VOCAB_FILTER, hasVocabFilter, pageCount, vocabListQuery } from "./vocab-list";

describe("admin vocabulary list", () => {
  it("sends only the filters that are set", () => {
    expect(vocabListQuery(EMPTY_VOCAB_FILTER, 1)).toBe("?page=1");
    expect(vocabListQuery({ q: "  bánh mì ", level: "A1", topic: "food", status: "draft", unreviewed: true }, 3)).toBe(
      "?q=b%C3%A1nh+m%C3%AC&level=A1&topic=food&status=draft&unreviewed=true&page=3",
    );
  });

  it("knows whether anything is filtered", () => {
    expect(hasVocabFilter(EMPTY_VOCAB_FILTER)).toBe(false);
    expect(hasVocabFilter({ ...EMPTY_VOCAB_FILTER, q: "  " })).toBe(false);
    expect(hasVocabFilter({ ...EMPTY_VOCAB_FILTER, unreviewed: true })).toBe(true);
  });

  it("has at least one page", () => {
    expect(pageCount(0, 50)).toBe(1);
    expect(pageCount(50, 50)).toBe(1);
    expect(pageCount(51, 50)).toBe(2);
  });

  it("reports how many words were done and names those that were not (spec section 5)", () => {
    const words = [{ id: "1", word: "mother" }, { id: "2", word: "uncle" }, { id: "3", word: "aunt" }];
    expect(bulkReport("review", { done: ["1", "2"], failed: [] }, words)).toEqual({ done: "Đã rà 2 từ.", failed: [] });
    expect(bulkReport("publish", { done: ["1"], failed: [{ id: "2", reason: "stale" }, { id: "3", reason: "wrong_status" }] }, words)).toEqual({
      done: "Đã xuất bản 1 từ.",
      failed: ["uncle: vừa được người khác sửa", "aunt: trạng thái hiện tại không cho phép"],
    });
    expect(bulkReport("hide", { done: [], failed: [{ id: "9", reason: "not_found" }] }, words)).toEqual({ done: "Đã ẩn 0 từ.", failed: ["9: không còn từ này"] });
  });
});
