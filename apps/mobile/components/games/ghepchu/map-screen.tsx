import { ScrollView, StyleSheet, View } from "react-native";
import { GHEPCHU_RULES, VOCAB_TOPIC_LABELS, type GhepChuProgress } from "@ielts/shared";

import { Mascot } from "../../practice/mascot";
import { Text } from "../../text";
import { game } from "../../theme";
import { MockButton } from "../word-search-ui";
import { Button, Stars } from "./ui";

const TOPIC_ICONS: Record<string, string> = {
  family: "👪", food: "🍎", home: "🏠", animals: "🐱", colors: "🎨", body: "✋", nature: "🌳", school: "🎒",
  daily: "⏰", feelings: "😊", travel: "✈️", clothes: "👕", jobs: "🧑‍⚕️", time: "📅", actions: "🏃",
};
const DISCS = [[game.sun, game.sunDark], [game.sky, game.skyDark], [game.mint, game.mintDark]] as const;
/** Sideways step of the path between two topics. */
const SWAY = 80;

export type Size = (typeof GHEPCHU_RULES.sizes)[number];

interface Props {
  progress: GhepChuProgress;
  size: Size;
  notice: string | null;
  onSize: (size: Size) => void;
  onStart: (topic?: string) => void;
  onGift: () => void;
  onHints: () => void;
  onClose: () => void;
  /** Left out while the online duel is switched off. */
  onDuel?: () => void;
}

export function MapScreen({ progress, size, notice, onSize, onStart, onGift, onHints, onClose, onDuel }: Props) {
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.hud}>
        <MockButton accessibilityLabel={`Kho gợi ý: ${progress.hints}`} onPress={onHints}>
          <Text style={styles.strong}>{`💡 ${progress.hints} ＋`}</Text>
        </MockButton>
        <MockButton accessibilityLabel="Đóng" onPress={onClose}>
          <Text style={styles.strong}>✕</Text>
        </MockButton>
      </View>
      <View style={styles.hero}>
        <Mascot mood="happy" size={84} decorative still />
        <Text style={styles.title} accessibilityRole="header">Ghép chữ</Text>
        <Text style={styles.sub}>Đọc nghĩa, ghép từ, trồng cả khu vườn.</Text>
      </View>
      {notice && <Text style={styles.notice} accessibilityRole="alert">{notice}</Text>}
      {progress.giftAvailable && (
        <MockButton accessibilityLabel="Nhận quà hôm nay" onPress={onGift} edge={game.sunDark} style={styles.gift}>
          <Text style={styles.giftText}>{`🎁 Quà hôm nay: +${GHEPCHU_RULES.giftBonus} 💡`}</Text>
        </MockButton>
      )}
      <View style={styles.sizes}>
        {GHEPCHU_RULES.sizes.map((value) => (
          <View key={value} style={styles.flex}>
            <Button label={`${value} từ`} tone={size === value ? "sun" : "plain"} selected={size === value} onPress={() => onSize(value)} />
          </View>
        ))}
      </View>
      <Button label="Trộn tất cả" tone="mint" onPress={() => onStart()} />
      {onDuel && <Button label="Đấu với bạn" note="2 người, cùng từ, cùng lúc" onPress={onDuel} />}
      <View style={styles.path}>
        {progress.topics.map((topic, i) => {
          const name = VOCAB_TOPIC_LABELS[topic.key] ?? topic.key;
          const [bg, edge] = DISCS[i % DISCS.length]!;
          const locked = topic.total < GHEPCHU_RULES.minWords;
          return (
            <MockButton
              key={topic.key}
              accessibilityLabel={`${name}, ${topic.stars} sao, đã học ${topic.learned} trên ${topic.total} từ`}
              disabled={locked}
              depth={0}
              onPress={() => onStart(topic.key)}
              style={[styles.node, { transform: [{ translateX: Math.round(Math.sin(i * 1.1) * SWAY) }] }, locked && styles.locked]}
            >
              <View style={[styles.disc, { backgroundColor: bg, boxShadow: `0px 7px 0px ${edge}` }]}>
                <Text style={styles.icon}>{TOPIC_ICONS[topic.key] ?? "🌱"}</Text>
              </View>
              <Text style={styles.name}>{name}</Text>
              <Stars count={topic.stars} />
              <Text style={styles.count}>{`${topic.learned}/${topic.total} từ`}</Text>
            </MockButton>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12 },
  flex: { flex: 1 },
  hud: { flexDirection: "row", justifyContent: "space-between" },
  strong: { fontSize: 16, fontWeight: "900", color: game.ink },
  hero: { alignItems: "center", gap: 4 },
  title: { fontSize: 36, fontWeight: "900", color: game.mintInk },
  sub: { fontSize: 15, fontWeight: "700", color: game.muted, textAlign: "center" },
  notice: { padding: 12, borderRadius: 14, backgroundColor: game.sunSoft, fontSize: 15, fontWeight: "800", color: game.ink, textAlign: "center" },
  gift: { minHeight: 56, backgroundColor: game.sun, borderColor: game.sun },
  giftText: { fontSize: 17, fontWeight: "900", color: game.onSun },
  sizes: { flexDirection: "row", gap: 8 },
  path: { alignItems: "center", gap: 8, paddingTop: 8 },
  node: { width: 170, backgroundColor: "transparent", borderWidth: 0, gap: 4 },
  locked: { opacity: 0.5 },
  disc: { width: 80, height: 74, borderRadius: 40, borderWidth: 4, borderColor: "#fff", alignItems: "center", justifyContent: "center" },
  icon: { fontSize: 32 },
  name: { marginTop: 8, fontSize: 15, fontWeight: "900", color: game.ink },
  count: { fontSize: 13, fontWeight: "700", color: game.muted },
});
