import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { lessonSchema } from "./lesson";
import {
  batchIssues,
  exportQuerySchema,
  EXPORT_MAX_IDS,
  importRequestSchema,
  issueLabel,
  lessonDiff,
  unknownFields,
} from "./lesson-transfer";

const lessonsDir = join(__dirname, "../../../content/lessons");
const files = readdirSync(lessonsDir).filter((f) => f.endsWith(".json"));
const read = (file: string): unknown => JSON.parse(readFileSync(join(lessonsDir, file), "utf8"));

const base = {
  id: "a1-01-x", slug: "x", title: "Hiện tại đơn", level: "A1", order: 1, version: 1,
  sections: [{ type: "text", body: "x" }],
  exercises: [{ type: "fill", difficulty: "easy", title: "t", instruction: "i", items: [{ prompt: "p", answers: ["a"], explanation: "e" }] }],
};
const lesson = (patch: object = {}) => lessonSchema.parse({ ...base, ...patch });

describe("lessonDiff", () => {
  it("is empty when only the key order differs", () => {
    const reordered = Object.fromEntries(Object.entries(base).reverse());
    expect(lessonDiff(base, reordered)).toEqual([]);
  });

  it("reports a changed field with both values", () => {
    expect(lessonDiff(base, { ...base, title: "Thì hiện tại đơn" })).toEqual([
      { path: "title", kind: "changed", before: "Hiện tại đơn", after: "Thì hiện tại đơn" },
    ]);
  });

  it("reports added and removed values by their path", () => {
    expect(lessonDiff({ a: [1], b: 2 }, { a: [1, 3] })).toEqual([
      { path: "a.1", kind: "added", after: 3 },
      { path: "b", kind: "removed", before: 2 },
    ]);
  });

  it("reports a change of shape as one change", () => {
    expect(lessonDiff({ a: [1] }, { a: { "0": 1 } })).toEqual([{ path: "a", kind: "changed", before: [1], after: { "0": 1 } }]);
  });

  it.each(files)("finds %s identical to itself after a JSON round trip", (file) => {
    const parsed = lessonSchema.parse(read(file));
    expect(lessonDiff(parsed, lessonSchema.parse(JSON.parse(JSON.stringify(parsed))))).toEqual([]);
  });
});

describe("unknownFields", () => {
  it("names a misspelled field the schema drops", () => {
    const [exercise] = base.exercises;
    const items = exercise!.items.map((item) => ({ ...item, hnit: "gợi ý" }));
    const raw = { ...base, exercises: [{ ...exercise, items }] };
    expect(unknownFields(raw, lessonSchema.parse(raw))).toEqual([
      { path: "exercises.0.items.0.hnit", message: 'Trường lạ "hnit" sẽ không được lưu' },
    ]);
  });

  it("does not report fields the schema fills in by default", () => {
    expect(unknownFields(base, lesson())).toEqual([]);
  });

  it("reports a __proto__ key from a file", () => {
    const raw: unknown = JSON.parse(`{"__proto__":1,${JSON.stringify(base).slice(1)}`);
    expect(unknownFields(raw, lessonSchema.parse(raw)).map((i) => i.path)).toEqual(["__proto__"]);
  });

  it.each(files)("finds nothing unknown in %s", (file) => {
    const raw = read(file);
    expect(unknownFields(raw, lessonSchema.parse(raw))).toEqual([]);
  });
});

describe("issueLabel", () => {
  it.each([
    ["exercises.1.items.0.options", "Cấp 2, câu 1, lựa chọn"],
    ["exercises.0.items.2.alsoWrong.0.index", "Cấp 1, câu 3, từ sai khác 1, vị trí từ"],
    ["exercises.0.difficulty", "Cấp 1, mức độ"],
    ["exercises", "Bài tập"],
    ["sections.2.rows", "Khối 3, các hàng"],
    ["order", "Thứ tự"],
    ["exercises.0.items.0.hnit", "Cấp 1, câu 1, hnit"],
    ["", "Cả bài"],
    ["sections.0.rows.1.2", "Khối 1, hàng 2, ô 3"],
    ["sections.0.items.1.ipa", "Khối 1, từ 2, phiên âm"],
    ["exercises.0.constructor", "Cấp 1, constructor"],
    ["exercises.0.items.0.toString", "Cấp 1, câu 1, toString"],
    ["__proto__", "__proto__"],
  ])("reads %s as %s", (path, label) => {
    expect(issueLabel(path)).toBe(label);
  });
});

describe("batchIssues", () => {
  const entry = (id: string, slug: string, order: number) => ({ id, slug, level: "A1", order });

  it("marks both lessons that share a slug", () => {
    const issues = batchIssues([entry("a", "same", 1), entry("b", "same", 2), entry("c", "other", 3)]);
    expect(issues.map((list) => list.map((i) => i.path))).toEqual([["slug"], ["slug"], []]);
  });

  it("marks a repeated id and position once each, however many repeat", () => {
    const issues = batchIssues([entry("a", "s1", 1), entry("a", "s2", 1), entry("a", "s3", 1)]);
    expect(issues.map((list) => list.map((i) => i.path))).toEqual([["id", "order"], ["id", "order"], ["id", "order"]]);
  });

  it("leaves out entries that could not be read", () => {
    expect(batchIssues([entry("a", "s", 1), null])).toEqual([[], []]);
  });
});

describe("request schemas", () => {
  it("splits and trims the export ids, dropping repeats", () => {
    expect(exportQuerySchema.parse({ ids: "a, b,a", source: "latest" })).toEqual({ ids: ["a", "b"], source: "latest" });
  });

  it("refuses no ids, too many ids and an unknown source", () => {
    const many = Array.from({ length: EXPORT_MAX_IDS + 1 }, (_, i) => `l${i}`).join(",");
    for (const query of [{ ids: "", source: "latest" }, { ids: many, source: "latest" }, { ids: "a", source: "all" }]) {
      expect(exportQuerySchema.safeParse(query).success).toBe(false);
    }
  });

  it("needs content and expectedLatest to import, and nothing else", () => {
    expect(importRequestSchema.safeParse({ content: base, expectedLatest: null }).success).toBe(true);
    for (const body of [{ expectedLatest: 1 }, { content: base }, { content: base, expectedLatest: 0 }, { content: base, expectedLatest: 1, x: 1 }]) {
      expect(importRequestSchema.safeParse(body).success).toBe(false);
    }
  });
});
