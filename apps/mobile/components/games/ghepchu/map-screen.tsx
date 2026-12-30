import { StyleSheet, View } from "react-native";
import { GAME_START_TEXT, GHEPCHU_RULES, VOCAB_TOPIC_LABELS, type GhepChuProgress } from "@ielts/shared";

import { Text } from "../../text";
import { game } from "../../theme";
import { FirstWinPill } from "../start/first-win-pill";
import { DuelButton, Pill, SoloButton, StartShell, TopicPath } from "../start/start-screen";
import { MockButton } from "../word-search-ui";
import { Button, Stars } from "./ui";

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
  const learned = progress.topics.reduce((sum, t) => sum + t.learned, 0);
  const total = progress.topics.reduce((sum, t) => sum + t.total, 0);
  return (
    <StartShell
      title="Ghép chữ"
      tagline="Đọc nghĩa, ghép từ, trồng cả khu vườn."
      onClose={onClose}
      hud={
        <MockButton accessibilityLabel={`Kho gợi ý: ${progress.hints}`} onPress={onHints}>
          <Text style={styles.strong}>{`💡 ${progress.hints} ＋`}</Text>
        </MockButton>
      }
    >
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
      <SoloButton note={`${GAME_START_TEXT.mixed} · ${learned}/${total} từ`} onPress={() => onStart()} />
      {onDuel && <DuelButton onPress={onDuel} />}
      <Pill text={GAME_START_TEXT.reward} />
      <FirstWinPill />
      <TopicPath
        nodes={progress.topics.map((topic) => {
          const name = VOCAB_TOPIC_LABELS[topic.key] ?? topic.key;
          return {
            key: topic.key,
            name,
            small: `${topic.learned}/${topic.total} từ`,
            label: `${name}, ${topic.stars} sao, đã học ${topic.learned} trên ${topic.total} từ`,
            disabled: topic.total < GHEPCHU_RULES.minWords,
            extra: <Stars count={topic.stars} />,
          };
        })}
        onPick={onStart}
      />
    </StartShell>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  strong: { fontSize: 16, fontWeight: "900", color: game.ink },
  notice: { padding: 12, borderRadius: 14, backgroundColor: game.sunSoft, fontSize: 15, fontWeight: "800", color: game.ink, textAlign: "center" },
  gift: { minHeight: 56, backgroundColor: game.sun, borderColor: game.sun },
  giftText: { fontSize: 17, fontWeight: "900", color: game.onSun },
  sizes: { flexDirection: "row", gap: 8 },
});
