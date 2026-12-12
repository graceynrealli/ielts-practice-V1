import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { game } from "../theme";

/** White card with a thick bottom edge, the base of every panel. */
export function GameCard({ children, style, tone }: { children: ReactNode; style?: StyleProp<ViewStyle>; tone?: "sun" | "mint" | "red" }) {
  return <View style={[styles.card, tone && TONES[tone], style]}>{children}</View>;
}

const TONES = StyleSheet.create({
  sun: { backgroundColor: game.sunSoft, borderColor: game.sun },
  mint: { backgroundColor: game.mintSoft, borderColor: game.mint },
  red: { backgroundColor: game.redSoft, borderColor: game.red },
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: game.card,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: game.line,
    borderRadius: 18,
    padding: 14,
    gap: 8,
  },
});
