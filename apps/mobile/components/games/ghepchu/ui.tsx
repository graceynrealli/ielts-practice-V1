import { StyleSheet } from "react-native";
import * as Speech from "expo-speech";

import { Text } from "../../text";
import { game } from "../../theme";
import { MockButton } from "../word-search-ui";

export const speak = (word: string): void => Speech.speak(word, { language: "en-US", rate: 0.85 });

export const stars = (count: number): string => "★".repeat(count);

/** Three stars, the unearned ones greyed. */
export function Stars({ count, size = 18 }: { count: number; size?: number }) {
  return (
    <Text style={[styles.stars, { fontSize: size }]}>
      {stars(count)}
      <Text style={[styles.off, { fontSize: size }]}>{stars(3 - count)}</Text>
    </Text>
  );
}

export function Button({ label, onPress, tone = "plain", disabled = false, note, selected }: { label: string; onPress: () => void; tone?: "mint" | "sun" | "plain"; disabled?: boolean; note?: string; selected?: boolean }) {
  const look = tone === "mint" ? [styles.mint, game.mintDark] as const : tone === "sun" ? [styles.sun, game.sunDark] as const : [undefined, game.line] as const;
  return (
    <MockButton accessibilityLabel={label} accessibilityState={{ disabled, ...(selected === undefined ? {} : { selected }) }} disabled={disabled} onPress={onPress} edge={look[1]} style={[styles.full, look[0], disabled && styles.disabled]}>
      <Text style={[styles.label, tone === "mint" && styles.onMint]}>{label}</Text>
      {note && <Text style={[styles.note, tone === "mint" && styles.onMint]}>{note}</Text>}
    </MockButton>
  );
}

const styles = StyleSheet.create({
  stars: { color: game.sunDark, letterSpacing: 2 },
  off: { color: game.lineDark },
  full: { alignSelf: "stretch", minHeight: 52 },
  mint: { backgroundColor: game.mint, borderColor: game.mint },
  sun: { backgroundColor: game.sun, borderColor: game.sun },
  disabled: { opacity: 0.55 },
  label: { fontSize: 16, fontWeight: "900", color: game.ink, textAlign: "center" },
  note: { fontSize: 12, fontWeight: "700", color: game.ink, textAlign: "center" },
  onMint: { color: game.onMint },
});
