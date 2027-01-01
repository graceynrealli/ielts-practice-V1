"use client";

import { LEAD_MS, MIN_SOUND_MS, motionEnabled, progressAt, totalMs, type Speed } from "@ielts/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { getSettings } from "../../lib/settings";

const animates = () => motionEnabled(getSettings(), window.matchMedia("(prefers-reduced-motion: reduce)").matches);

// a tap asks for this sound, so it is heard even when game sounds are off
// (FEAT-018 Q5), at the chosen volume.
const volume = () => getSettings().volume / 100;

type Run = { src: string; span: readonly [number, number]; keyAt: number };

/**
 * Plays one sound and drives `progress` from 0 to 1 once per screen frame, so the mouth holds its position
 * while the audio is heard. A missing or blocked file only means silence: the picture still moves.
 */
export const usePlayback = (speed: Speed, initial: number) => {
  const [progress, setProgress] = useState(initial);
  const frame = useRef(0);
  const audio = useRef<HTMLAudioElement | null>(null);

  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current);
    audio.current?.pause();
  }, []);

  const play = useCallback(({ src, span, keyAt }: Run) => {
    stop();
    const player = new Audio(src);
    audio.current = player;
    player.volume = volume();
    player.playbackRate = speed;
    // iOS only lets a tap start audio, so start it muted now and play it for real when the mouth is in place
    player.muted = true;
    const primed = player.play().then(
      () => {
        player.pause();
        player.currentTime = 0;
      },
      () => undefined,
    );
    const sound = () =>
      void primed.then(() => {
        if (audio.current !== player) return;
        player.muted = false;
        return player.play().catch(() => undefined);
      });
    if (!animates()) {
      setProgress(keyAt);
      return sound();
    }
    let start: number | null = null;
    let sounded = false;
    const tick = (now: number) => {
      start ??= now;
      const elapsed = (now - start) * speed;
      const length = player.duration > 0 ? Math.max(MIN_SOUND_MS, player.duration * 1000) : MIN_SOUND_MS;
      if (!sounded && elapsed >= LEAD_MS) {
        sounded = true;
        sound();
      }
      setProgress(progressAt(elapsed, span, length));
      if (elapsed < totalMs(length)) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, [speed, stop]);

  /** A recorded word or other file, without moving the mouth. Replaces whatever is playing. */
  const say = useCallback((src: string, fallback: () => void) => {
    stop();
    const player = new Audio(src);
    audio.current = player;
    player.volume = volume();
    player.playbackRate = speed;
    player.play().catch((error: unknown) => {
      // stopped by the next tap, not broken
      if (!(error instanceof DOMException && error.name === "AbortError")) fallback();
    });
  }, [speed, stop]);

  useEffect(
    () => () => {
      stop();
      audio.current = null;
    },
    [stop],
  );

  return { progress, play, say };
};
