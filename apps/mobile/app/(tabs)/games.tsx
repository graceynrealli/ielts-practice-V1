import { useRouter } from "expo-router";
import { ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AccountSection } from "../../components/account-section";
import { BanChuEntry } from "../../components/games/ban-chu/entry-card";
import { GameCard } from "../../components/game/card";
import { GameButton } from "../../components/practice/game-button";
import { LoadingView } from "../../components/state-view";
import { Text } from "../../components/text";
import { game } from "../../components/theme";
import { useSession } from "../../lib/session";

export default function GamesScreen() {
  const router = useRouter();
  const { ready, user } = useSession();
  return (
    <SafeAreaView style={styles.safe} edges={["left", "right"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title} accessibilityRole="header">Game từ vựng</Text>
        {!ready ? (
          <LoadingView />
        ) : user ? (
          <>
            <GameCard style={styles.card}>
              <Text style={styles.name}>🃏 Lật thẻ</Text>
              <Text style={styles.body}>Lật từng đôi thẻ, ghép từ tiếng Anh với nghĩa tiếng Việt trong 120 giây.</Text>
              <GameButton label="Chơi Lật thẻ" onPress={() => router.push("/games/memory")} />
            </GameCard>
            <GameCard style={styles.card}>
              <Text style={styles.name}>🌱 Ghép chữ</Text>
              <Text style={styles.body}>Đọc nghĩa, ghép từng chữ cái thành từ tiếng Anh và trồng cả khu vườn.</Text>
              <GameButton label="Chơi Ghép chữ" onPress={() => router.push("/games/ghep-chu")} />
            </GameCard>
            <GameCard style={styles.card}>
              <Text style={styles.name}>🔎 Tìm từ</Text>
              <Text style={styles.body}>Đọc nghĩa tiếng Việt, khoanh từ tiếng Anh trong bảng chữ.</Text>
              <GameButton label="Chơi Tìm từ" onPress={() => router.push("/games/tim-tu")} />
            </GameCard>
            <BanChuEntry />
          </>
        ) : (
          <>
            <Text style={styles.body}>Đăng nhập để chơi và nhận XP.</Text>
            <AccountSection />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: game.bg },
  content: { padding: 16, gap: 12 },
  title: { fontSize: 28, lineHeight: 36, fontWeight: "800", color: game.ink },
  card: { gap: 10, padding: 16, borderRadius: 20, borderBottomWidth: 5 },
  name: { fontSize: 20, fontWeight: "900", color: game.ink },
  body: { fontSize: 16, fontWeight: "700", color: game.muted },
});
