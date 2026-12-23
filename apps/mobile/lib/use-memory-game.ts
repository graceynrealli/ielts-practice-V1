import { initialMemoryGame, memoryEvent, memoryReducer, type MemoryAction, type MemoryCard, type MemoryEvent } from "@ielts/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Platform, Vibration } from "react-native";

const TICK_MS = 100;

/** iOS ignores the length and always buzzes long, so there only a wrong pair vibrates. */
const vibrateFor = (event: MemoryEvent): void => {
  if (event === "miss") Vibration.vibrate(Platform.OS === "android" ? [0, 70, 60, 70] : undefined);
  else if (event !== "flip" && Platform.OS === "android") Vibration.vibrate(40);
};

/** Runs the shared Lật thẻ engine on a clock that stops when paused or in the background. */
export function useMemoryGame(boards: MemoryCard[][]) {
  const [state, setState] = useState(() => initialMemoryGame(boards));
  const current = useRef(state);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);

  const apply = useCallback((action: MemoryAction): void => {
    const prev = current.current;
    const next = memoryReducer(prev, action);
    if (next === prev) return;
    current.current = next;
    setState(next);
    const event = memoryEvent(prev, next);
    if (event) vibrateFor(event);
  }, []);

  useEffect(() => {
    if (!started || paused) return;
    let last = Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      apply({ type: "tick", ms: now - last });
      last = now;
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [started, paused, apply]);

  // Before "Bắt đầu" there is nothing to pause.
  useEffect(() => {
    if (!started) return;
    const sub = AppState.addEventListener("change", (status) => {
      if (status !== "active") setPaused(true);
    });
    return () => sub.remove();
  }, [started]);

  return {
    state,
    started,
    paused,
    start: () => setStarted(true),
    pause: () => setPaused(true),
    resume: () => setPaused(false),
    flip: (cardId: string) => apply({ type: "flip", cardId }),
  };
}
