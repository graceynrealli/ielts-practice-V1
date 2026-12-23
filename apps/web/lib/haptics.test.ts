import { describe, expect, it, vi } from "vitest";
import { readVibration, VIBRATION_KEY, vibrate, writeVibration } from "./haptics";

const storage = () => {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
};

describe("vibration setting", () => {
  it("is on until the learner turns it off", () => {
    const s = storage();
    expect(readVibration(s)).toBe(true);
    writeVibration(s, false);
    expect(s.getItem(VIBRATION_KEY)).toBe("off");
    expect(readVibration(s)).toBe(false);
  });

  it("vibrates only when enabled and the device can", () => {
    const device = { vibrate: vi.fn(() => true) };
    vibrate("miss", device, true);
    expect(device.vibrate).toHaveBeenCalledTimes(1);
    vibrate("miss", device, false);
    expect(device.vibrate).toHaveBeenCalledTimes(1);
    expect(() => vibrate("match", {}, true)).not.toThrow();
  });
});
