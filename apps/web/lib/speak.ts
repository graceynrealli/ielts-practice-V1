"use client";

import { soundGain } from "@ielts/shared";
import { getSettings } from "./settings";

const SPEECH_RATE = 0.85;

/**
 * Reads an English word aloud with the browser's own voice. `asked` is a tap on a speaker button, which is
 * answered even when game sounds are off,
 * at the chosen volume. Never throws: a browser without speech just stays quiet.
 */
export const speak = (word: string, asked = false): void => {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const settings = getSettings();
  if (soundGain(settings) === 0 && !asked) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = "en-US";
    utterance.rate = SPEECH_RATE;
    utterance.volume = settings.volume / 100;
    window.speechSynthesis.speak(utterance);
  } catch {
    // ignore
  }
};
