// Usage: node scripts/course-cards/prepare.mjs A1 [batchSize]
// Downloads the open sources once, picks the level's words and writes the model's input batches.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { forms, normalizeIpa, tokens } from "./lib.mjs";
import { CACHE, ROOT } from "./paths.mjs";

const [level = "A1", size = "100"] = process.argv.slice(2);
const TATOEBA = "https://downloads.tatoeba.org/exports/per_language";
const SOURCES = {
  "cefrj.zip": "https://cefr-j.org/data/CEFRJ_wordlist_ver1.6.zip",
  "en_US.txt": "https://raw.githubusercontent.com/open-dict-data/ipa-dict/master/data/en_US.txt",
  "eng.tsv.bz2": `${TATOEBA}/eng/eng_sentences_detailed.tsv.bz2`,
  "vie.tsv.bz2": `${TATOEBA}/vie/vie_sentences_detailed.tsv.bz2`,
  "links.tsv.bz2": `${TATOEBA}/eng/eng-vie_links.tsv.bz2`,
};
const POS = {
  noun: "noun", verb: "verb", "be-verb": "verb", "do-verb": "verb", "have-verb": "verb", "modal auxiliary": "modal",
  adjective: "adjective", adverb: "adverb", pronoun: "pronoun", preposition: "preposition", conjunction: "conjunction",
  determiner: "determiner", number: "number", interjection: "exclamation",
};
const BLOCKED = new Set("kill kills killed die dies died dying dead death gun sex drunk suicide hate stupid idiot shit damn hell murder blood naked war bomb drug drugs".split(" "));
const MAX_CANDIDATES = 4;
const NAMES = "tom mary i'm i've i'll i'd you're you've you'll he's she's it's we're we've we'll they're they've that's there's what's where's let's don't doesn't didn't isn't aren't wasn't weren't can't couldn't won't wouldn't haven't hasn't".split(" ");

mkdirSync(CACHE, { recursive: true });
for (const [name, url] of Object.entries(SOURCES)) {
  const file = `${CACHE}/${name}`;
  if (!existsSync(file)) execFileSync("curl", ["-sSfL", "-A", "course-cards", "-o", file, url], { stdio: "inherit" });
}

/** Rows of one sheet of the CEFR-J workbook (an xlsx is a zip of XML files). */
const sheet = (() => {
  const book = `${CACHE}/CEFR-J Wordlist Ver1.6.xlsx`;
  if (!existsSync(book)) execFileSync("unzip", ["-oq", `${CACHE}/cefrj.zip`, "-d", CACHE]);
  const part = (name) => execFileSync("unzip", ["-p", book, name], { maxBuffer: 1 << 28 }).toString("utf8");
  const text = (xml) => [...xml.matchAll(/<t(?: [^>]*)?>([^<]*)<\/t>/g)].map((m) => m[1]).join("")
    .replaceAll("&apos;", "'").replaceAll("&quot;", '"').replaceAll("&amp;", "&");
  // Phonetic guides (rPh) are not part of a cell's text.
  const shared = [...part("xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => text(m[1].replace(/<rPh[\s\S]*?<\/rPh>/g, "")));
  const names = [...part("xl/workbook.xml").matchAll(/<sheet [^>]*name="([^"]+)"/g)].map((m) => m[1]);
  return (name) => [...part(`xl/worksheets/sheet${names.indexOf(name) + 1}.xml`).matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)].slice(1).map((row) => {
    const cells = {};
    for (const [, col, attrs, body] of row[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const value = /<v>([^<]*)<\/v>/.exec(body ?? "")?.[1];
      if (value !== undefined) cells[col] = attrs.includes('t="s"') ? shared[Number(value)] : value;
    }
    return { headword: cells.A ?? "", pos: cells.B ?? "" };
  });
})();

const lines = (name, onLine) => new Promise((resolve, reject) => {
  const child = spawn("bzcat", [`${CACHE}/${name}`]);
  createInterface({ input: child.stdout }).on("line", (l) => onLine(l.split("\t")));
  child.on("error", reject).on("close", (code) => (code === 0 ? resolve() : reject(new Error(`bzcat ${name}`))));
});

const ipa = new Map(readFileSync(`${CACHE}/en_US.txt`, "utf8").split("\n").filter(Boolean).map((l) => {
  const [word, all = ""] = l.split("\t");
  return [word, all.split(",")[0]];
}));

// Words already in hand-written lessons or in the decks of other levels are not made again.
const generated = `cefr-${level.toLowerCase()}-basic.json`;
const firstFile = `${ROOT}scripts/course-cards/first-lesson.${level}.json`;
const lessons = [
  ...(existsSync(firstFile) ? [JSON.parse(readFileSync(firstFile, "utf8")).lesson] : []),
  ...readdirSync(`${ROOT}content/courses`).filter((f) => f.endsWith(".json") && f !== generated)
    .flatMap((f) => JSON.parse(readFileSync(`${ROOT}content/courses/${f}`, "utf8")).lessons),
];
const used = new Set(lessons.flatMap((l) => l.cards.map((c) => c.word.toLowerCase())));

const words = [];
const skipped = [];
for (const row of sheet(level)) {
  const word = row.headword.split("/")[0].trim();
  const pos = POS[row.pos];
  const lower = word.toLowerCase();
  if (used.has(lower)) continue;
  const parts = lower.split(/[ -]+/).map((p) => ipa.get(p));
  if (!pos || !/^[a-z]+([ '-][a-z]+)*$/i.test(word) || (!ipa.has(lower) && parts.some((p) => !p))) {
    skipped.push(`${row.headword} (${row.pos})`);
    continue;
  }
  const spoken = ipa.has(lower) ? normalizeIpa(ipa.get(lower), lower) : lower.split(/[ -]+/).map((p, i) => normalizeIpa(parts[i], p)).join(" ");
  words.push({ n: words.length + 1, word, pos, ipa: spoken, cands: [], uses: 0 });
}

const known = new Set(NAMES);
for (const name of ["A1", "A2", level]) {
  for (const row of sheet(name)) for (const variant of row.headword.split("/")) for (const f of forms(variant)) known.add(f);
}
const wanted = new Map();
for (const w of words) if (!/[ -]/.test(w.word)) for (const f of forms(w.word)) wanted.set(f, [...(wanted.get(f) ?? []), w]);

const links = new Map();
await lines("links.tsv.bz2", ([a, b]) => links.set(a, [...(links.get(a) ?? []), b]));
const vietnamese = new Map();
await lines("vie.tsv.bz2", ([id, , text, author]) => {
  if (text && author && author !== "\\N" && text.length <= 200 && !text.includes("|") && !text.includes("~")) vietnamese.set(id, { id: Number(id), text, author });
});
await lines("eng.tsv.bz2", ([id, , text, author]) => {
  if (!text || !author || author === "\\N" || !/^[A-Z][^"|~]*[.?!]$/.test(text)) return;
  const said = tokens(text);
  if (said.length < 3 || said.length > 9) return;
  const hits = new Set(said.flatMap((t) => wanted.get(t) ?? []));
  if (!hits.size || said.some((t) => !known.has(t) || BLOCKED.has(t))) return;
  const vi = (links.get(id) ?? []).map((v) => vietnamese.get(v)).find(Boolean) ?? null;
  for (const w of hits) {
    w.uses += 1;
    w.cands.push({ key: [vi ? 0 : 1, /\b(Tom|Mary)\b/.test(text) ? 1 : 0, Math.abs(said.length - 6), Number(id)], id: Number(id), en: text, author, vi });
    // Keeps memory flat: only the best few are ever used.
    w.cands.sort((a, b) => a.key.reduce((d, k, i) => d || k - b.key[i], 0));
    w.cands.length = Math.min(w.cands.length, MAX_CANDIDATES);
  }
});

const block = (w) => [`${w.n}|${w.word}|${w.pos}`, ...w.cands.map((c, i) => `  #${i + 1} ${c.en}${c.vi ? ` [${c.vi.text}]` : ""}`)].join("\n");

const work = `${CACHE}/${level}`;
mkdirSync(work, { recursive: true });
for (const w of words) for (const c of w.cands) delete c.key;
writeFileSync(`${work}/words.json`, JSON.stringify(words));
let batches = 0;
for (let i = 0; i < words.length; i += Number(size)) {
  writeFileSync(`${work}/in-${String(++batches).padStart(2, "0")}.txt`, `${words.slice(i, i + Number(size)).map(block).join("\n")}\n`);
}
writeFileSync(`${work}/skipped.txt`, `${skipped.join("\n")}\n`);
console.log({ words: words.length, batches, skipped: skipped.length, noCandidate: words.filter((w) => !w.cands.length).length });
