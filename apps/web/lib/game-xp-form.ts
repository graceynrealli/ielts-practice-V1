import {
  DEFAULT_GAME_XP_CONFIG, DIFFICULTY_LABEL, MEMORY_RULES, gameXpConfigSchema, gameXpConfigUpdateSchema, type GameXpConfig,
} from "@ielts/shared";

/** Pure logic of the "XP trò chơi" form on `/admin/xp`: raw text in, a request body or per-field errors out (FEAT-032). */

export const GAME_XP_GAMES = [
  { id: "ghepchu", label: "Ghép chữ", unit: "từ", rules: ["ghepchu.solo", "ghepchu.duel"] },
  { id: "memory", label: "Lật thẻ", unit: "cặp", rules: ["memory.solo", "memory.duel"] },
  { id: "wordsearch", label: "Tìm từ", unit: "từ", rules: ["wordsearch.solo", "wordsearch.duel"] },
  { id: "banchu", label: "Bắn chữ", unit: "từ", rules: ["banchu.solo"] },
] as const;

export type RuleKey = (typeof GAME_XP_GAMES)[number]["rules"][number];
export type RuleMode = "per_word" | "per_round" | "per_level";

export const MODE_LABEL: Record<RuleMode, string> = { per_word: "Theo từ/cặp", per_round: "Một lần mỗi ván", per_level: "Theo level" };

export const WORD_SEARCH_LEVEL_FIELDS = [
  { key: "easy", label: DIFFICULTY_LABEL.easy },
  { key: "mid", label: DIFFICULTY_LABEL.medium },
  { key: "hard", label: DIFFICULTY_LABEL.hard },
] as const;
type LevelKey = (typeof WORD_SEARCH_LEVEL_FIELDS)[number]["key"];

/** Only these have levels (AC13). */
const LEVEL_RULES: readonly RuleKey[] = ["memory.solo", "wordsearch.solo"];
export const modesFor = (key: RuleKey): readonly RuleMode[] =>
  LEVEL_RULES.includes(key) ? ["per_word", "per_round", "per_level"] : ["per_word", "per_round"];

/** The limits of the shared schema, for the error text only; the schema does the checking. */
const LIMIT = { min: 0, max: 1000, everyMin: 1 } as const;
const VALUE_ERROR = `Nhập số nguyên từ ${LIMIT.min} đến ${LIMIT.max}`;
const EVERY_ERROR = `Nhập số nguyên từ ${LIMIT.everyMin} đến ${LIMIT.max}`;
const errorFor = (path: string): string => (path.endsWith(".every") ? EVERY_ERROR : VALUE_ERROR);

/** Every field of every mode, so switching the mode back and forth keeps what was typed. */
export type RuleText = {
  mode: RuleMode;
  xp: string;
  every: string;
  max: string;
  roundXp: string;
  boards: string[];
  levels: Record<LevelKey, string>;
};
export type GameXpFormText = { dailyCap: string; firstWinXp: string; countsTowardCap: boolean; rules: Record<RuleKey, RuleText> };
/** Keyed by the path inside the config, e.g. `games.memory.solo.every`. */
export type GameXpErrors = Partial<Record<string, string>>;

type Rule = GameXpConfig["games"]["memory"]["solo"] | GameXpConfig["games"]["wordsearch"]["solo"];

const ruleOf = ({ games }: GameXpConfig, key: RuleKey): Rule => {
  switch (key) {
    case "ghepchu.solo": return games.ghepchu.solo;
    case "ghepchu.duel": return games.ghepchu.duel;
    case "memory.solo": return games.memory.solo;
    case "memory.duel": return games.memory.duel;
    case "wordsearch.solo": return games.wordsearch.solo;
    case "wordsearch.duel": return games.wordsearch.duel;
    case "banchu.solo": return games.banchu.solo;
  }
};

const toRuleText = (config: GameXpConfig, key: RuleKey): RuleText => {
  const rule = ruleOf(config, key);
  // The per-word fields start from the default when the stored rule is of another mode; the others start blank.
  const fallback = ruleOf(DEFAULT_GAME_XP_CONFIG, key);
  const perWord = rule.mode === "per_word" ? rule : fallback.mode === "per_word" ? fallback : null;
  return {
    mode: rule.mode,
    xp: perWord ? String(perWord.xp) : "",
    every: perWord ? String(perWord.every) : "",
    max: perWord && perWord.max !== null ? String(perWord.max) : "",
    roundXp: rule.mode === "per_round" ? String(rule.xp) : "",
    boards: Array.from({ length: MEMORY_RULES.maxBoards }, (_, i) => (rule.mode === "per_level" && "boards" in rule ? String(rule.boards[i]) : "")),
    levels:
      rule.mode === "per_level" && "levels" in rule
        ? { easy: String(rule.levels.easy), mid: String(rule.levels.mid), hard: String(rule.levels.hard) }
        : { easy: "", mid: "", hard: "" },
  };
};

export const toGameXpFormText = (config: GameXpConfig): GameXpFormText => ({
  dailyCap: String(config.dailyCap),
  firstWinXp: String(config.firstWin.xp),
  countsTowardCap: config.firstWin.countsTowardCap,
  rules: {
    "ghepchu.solo": toRuleText(config, "ghepchu.solo"),
    "ghepchu.duel": toRuleText(config, "ghepchu.duel"),
    "memory.solo": toRuleText(config, "memory.solo"),
    "memory.duel": toRuleText(config, "memory.duel"),
    "wordsearch.solo": toRuleText(config, "wordsearch.solo"),
    "wordsearch.duel": toRuleText(config, "wordsearch.duel"),
    "banchu.solo": toRuleText(config, "banchu.solo"),
  },
});

const WHOLE = /^\d+$/;
/** NaN makes the schema report the field. */
const whole = (raw: string): number => (WHOLE.test(raw.trim()) ? Number(raw.trim()) : Number.NaN);

const ruleCandidate = (key: RuleKey, t: RuleText) => {
  if (t.mode === "per_word") return { mode: t.mode, xp: whole(t.xp), every: whole(t.every), max: t.max.trim() === "" ? null : whole(t.max) };
  if (t.mode === "per_round") return { mode: t.mode, xp: whole(t.roundXp) };
  if (key === "memory.solo") return { mode: t.mode, boards: t.boards.map(whole) };
  return { mode: t.mode, levels: { easy: whole(t.levels.easy), mid: whole(t.levels.mid), hard: whole(t.levels.hard) } };
};

export type GameXpFormResult = { ok: true; body: { config: GameXpConfig; rowVersion: number } } | { ok: false; errors: GameXpErrors };

export const parseGameXpForm = (text: GameXpFormText, rowVersion: number): GameXpFormResult => {
  const rule = (key: RuleKey) => ruleCandidate(key, text.rules[key]);
  const parsed = gameXpConfigUpdateSchema.safeParse({
    rowVersion,
    config: {
      dailyCap: whole(text.dailyCap),
      firstWin: { xp: whole(text.firstWinXp), countsTowardCap: text.countsTowardCap },
      games: {
        ghepchu: { solo: rule("ghepchu.solo"), duel: rule("ghepchu.duel") },
        memory: { solo: rule("memory.solo"), duel: rule("memory.duel") },
        wordsearch: { solo: rule("wordsearch.solo"), duel: rule("wordsearch.duel") },
        banchu: { solo: rule("banchu.solo") },
      },
    },
  });
  if (parsed.success) return { ok: true, body: parsed.data };
  return { ok: false, errors: serverGameXpErrors(parsed.error.issues.map((issue) => ({ path: issue.path.join(".") }))) };
};

const CONFIG_PREFIX = "config.";

/** Field errors by path, out of the API's 400 or the schema. Paths outside `config` are not fields. */
export const serverGameXpErrors = (errors: readonly { path: string }[]): GameXpErrors =>
  Object.fromEntries(
    errors
      .filter((e) => e.path.startsWith(CONFIG_PREFIX))
      .map((e) => e.path.slice(CONFIG_PREFIX.length))
      .map((path) => [path, errorFor(path)]),
  );

const describeRule = (rule: Rule, unit: string): string => {
  const prefix = `${MODE_LABEL[rule.mode]}: `;
  if (rule.mode === "per_word") {
    return `${prefix}${rule.xp} XP mỗi ${rule.every} ${unit}, ${rule.max === null ? "không giới hạn" : `tối đa ${rule.max}`}`;
  }
  if (rule.mode === "per_round") return `${prefix}${rule.xp} XP`;
  if ("boards" in rule) return `${prefix}bàn 1 đến ${rule.boards.length} được ${rule.boards.join(", ")} XP`;
  return `${prefix}${WORD_SEARCH_LEVEL_FIELDS.map((level) => `${level.label} ${rule.levels[level.key]}`).join(", ")} XP`;
};

export const RULE_SIDE_LABEL = { solo: "Chơi một mình", duel: "Đấu" } as const;
export const sideOf = (key: RuleKey): keyof typeof RULE_SIDE_LABEL => (key.endsWith(".duel") ? "duel" : "solo");

const settings = (config: GameXpConfig): [label: string, value: string][] => [
  ["Trần XP mỗi ngày", String(config.dailyCap)],
  ["Thưởng ván đầu ngày", `${config.firstWin.xp} XP`],
  ["Thưởng tính vào trần", config.firstWin.countsTowardCap ? "Có" : "Không"],
  ...GAME_XP_GAMES.flatMap((game) =>
    game.rules.map((key): [string, string] => [
      `${game.label}, ${RULE_SIDE_LABEL[sideOf(key)].toLowerCase()}`,
      describeRule(ruleOf(config, key), game.unit),
    ]),
  ),
];

/** One line per setting that differs: "Trần XP mỗi ngày: 20 → 30". */
export const describeGameXpChanges = (before: GameXpConfig, after: GameXpConfig): string[] => {
  const old = new Map(settings(before));
  return settings(after)
    .filter(([label, value]) => old.get(label) !== value)
    .map(([label, value]) => `${label}: ${old.get(label)} → ${value}`);
};

/** Audit-log lines for `game_xp.config.update`; null for any other detail. */
export const describeGameXpDetail = (detail: Record<string, unknown> | null | undefined): string[] | null => {
  const before = gameXpConfigSchema.safeParse(detail?.["old"]);
  const after = gameXpConfigSchema.safeParse(detail?.["new"]);
  return before.success && after.success ? describeGameXpChanges(before.data, after.data) : null;
};
