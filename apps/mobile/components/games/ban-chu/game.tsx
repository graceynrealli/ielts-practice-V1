import {
  aimDots, aimFromPoint, BAN_CHU, banChuInDanger, banChuMessage, BAN_CHU_TEXT, boardOffset, cellCenter, courtScale, createBanChuGame, createRng, flightPoint, landShot, pauseGame,
  resumeGame, startShot, stepBanChu, swapAmmo, traceShot, type BanChuBubble, type BanChuEvent, type BanChuState, type BanChuWord, type PlacedBubble, type Point,
} from "@ielts/shared";
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AppState, BackHandler, PanResponder, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withTiming, type SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { useReduceMotion } from "../../../lib/use-reduce-motion";
import { Mascot, type Mood } from "../../practice/mascot";
import { Text } from "../../text";
import { game } from "../../theme";
import { Bubble, Ghost, toScreen } from "./bubble";
import { FloatingPoints, Hud } from "./hud";
import { AtlasParticles, type Burst } from "./particles";
import { PauseSheet } from "./sheets";
import { DangerLine, HeartLost } from "./warning";

/** Room taken by the header and the message, for a first guess before the court is measured. */
const CHROME_HEIGHT = 190;
const CLOCK_MS = 100;
const EXTRA_ROW_MS = 450;
/** Rows dealt so far in this ván: by the clock, and on top of that (refills). */
type Rows = { clock: number; extra: number };
const NO_ROWS: Rows = { clock: 0, extra: 0 };
const SHAKE = [-10, 10, -8, 8, -4, 4, 0];
type Leaving = PlacedBubble & { key: string; falls: boolean };
type Gain = { key: number; gain: number; at: Point };

function AimDot({ i, dots }: { i: number; dots: SharedValue<Point[]> }) {
  const style = useAnimatedStyle(() => {
    const at = dots.value[i];
    return { opacity: at ? 1 - i * 0.032 : 0, transform: [{ translateX: (at?.x ?? 0) - 4 }, { translateY: (at?.y ?? 0) - 4 }] };
  });
  return <Animated.View pointerEvents="none" style={[styles.aimDot, style]} />;
}

const Board = memo(function Board({ bubbles, shift, scale, answerId }: { bubbles: BanChuBubble[]; shift: number; scale: number; answerId: number | null }) {
  return (
    <>
      {bubbles.map((b) => (
        <Bubble key={b.id} bubble={b} center={cellCenter(b, shift)} scale={scale} ring={b.id === answerId} />
      ))}
    </>
  );
});

/** How many rows the board moved down between two states. */
const rowsPushed = (before: BanChuState, after: BanChuState): number => {
  const rows = new Map(before.board.bubbles.map((b) => [b.id, b.row] as const));
  return Math.max(0, ...after.board.bubbles.map((b) => b.row - (rows.get(b.id) ?? b.row)));
};

export function BanChuGame({ words, onEnd, onExit }: { words: readonly BanChuWord[]; onEnd: (end: BanChuState) => void; onExit: () => void }) {
  const reduce = useReduceMotion();
  const window = useWindowDimensions();
  const [state, setState] = useState<BanChuState | null>(null);
  const [scale, setScale] = useState(() => courtScale(window.width, window.height - CHROME_HEIGHT));
  const [ghosts, setGhosts] = useState<Leaving[]>([]);
  const [gain, setGain] = useState<Gain | null>(null);
  const [message, setMessage] = useState<string>(BAN_CHU_TEXT.aimHint);
  const [mood, setMood] = useState<Mood>("happy");
  const [intro, setIntro] = useState(true);
  const [rows, setRows] = useState<Rows>(NO_ROWS);
  const [answerId, setAnswerId] = useState<number | null>(null);
  const [leaving, setLeaving] = useState(false);
  const current = useRef<BanChuState | null>(null);
  const rng = useRef(createRng(Date.now() % 0x7fffffff));
  const touch = useRef<Point | null>(null);
  const finger = useRef<number | string | null>(null);
  const landedWhilePaused = useRef(false);
  const ended = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const ringTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const later = (ms: number, run: () => void) => {
    const timer = setTimeout(run, ms);
    timers.current.push(timer);
    return timer;
  };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const dots = useSharedValue<Point[]>([]);
  const path = useSharedValue<Point[]>([]);
  const travelled = useSharedValue(0);
  const progress = useSharedValue(0);
  const origin = useSharedValue<Burst>({ x: 0, y: 0 });
  const slide = useSharedValue(0);
  const creep = useSharedValue(0);
  const shake = useSharedValue(0);
  const [lost, setLost] = useState<{ key: number; left: number } | null>(null);

  const update = (next: BanChuState | null) => {
    current.current = next;
    setState(next);
  };

  // A dealt row moves every bubble down one row in the same render that lifts the layer by one row (`lift` below),
  // so nothing moves on screen there. The two values here only ever travel down, which is what avoids a flash.
  const lift = (rows.clock + rows.extra) * BAN_CHU.bubble.rowStep * scale;
  useLayoutEffect(() => {
    if (!state || !scale) return;
    const to = (boardOffset(state) + rows.clock * BAN_CHU.bubble.rowStep) * scale;
    creep.value = to < creep.value ? to : withTiming(to, { duration: CLOCK_MS, easing: Easing.linear });
  }, [state?.nextRowMs, rows.clock, scale]);
  useLayoutEffect(() => {
    if (rows.extra) slide.value = withTiming(rows.extra * BAN_CHU.bubble.rowStep * scale, { duration: EXTRA_ROW_MS, easing: Easing.out(Easing.cubic) });
  }, [rows.extra]);

  const dropDots = () => {
    touch.current = null;
    dots.value = [];
  };

  const aim = (x: number, y: number): number | null => {
    const s = current.current;
    touch.current = { x, y };
    const angle = !s || s.flight || s.phase !== "playing" || intro ? null : aimFromPoint({ x: x / scale, y: y / scale + BAN_CHU.court.top });
    if (!s || angle === null) {
      dots.value = [];
      return null;
    }
    dots.value = aimDots(traceShot(s.board.bubbles, s.board.shift, angle, boardOffset(s)).path).map((p) => toScreen(p, scale));
    return angle;
  };

  /** Shows what a landed shot or a new row did. */
  const apply = (before: BanChuState, next: BanChuState, events: BanChuEvent[], dealtByClock = false) => {
    update(next);
    if (next.lives < before.lives && next.phase !== "over") {
      const key = Date.now();
      setLost({ key, left: next.lives });
      later(BAN_CHU.effects.heartLostMs, () => setLost((shown) => (shown?.key === key ? null : shown)));
      if (!reduce) shake.value = withSequence(...SHAKE.map((x) => withTiming(x, { duration: 60 })));
    }
    const pushed = rowsPushed(before, next);
    if (pushed > 0) {
      const clock = dealtByClock ? 1 : 0;
      setRows((r) => ({ clock: r.clock + clock, extra: r.extra + pushed - clock }));
    }
    const dy = boardOffset(before);
    const gone: Leaving[] = events.flatMap((e) =>
      e.type === "popped" || e.type === "dropped" ? e.bubbles.map((b) => ({ ...b, center: { x: b.center.x, y: b.center.y + dy }, key: `gone-${b.id}`, falls: e.type === "dropped" })) : [],
    );
    const points = events.find((e) => e.type === "points");
    if (points?.type === "points" && !reduce) {
      const at = toScreen({ x: points.at.x, y: points.at.y + dy }, scale);
      setGhosts(gone);
      later(BAN_CHU.effects.fallMs, () => setGhosts((all) => (all === gone ? [] : all)));
      origin.value = at;
      progress.value = 0;
      progress.value = withTiming(1, { duration: 700 });
      const key = Date.now();
      setGain({ key, gain: points.gain, at });
      later(BAN_CHU.effects.floatMs, () => setGain((now) => (now?.key === key ? null : now)));
    }
    const miss = events.find((e) => e.type === "miss");
    if (miss?.type === "miss") {
      setAnswerId(miss.answerBubbleId);
      clearTimeout(ringTimer.current);
      ringTimer.current = later(BAN_CHU.miss.hintMs, () => setAnswerId(null));
    }
    const line = banChuMessage(events);
    if (line) setMessage(line);
    if (next.phase === "over") {
      travelled.value = 0;
      path.value = [];
      dropDots();
    } else if (touch.current) aim(touch.current.x, touch.current.y);
  };

  const land = useCallback(() => {
    const before = current.current;
    if (!before?.flight) return;
    if (before.phase === "paused") {
      landedWhilePaused.current = true;
      return;
    }
    const { state: next, events } = landShot(before, rng.current);
    travelled.value = 0;
    path.value = [];
    setMood(events.some((e) => e.type === "miss") ? "sad" : "cheer");
    apply(before, next, events);
  }, [scale, reduce, intro]);

  const fire = (x: number, y: number) => {
    const angle = aim(x, y);
    dropDots();
    const s = current.current;
    if (!s || angle === null) return;
    const next = startShot(s, angle);
    if (!next.flight) return;
    update(next);
    // Less motion: the shot lands at once.
    if (reduce) {
      land();
      return;
    }
    const points = next.flight.path.map((p) => toScreen(p, scale));
    const length = points.reduce((sum, p, i) => sum + (i ? Math.hypot(p.x - points[i - 1]!.x, p.y - points[i - 1]!.y) : 0), 0);
    path.value = points;
    travelled.value = 0;
    travelled.value = withTiming(length, { duration: length / scale / BAN_CHU.flight.unitsPerMs, easing: Easing.linear }, (done) => {
      "worklet";
      if (done) scheduleOnRN(land);
    });
  };

  const playing = state?.phase === "playing";

  useEffect(() => {
    if (!playing || intro) return;
    let last = performance.now();
    const id = setInterval(() => {
      const s = current.current;
      const now = performance.now();
      const passed = now - last;
      last = now;
      if (!s) return;
      const { state: next, events } = stepBanChu(s, passed, rng.current);
      if (events.length) apply(s, next, events, true);
      else {
        update(next);
        // The board moved under a finger that is holding still.
        if (touch.current) aim(touch.current.x, touch.current.y);
      }
      if (next.phase === "over") {
        travelled.value = 0;
        path.value = [];
        dropDots();
      }
    }, CLOCK_MS);
    return () => clearInterval(id);
  }, [playing, intro, scale, reduce]);

  const pause = () => {
    if (current.current) update(pauseGame(current.current));
    dropDots();
  };

  const resume = () => {
    if (current.current) update(resumeGame(current.current));
    if (landedWhilePaused.current) {
      landedWhilePaused.current = false;
      land();
    }
  };

  useEffect(() => {
    const sub = AppState.addEventListener("change", (status) => status !== "active" && pause());
    return () => sub.remove();
  }, []);

  // Android's back button asks before leaving (AC45).
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      askLeave();
      return true;
    });
    return () => sub.remove();
  }, []);

  const askLeave = () => {
    pause();
    setLeaving(true);
  };

  // The board slides in from above, and only then does the clock run (AC2).
  useEffect(() => {
    // Lift the layer before the board is drawn, then let it come down.
    const height = (BAN_CHU.rows.start * BAN_CHU.bubble.rowStep + BAN_CHU.bubble.radius * 2) * scale;
    creep.value = -BAN_CHU.bubble.rowStep * scale;
    slide.value = withSequence(withTiming(-height, { duration: 0 }), withTiming(0, { duration: BAN_CHU.effects.introMs, easing: Easing.out(Easing.cubic) }));
    update(createBanChuGame(words, BAN_CHU.time.defaultSec, rng.current));
    later(BAN_CHU.effects.introMs, () => setIntro(false));
  }, []);

  useEffect(() => {
    if (state?.phase !== "over" || ended.current) return;
    ended.current = true;
    onEnd(state);
  }, [state, onEnd]);

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderGrant: (e) => {
          finger.current = e.nativeEvent.identifier;
          aim(e.nativeEvent.locationX, e.nativeEvent.locationY);
        },
        // A second finger is ignored (AC45).
        onPanResponderMove: (e) => { if ((e.nativeEvent.touches?.length ?? 1) < 2) aim(e.nativeEvent.locationX, e.nativeEvent.locationY); },
        // Only the finger that started the aim fires it.
        onPanResponderRelease: (e) => {
          if (e.nativeEvent.identifier !== finger.current) return dropDots();
          fire(e.nativeEvent.locationX, e.nativeEvent.locationY);
        },
        onPanResponderTerminate: dropDots,
      }),
    [scale, land, intro, reduce],
  );

  const launcher = toScreen(BAN_CHU.court.launcher, scale);
  const slideStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }, { translateY: slide.value + creep.value }] }));
  const shotStyle = useAnimatedStyle(() => {
    const points = path.value;
    let at = points[0] ?? launcher;
    let left = travelled.value;
    for (let i = 1; i < points.length; i += 1) {
      const a = points[i - 1]!;
      const b = points[i]!;
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      if (left <= length) {
        at = { x: a.x + ((b.x - a.x) * left) / length, y: a.y + ((b.y - a.y) * left) / length };
        break;
      }
      left -= length;
      at = b;
    }
    return { transform: [{ translateX: at.x - 40 }, { translateY: at.y - 40 }] };
  });

  const hurry = !!state && state.leftMs <= BAN_CHU.time.warnSec * 1000;
  const mascot: Mood = hurry || (!!state && banChuInDanger(state)) ? "time" : mood;

  return (
    <View style={styles.screen}>
      <Hud lives={state?.lives ?? BAN_CHU.lives} leftMs={state?.leftMs ?? BAN_CHU.time.defaultSec * 1000} durationSec={state?.durationSec ?? BAN_CHU.time.defaultSec} score={state?.score ?? 0} combo={state?.combo ?? 0} onPause={pause} onExit={askLeave} />
      <View style={styles.court} onLayout={(e) => setScale(courtScale(e.nativeEvent.layout.width, e.nativeEvent.layout.height))}>
        {scale > 0 && state ? (
          <View style={{ width: BAN_CHU.court.width * scale, height: (BAN_CHU.court.bottom - BAN_CHU.court.top) * scale }}>
            <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.clip]}>
              <DangerLine top={(BAN_CHU.court.deadlineY - BAN_CHU.court.top) * scale} danger={banChuInDanger(state)} />
              <Animated.View style={[StyleSheet.absoluteFill, slideStyle]}>
                <View style={[StyleSheet.absoluteFill, { transform: [{ translateY: -lift }] }]}>
                  <Board bubbles={state.board.bubbles} shift={state.board.shift} scale={scale} answerId={answerId} />
                </View>
              </Animated.View>
              {ghosts.map((g) => <Ghost key={g.key} bubble={g} center={g.center} scale={scale} falls={g.falls} />)}
              {Array.from({ length: BAN_CHU.aim.dotCount }, (_, i) => <AimDot key={i} i={i} dots={dots} />)}
              <View style={[styles.base, { left: launcher.x - 52, top: launcher.y + 18 }]} />
              <Animated.View style={[styles.ammo, state.bomb && styles.bomb, shotStyle]}>
                <Text allowFontScaling={false} numberOfLines={3} style={styles.ammoText}>{state.ammo.meaningVi}</Text>
              </Animated.View>
              <View style={styles.mascot}>
                <Mascot mood={mascot} size={62} decorative />
              </View>
              {gain ? <FloatingPoints key={gain.key} x={gain.at.x} y={gain.at.y} gain={gain.gain} /> : null}
            </View>
            <AtlasParticles progress={progress} origin={origin} scale={scale} />
            <View style={StyleSheet.absoluteFill} {...responder.panHandlers} />
            {state.next ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Đổi đạn" onPress={() => current.current && update(swapAmmo(current.current))} style={styles.next}>
                <Text allowFontScaling={false} numberOfLines={3} style={styles.nextText}>{state.next.meaningVi}</Text>
                <Text allowFontScaling={false} style={styles.swap}>⇄ đổi</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>
      <Text allowFontScaling={false} numberOfLines={2} style={styles.message}>{message}</Text>
      {lost && state?.phase !== "over" ? <HeartLost key={lost.key} left={lost.left} still={reduce} /> : null}
      {state?.phase === "paused" ? (
        <PauseSheet leaving={leaving} onResume={() => { setLeaving(false); resume(); }} onAskLeave={() => setLeaving(true)} onLeave={onExit} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: game.bg },
  court: { flex: 1, alignItems: "center", marginTop: 4 },
  clip: { overflow: "hidden" },
  aimDot: { position: "absolute", left: 0, top: 0, width: 8, height: 8, borderRadius: 4, backgroundColor: game.ink },
  base: { position: "absolute", width: 104, height: 30, borderRadius: 15, backgroundColor: game.mint, borderBottomWidth: 6, borderColor: game.mintDark },
  ammo: { position: "absolute", left: 0, top: 0, width: 80, height: 80, borderRadius: 40, backgroundColor: game.card, borderWidth: 5, borderColor: game.mint, alignItems: "center", justifyContent: "center", padding: 3 },
  bomb: { borderColor: game.red, backgroundColor: game.sunSoft },
  ammoText: { fontSize: 13, fontWeight: "900", textAlign: "center", color: game.ink },
  mascot: { position: "absolute", right: 8, bottom: 6 },
  next: { position: "absolute", left: 10, bottom: 8, width: 76, height: 76, borderRadius: 38, backgroundColor: game.card, borderWidth: 3, borderBottomWidth: 5, borderColor: game.lineDark, alignItems: "center", justifyContent: "center", padding: 4 },
  nextText: { textAlign: "center", fontWeight: "800", fontSize: 11, color: game.ink },
  swap: { fontSize: 10, color: game.muted },
  message: { textAlign: "center", fontWeight: "800", fontSize: 15, color: game.ink, minHeight: 42, paddingHorizontal: 12 },
});
