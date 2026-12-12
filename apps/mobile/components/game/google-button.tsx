import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "../text";
import { EDGE, GAME_TOUCH, game } from "../theme";

/** White 3D button with a four-colour "G" disc, as on the design board. */
export function GoogleButton({ label, onPress, disabled = false, hint }: { label: string; onPress: () => void; disabled?: boolean; hint?: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        disabled && styles.disabled,
        pressed && !disabled && { borderBottomWidth: 1, marginTop: EDGE - 1 },
      ]}
    >
      <View style={[styles.disc, disabled && styles.discDisabled]}>
        <View style={[styles.quarter, { backgroundColor: "#ea4335", top: 0, left: 0 }]} />
        <View style={[styles.quarter, { backgroundColor: "#4285f4", top: 0, right: 0 }]} />
        <View style={[styles.quarter, { backgroundColor: "#fbbc05", bottom: 0, left: 0 }]} />
        <View style={[styles.quarter, { backgroundColor: "#34a853", bottom: 0, right: 0 }]} />
      </View>
      <Text style={styles.text}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: GAME_TOUCH,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 18,
    borderWidth: 2,
    borderBottomWidth: EDGE,
    borderColor: game.line,
    backgroundColor: game.card,
  },
  disabled: { backgroundColor: game.line, borderColor: game.lineDark },
  disc: { width: 22, height: 22, borderRadius: 11, overflow: "hidden" },
  discDisabled: { opacity: 0.4 },
  quarter: { position: "absolute", width: 11, height: 11 },
  text: { fontSize: 17, fontWeight: "900", color: game.ink },
});
