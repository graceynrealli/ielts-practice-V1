import { useRouter } from "expo-router";
import { Pressable, StyleSheet } from "react-native";

import { Text } from "../text";
import { game, radius } from "../theme";

/** The way into the IPA chart from the roadmap, as on the web. */
export function PronunciationEntry() {
  const router = useRouter();
  return (
    <Pressable style={styles.card} onPress={() => router.push("/phat-am")} accessibilityRole="button" accessibilityLabel="Phát âm, bảng IPA">
      <Text style={styles.title}>🔊 Phát âm</Text>
      <Text style={styles.body}>Bảng IPA: nghe 41 âm và xem cách đặt miệng</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, marginBottom: 12, gap: 4, borderRadius: radius.card, borderWidth: 2, borderBottomWidth: 4, borderColor: game.line, backgroundColor: game.card },
  title: { fontSize: 18, fontWeight: "900", color: game.ink },
  body: { fontSize: 14, color: game.muted },
});
