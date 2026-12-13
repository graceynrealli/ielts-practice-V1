"use client";

import { soundFileName, soundGain, type SoundEvent } from "@ielts/shared";
import { getSettings } from "./settings";

const cache = new Map<SoundEvent, HTMLAudioElement>();

const base = (event: SoundEvent): HTMLAudioElement => {
  let audio = cache.get(event);
  if (!audio) {
    audio = new Audio(`/sounds/${soundFileName(event)}`);
    audio.preload = "auto";
    cache.set(event, audio);
  }
  return audio;
};

/** Loads every file once so the first answer does not wait for the network. Safe to call often. */
export const preloadSounds = (events: readonly SoundEvent[]): void => {
  if (typeof Audio === "undefined" || soundGain(getSettings()) === 0) return;
  for (const e of events) base(e);
};

/**
 * Plays a sound at the current volume, or nothing when sound is off. Never throws: a browser that blocks
 * audio before the first tap, or a missing file, must not break practice. Plays overlap (a clone each time).
 */
export const playSound = (event: SoundEvent): void => {
  if (typeof Audio === "undefined") return;
  const gain = soundGain(getSettings());
  if (gain === 0) return;
  try {
    const clip = base(event).cloneNode(true) as HTMLAudioElement;
    clip.volume = gain;
    void clip.play().catch(() => undefined);
  } catch {
    // ignore
  }
};
