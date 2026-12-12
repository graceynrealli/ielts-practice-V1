import { StyleSheet, Text, View } from "react-native";

export default function MeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Của tôi</Text>
      <Text style={styles.body}>Nội dung sẽ có ở bước sau.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, gap: 12, backgroundColor: "#fff" },
  title: { fontSize: 24, fontWeight: "700" },
  body: { fontSize: 18 },
});
