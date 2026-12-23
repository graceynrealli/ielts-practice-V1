import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Text } from "./text";
import { GameButton } from "./practice/game-button";
import { Mascot } from "./practice/mascot";
import { game } from "./theme";

export function LoadingView({ label = "Đang tải..." }: { label?: string }) {
  return (
    <View style={styles.box} accessibilityRole="progressbar" accessibilityLabel={label}>
      <ActivityIndicator size="large" color={game.mintDark} />
      <Text style={styles.text}>{label}</Text>
    </View>
  );
}

export function MessageView({ title, body }: { title: string; body?: string }) {
  return (
    <View style={styles.box}>
      <Mascot mood="happy" size={72} decorative />
      <Text style={styles.title}>{title}</Text>
      {body ? <Text style={styles.text}>{body}</Text> : null}
    </View>
  );
}

export function ErrorView({ message, onRetry, retryLabel = "Thử lại" }: { message: string; onRetry: () => void; retryLabel?: string }) {
  return (
    <View style={styles.box} accessibilityRole="alert">
      <Mascot mood="worry" size={72} decorative />
      <Text style={styles.title}>{message}</Text>
      <View style={styles.retry}>
        <GameButton label={retryLabel} onPress={onRetry} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { padding: 24, gap: 12, alignItems: "center" },
  title: { fontSize: 20, fontWeight: "900", color: game.ink, textAlign: "center" },
  text: { fontSize: 17, fontWeight: "600", color: game.muted, textAlign: "center" },
  retry: { alignSelf: "stretch" },
});
