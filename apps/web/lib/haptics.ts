/** Vibration for game feedback. Only some devices have it (iOS Safari does not); everything here is a no-op there. */

export const VIBRATION_KEY = "ielts-vibration-v1";

/** Milliseconds on, or an on/off/on pattern. Short so it never gets in the way. */
const PATTERNS = { match: 40, miss: [70, 60, 70], win: [40, 50, 40, 50, 120] } as const;
export type VibrationEvent = keyof typeof PATTERNS;

type Vibrator = { vibrate?: (pattern: number | number[]) => boolean };

export const readVibration = (storage: Pick<Storage, "getItem">): boolean => {
  try {
    return storage.getItem(VIBRATION_KEY) !== "off";
  } catch {
    return true;
  }
};

export const writeVibration = (storage: Pick<Storage, "setItem">, on: boolean): void => {
  try {
    storage.setItem(VIBRATION_KEY, on ? "on" : "off");
  } catch {
    // Storage blocked: the choice lasts until the page closes.
  }
};

export const vibrate = (event: VibrationEvent, device: Vibrator, enabled: boolean): void => {
  if (!enabled) return;
  const pattern = PATTERNS[event];
  try {
    device.vibrate?.(typeof pattern === "number" ? pattern : [...pattern]);
  } catch {
    // A blocked vibration must not break the game.
  }
};
