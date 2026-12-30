import { DATA_SOURCES, TATOEBA_CREDITS } from "@ielts/shared";
import { Stack } from "expo-router";
import { Linking, ScrollView, StyleSheet } from "react-native";
import { GameCard } from "../components/game/card";
import { GameButton } from "../components/practice/game-button";
import { Text } from "../components/text";
import { game } from "../components/theme";

export default function DataSourcesScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ headerShown: true, title: "Nguồn dữ liệu" }} />
      <Text style={styles.body}>Khoá từ vựng dùng các nguồn mở dưới đây. Nghĩa tiếng Việt, ghi chú và các câu ví dụ còn lại do AI soạn và được người quản trị duyệt trước khi đăng.</Text>
      {DATA_SOURCES.map((source) => (
        <GameCard key={source.name} style={styles.card}>
          <Text style={styles.name} accessibilityRole="header">{source.name}</Text>
          <Text style={styles.body}>{source.use}</Text>
          <Text style={styles.muted}>Giấy phép: {source.license}.</Text>
          {source.notice ? <Text style={styles.muted} selectable>{source.notice}</Text> : null}
          {source.licenseUrl ? <GameButton label="Xem giấy phép" tone="plain" small onPress={() => { void Linking.openURL(source.licenseUrl!); }} /> : null}
          <GameButton label="Mở trang nguồn" tone="plain" small onPress={() => { void Linking.openURL(source.url); }} />
        </GameCard>
      ))}
      {TATOEBA_CREDITS.length ? (
        <GameCard style={styles.card}>
          <Text style={styles.name} accessibilityRole="header">Người viết câu trên Tatoeba</Text>
          <Text style={styles.muted}>Số sau mỗi tên là mã câu trên tatoeba.org.</Text>
          {TATOEBA_CREDITS.map(({ author, ids }) => (
            <Text key={author} style={styles.body} selectable>{author}: {ids.map((id) => `#${id}`).join(" ")}</Text>
          ))}
        </GameCard>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: game.bg },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  card: { padding: 14, gap: 8 },
  name: { fontSize: 20, fontWeight: "800", color: game.ink },
  body: { fontSize: 16, fontWeight: "600", color: game.ink },
  muted: { fontSize: 15, fontWeight: "600", color: game.muted },
});
