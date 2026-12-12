import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { MIN_TOUCH, colors } from "./theme";

export function LoadingView({ label = "Đang tải..." }: { label?: string }) {
  return (
    <View style={styles.box} accessibilityRole="progressbar" accessibilityLabel={label}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.text}>{label}</Text>
    </View>
  );
}

export function MessageView({ title, body }: { title: string; body?: string }) {
  return (
    <View style={styles.box}>
      <Text style={styles.title}>{title}</Text>
      {body ? <Text style={styles.text}>{body}</Text> : null}
    </View>
  );
}

export function ErrorView({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={styles.box} accessibilityRole="alert">
      <Text style={styles.title}>{message}</Text>
      <Pressable style={styles.button} accessibilityRole="button" accessibilityLabel="Thử lại" onPress={onRetry}>
        <Text style={styles.buttonText}>Thử lại</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { padding: 24, gap: 12, alignItems: "center" },
  title: { fontSize: 20, fontWeight: "700", color: colors.text, textAlign: "center" },
  text: { fontSize: 18, color: colors.muted, textAlign: "center" },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    minHeight: MIN_TOUCH,
    minWidth: MIN_TOUCH,
    paddingHorizontal: 24,
    paddingVertical: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonText: { color: colors.primaryText, fontSize: 18, fontWeight: "600" },
});
