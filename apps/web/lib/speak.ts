"use client";

import { soundGain } from "@ielts/shared";
import { getSettings } from "./settings";

const SPEECH_RATE = 0.85;

/**
 * Reads an English word aloud with the browser's own voice. `asked` is a tap on a speaker button, which is
 * answered even when game sounds are off. Never throws: a browser without speech just stays quiet.
 */
export const speak = (word: string, asked = false): void => {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const gain = soundGain(getSettings());
  if (gain === 0 && !asked) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = "en-US";
    utterance.rate = SPEECH_RATE;
    utterance.volume = gain === 0 ? 1 : gain;
    window.speechSynthesis.speak(utterance);
  } catch {
    // ignore
  }
};
