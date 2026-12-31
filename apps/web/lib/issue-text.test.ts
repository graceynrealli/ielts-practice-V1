import { describe, expect, it } from "vitest";
import { issuePlace, issueTarget } from "./issue-text";

describe("issue text (AC15)", () => {
  it.each([
    ["exercises.0.items.2.prompt", "Cấp 1, câu 3", "exercises"],
    ["exercises.1.title", "Cấp 2", "exercises"],
    ["exercises", "Bài tập", "exercises"],
    ["sections.1.body", "Phần lý thuyết 2", "theory"],
    ["slug", "Slug", "info"],
    ["", "", "info"],
  ])("%s", (path, place, step) => {
    expect(issuePlace(path)).toBe(place);
    expect(issueTarget(path)).toBe(step);
  });
});
