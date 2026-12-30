import type { MemoryDuelView } from "@ielts/shared";
import { StyleSheet, View } from "react-native";

import { Text } from "../../text";
import { game } from "../../theme";
import { duelStyles, sidesOf } from "../duel/parts";
import { ResultShell } from "../duel/result-shell";
import type { DuelMatchProps } from "../duel/types";

const CANCELLED = "Không ai thắng, không có XP. Trận dừng sớm vì chưa lật được cặp nào, có người rời, mất mạng quá lâu hoặc máy chủ gặp sự cố.";

/** The Lật thẻ result: the frame's, with all 8 pairs and who took each. */
export function Result(props: DuelMatchProps<MemoryDuelView>) {
  const { view } = props;
  const result = view.match!.result!;
  const name = sidesOf(view).other?.nickname ?? "Bạn kia";
  const finished =
    result.winnerSeat === null ? "Hai người lấy số cặp bằng nhau." : result.winnerSeat === view.you ? "Bạn lấy nhiều cặp hơn." : `${name} lấy nhiều cặp hơn.`;

  return (
    <ResultShell {...props} cancelledText={CANCELLED} finishedText={finished}>
      {result.pairs.map((pair) => {
        const who = pair.takenBy === null ? "Chưa ai lấy" : pair.takenBy === view.you ? "Bạn" : name;
        return (
          <View key={pair.word} style={styles.row} accessible accessibilityLabel={`${pair.word}: ${pair.meaningVi}. ${pair.takenBy === null ? who : `${who} lấy`}`}>
            <View style={styles.flex}>
              <Text style={duelStyles.body}>{pair.word}</Text>
              <Text style={styles.sub}>{pair.meaningVi}</Text>
            </View>
            <Text style={[styles.who, pair.takenBy === view.you && styles.mine, pair.takenBy !== null && pair.takenBy !== view.you && styles.theirs]} numberOfLines={1}>{who}</Text>
          </View>
        );
      })}
    </ResultShell>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, padding: 10, backgroundColor: game.card, borderRadius: 14 },
  sub: { fontSize: 14, fontWeight: "700", color: game.muted },
  who: { maxWidth: "45%", paddingHorizontal: 10, paddingVertical: 4, fontSize: 14, fontWeight: "900", color: game.ink, borderWidth: 1, borderColor: game.line, borderRadius: 12, overflow: "hidden" },
  mine: { backgroundColor: "#ffd65c" },
  theirs: { backgroundColor: "#8cc8ff" },
});
