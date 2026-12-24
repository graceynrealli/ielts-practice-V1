import { VOCAB_TOPIC_LABELS } from "@ielts/shared";
import { StyleSheet, View } from "react-native";

import { Text } from "../../../text";
import { game } from "../../../theme";

export const topicName = (topic: string | null): string => (topic ? (VOCAB_TOPIC_LABELS[topic] ?? topic) : "Trộn chủ đề");

/** Every generated nickname starts with "Mầm", so its number tells players apart better than a first letter. */
export const initialOf = (name: string): string => /\d{2}$/.exec(name)?.[0] ?? name.charAt(0).toUpperCase();

export function Avatar({ name, mine, size = 44 }: { name: string; mine: boolean; size?: number }) {
  return (
    <View
      style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: mine ? game.sun : game.sky }]}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      <Text style={[styles.initial, { fontSize: size * 0.4 }]} allowFontScaling={false}>{initialOf(name)}</Text>
    </View>
  );
}

export const duelStyles = StyleSheet.create({
  content: { flexGrow: 1, padding: 16, gap: 14 },
  card: { backgroundColor: game.card, borderRadius: 22, padding: 14, gap: 10, borderBottomWidth: 4, borderColor: game.line },
  heading: { fontSize: 17, fontWeight: "900", color: game.ink },
  title: { fontSize: 34, fontWeight: "900", color: game.mintInk, textAlign: "center" },
  body: { fontSize: 16, fontWeight: "800", color: game.ink },
  note: { fontSize: 14, fontWeight: "700", color: game.muted, textAlign: "center" },
  alert: { padding: 12, borderRadius: 14, backgroundColor: game.sunSoft, fontSize: 16, fontWeight: "800", color: game.ink, textAlign: "center" },
  close: { alignSelf: "flex-end", width: 48, height: 48 },
});

const styles = StyleSheet.create({
  avatar: { alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: "#fff" },
  initial: { fontWeight: "900", color: game.ink },
});
