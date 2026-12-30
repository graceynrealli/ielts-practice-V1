import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { GAME_START_TEXT, VOCAB_TOPIC_LABELS, bonusLine, WORD_SEARCH_LEVELS, wordSearchStars, type GameTopic, type RoundResult, type WordSearchLevel, type WordSearchRound } from "@ielts/shared";

import { Mascot } from "../practice/mascot";
import { Text } from "../text";
import { game } from "../theme";
import { FirstWinPill } from "./start/first-win-pill";
import { Pill, SoloButton, StartShell, TopicPath } from "./start/start-screen";
import type { WordSearchSummary } from "./word-search";
import { clock, LEVELS, mock, MockButton, PrimaryButton, speak } from "./word-search-ui";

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
  onLevel: (level: WordSearchLevel) => void;
  /** null mixes every topic. */
  onStart: (topic: string | null) => void;
  onClose: () => void;
  /** The way into the online duel. */
  duel?: ReactNode;
}

/** The fewest words a ván can be dealt with (AC2). */
const MIN_TOPIC_WORDS = 3;

export function WordSearchHome({ topics, level, onLevel, onStart, onClose, duel }: HomeProps) {
  const total = topics.reduce((sum, t) => sum + t.count, 0);
  const nodes = inMockOrder(topics)
    .filter((t) => t.count >= MIN_TOPIC_WORDS)
    .map((t) => {
      const name = VOCAB_TOPIC_LABELS[t.key] ?? t.key;
      return { key: t.key, name, small: `${t.count} từ`, label: `${name}, ${t.count} từ` };
    });
  return (
    <StartShell title="Tìm từ" tagline="Đọc nghĩa, khoanh từ trong bảng chữ." onClose={onClose}>
      <View style={styles.chips}>
        {(Object.keys(LEVELS) as WordSearchLevel[]).map((key) => {
          const title = `${LEVELS[key].name} · ${WORD_SEARCH_LEVELS[key].count} từ`;
          const selected = level === key;
          return (
            <MockButton
              key={key}
              accessibilityLabel={`${title}, ${LEVELS[key].text}`}
              accessibilityState={{ selected }}
              onPress={() => onLevel(key)}
              edge={selected ? game.sunDark : game.line}
              style={[styles.chip, selected && styles.selected]}
            >
              <Text style={styles.buttonText}>{title}</Text>
            </MockButton>
          );
        })}
      </View>
      <Text style={styles.hint}>{LEVELS[level].text}</Text>
      <SoloButton note={`${GAME_START_TEXT.mixed} · ${total} từ`} onPress={() => onStart(null)} />
      {duel}
      <Pill text={GAME_START_TEXT.reward} />
      <FirstWinPill />
      {nodes.length > 0 && <TopicPath nodes={nodes} onPick={onStart} />}
    </StartShell>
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
  const bonus = bonusLine(result.xpBonus);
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
        {bonus ? <Text style={[styles.sub, styles.centered]}>{bonus}</Text> : null}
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

const styles = StyleSheet.create({
  page: { flex: 1, width: "100%", maxWidth: 460, alignSelf: "center" },
  content: { padding: 16, gap: 12 },
  footer: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12, gap: 10, backgroundColor: game.bg },
  flex: { flex: 1 },
  centered: { textAlign: "center" },
  title: { fontSize: 30, fontWeight: "900", color: game.ink },
  sub: { fontSize: 16, fontWeight: "600", color: mock.muted },
  chips: { flexDirection: "row", gap: 8 },
  chip: { flex: 1, paddingHorizontal: 6 },
  selected: { backgroundColor: game.sunSoft, borderColor: game.sunDark },
  hint: { fontSize: 14, fontWeight: "800", color: game.ink, textAlign: "center" },
  buttonText: { fontSize: 16, fontWeight: "800", color: game.ink, textAlign: "center" },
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
