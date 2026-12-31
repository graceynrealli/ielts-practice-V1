/** Pure rules of the course card builder (FEAT-034). */

export const TOPICS = {
  people: "Con người", body: "Cơ thể, sức khoẻ", home: "Nhà cửa, đồ dùng", food: "Đồ ăn, thức uống",
  school: "Trường học", work: "Công việc", town: "Phố phường, dịch vụ", travel: "Đi lại, du lịch",
  time: "Thời gian", numbers: "Số đếm, số lượng", nature: "Thiên nhiên, động vật", leisure: "Giải trí, sở thích",
  feelings: "Cảm xúc, tính cách", actions: "Hành động thường ngày", describing: "Miêu tả sự vật", basics: "Từ chức năng và từ thông dụng",
};
const FALLBACK_TOPIC = "basics";
const LESSON_SIZE = 12;
const MIN_LESSON_SIZE = 4;

const IRREGULAR = {
  be: "am is are was were been being", have: "has had having", do: "does did done doing", go: "goes went gone",
  get: "got gotten getting", make: "made making", say: "said", come: "came coming", see: "saw seen",
  take: "took taken taking", give: "gave given giving", know: "knew known", think: "thought", find: "found",
  tell: "told", leave: "left", feel: "felt", put: "putting", run: "ran running", write: "wrote written writing",
  eat: "ate eaten", drink: "drank drunk", buy: "bought", bring: "brought", sit: "sat sitting", sleep: "slept",
  speak: "spoke spoken", swim: "swam swimming", stand: "stood", teach: "taught", sing: "sang sung",
  drive: "drove driven driving", fly: "flew flown flies", meet: "met", pay: "paid", begin: "began begun beginning",
  man: "men", woman: "women", child: "children", foot: "feet", tooth: "teeth", person: "people",
  good: "better best", bad: "worse worst", wear: "wore worn", sell: "sold", send: "sent", spend: "spent",
  build: "built", win: "won winning", lose: "lost", draw: "drew drawn", ride: "rode ridden riding",
  wake: "woke woken waking", break: "broke broken", choose: "chose chosen", fall: "fell fallen", grow: "grew grown",
  hear: "heard", hold: "held", keep: "kept", mean: "meant", read: "reading", understand: "understood",
};

/** Spellings that count as the word. Generous on purpose: it only checks that a sentence shows the word. */
export const forms = (word) => {
  const w = word.toLowerCase();
  const out = new Set([w, ...["s", "es", "ed", "d", "ing", "er", "est", "'s"].map((s) => w + s)]);
  if (w.endsWith("e")) for (const f of [`${w.slice(0, -1)}ing`, `${w}r`, `${w}st`]) out.add(f);
  if (/[^aeiou]y$/.test(w)) for (const s of ["ies", "ied", "ier", "iest", "ily"]) out.add(w.slice(0, -1) + s);
  if (/[^aeiou][aeiou][^aeiouwxy]$/.test(w)) for (const s of ["ed", "ing", "er", "est"]) out.add(w + w.at(-1) + s);
  for (const f of (IRREGULAR[w] ?? "").split(" ").filter(Boolean)) out.add(f);
  return out;
};

export const tokens = (text) => text.toLowerCase().replaceAll("’", "'").match(/[a-z']+/g) ?? [];

/** True when the sentence shows the word, or every part of a multi-word headword in order. */
export const hasHeadword = (sentence, word) => {
  const parts = word.toLowerCase().split(/[ -]+/).map(forms);
  const said = tokens(sentence.replaceAll("-", " "));
  return said.some((_, start) => parts.every((set, i) => set.has(said[start + i])));
};

const VOWEL = /aɪ|aʊ|ɔɪ|eɪ|oʊ|[iɪeɛæɑɔʊuʌəɝɚ]/g;
const WEAK_WORDS = new Set(["a", "an", "the"]);

/** ipa-dict (en_US) notation to the course's: no slashes, plain l and r, stressed schwa as ʌ. */
export const normalizeIpa = (raw, word) => {
  let ipa = raw.trim().replaceAll("/", "").replaceAll("ɫ", "l").replaceAll("ɹ", "r").replace(/^([ˈˌ]?)hw/, "$1w");
  const weak = WEAK_WORDS.has(word.toLowerCase());
  if (!weak) ipa = ipa.replace(/([ˈˌ][^aeiouɑɔɛɪʊʌəæɝɚˈˌ]*)ə/g, "$1ʌ");
  if ((ipa.match(VOWEL) ?? []).length === 1) {
    ipa = ipa.replaceAll("ˈ", "");
    if (!weak) ipa = ipa.replace("ə", "ʌ");
  }
  return ipa;
};

/** Hand corrections, keyed `word|pos`. A key that matches no card is a mistake, so it throws. */
export const applyOverrides = (items, overrides) => {
  const unused = new Set(Object.keys(overrides));
  const result = items.map((item) => {
    const key = `${item.card.word}|${item.card.pos}`;
    if (!overrides[key]) return item;
    unused.delete(key);
    const card = Object.fromEntries(Object.entries({ ...item.card, ...overrides[key] }).filter(([, v]) => v !== ""));
    return { ...item, card };
  });
  if (unused.size) throw new Error(`overrides match no card: ${[...unused].join(", ")}`);
  return result;
};

/** `number|topic|flag|meaning|note|example|example`, or null when the line does not have that shape. */
export const parseModelLine = (line) => {
  const parts = line.split("|").map((p) => p.trim());
  if (parts.length === 8 && !parts[4] && !parts[5]) parts.splice(5, 1);
  const [n, topic, flag, meaningVi, noteVi, ...examples] = parts;
  if (parts.length !== 7 || !/^\d+$/.test(n) || !(topic in TOPICS) || !meaningVi) return null;
  return { n: Number(n), topic, rare: flag === "rare", meaningVi, noteVi, examples };
};

/** `#k`, `#k~translation` or `sentence~translation`. */
export const resolveExample = (spec, candidates) => {
  const [first = "", own = ""] = spec.split("~").map((p) => p.trim());
  const picked = /^#(\d+)$/.exec(first);
  if (!picked) return first && own ? { en: first, vi: own } : null;
  const candidate = candidates[Number(picked[1]) - 1];
  const vi = own || candidate?.vi?.text;
  if (!candidate || !vi) return null;
  return { en: candidate.en, vi };
};

const plain = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/**
 * Finds the Tatoeba sentences behind the examples of the final cards. The model sometimes copies a candidate instead of
 * naming it, so attribution goes by the text, not by how the line was written.
 */
export const creditsFor = (examples, candidates) => {
  const english = new Map();
  const vietnamese = new Map();
  for (const c of candidates) {
    english.set(plain(c.en), { id: c.id, author: c.author });
    if (c.vi) vietnamese.set(plain(c.vi.text), { id: c.vi.id, author: c.vi.author });
  }
  return examples.flatMap(({ en, vi }) => [english.get(plain(en)), vietnamese.get(plain(vi))].filter(Boolean));
};

const chunk = (cards) => {
  const out = [];
  for (let i = 0; i < cards.length; i += LESSON_SIZE) out.push(cards.slice(i, i + LESSON_SIZE));
  if (out.length > 1 && out.at(-1).length < MIN_LESSON_SIZE) out[out.length - 2].push(...out.pop());
  return out;
};

/**
 * The deck of a level: the hand-written first lesson (if any), then the lessons of each topic in the order of TOPICS.
 * `rank` orders cards, smallest first. A lesson is named by its topic; the screens add the lesson number.
 */
export const buildDeck = (items, { deck, firstLesson }) => {
  const byTopic = new Map();
  for (const item of items) byTopic.set(item.topic, [...(byTopic.get(item.topic) ?? []), item]);
  for (const [topic, list] of byTopic) {
    if (topic === FALLBACK_TOPIC || list.length >= MIN_LESSON_SIZE) continue;
    byTopic.set(FALLBACK_TOPIC, [...(byTopic.get(FALLBACK_TOPIC) ?? []), ...list]);
    byTopic.delete(topic);
  }
  const generated = Object.keys(TOPICS)
    .filter((topic) => (byTopic.get(topic)?.length ?? 0) >= MIN_LESSON_SIZE)
    .flatMap((topic) => chunk(byTopic.get(topic).sort((a, b) => a.rank - b.rank).map((i) => i.card))
      .map((cards) => ({ title: TOPICS[topic], cards })));
  const lessons = [...(firstLesson ? [firstLesson] : []), ...generated];
  return { deck, lessons: lessons.map(({ title, cards }, i) => ({ order: i + 1, title, cards })) };
};
