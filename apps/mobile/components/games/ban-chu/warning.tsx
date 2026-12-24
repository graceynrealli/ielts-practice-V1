import { BAN_CHU_TEXT } from "@ielts/shared";
import { useEffect } from "react";
import { StyleSheet, Vibration, View } from "react-native";
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from "react-native-reanimated";

import { Mascot } from "../../practice/mascot";
import { Text } from "../../text";
import { game } from "../../theme";

/** The line to hold: it blinks while the next row would cost a heart. */
export function DangerLine({ top, danger }: { top: number; danger: boolean }) {
  const glow = useSharedValue(0);
  useEffect(() => {
    if (danger) glow.value = withRepeat(withTiming(1, { duration: 350 }), -1, true);
    else {
      cancelAnimation(glow);
      glow.value = 0;
    }
  }, [danger, glow]);
  const style = useAnimatedStyle(() => ({ opacity: 0.55 + 0.45 * glow.value, transform: [{ scaleY: 1 + 1.5 * glow.value }] }));
  return <Animated.View style={[styles.line, { top }, style]} />;
}

/** A soft red edge, a buzz and the mascot cheering the player on; the ván keeps running underneath. */
export function HeartLost({ left, still }: { left: number; still: boolean }) {
  const edge = useSharedValue(1);
  const words = useSharedValue(0);
  useEffect(() => {
    Vibration.vibrate();
    // With less motion the card just shows: a timed fade would be skipped to its invisible end (AC40).
    if (still) {
      edge.value = 0;
      words.value = 1;
      return;
    }
    edge.value = withTiming(0, { duration: 600 });
    words.value = withSequence(withTiming(1, { duration: 150 }), withDelay(1_200, withTiming(0, { duration: 250 })));
  }, [edge, words, still]);
  const { title, cheer } = BAN_CHU_TEXT.heartLost(left);
  const edgeStyle = useAnimatedStyle(() => ({ opacity: edge.value }));
  const wordStyle = useAnimatedStyle(() => ({ opacity: words.value, transform: [{ scale: 0.8 + 0.2 * words.value }] }));
  return (
    <View pointerEvents="none" style={styles.cover}>
      <Animated.View style={[styles.cover, styles.edge, edgeStyle]} />
      <Animated.View accessibilityLiveRegion="assertive" style={[styles.card, wordStyle]}>
        <Mascot mood="sad" size={76} decorative />
        <Text allowFontScaling={false} style={styles.title}>{title}</Text>
        <Text allowFontScaling={false} style={styles.cheer}>{cheer}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { position: "absolute", left: 12, right: 12, borderTopWidth: 3, borderStyle: "dashed", borderColor: game.red },
  cover: { position: "absolute", left: 0, top: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  edge: { borderWidth: 10, borderColor: game.red },
  card: { alignItems: "center", gap: 6, maxWidth: 300, marginHorizontal: 24, backgroundColor: game.card, borderRadius: 28, borderWidth: 3, borderBottomWidth: 8, borderColor: game.red, paddingHorizontal: 24, paddingVertical: 16 },
  title: { textAlign: "center", fontSize: 21, fontWeight: "900", color: game.redInk },
  cheer: { textAlign: "center", fontSize: 15, fontWeight: "800", color: game.ink },
});
