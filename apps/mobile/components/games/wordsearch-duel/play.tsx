import { WORDSEARCH_DUEL_RULES as RULES, type WordSearchDuelView } from "@ielts/shared";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";

import type { BoardCell } from "../../../lib/word-search";
import { Text } from "../../text";
import { game } from "../../theme";
import { LostOverlay } from "../duel/lost-overlay";
import { Avatar, duelStyles, sidesOf } from "../duel/parts";
import type { DuelMatchProps } from "../duel/types";
import { useSecondsLeft } from "../duel/use-seconds-left";
import { WordSearchBoard } from "../word-search-board";
import { mock, MockButton, speak, TwoColumns } from "../word-search-ui";
import { claimMessage, clueLabel, clueText, sideOf, type MatchState } from "./claims";
import { isTaken, type ClaimNews } from "./use-claim-news";

const LOST_NOTE = "Trận còn giờ mà hết hạn giữ chỗ thì bạn thắng; hết 120 giây thì tính theo số từ. Trận được hủy nếu chưa ai lấy từ nào.";

const newsText = (news: ClaimNews, you: number, name: string): string =>
  news.takenBy === you ? `Bạn lấy được “${news.word}”` : `${name} vừa lấy “${news.word}”`;

/** The race itself: one board for both, first come first served. */
export function Play({ view, session, clockOffset, offline, onLeave, news }: DuelMatchProps<WordSearchDuelView> & { news: ClaimNews | null }) {
  const { width, height } = useWindowDimensions();
  const match = view.match as MatchState;
  const { me, other } = sidesOf(view);
  const name = other?.nickname ?? "Bạn kia";
  const left = useSecondsLeft(match.deadlineAt, clockOffset);
  const [picking, setPicking] = useState("");
  const [dragging, setDragging] = useState(false);
  /** A refusal, cleared by the next claim or the next word taken. */
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => setProblem(null), [news]);
  const taken = match.words.filter(isTaken);
  // The word taken last goes last: only that one hops.
  const lines = [...taken.filter((c) => c.index !== news?.index), ...taken.filter((c) => c.index === news?.index)].map((clue) => ({
    from: clue.start as BoardCell,
    to: clue.end as BoardCell,
    color: sideOf(clue.takenBy, view.you).color,
  }));

  const claim = async (cells: BoardCell[]): Promise<void> => {
    const start = cells[0];
    const end = cells.at(-1);
    if (left === 0 || cells.length < 2 || !start || !end) return;
    setProblem(null);
    setProblem(claimMessage(await session.move("duel:claim", `${start.join()}-${end.join()}`, { start, end })));
  };

  const message = (): string => {
    // Taking the last word also brings the deadline to now: that is not time running out.
    if (left === 0 && taken.length < match.words.length) return "Hết giờ! Đang tính kết quả...";
    if (picking) return picking.toUpperCase();
    if (problem) return problem;
    if (news) return newsText(news, view.you, name);
    return match.level === "easy" ? "Đang đua: tìm các từ trong bảng" : "Đang đua: tìm từ theo nghĩa";
  };

  return (
    <ScrollView contentContainerStyle={styles.content} scrollEnabled={!dragging}>
      <View style={styles.row}>
        <MockButton accessibilityLabel="Thoát trận" onPress={onLeave} style={styles.close}>
          <Text style={styles.strong}>✕</Text>
        </MockButton>
        <Text style={[styles.pill, styles.strong]}>{`Còn ${match.words.length - taken.length} từ`}</Text>
        <Text style={[styles.pill, styles.strong, styles.time, left <= RULES.warnMs / 1000 && styles.hurry]} accessibilityLabel={`Còn ${left} giây`}>{`⏱ ${left}s`}</Text>
      </View>
      <View style={[styles.row, styles.score]} accessible accessibilityLabel={`Tỉ số: bạn ${me?.score ?? 0}, ${name} ${other?.score ?? 0}`}>
        <Avatar name="Bạn" mine />
        <Text style={styles.strong}>Bạn</Text>
        <Text style={styles.points}>{`${me?.score ?? 0} : ${other?.score ?? 0}`}</Text>
        <Text style={[styles.strong, styles.name]} numberOfLines={2}>{name}</Text>
        <Avatar name={name} mine={false} />
      </View>
      {offline && <Text style={duelStyles.alert} accessibilityRole="alert">Mất mạng nên chưa gửi được. Đoạn khoanh lúc này không được tính, đồng hồ vẫn chạy.</Text>}
      <LostOverlay view={view} clockOffset={clockOffset} note={LOST_NOTE} />
      <Text style={styles.message} accessibilityLiveRegion="polite">{message()}</Text>
      <WordSearchBoard
        round={match}
        screenWidth={width}
        screenHeight={height}
        found={lines}
        hint={null}
        onSelecting={(cells) => setPicking(cells.map(([r, c]) => match.cells[r]?.[c] ?? "").join(""))}
        onSelect={(cells) => {
          setPicking("");
          void claim(cells);
        }}
        onDragging={setDragging}
      />
      <TwoColumns
        gap={8}
        items={match.words.map((clue) => {
          const side = clue.takenBy === null ? null : sideOf(clue.takenBy, view.you);
          const owner = clue.takenBy === view.you ? "Bạn" : name;
          return (
            <MockButton
              key={clue.index}
              accessibilityLabel={side ? `${clue.word}, ${clue.meaningVi}, ${owner} đã lấy. Nghe phát âm` : clueLabel(clue)}
              onPress={() => side && clue.word && speak(clue.word)}
              depth={side ? 0 : 4}
              style={[styles.clue, side && { backgroundColor: side.color, borderColor: side.color }]}
            >
              <Text style={[styles.clueMeaning, side && styles.clueGot]}>{clue.meaningVi}</Text>
              <Text style={[styles.clueWord, side && styles.clueFound]}>{side ? `${side.mark} ${clue.word} · ${owner}` : clueText(clue)}</Text>
            </MockButton>
          );
        })}
      />
      <Text style={styles.how}>Vuốt trên bảng, hoặc chạm chữ đầu rồi chữ cuối. Ai tìm trước lấy từ đó.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { width: "100%", maxWidth: 460, alignSelf: "center", padding: 16, gap: 12 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  close: { width: 48, paddingHorizontal: 0 },
  strong: { fontSize: 16, fontWeight: "900", color: game.ink },
  pill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 99, backgroundColor: game.card, overflow: "hidden" },
  time: { backgroundColor: game.sun, fontVariant: ["tabular-nums"] },
  hurry: { backgroundColor: game.red, color: "#fff" },
  score: { padding: 6, borderRadius: 99, backgroundColor: game.card },
  points: { flex: 1, textAlign: "center", fontSize: 30, fontWeight: "900", color: game.ink, fontVariant: ["tabular-nums"] },
  name: { flexShrink: 1, textAlign: "right" },
  message: { minHeight: 44, textAlign: "center", textAlignVertical: "center", fontSize: 17, lineHeight: 22, fontWeight: "900", color: game.ink },
  clue: { flexGrow: 1, minHeight: 56, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, alignItems: "flex-start" },
  clueMeaning: { fontSize: 15, lineHeight: 18, fontWeight: "800", color: game.ink },
  clueGot: { color: mock.on },
  clueWord: { fontSize: 14, lineHeight: 17, fontWeight: "800", color: mock.muted, letterSpacing: 1 },
  clueFound: { fontSize: 16, lineHeight: 19, fontWeight: "900", color: mock.on, letterSpacing: 0 },
  how: { textAlign: "center", fontSize: 13, fontWeight: "700", color: mock.muted },
});
