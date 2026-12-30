import assert from "node:assert/strict";
import { test } from "node:test";
import { applyOverrides, buildDecks, forms, hasHeadword, normalizeIpa, parseModelLine, resolveExample } from "./lib.mjs";

test("IPA is written the way lesson 1 writes it", () => {
  assert.equal(normalizeIpa("/həˈɫoʊ/", "hello"), "həˈloʊ");
  assert.equal(normalizeIpa("/ˈfɹəm/", "from"), "frʌm");
  assert.equal(normalizeIpa("/ˈsəbˌweɪ/", "subway"), "ˈsʌbˌweɪ");
  assert.equal(normalizeIpa("/ˈðə/", "the"), "ðə");
  assert.equal(normalizeIpa("/ˈhwɪtʃ/", "which"), "wɪtʃ");
});

test("headword is found in its usual forms, as whole words", () => {
  assert.ok(forms("stop").has("stopped"));
  assert.ok(hasHeadword("She studies here.", "study"));
  assert.ok(hasHeadword("I like ice cream.", "ice cream"));
  assert.ok(!hasHeadword("The catalog is new.", "cat"));
});

test("a model line has seven fields and a known topic", () => {
  assert.deepEqual(parseModelLine("2|food||quả trứng|Ghi chú.|#1|I eat an egg.~Tôi ăn trứng."), {
    n: 2, topic: "food", rare: false, meaningVi: "quả trứng", noteVi: "Ghi chú.", examples: ["#1", "I eat an egg.~Tôi ăn trứng."],
  });
  // The model writes one pipe too many when it has no note.
  assert.deepEqual(parseModelLine("3|work||đầu bếp|||#2|#4").examples, ["#2", "#4"]);
  assert.equal(parseModelLine("3|work||đầu bếp|Ghi chú.||#2|#4"), null);
  assert.equal(parseModelLine("2|cars||x||#1|#2"), null);
  assert.equal(parseModelLine("2|food||x|#1"), null);
});

test("an example either picks a candidate or brings its own sentence", () => {
  const cands = [{ id: 7, en: "I see a dog.", author: "a", vi: { id: 9, text: "Tôi thấy chó.", author: "b" } }];
  assert.deepEqual(resolveExample("#1", cands), {
    en: "I see a dog.", vi: "Tôi thấy chó.", credit: { en: { id: 7, author: "a" }, vi: { id: 9, author: "b" } },
  });
  assert.deepEqual(resolveExample("#1~Tôi thấy một con chó.", cands).credit, { en: { id: 7, author: "a" } });
  assert.deepEqual(resolveExample("A dog.~Một con chó.", cands), { en: "A dog.", vi: "Một con chó.", credit: null });
  assert.equal(resolveExample("#2", cands), null);
  assert.equal(resolveExample("A dog.", cands), null);
});

test("decks group by topic, common words first, no lesson under four cards", () => {
  const card = (word, topic, rank) => ({ topic, rank, card: { word } });
  const items = Array.from({ length: 26 }, (_, i) => card(`w${i}`, "food", i)).reverse();
  const [deck] = buildDecks(items, { level: "A1", firstOrder: 2 });
  assert.deepEqual(deck.deck, { id: "a1-food", level: "A1", title: "Đồ ăn, thức uống", order: 2 });
  assert.deepEqual(deck.lessons.map((l) => l.cards.length), [12, 14]);
  assert.equal(deck.lessons[0].cards[0].word, "w0");
});

test("a topic too small for a lesson is moved to the basics deck", () => {
  const items = ["a", "b"].map((word, i) => ({ topic: "body", rank: i, card: { word } }))
    .concat(["c", "d", "e"].map((word, i) => ({ topic: "basics", rank: i, card: { word } })));
  const decks = buildDecks(items, { level: "A1", firstOrder: 2 });
  assert.deepEqual(decks.map((d) => d.deck.id), ["a1-basics"]);
  assert.equal(decks[0].lessons[0].cards.length, 5);
});

test("hand corrections replace card fields and must all be used", () => {
  const items = [{ topic: "basics", card: { word: "wind", pos: "noun", ipa: "waɪnd", noteVi: "x" } }];
  assert.deepEqual(applyOverrides(items, { "wind|noun": { ipa: "wɪnd", noteVi: "" } })[0].card, { word: "wind", pos: "noun", ipa: "wɪnd" });
  assert.throws(() => applyOverrides(items, { "wind|verb": { ipa: "waɪnd" } }), /wind\|verb/);
});
