import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { checkTypedAnswer } from "../../lib/check-answer";

// Placeholder screen. The grading demo only proves that @ielts/shared works under Metro;
// T009-3 replaces it with the real roadmap.
export default function RoadmapScreen() {
  const [value, setValue] = useState("");
  const [result, setResult] = useState<boolean | null>(null);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Lộ trình</Text>
      <Text style={styles.body}>Nội dung sẽ có ở bước sau.</Text>
      <Text style={styles.label}>Thử chấm câu: this book is mine</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={setValue}
        accessibilityLabel="Ô nhập câu trả lời"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Pressable
        style={styles.button}
        accessibilityRole="button"
        accessibilityLabel="Kiểm tra"
        onPress={() => setResult(checkTypedAnswer(value, ["this book is mine"]))}
      >
        <Text style={styles.buttonText}>Kiểm tra</Text>
      </Pressable>
      {result !== null && <Text style={styles.body}>{result ? "Đúng rồi" : "Chưa đúng"}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, gap: 12, backgroundColor: "#fff" },
  title: { fontSize: 24, fontWeight: "700" },
  body: { fontSize: 18 },
  label: { fontSize: 16 },
  input: { borderWidth: 1, borderColor: "#888", borderRadius: 8, padding: 12, fontSize: 18, minHeight: 48 },
  button: { backgroundColor: "#1d4ed8", borderRadius: 8, minHeight: 48, minWidth: 44, justifyContent: "center", alignItems: "center" },
  buttonText: { color: "#fff", fontSize: 18, fontWeight: "600" },
});
