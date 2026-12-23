import { useEffect, useRef } from "react";
import { Animated, Easing, View, type ViewStyle } from "react-native";
import { useReduceMotion } from "../../lib/use-reduce-motion";
import { game } from "../theme";

export type Mood = "happy" | "cheer" | "sad" | "worry" | "time";

export const MOOD_LABEL: Record<Mood, string> = {
  happy: "Nhân vật Mầm, vẻ mặt vui",
  cheer: "Nhân vật Mầm, rất vui",
  sad: "Nhân vật Mầm, buồn",
  worry: "Nhân vật Mầm, lo lắng",
  time: "Nhân vật Mầm, sốt ruột vì hết giờ",
};

const BODY = game.sun;
const BODY_EDGE = game.sunDark;
const LEAF = game.mint;
const LEAF_DARK = game.mintDark;
const EYE = "#3a2500";

interface Props {
  mood: Mood;
  size?: number;
  /** Question screens hide the mascot from screen readers; the result screen keeps its label. */
  decorative?: boolean;
  /** No bobbing, for places that draw many at once. */
  still?: boolean;
}

/**
 * "Mầm", our own round sprout: a yellow body with two green leaves. Drawn with plain Views on a 100x100 grid
 * (no image or SVG dependency), so it scales with `size` and works offline.
 */
export function Mascot({ mood, size = 78, decorative = false, still = false }: Props) {
  const reduce = useReduceMotion();
  const lift = useRef(new Animated.Value(0)).current;
  const bobs = !still && (mood === "happy" || mood === "cheer");
  useEffect(() => {
    lift.setValue(0);
    if (reduce || !bobs) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(lift, { toValue: -6, duration: 1200, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(lift, { toValue: 0, duration: 1200, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduce, bobs, lift]);

  const k = size / 100;
  /** Absolute box from a centre and size on the 100-grid. */
  const box = (cx: number, cy: number, w: number, h: number, extra: ViewStyle = {}): ViewStyle => ({
    position: "absolute",
    left: (cx - w / 2) * k,
    top: (cy - h / 2) * k,
    width: w * k,
    height: h * k,
    ...extra,
  });
  const eyeY = mood === "sad" ? 55 : 52;
  const cheerEyes = mood === "cheer";

  return (
    <Animated.View
      accessible={!decorative}
      accessibilityRole={decorative ? undefined : "image"}
      accessibilityLabel={decorative ? undefined : MOOD_LABEL[mood]}
      importantForAccessibility={decorative ? "no-hide-descendants" : "auto"}
      accessibilityElementsHidden={decorative}
      style={{ width: size, height: size, transform: [{ translateY: lift }] }}
    >
      {/* leaves and stem */}
      <View style={box(49, 17, 5, 14, { backgroundColor: LEAF_DARK, borderRadius: 3 * k })} />
      <View style={box(34, 13, 28, 15, { backgroundColor: LEAF, borderRadius: 9 * k, transform: [{ rotate: "-28deg" }] })} />
      <View style={box(65, 11, 28, 15, { backgroundColor: LEAF_DARK, borderRadius: 9 * k, transform: [{ rotate: "28deg" }] })} />
      {/* body */}
      <View
        style={box(50, 58, 80, 76, {
          backgroundColor: BODY,
          borderRadius: 40 * k,
          borderBottomWidth: 4 * k,
          borderBottomColor: BODY_EDGE,
        })}
      />
      {/* cheeks */}
      <View style={box(24, 66, 13, 9, { backgroundColor: "#ff9a8a", opacity: 0.7, borderRadius: 7 * k })} />
      <View style={box(76, 66, 13, 9, { backgroundColor: "#ff9a8a", opacity: 0.7, borderRadius: 7 * k })} />
      {/* brows for sad and worried faces */}
      {(mood === "sad" || mood === "worry") && (
        <>
          <View style={box(35, 41, 12, 4, { backgroundColor: game.brown, borderRadius: 2 * k, transform: [{ rotate: "-20deg" }] })} />
          <View style={box(65, 41, 12, 4, { backgroundColor: game.brown, borderRadius: 2 * k, transform: [{ rotate: "20deg" }] })} />
        </>
      )}
      {/* eyes */}
      {cheerEyes ? (
        <>
          <View style={box(38, 52, 14, 8, { borderTopWidth: 4 * k, borderLeftWidth: 4 * k, borderRightWidth: 4 * k, borderColor: EYE, borderTopLeftRadius: 8 * k, borderTopRightRadius: 8 * k })} />
          <View style={box(62, 52, 14, 8, { borderTopWidth: 4 * k, borderLeftWidth: 4 * k, borderRightWidth: 4 * k, borderColor: EYE, borderTopLeftRadius: 8 * k, borderTopRightRadius: 8 * k })} />
        </>
      ) : (
        [38, 62].map((x) => (
          <View key={x}>
            <View style={box(x, eyeY, 14, 17, { backgroundColor: "#ffffff", borderRadius: 9 * k })} />
            <View style={box(x + 1, eyeY + 1, 8, 8, { backgroundColor: EYE, borderRadius: 4 * k })} />
            <View style={box(x + 2.5, eyeY - 1, 3, 3, { backgroundColor: "#ffffff", borderRadius: 2 * k })} />
          </View>
        ))
      )}
      {/* mouth */}
      {mood === "happy" && (
        <View style={box(50, 69, 20, 10, { borderBottomWidth: 4 * k, borderLeftWidth: 4 * k, borderRightWidth: 4 * k, borderColor: game.brown, borderBottomLeftRadius: 10 * k, borderBottomRightRadius: 10 * k })} />
      )}
      {mood === "cheer" && (
        <View style={box(50, 70, 24, 13, { backgroundColor: "#7a2a1d", borderBottomLeftRadius: 13 * k, borderBottomRightRadius: 13 * k })} />
      )}
      {mood === "sad" && (
        <View style={box(50, 73, 18, 9, { borderTopWidth: 4 * k, borderLeftWidth: 4 * k, borderRightWidth: 4 * k, borderColor: game.brown, borderTopLeftRadius: 9 * k, borderTopRightRadius: 9 * k })} />
      )}
      {mood === "worry" && <View style={box(50, 71, 10, 12, { backgroundColor: "#7a2a1d", borderRadius: 6 * k })} />}
      {mood === "time" && <View style={box(50, 71, 18, 4, { backgroundColor: game.brown, borderRadius: 2 * k })} />}
      {/* sweat drop */}
      {(mood === "worry" || mood === "time") && (
        <View style={box(82, 40, 8, 11, { backgroundColor: "#7cc4ff", borderRadius: 5 * k })} />
      )}
    </Animated.View>
  );
}
