import { z } from "zod";

/**
 * Sound effects and user settings (FEAT-015). Pure rules shared by web and mobile so both play the
 * same sound at the same moment. File names are fixed per event: replacing a file needs no code change.
 */

export const SOUND_EVENTS = ["tap", "correct", "wrong", "timeout", "combo5", "combo10", "levelPass", "levelFail", "perfect"] as const;
export type SoundEvent = (typeof SOUND_EVENTS)[number];

export const soundFileName = (event: SoundEvent): string => `${event}.mp3`;

export const motionPreferenceSchema = z.enum(["system", "on", "off"]);
export type MotionPreference = z.infer<typeof motionPreferenceSchema>;

export const settingsSchema = z.object({
  soundEnabled: z.boolean(),
  /** 0..100 percent of the maximum effect volume. */
  volume: z.number().int().min(0).max(100),
  /** "system" follows the device's reduce-motion setting. */
  motion: motionPreferenceSchema,
});
export type Settings = z.infer<typeof settingsSchema>;

export const DEFAULT_SETTINGS: Readonly<Settings> = Object.freeze({ soundEnabled: true, volume: 80, motion: "system" });

/** AC7: a missing, corrupt or partly wrong value falls back to the defaults, field by field. */
export const parseSettings = (raw: unknown): Settings => {
  const obj = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  const volume = typeof obj["volume"] === "number" && Number.isFinite(obj["volume"]) ? Math.round(obj["volume"]) : DEFAULT_SETTINGS.volume;
  const motion = motionPreferenceSchema.safeParse(obj["motion"]);
  return {
    soundEnabled: typeof obj["soundEnabled"] === "boolean" ? obj["soundEnabled"] : DEFAULT_SETTINGS.soundEnabled,
    volume: Math.min(100, Math.max(0, volume)),
    motion: motion.success ? motion.data : DEFAULT_SETTINGS.motion,
  };
};

/** Playback gain 0..1 for an event, or 0 when sound is off. */
export const soundGain = (settings: Settings): number => (settings.soundEnabled ? settings.volume / 100 : 0);

/** Whether to animate: an explicit choice wins, otherwise follow the device. */
export const motionEnabled = (settings: Settings, systemPrefersReducedMotion: boolean): boolean =>
  settings.motion === "system" ? !systemPrefersReducedMotion : settings.motion === "on";

/** `combo5` at 5 correct answers in a row, `combo10` at 10, then every further 5 (10, 20 get combo10). */
export const comboEvent = (correctInARow: number): "combo5" | "combo10" | null => {
  if (correctInARow < 5 || correctInARow % 5 !== 0) return null;
  return correctInARow % 10 === 0 ? "combo10" : "combo5";
};

/** Correct answers in a row at the end of a list of results (null = not graded, skipped over without breaking). */
export const correctRunLength = (results: readonly { correct: boolean | null }[]): number => {
  let run = 0;
  for (let i = results.length - 1; i >= 0; i--) {
    const c = results[i]?.correct;
    if (c === null) continue;
    if (c !== true) break;
    run++;
  }
  return run;
};

export interface AnswerSoundInput {
  correct: boolean | null;
  timedOut: boolean;
  /** Correct answers in a row including this one. */
  correctInARow: number;
}

/** The sound for a just-checked answer: nothing for an ungraded (open) item. */
export const answerSound = ({ correct, timedOut, correctInARow }: AnswerSoundInput): SoundEvent | null => {
  if (timedOut) return "timeout";
  if (correct === null) return null;
  if (!correct) return "wrong";
  return comboEvent(correctInARow) ?? "correct";
};

/** The sound when a run ends. `perfect` is a pass on the first try of this practice; a retry run never counts as perfect. */
export const finishSound = (input: { passed: boolean; mode: "full" | "retry"; firstTry: boolean }): SoundEvent =>
  !input.passed ? "levelFail" : input.mode === "full" && input.firstTry ? "perfect" : "levelPass";
