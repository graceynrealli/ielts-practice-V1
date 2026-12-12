import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Text } from "../text";
import { game } from "../theme";
import { urgencyOf, type Urgency } from "./countdown";

interface ProgressProps {
  /** 0..1 */
  fraction: number;
  /** true when the last answer was wrong: the bar turns red. */
  bad?: boolean;
  reduceMotion: boolean;
  /** Screen-reader name; the practice screen's default is "Tiến độ cấp". */
  label?: string;
  /** Replaces the default `flex: 1` (made for a row), e.g. `{ height: 16 }` for a bar in a column. */
  style?: StyleProp<ViewStyle>;
  /** Fill colour (default mint). */
  color?: string;
}

/** Thick glossy progress bar; the fill width animates. */
export function GameProgress({ fraction, bad = false, reduceMotion, label = "Tiến độ cấp", style, color = game.mint }: ProgressProps) {
  const value = useRef(new Animated.Value(fraction)).current;
  useEffect(() => {
    if (reduceMotion) {
      value.setValue(fraction);
      return;
    }
    const anim = Animated.timing(value, { toValue: fraction, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    anim.start();
    return () => anim.stop();
  }, [fraction, reduceMotion, value]);
  const width = value.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"], extrapolate: "clamp" });
  return (
    <View
      style={[styles.track, style ?? styles.grow]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(fraction * 100) }}
    >
      <Animated.View style={[styles.fill, { width, backgroundColor: bad ? game.red : color }]}>
        <View style={styles.gloss} />
      </Animated.View>
    </View>
  );
}

const URGENCY_COLORS: Record<Urgency, { fill: string; text: string }> = {
  calm: { fill: game.sky, text: game.skyDark },
  warn: { fill: game.sun, text: game.sunInk },
  crit: { fill: game.red, text: game.redInk },
};

/** A small clock drawn with Views. */
function Clock({ color }: { color: string }) {
  return (
    <View style={[styles.clock, { backgroundColor: color }]}>
      <View style={styles.handLong} />
      <View style={styles.handShort} />
    </View>
  );
}

interface CountdownProps {
  seconds: number;
  /** 1..0 share of the limit left. */
  fraction: number;
  reduceMotion: boolean;
}

/** Chunky countdown bar: sky blue, amber at 10 s or less, red with a shaking clock at 5 s or less. */
export function CountdownBar({ seconds, fraction, reduceMotion }: CountdownProps) {
  const urgency = urgencyOf(seconds);
  const shake = useRef(new Animated.Value(0)).current;
  const crit = urgency === "crit";
  useEffect(() => {
    shake.setValue(0);
    if (!crit || reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(shake, { toValue: 1, duration: 120, useNativeDriver: true }),
        Animated.timing(shake, { toValue: -1, duration: 240, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 0, duration: 120, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [crit, reduceMotion, shake]);
  const colors = URGENCY_COLORS[urgency];
  const rotate = shake.interpolate({ inputRange: [-1, 1], outputRange: ["-12deg", "12deg"] });
  return (
    <View>
      <View
        style={styles.countRow}
        accessible
        accessibilityRole="timer"
        accessibilityLabel="Thời gian còn lại"
        accessibilityValue={{ text: `${seconds} giây` }}
      >
        <View style={styles.countTrack}>
          <View style={[styles.countFill, { width: `${Math.round(fraction * 100)}%`, backgroundColor: colors.fill }]}>
            <View style={styles.gloss} />
          </View>
        </View>
        <View style={styles.countNum}>
          <Animated.View style={{ transform: [{ rotate }] }}><Clock color={colors.text} /></Animated.View>
          <Text style={[styles.countText, { color: colors.text }]}>{seconds}</Text>
        </View>
      </View>
      <Text style={styles.warnLabel}>{crit ? "⚠ Sắp hết giờ!" : ""}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  track: { height: 18, borderRadius: 999, backgroundColor: game.line, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 999 },
  gloss: { position: "absolute", left: 8, right: 8, top: 3, height: 4, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.4)" },
  countRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  countTrack: { flex: 1, height: 22, borderRadius: 999, backgroundColor: game.line, overflow: "hidden" },
  countFill: { height: "100%", borderRadius: 999 },
  countNum: { minWidth: 76, flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 6 },
  countText: { fontSize: 22, fontWeight: "900" },
  clock: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  handLong: { position: "absolute", width: 2, height: 7, top: 4, backgroundColor: "#ffffff", borderRadius: 1 },
  handShort: { position: "absolute", width: 6, height: 2, left: 11, top: 11, backgroundColor: "#ffffff", borderRadius: 1 },
  warnLabel: { minHeight: 18, fontSize: 14, fontWeight: "900", color: game.redInk, textAlign: "right" },
});
