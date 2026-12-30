import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { VOCAB_TOPIC_LABELS, WORD_SEARCH_LEVELS, wordSearchStars, type GameTopic, type RoundResult, type WordSearchLevel, type WordSearchRound } from "@ielts/shared";

import { Mascot } from "../practice/mascot";
import { Text } from "../text";
import { game } from "../theme";
import type { WordSearchSummary } from "./word-search";
import { clock, LEVELS, mock, MockButton, PrimaryButton, speak, TwoColumns } from "./word-search-ui";

/** Way out of the loading, error and signed-out states, which have no other one. */
export function CloseButton({ onPress }: { onPress: () => void }) {
  return (
    <MockButton accessibilityLabel="Đóng" onPress={onPress} style={styles.close}>
      <Text style={styles.iconText}>✕</Text>
    </MockButton>
  );
}

/** A scrolling page with its main buttons pinned to the bottom. */
function Page({ children, footer }: { children: ReactNode; footer: ReactNode }) {
  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={styles.content}>{children}</ScrollView>
      <View style={styles.footer}>{footer}</View>
    </View>
  );
}

/** Topics in the order of the mock (the order of the labels). */
const inMockOrder = (topics: GameTopic[]): GameTopic[] => {
  const order = Object.keys(VOCAB_TOPIC_LABELS);
  const rank = (key: string): number => (order.includes(key) ? order.indexOf(key) : order.length);
  return [...topics].sort((a, b) => rank(a.key) - rank(b.key));
};

interface HomeProps {
  topics: GameTopic[];
  level: WordSearchLevel;
  /** null mixes every topic. */
  topic: string | null;
  onLevel: (level: WordSearchLevel) => void;
  onTopic: (topic: string | null) => void;
  onStart: () => void;
  /** The way into the online duel. */
  duel?: ReactNode;
}

export function WordSearchHome({ topics, level, topic, onLevel, onTopic, onStart, duel }: HomeProps) {
  const total = topics.reduce((sum, t) => sum + t.count, 0);
  const choices = [
    { key: null, title: "Trộn tất cả", count: total },
    ...inMockOrder(topics).map((t) => ({ key: t.key, title: VOCAB_TOPIC_LABELS[t.key] ?? t.key, count: t.count })),
  ];
  return (
    <Page footer={<PrimaryButton label="Bắt đầu chơi" onPress={onStart} />}>
      <View style={styles.hero}>
        <Mascot mood="happy" size={84} decorative still />
        <View style={styles.flex}>
          <Text style={styles.title} accessibilityRole="header">Tìm từ</Text>
          <Text style={styles.sub}>Đọc nghĩa, khoanh từ tiếng Anh trong bảng chữ.</Text>
        </View>
      </View>
      {duel}
      <Text style={styles.heading}>Độ khó</Text>
      <View style={styles.levels}>
        {(Object.keys(LEVELS) as WordSearchLevel[]).map((key) => (
          <Option key={key} title={`${LEVELS[key].name} · ${WORD_SEARCH_LEVELS[key].count} từ`} text={LEVELS[key].text} selected={level === key} onPress={() => onLevel(key)} />
        ))}
      </View>
      <Text style={styles.heading}>Chủ đề</Text>
      <TwoColumns
        gap={10}
        items={choices.map((c) => (
          <Option key={c.key ?? ""} title={c.title} text={`${c.count} từ`} selected={topic === c.key} onPress={() => onTopic(c.key)} />
        ))}
      />
    </Page>
  );
}

const xpText = (result: RoundResult): string => {
  if (result.reason === "too_fast") return "Ván này quá nhanh nên chưa được tính XP.";
  if (result.reason === "incomplete") return "Tìm đủ từ để được XP.";
  if (result.xpEarned > result.xpAwarded) return `+${result.xpAwarded} XP. Hôm nay bạn đã đạt trần XP từ game.`;
  return `+${result.xpAwarded} XP (${result.dailyXpToday}/${result.dailyCap} hôm nay)`;
};

interface ResultProps {
  round: WordSearchRound;
  summary: WordSearchSummary;
  result: RoundResult;
  onAgain: () => void;
  onChange: () => void;
}

export function WordSearchResult({ round, summary: { helped, seconds }, result, onAgain, onChange }: ResultProps) {
  const stars = wordSearchStars(helped.length);
  return (
    <Page
      footer={
        <>
          <PrimaryButton label="Ván mới" onPress={onAgain} />
          <MockButton accessibilityLabel="Đổi độ khó, chủ đề" onPress={onChange}>
            <Text style={styles.buttonText}>Đổi độ khó, chủ đề</Text>
          </MockButton>
        </>
      }
    >
      <View style={styles.end}>
        <Mascot mood="cheer" size={110} decorative still />
        <Text accessibilityLabel={`${stars} sao`} style={styles.stars}>{"★".repeat(stars) + "☆".repeat(3 - stars)}</Text>
        <Text style={[styles.title, styles.centered]}>{`Tìm đủ ${round.entries.length} từ`}</Text>
        <Text style={[styles.sub, styles.centered]}>{`${LEVELS[round.level].name} · ${clock(seconds)} · ${helped.length ? `${helped.length} lần gợi ý` : "không cần gợi ý"}`}</Text>
        <Text style={[styles.sub, styles.centered]}>{xpText(result)}</Text>
      </View>
      <View style={styles.list}>
        {round.entries.map((e) => (
          <View key={e.word} style={styles.item}>
            <View style={styles.flex}>
              <Text style={styles.itemText}>
                <Text style={styles.itemWord}>{e.word}</Text>
                {` · ${e.meaningVi}`}
              </Text>
              <Text style={styles.itemExample}>{helped.includes(e.word) ? `${e.exampleEn} · đã dùng gợi ý` : e.exampleEn}</Text>
            </View>
            <MockButton accessibilityLabel={`Nghe ${e.word}`} onPress={() => speak(e.word)} style={styles.say}>
              <Text style={styles.iconText}>🔊</Text>
            </MockButton>
          </View>
        ))}
      </View>
    </Page>
  );
}

function Option({ title, text, selected, onPress }: { title: string; text: string; selected: boolean; onPress: () => void }) {
  return (
    <MockButton
      accessibilityLabel={`${title}, ${text}`}
      accessibilityState={{ selected }}
      onPress={onPress}
      edge={selected ? game.sunDark : game.line}
      style={[styles.option, selected && styles.selected]}
    >
      <Text style={styles.buttonTitle}>{title}</Text>
      <Text style={styles.optionText}>{text}</Text>
    </MockButton>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, width: "100%", maxWidth: 460, alignSelf: "center" },
  content: { padding: 16, gap: 12 },
  footer: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12, gap: 10, backgroundColor: game.bg },
  flex: { flex: 1 },
  centered: { textAlign: "center" },
  hero: { flexDirection: "row", alignItems: "center", gap: 14 },
  title: { fontSize: 30, fontWeight: "900", color: game.ink },
  sub: { fontSize: 16, fontWeight: "600", color: mock.muted },
  heading: { fontSize: 16, fontWeight: "900", color: game.ink },
  levels: { gap: 10 },
  option: { flexGrow: 1, alignItems: "flex-start", paddingVertical: 10 },
  selected: { backgroundColor: game.sunSoft, borderColor: game.sunDark },
  buttonTitle: { fontSize: 16, fontWeight: "800", color: game.ink },
  buttonText: { fontSize: 16, fontWeight: "800", color: game.ink, textAlign: "center" },
  optionText: { fontSize: 13, fontWeight: "600", color: mock.muted },
  close: { width: 48, paddingHorizontal: 0, alignSelf: "flex-start" },
  iconText: { fontSize: 20, fontWeight: "800", color: game.ink },
  end: { alignItems: "center", gap: 6 },
  stars: { fontSize: 44, color: game.sun, letterSpacing: 6 },
  list: { gap: 8 },
  item: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: game.card, borderWidth: 2, borderColor: game.line, borderRadius: 14, paddingLeft: 14, paddingRight: 8, paddingVertical: 8 },
  itemText: { fontSize: 16, fontWeight: "600", color: game.ink },
  itemWord: { fontWeight: "900" },
  itemExample: { fontSize: 13, fontWeight: "600", color: mock.muted },
  say: { width: 48, paddingHorizontal: 0 },
});
