import { type DuelView } from "@ielts/shared";
import { StyleSheet, View } from "react-native";

import { Text } from "../../../text";
import { game } from "../../../theme";
import { sidesOf, duelStyles } from "../../duel/parts";
import { ResultShell } from "../../duel/result-shell";
import type { DuelMatchProps } from "../../duel/types";
import { MockButton } from "../../word-search-ui";
import { speak } from "../ui";

const CANCELLED = "Không ai thắng, không có XP. Trận dừng sớm vì có người rời khi chưa ai nộp từ nào, mất mạng quá lâu hoặc máy chủ gặp sự cố.";

/** The Ghép chữ result: the frame's, with every word and who got it. */
export function Result(props: DuelMatchProps<DuelView>) {
  const { view } = props;
  const result = view.match!.result!;
  const { me, other } = sidesOf(view);
  const name = other?.nickname ?? "Bạn kia";
  const won = result.winnerSeat === view.you;

  const finished = (): string => {
    if (result.winnerSeat === null) return "Bằng điểm và bằng thời gian.";
    if (me?.score === other?.score) return won ? "Bằng điểm, bạn nhanh hơn." : `Bằng điểm, ${name} nhanh hơn.`;
    return won ? "Bạn đúng nhiều hơn." : `${name} đúng nhiều hơn.`;
  };

  return (
    <ResultShell {...props} cancelledText={CANCELLED} finishedText={finished()}>
      {result.words.map((entry) => {
        const mine = entry.correct[view.you] === true;
        const theirs = entry.correct[view.you === 0 ? 1 : 0] === true;
        return (
          <View key={entry.word} style={styles.row}>
            <View style={styles.flex} accessible accessibilityLabel={`${entry.word}: ${entry.meaningVi}. Bạn ${mine ? "đúng" : "sai"}, ${name} ${theirs ? "đúng" : "sai"}`}>
              <Text style={duelStyles.body}>{entry.word}</Text>
              <Text style={styles.sub}>{entry.meaningVi}</Text>
              <Text style={styles.sub}>{`Bạn ${mine ? "✓" : "✗"} · ${name} ${theirs ? "✓" : "✗"}`}</Text>
            </View>
            <MockButton accessibilityLabel={`Nghe ${entry.word}`} onPress={() => speak(entry.word)}><Text>🔊</Text></MockButton>
          </View>
        );
      })}
    </ResultShell>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, padding: 10, backgroundColor: game.card, borderRadius: 14 },
  sub: { fontSize: 13, fontWeight: "700", color: game.muted },
});
