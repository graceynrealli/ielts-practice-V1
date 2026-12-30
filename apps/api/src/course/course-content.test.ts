import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parseCourseFile } from "@ielts/shared";
import { describe, expect, it } from "vitest";

const dir = join(__dirname, "../../../../content/courses");

describe("content/courses", () => {
  it.each(readdirSync(dir).filter((name) => name.endsWith(".json")))("%s can be imported", (name) => {
    expect(parseCourseFile(JSON.parse(readFileSync(join(dir, name), "utf8")))).toHaveProperty("file");
  });
});
