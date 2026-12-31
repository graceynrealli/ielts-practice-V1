import assert from "node:assert/strict";
import { test } from "node:test";
import { applyOverrides, buildDeck, creditsFor, forms, hasHeadword, normalizeIpa, parseModelLine, resolveExample } from "./lib.mjs";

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
    en: "I see a dog.", vi: "Tôi thấy chó.",
  });
  assert.deepEqual(resolveExample("#1~Tôi thấy một con chó.", cands), { en: "I see a dog.", vi: "Tôi thấy một con chó." });
  assert.deepEqual(resolveExample("A dog.~Một con chó.", cands), { en: "A dog.", vi: "Một con chó." });
  assert.equal(resolveExample("#2", cands), null);
  assert.equal(resolveExample("A dog.", cands), null);
});

const card = (word, topic, rank = 0) => ({ topic, rank, card: { word } });
const meta = { id: "cefr-a1-basic", level: "A1", title: "Từ vựng cơ bản A1", order: 1 };

test("one deck: the first lesson, then the topics in their order, common words first", () => {
  const items = Array.from({ length: 26 }, (_, i) => card(`w${i}`, "food", i)).reverse()
    .concat(["p1", "p2", "p3", "p4"].map((w) => card(w, "people")));
  const firstLesson = { title: "Chào hỏi", cards: [{ word: "hello" }] };
  const file = buildDeck(items, { deck: meta, firstLesson });
  assert.deepEqual(file.deck, meta);
  assert.deepEqual(file.lessons.map((l) => [l.order, l.title, l.cards.length]), [
    [1, "Chào hỏi", 1], [2, "Con người", 4], [3, "Đồ ăn, thức uống", 12], [4, "Đồ ăn, thức uống", 14],
  ]);
  assert.equal(file.lessons[2].cards[0].word, "w0");
});

test("a topic too small for a lesson is moved to the basics lessons", () => {
  const items = ["a", "b"].map((w) => card(w, "body")).concat(["c", "d", "e"].map((w) => card(w, "basics")));
  const file = buildDeck(items, { deck: meta });
  assert.deepEqual(file.lessons.map((l) => [l.order, l.title, l.cards.length]), [[1, "Từ chức năng và từ thông dụng", 5]]);
});

test("hand corrections replace card fields and must all be used", () => {
  const items = [{ topic: "basics", card: { word: "wind", pos: "noun", ipa: "waɪnd", noteVi: "x" } }];
  assert.deepEqual(applyOverrides(items, { "wind|noun": { ipa: "wɪnd", noteVi: "" } })[0].card, { word: "wind", pos: "noun", ipa: "wɪnd" });
  assert.throws(() => applyOverrides(items, { "wind|verb": { ipa: "waɪnd" } }), /wind\|verb/);
});

test("a copied Tatoeba sentence or translation is still credited", () => {
  const candidates = [{ id: 1, en: "I run home.", author: "a", vi: { id: 2, text: "Tôi chạy về nhà.", author: "b" } }];
  assert.deepEqual(creditsFor([{ en: "I run home", vi: "Tôi chạy về nhà!" }], candidates), [{ id: 1, author: "a" }, { id: 2, author: "b" }]);
  assert.deepEqual(creditsFor([{ en: "I walk.", vi: "Tôi đi bộ." }], candidates), []);
});
