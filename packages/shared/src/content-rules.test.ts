import { describe, expect, it } from "vitest";
import { publishIssues } from "./content-rules";

describe("publishIssues (AC21)", () => {
  it("passes when at least one exercise has a valid difficulty", () => {
    expect(publishIssues({ exercises: [{ difficulty: "easy" }] })).toEqual([]);
    expect(publishIssues({ exercises: [{}, { difficulty: "hard" }] })).toEqual([]);
  });
  it("blocks a lesson with no exercise at any valid difficulty", () => {
    const issue = [{ path: "exercises", message: "Bài chưa có mức nào có cấp bài tập" }];
    expect(publishIssues({ exercises: [] })).toEqual(issue);
    expect(publishIssues({})).toEqual(issue);
    expect(publishIssues({ exercises: [{}, { difficulty: "expert" }, { difficulty: null }] })).toEqual(issue);
  });
});
