import { describe, expect, it } from "vitest";
import { deckIssues, draftFromContent, emptyLessonDraft, parseDraft, suggestDeckId, type LessonDraft } from "./course-draft";

const card = (word: string) => ({ word, pos: "noun" as const, ipa: "kæt", meaningVi: "mèo", noteVi: "", examples: [{ en: "A cat.", vi: "Con mèo." }] });
const draft = (): LessonDraft => ({ title: "Con vật", cards: ["cat", "dog", "hen", "pig"].map(card) });
const issuesOf = (value: LessonDraft) => {
  const parsed = parseDraft(value);
  return "issues" in parsed ? parsed.issues : [];
};

describe("parseDraft", () => {
  it("starts a lesson with the smallest number of cards it may have", () => {
    expect(emptyLessonDraft().cards).toHaveLength(4);
    expect(emptyLessonDraft().cards[0]?.examples).toHaveLength(1);
  });

  it("trims the text, drops an empty note and takes the slashes off the IPA", () => {
    const value = draft();
    value.cards[0] = { ...card("  cat "), ipa: " /kæt/ " };
    const parsed = parseDraft(value);
    expect("content" in parsed && parsed.content.cards[0]).toEqual({ word: "cat", pos: "noun", ipa: "kæt", meaningVi: "mèo", examples: [{ en: "A cat.", vi: "Con mèo." }] });
  });

  it("names each empty field in Vietnamese, at its own place", () => {
    expect(issuesOf({ title: " ", cards: emptyLessonDraft().cards })).toEqual(expect.arrayContaining([
      { path: "title", message: "Không được để trống" },
      { path: "cards.0.word", message: "Không được để trống" },
      { path: "cards.0.examples.0.vi", message: "Không được để trống" },
    ]));
  });

  it("says only that an untouched card is empty", () => {
    const messages = issuesOf(emptyLessonDraft()).map((i) => i.message);
    expect(new Set(messages)).toEqual(new Set(["Không được để trống"]));
    expect(issuesOf(emptyLessonDraft()).filter((i) => i.path === "cards.1.word")).toHaveLength(1);
    expect(issuesOf(emptyLessonDraft()).filter((i) => i.path === "cards.0.ipa")).toHaveLength(1);
  });

  it("reports a long text, a wrong IPA sign, a repeated card and too few cards", () => {
    const value = draft();
    value.cards[1] = card("cat");
    value.cards[2] = { ...card("x".repeat(41)), ipa: "k:t" };
    expect(issuesOf(value)).toEqual(expect.arrayContaining([
      { path: "cards.1.word", message: 'Trùng thẻ "cat"' },
      { path: "cards.2.word", message: "Tối đa 40 ký tự" },
      { path: "cards.2.ipa", message: "IPA có ký tự ngoài bộ cho phép (không ghi dấu /)" },
    ]));
    expect(issuesOf({ ...draft(), cards: draft().cards.slice(0, 3) })).toContainEqual({ path: "cards", message: "Cần ít nhất 4 thẻ" });
  });

  it("opens a saved lesson and gives it back unchanged", () => {
    const parsed = parseDraft(draft());
    if (!("content" in parsed)) throw new Error("expected content");
    expect(parseDraft(draftFromContent(parsed.content))).toEqual(parsed);
  });
});

describe("a new deck", () => {
  it("suggests an id from the level and the Vietnamese title", () => {
    expect(suggestDeckId("A2", "Đồ ăn & Uống")).toBe("cefr-a2-do-an-uong");
  });

  it("refuses an id with other signs, an empty title and an order below 1", () => {
    const deck = { id: "Bộ 1", level: "A1" as const, title: "", order: 0 };
    expect(deckIssues(deck).map((i) => i.path)).toEqual(["deck.id", "deck.title", "deck.order"]);
    expect(deckIssues({ ...deck, id: "moi", title: "x", order: 1 })).toEqual([]);
    expect(deckIssues({ ...deck, id: "moi", title: "x", order: 1.5 })).toEqual([{ path: "deck.order", message: "Phải là số nguyên" }]);
  });
});
