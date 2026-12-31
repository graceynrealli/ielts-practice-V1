import type { AdminVocabWord } from "@ielts/shared";
import { describe, expect, it, vi } from "vitest";
import {
  conflictWord,
  duplicateId,
  draftOf,
  draftErrors,
  EMPTY_VOCAB_DRAFT,
  isDirty,
  runVocabAction,
  vocabFormRules,
  type VocabFormApi,
  wordIdFromPath,
} from "./vocab-form";

const WORD: AdminVocabWord = {
  id: "w1",
  word: "uncle",
  pos: "n",
  meaningVi: "chú",
  level: "A1",
  topic: "family",
  exampleEn: "My uncle lives in Hue.",
  status: "draft",
  reviewedBy: null,
  rowVersion: 3,
  updatedAt: "2026-12-30T00:00:00.000Z",
  ipa: "",
  programIds: [],
  spellable: true,
};
const FIELDS = { pos: "n", meaningVi: "chú", level: "A1", topic: "family", exampleEn: "My uncle lives in Hue.", ipa: "", programIds: [] };

const fakeApi = (): VocabFormApi => ({
  create: vi.fn(async () => ({ ...WORD, rowVersion: 1 })),
  save: vi.fn(async (_id, edit) => ({ ...WORD, meaningVi: edit.meaningVi, rowVersion: edit.rowVersion + 1 })),
  move: vi.fn(async (_id, _move, rowVersion) => ({ ...WORD, status: "in_review" as const, rowVersion: rowVersion + 1 })),
});

describe("vocabFormRules", () => {
  const offered = (status: AdminVocabWord["status"] | null, canEdit: boolean, canPublish: boolean) => {
    const rules = vocabFormRules(status, canEdit, canPublish);
    return { editable: rules.editable, actions: rules.actions };
  };

  it("follows the status and the permissions (spec sections 3 and 4)", () => {
    expect(offered(null, true, false)).toEqual({ editable: true, actions: ["save", "submit"] });
    expect(offered(null, true, true)).toEqual({ editable: true, actions: ["save", "submit", "publish"] });
    expect(offered(null, false, true)).toEqual({ editable: false, actions: [] });
    expect(offered("draft", true, false)).toEqual({ editable: true, actions: ["save", "submit"] });
    expect(offered("draft", false, true)).toEqual({ editable: false, actions: ["publish"] });
    expect(offered("in_review", true, true)).toEqual({ editable: true, actions: ["save", "publish"] });
    expect(offered("published", true, false)).toEqual({ editable: false, actions: [] });
    expect(offered("published", false, true)).toEqual({ editable: true, actions: ["hide", "save"] });
  });
});

describe("draftErrors", () => {
  it("names each wrong field in Vietnamese", () => {
    expect(draftErrors(EMPTY_VOCAB_DRAFT, "new").map((e) => e.path).sort()).toEqual(["meaningVi", "word"]);
    expect(draftErrors({ ...draftOf(WORD), meaningVi: " " }, "edit")).toEqual([{ path: "meaningVi", message: "Nhập nghĩa của từ." }]);
  });

  it("accepts a valid draft, and ignores the spelling of an existing word", () => {
    expect(draftErrors(draftOf(WORD), "new")).toEqual([]);
    expect(draftErrors({ ...draftOf(WORD), word: "" }, "edit")).toEqual([]);
  });
});

describe("isDirty", () => {
  it("compares the trimmed fields with the saved word", () => {
    expect(isDirty(WORD, { ...draftOf(WORD), meaningVi: "chú " })).toBe(false);
    expect(isDirty(WORD, { ...draftOf(WORD), meaningVi: "bác" })).toBe(true);
  });
});

describe("runVocabAction", () => {
  it("creates a new word, then moves it with the new version", async () => {
    const api = fakeApi();
    const saved = vi.fn();
    await runVocabAction(api, "submit", null, draftOf(WORD), true, saved);
    expect(api.create).toHaveBeenCalledWith({ ...FIELDS, word: "uncle" });
    expect(api.move).toHaveBeenCalledWith("w1", "submit", 1);
    expect(saved).toHaveBeenCalledTimes(2);
  });

  it("saves typed changes before publishing, and never sends the spelling (AC7)", async () => {
    const api = fakeApi();
    await runVocabAction(api, "publish", WORD, { ...draftOf(WORD), meaningVi: "bác" }, true, vi.fn());
    expect(api.save).toHaveBeenCalledWith("w1", { ...FIELDS, meaningVi: "bác", rowVersion: 3 });
    expect(api.move).toHaveBeenCalledWith("w1", "publish", 4);
  });

  it("does not save an unchanged word, which would send it back to draft", async () => {
    const api = fakeApi();
    await runVocabAction(api, "publish", { ...WORD, status: "in_review" }, draftOf(WORD), true, vi.fn());
    expect(api.save).not.toHaveBeenCalled();
    expect(api.move).toHaveBeenCalledWith("w1", "publish", 3);
  });

  it("hides without saving what was typed", async () => {
    const api = fakeApi();
    await runVocabAction(api, "hide", { ...WORD, status: "published" }, { ...draftOf(WORD), meaningVi: "bác" }, true, vi.fn());
    expect(api.save).not.toHaveBeenCalled();
    expect(api.move).toHaveBeenCalledWith("w1", "hide", 3);
  });

  it("does not save for someone who may not edit the word, only moves it", async () => {
    const api = fakeApi();
    await runVocabAction(api, "publish", WORD, { ...draftOf(WORD), meaningVi: "bác" }, false, vi.fn());
    expect(api.save).not.toHaveBeenCalled();
    expect(api.move).toHaveBeenCalledWith("w1", "publish", 3);
  });

  it("reports the created word even when the move after it fails", async () => {
    const api = { ...fakeApi(), move: vi.fn(async () => Promise.reject(new Error("down"))) };
    const saved = vi.fn();
    await expect(runVocabAction(api, "submit", null, draftOf(WORD), true, saved)).rejects.toThrow("down");
    expect(saved).toHaveBeenCalledWith(expect.objectContaining({ id: "w1" }));
  });
});

describe("409 bodies", () => {
  it("reads the current word out of a stale answer", () => {
    expect(conflictWord({ ...WORD, message: "x", reason: "stale" })).toEqual(WORD);
    expect(conflictWord({ message: "x", existingId: "w9" })).toBeNull();
    expect(conflictWord(null)).toBeNull();
  });

  it("reads the id of the word that already exists", () => {
    expect(duplicateId({ message: "Từ này đã có.", existingId: "w9" })).toBe("w9");
    expect(duplicateId({ ...WORD })).toBeNull();
  });
});

describe("wordIdFromPath", () => {
  // Back can restore the /new screen under the address of the word it created.
  it("finds the word the address points at", () => {
    expect(wordIdFromPath("/admin/vocab/w1")).toBe("w1");
    expect(wordIdFromPath("/admin/vocab/new")).toBeNull();
    expect(wordIdFromPath("/admin/vocab")).toBeNull();
  });
});
