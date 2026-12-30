import { parseCourseFile } from "@ielts/shared";
import { describe, expect, it } from "vitest";
import { COURSE_TEMPLATE, readCourseFile } from "./course-import";

describe("course import", () => {
  it("offers a template the API accepts", () => {
    expect(parseCourseFile(COURSE_TEMPLATE)).toHaveProperty("file");
  });

  it("refuses a file that is not JSON or too large", () => {
    expect(readCourseFile("a.json", 10, "{")).toHaveProperty("error");
    expect(readCourseFile("a.json", 3 * 1024 * 1024, "{}")).toHaveProperty("error");
    expect(readCourseFile("a.json", 2, "{}")).toEqual({ file: {} });
  });
});
