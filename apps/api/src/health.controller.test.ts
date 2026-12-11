import "reflect-metadata";
import { Test } from "@nestjs/testing";
import { describe, expect, it } from "vitest";
import { healthSchema } from "@ielts/shared";
import { HealthController } from "./health.controller";

describe("HealthController", () => {
  it("returns ok", async () => {
    const mod = await Test.createTestingModule({ controllers: [HealthController] }).compile();
    const result = mod.get(HealthController).check();
    expect(healthSchema.parse(result)).toEqual({ status: "ok" });
  });
});
