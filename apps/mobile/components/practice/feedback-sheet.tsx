import { useEffect, useRef, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from "react-native";
import { Text } from "../text";
import { game } from "../theme";

export type SheetTone = "right" | "wrong" | "out" | "neutral";

const TONES: Record<SheetTone, { bg: string; edge: string; ink: string }> = {
  right: { bg: game.mintSoft, edge: game.mint, ink: game.mintInk },
  wrong: { bg: game.redSoft, edge: game.red, ink: game.redInk },
  out: { bg: game.sunSoft, edge: game.sun, ink: game.sunInk },
  neutral: { bg: game.skySoft, edge: game.sky, ink: game.skyDark },
};

interface SheetProps {
  tone: SheetTone;
  title: string;
  /** Spoken as one phrase when it appears. */
  accessibilityLabel: string;
  reduceMotion: boolean;
  children: ReactNode;
}

/** Slides up from the bottom after "Kiểm tra" (or the timeout). */
export function FeedbackSheet({ tone, title, accessibilityLabel, reduceMotion, children }: SheetProps) {
  const rise = useRef(new Animated.Value(reduceMotion ? 0 : 1)).current;
  useEffect(() => {
    if (reduceMotion) {
      rise.setValue(0);
      return;
    }
    rise.setValue(1);
    const anim = Animated.timing(rise, { toValue: 0, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    anim.start();
    return () => anim.stop();
  }, [reduceMotion, rise]);
  // iOS ignores accessibilityLiveRegion, so announce the verdict once when the sheet appears.
  const spoken = useRef(accessibilityLabel);
  spoken.current = accessibilityLabel;
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(spoken.current);
  }, []);
  const t = TONES[tone];
  const translateY = rise.interpolate({ inputRange: [0, 1], outputRange: [0, 320] });
  return (
    <Animated.View style={[styles.sheet, { backgroundColor: t.bg, borderTopColor: t.edge, transform: [{ translateY }] }]}>
      <View accessible accessibilityLiveRegion="polite" accessibilityLabel={accessibilityLabel}>
        <Text style={[styles.title, { color: t.ink }]}>{title}</Text>
      </View>
      {children}
    </Animated.View>
  );
}

/** "+10 XP" rises and fades. Cosmetic only: nothing is stored. */
export function XpFloat({ reduceMotion }: { reduceMotion: boolean }) {
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduceMotion) return;
    const anim = Animated.timing(progress, { toValue: 1, duration: 1000, easing: Easing.out(Easing.quad), useNativeDriver: true });
    anim.start();
    return () => anim.stop();
  }, [reduceMotion, progress]);
  if (reduceMotion) return null;
  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [10, -70] });
  const opacity = progress.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] });
  const scale = progress.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.2] });
  return (
    <Animated.View pointerEvents="none" style={[styles.xp, { opacity, transform: [{ translateY }, { scale }] }]}>
      <Text style={styles.xpText} importantForAccessibility="no">+10 XP</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: { padding: 16, paddingBottom: 18, gap: 10, borderTopWidth: 3 },
  title: { fontSize: 22, fontWeight: "900" },
  xp: { position: "absolute", left: 0, right: 0, top: "34%", alignItems: "center" },
  xpText: { fontSize: 28, fontWeight: "900", color: game.sunInk },
});
