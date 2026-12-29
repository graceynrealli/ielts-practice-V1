import { useEffect, useRef, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from "react-native";
import { Text } from "../text";
import { game } from "../theme";
import { Mascot, type Mood } from "./mascot";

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
  /** Mầm's face next to the verdict (decorative; the verdict is already spoken). Omit for no mascot. */
  mood?: Mood;
  children: ReactNode;
}

/** Slides up from the bottom after "Kiểm tra" (or the timeout). */
export function FeedbackSheet({ tone, title, accessibilityLabel, reduceMotion, mood, children }: SheetProps) {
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
      <View style={styles.head}>
        {mood ? <Mascot mood={mood} size={64} decorative still /> : null}
        <View style={styles.headText} accessible accessibilityLiveRegion="polite" accessibilityLabel={accessibilityLabel}>
          <Text style={[styles.title, { color: t.ink }]}>{title}</Text>
        </View>
      </View>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: { padding: 16, paddingBottom: 18, gap: 10, borderTopWidth: 3, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  head: { flexDirection: "row", alignItems: "center", gap: 14 },
  headText: { flex: 1 },
  title: { fontSize: 24, fontWeight: "900" },
});
