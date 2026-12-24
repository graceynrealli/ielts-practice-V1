import { BAN_CHU, formatClock } from "@ielts/shared";
import { Canvas, Path } from "@shopify/react-native-skia";
import { useEffect, useRef } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";

import { Text } from "../../text";
import { game } from "../../theme";

type Props = { lives: number; leftMs: number; durationSec: number; score: number; combo: number; onPause: () => void; onExit: () => void };

// Drawn, not typed: iOS shows the "♥" character as an emoji and ignores its colour.
const HEART = "M12 21C5 15.5 2 12 2 8.2C2 5.3 4.3 3 7.2 3C9.1 3 10.9 4 12 5.6C13.1 4 14.9 3 16.8 3C19.7 3 22 5.3 22 8.2C22 12 19 15.5 12 21Z";

function Heart({ full }: { full: boolean }) {
  const pop = useSharedValue(1);
  const was = useRef(full);
  useEffect(() => {
    if (was.current && !full) pop.value = withSequence(withTiming(1.8, { duration: 180 }), withTiming(1, { duration: 320 }));
    was.current = full;
  }, [full, pop]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  return (
    <Animated.View style={style}>
      <Canvas style={styles.heart}>
        <Path path={HEART} color={full ? game.red : game.lineDark} />
      </Canvas>
    </Animated.View>
  );
}

/** Pause, clock, score, streak and hearts: the only chrome during a ván. */
export function Hud({ lives, leftMs, durationSec, score, combo, onPause, onExit }: Props) {
  const hurry = leftMs <= BAN_CHU.time.warnSec * 1000;
  return (
    <View style={styles.hud}>
      <View style={styles.row}>
        <Pressable accessibilityRole="button" accessibilityLabel="Thoát" onPress={onExit} style={styles.pause}>
          <Text allowFontScaling={false} style={styles.close}>✕</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Tạm dừng" onPress={onPause} style={styles.pause}>
          <View style={styles.bar} />
          <View style={styles.bar} />
        </Pressable>
        <View style={styles.clock}>
          <View style={[styles.fill, { width: `${Math.min(100, (leftMs / 10) / durationSec)}%`, backgroundColor: hurry ? game.red : game.mint }]} />
          <Text allowFontScaling={false} style={styles.time}>{formatClock(leftMs)}</Text>
        </View>
        <View style={styles.score}>
          <Text allowFontScaling={false} style={styles.scoreText}>{score}</Text>
        </View>
      </View>
      <View style={styles.row}>
        {combo > 1 ? <Text allowFontScaling={false} style={styles.combo}>x{combo}</Text> : null}
        <View accessibilityLabel={`Còn ${lives} tim`} style={styles.hearts}>
          {Array.from({ length: BAN_CHU.lives }, (_, i) => (
            <Heart key={i} full={i < lives} />
          ))}
        </View>
      </View>
    </View>
  );
}

/** "+30" rising from where the bubbles popped. */
export function FloatingPoints({ x, y, gain }: { x: number; y: number; gain: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) });
  }, [p]);
  const style = useAnimatedStyle(() => ({ opacity: 1 - p.value * p.value, transform: [{ translateY: -60 * p.value }, { scale: 1 + 0.2 * p.value }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", left: x - 50, top: y - 16, width: 100, alignItems: "center" }, style]}>
      <Text allowFontScaling={false} style={styles.points}>+{gain}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  hud: { paddingHorizontal: 12, gap: 6 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 24 },
  pause: { width: 44, height: 44, borderRadius: 22, backgroundColor: game.card, borderWidth: 2, borderBottomWidth: 4, borderColor: game.line, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5 },
  close: { fontWeight: "900", fontSize: 18, color: game.ink },
  bar: { width: 5, height: 16, borderRadius: 2, backgroundColor: game.ink },
  clock: { flex: 1, height: 30, borderRadius: 15, backgroundColor: game.card, borderWidth: 2, borderColor: game.line, overflow: "hidden", justifyContent: "center" },
  fill: { position: "absolute", left: 0, top: 0, bottom: 0 },
  time: { textAlign: "center", fontWeight: "900", fontSize: 16, color: game.ink },
  score: { minWidth: 72, height: 40, paddingHorizontal: 10, borderRadius: 14, backgroundColor: game.sunSoft, borderWidth: 2, borderBottomWidth: 4, borderColor: game.sunDark, alignItems: "center", justifyContent: "center" },
  scoreText: { fontWeight: "900", fontSize: 18, color: game.ink },
  hearts: { flexDirection: "row", gap: 4, marginLeft: "auto", paddingRight: 6 },
  heart: { width: 24, height: 24 },
  combo: { fontWeight: "900", fontSize: 18, color: game.sunInk },
  points: { fontWeight: "900", fontSize: 24, color: game.ink, textShadowColor: "#ffffff", textShadowRadius: 6 },
});
