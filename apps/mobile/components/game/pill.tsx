import { StyleSheet, View } from "react-native";
import { Text } from "../text";
import { game } from "../theme";

export type PillTone = "ok" | "no" | "warn" | "info";

const TONES: Record<PillTone, { bg: string; fg: string }> = {
  ok: { bg: game.mintSoft, fg: game.mintInk },
  no: { bg: game.redSoft, fg: game.redInk },
  warn: { bg: game.sunSoft, fg: game.sunInk },
  info: { bg: game.skySoft, fg: game.skyDark },
};

/** Small rounded status label. Always carries words (and usually a mark), never colour alone. */
export function Pill({ label, tone }: { label: string; tone: PillTone }) {
  const t = TONES[tone];
  return (
    <View style={[styles.pill, { backgroundColor: t.bg }]}>
      <Text style={[styles.text, { color: t.fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 3 },
  text: { fontSize: 14, fontWeight: "900" },
});
