import { describe, expect, it } from "vitest";
import { healthSchema, trackSchema } from "./index";

describe("shared schemas", () => {
  it("accepts known tracks", () => {
    expect(trackSchema.parse("grammar")).toBe("grammar");
  });
  it("rejects unknown tracks", () => {
    expect(trackSchema.safeParse("toeic").success).toBe(false);
  });
  it("validates health", () => {
    expect(healthSchema.parse({ status: "ok" })).toEqual({ status: "ok" });
  });
});
