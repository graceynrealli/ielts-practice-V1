import { StyleSheet } from "react-native";
import { game } from "../theme";

export const headerOptions = (title: string, back: string) => ({
  headerShown: true,
  title,
  headerBackTitle: back,
  headerStyle: { backgroundColor: game.bg },
  headerShadowVisible: false,
  headerTintColor: game.mintInk,
});

export const course = StyleSheet.create({
  safe: { flex: 1, backgroundColor: game.bg },
  content: { padding: 16, gap: 12 },
  title: { fontSize: 22, fontWeight: "900", color: game.ink },
  heading: { fontSize: 18, fontWeight: "900", color: game.ink },
  sub: { fontSize: 15, fontWeight: "600", color: game.muted },
  row: { flexDirection: "row", gap: 12, alignItems: "center" },
  pair: { flexDirection: "row", gap: 12 },
  fill: { flex: 1 },
  badge: { width: 52, height: 52, borderRadius: 16, backgroundColor: game.skySoft, alignItems: "center", justifyContent: "center" },
  badgeText: { fontSize: 18, fontWeight: "900", color: game.ink },
  locked: { opacity: 0.55 },
  center: { alignItems: "center", minHeight: 280, justifyContent: "center" },
  word: { fontSize: 32, fontWeight: "900", color: game.ink, textAlign: "center" },
  text: { fontSize: 17, fontWeight: "600", color: game.ink, textAlign: "center" },
  examples: { alignSelf: "stretch", backgroundColor: game.sunSoft, borderRadius: 16, padding: 12, gap: 10 },
  input: { minHeight: 56, borderWidth: 2, borderColor: game.line, borderRadius: 18, paddingHorizontal: 14, fontSize: 19, color: game.ink, backgroundColor: game.card },
});
