import { continueItems } from "@ielts/shared";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "../../lib/api";
import { loadHomeContent } from "../../lib/home-data";
import { useSession } from "../../lib/session";
import { useAsync } from "../../lib/use-async";
import { useCourseProgress } from "../../lib/use-course-progress";
import { useProgressBlock } from "../../lib/use-progress";
import { HeaderBrand, HeaderStreak, HeaderXp } from "../app-header";
import { Mascot } from "../practice/mascot";
import { ErrorView, LoadingView } from "../state-view";
import { Text } from "../text";
import { MIN_TAP, game } from "../theme";
import { HomeContinueCard } from "./continue-card";

const TILES = [
  { href: "/phat-am", name: "Phát âm", text: "Nghe mẫu từng âm", color: game.skySoft },
  { href: "/games", name: "Game", text: "Chơi để nhớ từ", color: game.sunSoft },
] as const;

/** A learner who is signed in is never greeted as new, also while the name is unknown. */
const greeting = (ready: boolean, user: { name: string } | null): string => {
  if (!ready) return "Chào bạn";
  if (user === null) return "Chào bạn mới";
  return user.name ? `Chào, ${user.name}` : "Chào bạn";
};

/** Trang chủ (FEAT-036): greeting, mascot, where to go on, and more practice. */
export function HomeScreen() {
  const router = useRouter();
  const { ready, user } = useSession();
  const load = useCallback(() => loadHomeContent(api), []);
  const content = useAsync(load);
  const progress = useProgressBlock();
  const vocab = useCourseProgress();
  // A failed vocabulary read only leaves the vocabulary item out.
  const course = vocab.failed ? [] : vocab.progress;
  const retry = () => { content.retry(); progress.retry(); vocab.reload(); };
  // The tab stays mounted: a part that failed is read again when the learner comes back to it.
  const partial = useRef(false);
  partial.current = content.state.status === "ready" && content.state.data.partial;
  const reloadContent = content.retry;
  useFocusEffect(useCallback(() => { if (partial.current) reloadContent(); }, [reloadContent]));

  const card = () => {
    if (content.state.status === "error" || progress.state.status === "error") {
      return <ErrorView message="Không tải được tiến độ." onRetry={retry} />;
    }
    if (content.state.status !== "ready" || progress.state.status !== "ready" || course === null) {
      return <LoadingView label="Đang tải tiến độ..." />;
    }
    return <HomeContinueCard items={continueItems({ ...content.state.data, progress: progress.state.data, course })} />;
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.top}>
          <HeaderBrand />
          <HeaderStreak />
        </View>
        <Text style={styles.hello} accessibilityRole="header">{greeting(ready, user)}</Text>
        <View style={styles.hero}>
          <View style={styles.ground} />
          <View style={styles.xp}><HeaderXp /></View>
          <Mascot mood="happy" size={168} decorative />
        </View>
        {card()}
        {ready && user === null ? (
          <Pressable accessibilityRole="button" style={styles.signIn} onPress={() => router.push("/me")}>
            <Text style={styles.signInText}>Đăng nhập để lưu tiến độ</Text>
          </Pressable>
        ) : null}
        <Text style={styles.section} accessibilityRole="header">Luyện thêm</Text>
        <View style={styles.tiles}>
          {TILES.map((tile) => (
            <Pressable
              key={tile.href}
              accessibilityRole="button"
              accessibilityLabel={tile.name}
              accessibilityHint={tile.text}
              style={[styles.tile, { backgroundColor: tile.color }]}
              onPress={() => router.push(tile.href)}
            >
              <Text style={styles.tileName}>{tile.name}</Text>
              <Text style={styles.tileText}>{tile.text}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: game.bg },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  // HeaderBrand brings its own left spacing; the streak chip has none on the right.
  top: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", marginHorizontal: -16, paddingRight: 16 },
  hello: { fontSize: 24, fontWeight: "900", color: game.ink },
  hero: { minHeight: 200, alignItems: "center", justifyContent: "flex-end", overflow: "hidden", borderRadius: 24, borderWidth: 2, borderColor: "#c4def8", backgroundColor: game.skySoft },
  ground: { position: "absolute", left: -40, right: -40, bottom: -60, height: 110, borderRadius: 999, backgroundColor: game.mintSoft },
  xp: { position: "absolute", left: 12, top: 12 },
  signIn: { minHeight: MIN_TAP, alignItems: "center", justifyContent: "center" },
  signInText: { fontSize: 16, fontWeight: "900", color: "#1c5f9e" },
  section: { fontSize: 19, fontWeight: "900", color: game.ink },
  tiles: { flexDirection: "row", gap: 12 },
  tile: { flex: 1, gap: 4, padding: 14, borderRadius: 22 },
  tileName: { fontSize: 17, fontWeight: "900", color: game.ink },
  tileText: { fontSize: 14, fontWeight: "600", color: game.muted },
});
