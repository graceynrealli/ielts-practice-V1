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

const HEAD_LIGHT = "#58de98";
const HEAD_DARK = game.mint;
const STROKE = "#006d41";
const GLASSES = "#0061a6";
const BUD = "#f9bd11";
const TUNIC = "#399ffe";
const TUNIC_STROKE = "#00497e";
const SKIN_FEET = game.red;
const EYE = "#1e2b25";

interface Props {
  mood: Mood;
  size?: number;
  /** Question screens hide the mascot from screen readers; the result screen keeps its label. */
  decorative?: boolean;
  /** No bobbing, for places that draw many at once. */
  still?: boolean;
}

/**
 * "Mầm", the folded-leaf page-bud explorer from the Stitch character sheet: a squarish two-tone mint head with round
 * blue glasses and a yellow bud on a stem, in a blue tunic. Drawn with plain Views on a 100x100 grid (no image or SVG
 * dependency), so it scales with `size` and works offline.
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
  const stroke = Math.max(1, 2.5 * k);
  const line = (cx: number, cy: number, w: number, h: number, extra: ViewStyle = {}) =>
    box(cx, cy, w, h, { backgroundColor: EYE, borderRadius: 2 * k, ...extra });
  const eyeY = mood === "sad" ? 38 : 36;

  return (
    <Animated.View
      accessible={!decorative}
      accessibilityRole={decorative ? undefined : "image"}
      accessibilityLabel={decorative ? undefined : MOOD_LABEL[mood]}
      importantForAccessibility={decorative ? "no-hide-descendants" : "auto"}
      accessibilityElementsHidden={decorative}
      style={{ width: size, height: size, transform: [{ translateY: lift }] }}
    >
      {/* bud on a stem */}
      <View style={box(50, 9, 3, 11, { backgroundColor: STROKE, borderRadius: k })} />
      <View style={box(50, 5, 10, 10, { backgroundColor: BUD, borderRadius: 5 * k, borderWidth: stroke, borderColor: STROKE })} />
      {/* feet */}
      <View style={box(39, 94, 14, 8, { backgroundColor: SKIN_FEET, borderRadius: 4 * k, borderWidth: stroke, borderColor: STROKE })} />
      <View style={box(61, 94, 14, 8, { backgroundColor: SKIN_FEET, borderRadius: 4 * k, borderWidth: stroke, borderColor: STROKE })} />
      {/* tunic */}
      <View
        style={box(50, 76, 40, 32, {
          backgroundColor: TUNIC,
          borderTopLeftRadius: 8 * k,
          borderTopRightRadius: 8 * k,
          borderBottomLeftRadius: 5 * k,
          borderBottomRightRadius: 5 * k,
          borderWidth: stroke,
          borderColor: TUNIC_STROKE,
        })}
      />
      <View style={box(50, 74, 7, 18, { backgroundColor: BUD, borderRadius: 2 * k })} />
      {/* arms */}
      <View style={box(27, 74, 9, 20, { backgroundColor: HEAD_DARK, borderRadius: 5 * k, borderWidth: stroke, borderColor: STROKE })} />
      <View style={box(73, mood === "happy" || mood === "cheer" ? 66 : 74, 9, 20, { backgroundColor: HEAD_DARK, borderRadius: 5 * k, borderWidth: stroke, borderColor: STROKE })} />
      {/* head: two-tone folded leaf */}
      <View style={box(50, 38, 56, 50, { backgroundColor: HEAD_DARK, borderRadius: 14 * k, borderWidth: stroke, borderColor: STROKE, overflow: "hidden" })}>
        <View style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 25 * k, backgroundColor: HEAD_LIGHT }} />
      </View>
      {/* cheeks */}
      <View style={box(28, 47, 9, 6, { backgroundColor: "#ff8f84", opacity: 0.8, borderRadius: 4 * k })} />
      <View style={box(72, 47, 9, 6, { backgroundColor: "#ff8f84", opacity: 0.8, borderRadius: 4 * k })} />
      {/* brows for sad and worried faces */}
      {(mood === "sad" || mood === "worry") && (
        <>
          <View style={line(36, 25, 12, 3.5, { transform: [{ rotate: "-20deg" }] })} />
          <View style={line(64, 25, 12, 3.5, { transform: [{ rotate: "20deg" }] })} />
        </>
      )}
      {/* round glasses with pupils */}
      {[36, 64].map((x) => (
        <View key={x}>
          <View style={box(x, eyeY, 21, 21, { backgroundColor: mood === "cheer" ? "transparent" : "#ffffff", borderRadius: 11 * k, borderWidth: 2.5 * k, borderColor: GLASSES })} />
          {mood === "cheer" ? (
            <View style={box(x, eyeY + 1, 10, 6, { borderTopWidth: 3 * k, borderLeftWidth: 3 * k, borderRightWidth: 3 * k, borderColor: EYE, borderTopLeftRadius: 6 * k, borderTopRightRadius: 6 * k })} />
          ) : (
            <View style={box(x + (mood === "time" ? 3 : 0), eyeY + (mood === "sad" ? 2 : 0), mood === "worry" ? 5 : 8, mood === "worry" ? 5 : 8, { backgroundColor: EYE, borderRadius: 4 * k })} />
          )}
        </View>
      ))}
      <View style={box(50, eyeY, 8, 2.5, { backgroundColor: GLASSES })} />
      {/* mouth */}
      {mood === "happy" && (
        <View style={box(50, 52, 14, 7, { borderBottomWidth: 3 * k, borderLeftWidth: 3 * k, borderRightWidth: 3 * k, borderColor: EYE, borderBottomLeftRadius: 8 * k, borderBottomRightRadius: 8 * k })} />
      )}
      {mood === "cheer" && (
        <View style={box(50, 53, 17, 10, { backgroundColor: "#7a2a1d", borderBottomLeftRadius: 10 * k, borderBottomRightRadius: 10 * k })} />
      )}
      {mood === "sad" && (
        <View style={box(50, 54, 13, 6, { borderTopWidth: 3 * k, borderLeftWidth: 3 * k, borderRightWidth: 3 * k, borderColor: EYE, borderTopLeftRadius: 7 * k, borderTopRightRadius: 7 * k })} />
      )}
      {mood === "worry" && <View style={box(50, 53, 8, 9, { backgroundColor: "#7a2a1d", borderRadius: 5 * k })} />}
      {mood === "time" && <View style={line(50, 53, 13, 3)} />}
      {/* sweat drop */}
      {(mood === "worry" || mood === "time") && (
        <View style={box(84, 34, 8, 11, { backgroundColor: "#7cc4ff", borderRadius: 5 * k })} />
      )}
    </Animated.View>
  );
}
