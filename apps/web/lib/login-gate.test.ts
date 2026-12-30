import { describe, expect, it } from "vitest";
import { createLoginGate } from "./login-gate";

describe("createLoginGate", () => {
  it("allows only one login at a time", () => {
    const gate = createLoginGate();
    const first = gate.start();
    expect(first).not.toBeNull();
    expect(gate.start()).toBeNull();
    gate.finish(first as AbortSignal);
    expect(gate.start()).not.toBeNull();
  });

  it("cancels the running login and can be used again", () => {
    const gate = createLoginGate();
    const signal = gate.start();
    gate.abort();
    expect(signal?.aborted).toBe(true);
    expect(gate.start()?.aborted).toBe(false);
  });
});
