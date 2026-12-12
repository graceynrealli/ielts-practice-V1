import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import { MIN_TOUCH, colors } from "../theme";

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
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/** A tappable word. The selected state is shown with a check mark and a thick border, not colour alone. */
export function Chip({ label, onPress, selected = false, disabled = false, accessibilityLabel, style }: ChipProps) {
  return (
    <Pressable
      style={[styles.chip, selected && styles.chipSelected, disabled && styles.chipDisabled, style]}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
    >
      <Text style={styles.chipText}>{selected ? `✓ ${label}` : label}</Text>
    </Pressable>
  );
}

export const shared = StyleSheet.create({
  prompt: { fontSize: 20, fontWeight: "600", color: colors.text, marginBottom: 12 },
  muted: { fontSize: 16, color: colors.muted, marginBottom: 8 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  label: { fontSize: 16, color: colors.text, marginBottom: 4 },
  input: {
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 8,
    minHeight: MIN_TOUCH,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 18,
    color: colors.text,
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
    minHeight: MIN_TOUCH,
    minWidth: MIN_TOUCH,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.soft,
    alignItems: "center",
    justifyContent: "center",
  },
  chipSelected: { borderColor: colors.primary, backgroundColor: colors.tipBg },
  chipDisabled: { opacity: 0.5 },
  chipText: { fontSize: 18, color: colors.text },
});
