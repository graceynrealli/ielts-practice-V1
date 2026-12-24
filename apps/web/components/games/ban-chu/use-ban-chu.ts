"use client";

import {
  BAN_CHU, BAN_CHU_TEXT, banChuMessage, createBanChuGame, createRng, flightPoint, landShot, pauseGame, resumeGame, startShot, stepBanChu, swapAmmo,
  type BanChuEvent, type BanChuState, type BanChuWord, type PlacedBubble, type Point,
} from "@ielts/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { playSound } from "../../../lib/sound";

export type Fx =
  | { id: number; kind: "pop" | "fall"; bubble: PlacedBubble }
  | { id: number; kind: "points"; gain: number; at: Point };

export type BanChuView = {
  state: BanChuState;
  /** The shot in the air, in court units. */
  ball: Point | null;
  message: string;
  missed: boolean;
  answerId: number | null;
  fx: Fx[];
  heartLost: boolean;
  /** False while the board slides in: the clock has not started. */
  ready: boolean;
};

const motionOn = (): boolean => document.documentElement.dataset["motion"] !== "off";

/** Runs one ván: the engine holds the rules, this drives its clock and keeps what the screen animates. */
export const useBanChu = (words: readonly BanChuWord[]) => {
  const rng = useRef(createRng(Date.now() % 0x7fffffff));
  const [view, setView] = useState<BanChuView>(() => ({
    state: createBanChuGame(words, BAN_CHU.time.defaultSec, rng.current), ball: null, message: BAN_CHU_TEXT.aimHint, missed: false, answerId: null, fx: [], heartLost: false, ready: false,
  }));
  const current = useRef(view);
  const flown = useRef(0);
  const fxId = useRef(0);
  const timers = useRef<number[]>([]);

  const update = useCallback((next: BanChuView): void => {
    current.current = next;
    setView(next);
  }, []);

  const later = useCallback((ms: number, change: (v: BanChuView) => BanChuView): void => {
    timers.current.push(window.setTimeout(() => update(change(current.current)), ms));
  }, [update]);

  const react = useCallback((before: BanChuView, state: BanChuState, events: BanChuEvent[]): BanChuView => {
    const next: BanChuView = { ...before, state };
    const added: Fx[] = [];
    for (const event of events) {
      if (event.type === "popped" || event.type === "dropped") {
        if (motionOn()) added.push(...event.bubbles.map((bubble) => ({ id: (fxId.current += 1), kind: event.type === "popped" ? ("pop" as const) : ("fall" as const), bubble })));
      }
      if (event.type === "points" && motionOn()) added.push({ id: (fxId.current += 1), kind: "points", gain: event.gain, at: event.at });
      if (event.type === "hit") {
        next.missed = false;
        playSound(events.some((e) => e.type === "bombReady") ? "combo5" : "correct");
      }
      if (event.type === "miss") {
        next.missed = true;
        next.answerId = event.answerBubbleId;
        playSound("wrong");
        later(BAN_CHU.miss.hintMs, (v) => ({ ...v, answerId: null }));
      }
      if (event.type === "deadline" && state.lives) {
        next.heartLost = true;
        later(BAN_CHU.effects.heartLostMs, (v) => ({ ...v, heartLost: false }));
      }
    }
    const line = banChuMessage(events);
    if (line) next.message = line;
    if (added.length) {
      next.fx = [...next.fx, ...added];
      const ids = new Set(added.map((f) => f.id));
      later(BAN_CHU.effects.floatMs, (v) => ({ ...v, fx: v.fx.filter((f) => !ids.has(f.id)) }));
    }
    if (state.phase === "over") playSound(state.lives ? "levelPass" : "levelFail");
    return next;
  }, [later]);

  useEffect(() => {
    const timer = window.setTimeout(() => update({ ...current.current, ready: true }), motionOn() ? BAN_CHU.effects.introMs : 0);
    const pending = timers.current;
    return () => {
      window.clearTimeout(timer);
      pending.forEach(window.clearTimeout);
    };
  }, [update]);

  const running = view.ready && view.state.phase === "playing";
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    let frame = 0;
    const loop = (now: number): void => {
      const ms = Math.max(0, now - last);
      last = now;
      const before = current.current;
      let { state } = before;
      let next = before;
      const stepped = stepBanChu(state, ms, rng.current);
      state = stepped.state;
      next = react(next, state, stepped.events);
      if (state.flight) {
        flown.current = motionOn() ? flown.current + ms * BAN_CHU.flight.unitsPerMs : Infinity;
        const { point, done } = flightPoint(state.flight.path, flown.current);
        if (done) {
          const landed = landShot(state, rng.current);
          next = react({ ...next, ball: null }, landed.state, landed.events);
        } else next = { ...next, ball: point };
      } else next = { ...next, ball: null };
      update(next);
      if (next.state.phase === "playing") frame = window.requestAnimationFrame(loop);
    };
    frame = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(frame);
  }, [running, react, update]);

  const change = useCallback((apply: (s: BanChuState) => BanChuState): void => {
    const before = current.current;
    const state = apply(before.state);
    if (state !== before.state) update({ ...before, state });
  }, [update]);

  const fire = useCallback((angle: number): void => {
    if (!current.current.ready) return;
    flown.current = 0;
    change((s) => startShot(s, angle));
  }, [change]);
  const swap = useCallback(() => change(swapAmmo), [change]);
  const pause = useCallback(() => change(pauseGame), [change]);
  const resume = useCallback(() => change(resumeGame), [change]);

  return { view, fire, swap, pause, resume };
};
