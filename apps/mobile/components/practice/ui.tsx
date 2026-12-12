import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { Text } from "../text";
import { EDGE, GAME_TOUCH, MIN_TOUCH, colors, game } from "../theme";

interface ButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
  hint?: string;
}

/** Large full-width button, at least 44 points high; grows with the system font size. */
export function Button({ label, onPress, disabled = false, secondary = false, hint }: ButtonProps) {
  return (
    <Pressable
      style={[styles.button, secondary && styles.secondary, disabled && styles.disabled]}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
    >
      <Text style={[styles.buttonText, secondary && styles.secondaryText]}>{label}</Text>
    </Pressable>
  );
}

interface ChipProps {
  label: string;
  onPress: () => void;
  selected?: boolean;
  disabled?: boolean;
  /** After checking: this word is the right one / the learner's wrong pick. Shown with a mark, not colour alone. */
  status?: "right" | "wrong";
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/** A tappable word with a 3D bottom edge. The state is shown with a mark and a thick border, not colour alone. */
export function Chip({ label, onPress, selected = false, disabled = false, status, accessibilityLabel, style }: ChipProps) {
  const mark = status === "right" ? "✓ " : status === "wrong" ? "✗ " : selected ? "✓ " : "";
  return (
    <Pressable
      style={({ pressed }) => [
        styles.chip,
        selected && styles.chipSelected,
        status === "right" && styles.chipRight,
        status === "wrong" && styles.chipWrong,
        disabled && !status && styles.chipDisabled,
        pressed && !disabled && styles.chipPressed,
        style,
      ]}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
    >
      <Text style={styles.chipText}>{`${mark}${label}`}</Text>
    </Pressable>
  );
}

export const shared = StyleSheet.create({
  prompt: { fontSize: 20, fontWeight: "800", color: game.ink, marginBottom: 12 },
  muted: { fontSize: 16, fontWeight: "600", color: game.muted, marginBottom: 8 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 12 },
  label: { fontSize: 16, fontWeight: "800", color: game.ink, marginBottom: 4 },
  input: {
    borderWidth: 2,
    borderBottomWidth: EDGE,
    borderColor: game.line,
    borderRadius: 16,
    minHeight: GAME_TOUCH,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 19,
    fontWeight: "700",
    color: game.ink,
    backgroundColor: game.card,
    marginBottom: 12,
  },
  multiline: { minHeight: 96, textAlignVertical: "top" },
});

const styles = StyleSheet.create({
  button: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    minHeight: MIN_TOUCH,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  secondary: { backgroundColor: colors.bg, borderWidth: 2, borderColor: colors.primary },
  disabled: { opacity: 0.45 },
  buttonText: { color: colors.primaryText, fontSize: 18, fontWeight: "600", textAlign: "center" },
  secondaryText: { color: colors.primary },
  chip: {
    minHeight: 48,
    minWidth: MIN_TOUCH,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 2,
    borderBottomWidth: EDGE,
    borderColor: game.line,
    backgroundColor: game.card,
    alignItems: "center",
    justifyContent: "center",
  },
  chipSelected: { borderColor: game.sky, backgroundColor: game.skySoft },
  chipRight: { borderColor: game.mint, backgroundColor: game.mintSoft },
  chipWrong: { borderColor: game.red, backgroundColor: game.redSoft },
  chipDisabled: { opacity: 0.45 },
  chipPressed: { borderBottomWidth: 2, marginTop: EDGE - 2 },
  chipText: { fontSize: 18, fontWeight: "800", color: game.ink },
});
