import { LEAD_MS, MIN_SOUND_MS, progressAt, totalMs, type IpaSound, type Speed } from "@ielts/shared";
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import { useCallback, useEffect, useRef, useState } from "react";

import { IPA_AUDIO } from "./ipa-audio";
import { useReduceMotion } from "./use-reduce-motion";

/**
 * Plays one sound and drives `progress` from 0 to 1 once per screen frame, so the mouth holds its position
 * while the audio is heard. The web does the same in components/ipa/use-playback.ts.
 */
export function useIpaPlayback(speed: Speed, initial: number) {
  const [progress, setProgress] = useState(initial);
  const frame = useRef(0);
  const player = useRef<AudioPlayer | null>(null);
  const reduce = useReduceMotion();

  useEffect(() => {
    // the learner taps to hear a sound, so the iPhone silent switch does not mute it
    void setAudioModeAsync({ playsInSilentMode: true }).catch(() => undefined);
  }, []);

  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current);
    player.current?.remove();
    player.current = null;
  }, []);

  /** A new player for the file, replacing whatever is playing. */
  const load = useCallback((audioId: string): AudioPlayer | null => {
    stop();
    const source = IPA_AUDIO[audioId];
    if (source === undefined) return null;
    const next = createAudioPlayer(source);
    next.setPlaybackRate(speed);
    player.current = next;
    return next;
  }, [speed, stop]);

  /** A recorded word, without moving the mouth. Returns false when there is no file for it. */
  const say = useCallback((audioId: string): boolean => {
    const next = load(audioId);
    next?.play();
    return next !== null;
  }, [load]);

  const play = useCallback((audioId: string, { span, keyAt }: Pick<IpaSound, "span" | "keyAt">) => {
    const next = load(audioId);
    if (reduce) {
      setProgress(keyAt);
      next?.play();
      return;
    }
    let start: number | null = null;
    let sounded = false;
    const tick = (now: number) => {
      start ??= now;
      const elapsed = (now - start) * speed;
      const length = next && next.duration > 0 ? Math.max(MIN_SOUND_MS, next.duration * 1000) : MIN_SOUND_MS;
      if (!sounded && elapsed >= LEAD_MS) {
        sounded = true;
        next?.play();
      }
      setProgress(progressAt(elapsed, span, length));
      if (elapsed < totalMs(length)) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, [load, reduce, speed]);

  useEffect(() => stop, [stop]);

  return { progress, play, say };
}
