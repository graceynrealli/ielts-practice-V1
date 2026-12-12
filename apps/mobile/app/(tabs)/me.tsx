import { ScrollView, StyleSheet, Text } from "react-native";
import { AccountSection } from "../../components/account-section";
import { colors } from "../../components/theme";

export default function MeScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title} accessibilityRole="header">Của tôi</Text>
      <AccountSection />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, gap: 12 },
  title: { fontSize: 24, fontWeight: "700", color: colors.text },
});
