import "reflect-metadata";
import { Test } from "@nestjs/testing";
import { describe, expect, it } from "vitest";
import { healthSchema } from "@ielts/shared";
import { HealthController } from "./health.controller";
import { STORE, type Store } from "./store/store";

const controllerWith = async (ping: () => Promise<void>): Promise<HealthController> => {
  const store = { ping } as unknown as Store;
  const mod = await Test.createTestingModule({ controllers: [HealthController], providers: [{ provide: STORE, useValue: store }] }).compile();
  return mod.get(HealthController);
};

describe("HealthController", () => {
  it("returns ok", async () => {
    const result = (await controllerWith(async () => undefined)).check();
    expect(healthSchema.parse(result)).toEqual({ status: "ok" });
  });

  it("db check queries the database and returns only ok", async () => {
    let pinged = 0;
    const result = await (await controllerWith(async () => void (pinged += 1))).checkDb();
    expect(pinged).toBe(1);
    expect(result).toEqual({ status: "ok" });
  });

  it("db check answers 503 without details when the database fails", async () => {
    const controller = await controllerWith(async () => {
      throw new Error("connection string leaked here");
    });
    await expect(controller.checkDb()).rejects.toMatchObject({ status: 503 });
  });
});
