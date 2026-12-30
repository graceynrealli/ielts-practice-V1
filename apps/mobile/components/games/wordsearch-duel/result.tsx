import type { WordSearchDuelView } from "@ielts/shared";
import { StyleSheet, useWindowDimensions, View } from "react-native";

import type { BoardCell } from "../../../lib/word-search";
import { Text } from "../../text";
import { game } from "../../theme";
import { duelStyles, sidesOf } from "../duel/parts";
import { ResultShell } from "../duel/result-shell";
import type { DuelMatchProps } from "../duel/types";
import { WordSearchBoard } from "../word-search-board";
import { mock, MockButton, speak } from "../word-search-ui";
import { sideOf, UNCLAIMED_COLOR, type MatchState } from "./claims";

const CANCELLED = "Không ai thắng, không có XP. Trận dừng sớm vì có người rời khi chưa ai lấy từ nào, mất mạng quá lâu hoặc máy chủ gặp sự cố.";

const ignore = (): void => undefined;

/** The frame's result, with every word, who took it and where it was. */
export function Result(props: DuelMatchProps<WordSearchDuelView>) {
  const { view } = props;
  const { width, height } = useWindowDimensions();
  const match = view.match as MatchState;
  const result = match.result!;
  const { me, other } = sidesOf(view);
  const name = other?.nickname ?? "Bạn kia";
  const won = result.winnerSeat === view.you;

  const finished = (): string => {
    if (result.winnerSeat === null) return "Chưa ai lấy được từ nào.";
    if (me?.score === other?.score) return won ? "Bằng số từ, bạn đạt trước." : `Bằng số từ, ${name} đạt trước.`;
    return won ? "Bạn lấy nhiều từ hơn." : `${name} lấy nhiều từ hơn.`;
  };

  return (
    <ResultShell {...props} cancelledText={CANCELLED} finishedText={finished()}>
      {match.cells.length > 0 && result.words.length > 0 && (
        <WordSearchBoard
          readOnly
          round={match}
          screenWidth={width}
          screenHeight={height}
          found={result.words.map((w) => ({ from: w.start as BoardCell, to: w.end as BoardCell, color: w.takenBy === null ? UNCLAIMED_COLOR : sideOf(w.takenBy, view.you).color }))}
          hint={null}
          onSelecting={ignore}
          onSelect={ignore}
          onDragging={ignore}
        />
      )}
      {result.words.map(({ word, meaningVi, takenBy }) => {
        const side = takenBy === null ? null : sideOf(takenBy, view.you);
        const owner = side ? `${side.mark} ${takenBy === view.you ? "Bạn" : name}` : "Chưa ai lấy";
        return (
          <View key={word} style={styles.row}>
            <View style={styles.flex} accessible accessibilityLabel={`${word}: ${meaningVi}. ${owner}`}>
              <Text style={duelStyles.body}>{word}</Text>
              <Text style={styles.sub}>{meaningVi}</Text>
              <Text style={[styles.owner, { backgroundColor: side?.color ?? UNCLAIMED_COLOR }]}>{owner}</Text>
            </View>
            <MockButton accessibilityLabel={`Nghe ${word}`} onPress={() => speak(word)}><Text>🔊</Text></MockButton>
          </View>
        );
      })}
    </ResultShell>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, padding: 10, backgroundColor: game.card, borderRadius: 14 },
  sub: { fontSize: 13, fontWeight: "700", color: game.muted },
  owner: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 2, borderRadius: 99, overflow: "hidden", fontSize: 13, fontWeight: "900", color: mock.on },
});
