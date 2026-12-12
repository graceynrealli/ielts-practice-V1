import { Pressable, StyleSheet, Text } from "react-native";
import { EDGE, GAME_TOUCH, game, radius } from "../theme";

export type ButtonTone = "mint" | "sun" | "sky" | "red" | "plain" | "ghost";

interface Props {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: ButtonTone;
  hint?: string;
}

const TONES: Record<ButtonTone, { bg: string; edge: string; text: string }> = {
  // Dark text on the bright fills keeps AA contrast (white on these fills does not).
  mint: { bg: game.mint, edge: game.mintDark, text: "#06241a" },
  sun: { bg: game.sun, edge: game.sunDark, text: "#3a2500" },
  sky: { bg: game.sky, edge: game.skyDark, text: "#06203a" },
  red: { bg: game.red, edge: game.redDark, text: "#2b0705" },
  plain: { bg: game.card, edge: game.line, text: game.skyDark },
  ghost: { bg: "transparent", edge: "transparent", text: game.skyDark },
};

/** Chunky 3D button: a darker bottom edge that shrinks while pressed, so the face sinks. At least 56 dp high. */
export function GameButton({ label, onPress, disabled = false, tone = "mint", hint }: Props) {
  const t = disabled ? { bg: game.line, edge: game.lineDark, text: game.muted } : TONES[tone];
  const flat = tone === "ghost" && !disabled;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => {
        const down = pressed && !disabled && !flat;
        return [
          styles.base,
          { backgroundColor: t.bg, borderBottomColor: t.edge },
          tone === "plain" && !disabled && { borderWidth: 2, borderColor: game.line, borderBottomColor: game.line },
          flat ? styles.flat : { borderBottomWidth: down ? 1 : EDGE, marginTop: down ? EDGE - 1 : 0 },
        ];
      }}
    >
      <Text style={[styles.text, { color: t.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: GAME_TOUCH,
    borderRadius: radius.button,
    paddingHorizontal: 18,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  flat: { borderBottomWidth: 0, minHeight: 48 },
  text: { fontSize: 17, fontWeight: "900", letterSpacing: 0.5, textAlign: "center", textTransform: "uppercase" },
});
