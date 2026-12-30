import { DEFAULT_GAME_XP_CONFIG, type GameXpConfig, gameXpConfigSchema } from "@ielts/shared";
import { describe, expect, it } from "vitest";
import {
  describeGameXpChanges, describeGameXpDetail, modesFor, parseGameXpForm, serverGameXpErrors, toGameXpFormText, type GameXpFormText,
} from "./game-xp-form";

const text = (change?: (t: GameXpFormText) => void): GameXpFormText => {
  const t = toGameXpFormText(DEFAULT_GAME_XP_CONFIG);
  change?.(t);
  return t;
};
const errorsOf = (t: GameXpFormText) => {
  const result = parseGameXpForm(t, 0);
  return result.ok ? {} : result.errors;
};

describe("parseGameXpForm", () => {
  it("turns the unchanged form back into the same config, with the row version", () => {
    expect(parseGameXpForm(text(), 4)).toEqual({ ok: true, body: { config: DEFAULT_GAME_XP_CONFIG, rowVersion: 4 } });
  });

  it("reads a blank per-word maximum as no limit, and trims", () => {
    const result = parseGameXpForm(text((t) => { t.rules["memory.solo"].max = " "; t.dailyCap = " 30 "; }), 0);
    expect(result.ok && result.body.config.games.memory.solo).toEqual({ mode: "per_word", xp: 1, every: 3, max: null });
    expect(result.ok && result.body.config.dailyCap).toBe(30);
  });

  it("builds per-round and per-level rules from the fields of the chosen mode only", () => {
    const result = parseGameXpForm(
      text((t) => {
        Object.assign(t.rules["ghepchu.duel"], { mode: "per_round", roundXp: "7", every: "abc" });
        Object.assign(t.rules["memory.solo"], { mode: "per_level", boards: ["1", "2", "3", "4", "0"] });
        Object.assign(t.rules["wordsearch.solo"], { mode: "per_level", levels: { easy: "2", mid: "4", hard: "1000" } });
      }),
      0,
    );
    expect(result.ok && result.body.config.games.ghepchu.duel).toEqual({ mode: "per_round", xp: 7 });
    expect(result.ok && result.body.config.games.memory.solo).toEqual({ mode: "per_level", boards: [1, 2, 3, 4, 0] });
    expect(result.ok && result.body.config.games.wordsearch.solo).toEqual({ mode: "per_level", levels: { easy: 2, mid: 4, hard: 1000 } });
  });

  it.each(["", "-1", "1.5", "abc", "1001", "1e2"])("rejects %j beside its own field only", (value) => {
    expect(Object.keys(errorsOf(text((t) => { t.firstWinXp = value; })))).toEqual(["firstWin.xp"]);
  });

  it("accepts 0 and 1000, and keeps N from 1 to 1000", () => {
    expect(errorsOf(text((t) => { t.dailyCap = "0"; t.firstWinXp = "1000"; }))).toEqual({});
    expect(errorsOf(text((t) => { t.rules["banchu.solo"].every = "0"; }))).toEqual({ "games.banchu.solo.every": "Nhập số nguyên từ 1 đến 1000" });
  });

  it("names every bad field, including boards and levels", () => {
    const errors = errorsOf(text((t) => {
      t.dailyCap = "x";
      t.rules["ghepchu.solo"].max = "1.5";
      Object.assign(t.rules["memory.solo"], { mode: "per_level", boards: ["1", "", "1", "1", "1001"] });
      Object.assign(t.rules["wordsearch.solo"], { mode: "per_level", levels: { easy: "1", mid: "", hard: "1" } });
    }));
    expect(Object.keys(errors).sort()).toEqual([
      "dailyCap", "games.ghepchu.solo.max", "games.memory.solo.boards.1", "games.memory.solo.boards.4", "games.wordsearch.solo.levels.mid",
    ]);
  });
});

describe("modesFor", () => {
  it("offers per_level only for solo Lật thẻ and Tìm từ", () => {
    const withLevels = Object.keys(text().rules).filter((key) => modesFor(key as keyof GameXpFormText["rules"]).includes("per_level"));
    expect(withLevels).toEqual(["memory.solo", "wordsearch.solo"]);
  });
});

describe("serverGameXpErrors", () => {
  it("drops the config prefix and ignores what is not a field", () => {
    expect(Object.keys(serverGameXpErrors([{ path: "config.games.memory.solo.every" }, { path: "rowVersion" }, { path: "body" }]))).toEqual([
      "games.memory.solo.every",
    ]);
  });
});

const changed: GameXpConfig = {
  ...DEFAULT_GAME_XP_CONFIG,
  dailyCap: 30,
  firstWin: { xp: 0, countsTowardCap: true },
  games: { ...DEFAULT_GAME_XP_CONFIG.games, memory: { ...DEFAULT_GAME_XP_CONFIG.games.memory, solo: { mode: "per_level", boards: [1, 2, 3, 4, 5] } } },
};

describe("describing changes", () => {
  it("lists only what changed, in Vietnamese", () => {
    expect(describeGameXpChanges(DEFAULT_GAME_XP_CONFIG, changed)).toEqual([
      "Trần XP mỗi ngày: 20 → 30",
      "Thưởng ván đầu ngày: 5 XP → 0 XP",
      "Thưởng tính vào trần: Không → Có",
      "Lật thẻ, chơi một mình: Theo từ/cặp: 1 XP mỗi 3 cặp, tối đa 6 → Theo level: bàn 1 đến 5 được 1, 2, 3, 4, 5 XP",
    ]);
    expect(describeGameXpChanges(changed, changed)).toEqual([]);
  });

  it("reads an audit detail, and leaves other entries alone", () => {
    expect(describeGameXpDetail({ old: DEFAULT_GAME_XP_CONFIG, new: changed })).toHaveLength(4);
    expect(describeGameXpDetail({ old: { easy: 1 }, new: { easy: 2 } })).toBeNull();
    expect(describeGameXpDetail(null)).toBeNull();
  });
});

describe("a saved config of every mode", () => {
  const stored = {
    dailyCap: 0,
    firstWin: { xp: 1000, countsTowardCap: true },
    games: {
      ghepchu: { solo: { mode: "per_round", xp: 4 }, duel: { mode: "per_word", xp: 2, every: 3, max: null } },
      memory: { solo: { mode: "per_level", boards: [5, 4, 3, 2, 1] }, duel: { mode: "per_round", xp: 0 } },
      wordsearch: { solo: { mode: "per_level", levels: { easy: 1, mid: 2, hard: 3 } }, duel: { mode: "per_word", xp: 1, every: 1, max: 9 } },
      banchu: { solo: { mode: "per_round", xp: 7 } },
    },
  } as const;

  it("comes back unchanged from the form", () => {
    const config = gameXpConfigSchema.parse(stored);
    expect(parseGameXpForm(toGameXpFormText(config), 3)).toEqual({ ok: true, body: { rowVersion: 3, config } });
  });
});
