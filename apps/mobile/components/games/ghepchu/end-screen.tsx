import { ScrollView, StyleSheet, View } from "react-native";
import { GHEPCHU_RULES, bonusLine, type GhepChuPuzzle, type RoundResult } from "@ielts/shared";

import { useReduceMotion } from "../../../lib/use-reduce-motion";
import { Confetti } from "../../practice/confetti";
import { Mascot } from "../../practice/mascot";
import { Text } from "../../text";
import { game } from "../../theme";
import { MockButton } from "../word-search-ui";
import { Button, Stars, speak } from "./ui";

interface Props {
  result: RoundResult;
  puzzles: readonly GhepChuPuzzle[];
  isReview: boolean;
  onReview: () => void;
  onNewRound: () => void;
  onMap: () => void;
}

export function EndScreen({ result, puzzles, isReview, onReview, onNewRound, onMap }: Props) {
  const reduce = useReduceMotion();
  const summary = result.ghepchu;
  const words = summary?.words ?? [];
  const weak = words.filter((w) => w.outcome !== "clean");
  const solved = words.filter((w) => w.outcome !== "revealed").length;
  const earned = summary?.stars ?? 0;
  const bonus = bonusLine(result.xpBonus);
  const rows = [...weak, ...words.filter((w) => w.outcome === "clean")];
  const reviewPays = !isReview && weak.length >= GHEPCHU_RULES.reviewMinWords;
  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Mascot mood={earned > 1 ? "cheer" : "happy"} size={104} decorative still />
        <View accessible accessibilityLabel={`${earned} sao`}><Stars count={earned} size={48} /></View>
        <View style={styles.card}>
          <Text style={styles.line}>{`Ghép được ${solved}/${words.length} từ · +${result.xpAwarded} XP`}</Text>
          {bonus ? <Text style={styles.line}>{bonus}</Text> : null}
          <Text style={styles.line}>{`Gợi ý nhận thêm: +${summary?.added ?? 0} 💡 (đang có ${summary?.hints ?? 0})`}</Text>
          {summary?.hints === GHEPCHU_RULES.hintCap && <Text style={styles.line}>Kho gợi ý đã đầy.</Text>}
          {result.reason === "too_fast" && <Text style={styles.line}>Ván này quá nhanh nên chưa được tính XP.</Text>}
          {!result.reason && result.xpEarned > result.xpAwarded && <Text style={styles.line}>Hôm nay bạn đã đạt trần XP từ game, vẫn chơi tiếp được.</Text>}
        </View>
        {weak.length > 0 && <Button label={`Ôn ${weak.length} từ${reviewPays ? ` để nhận +${GHEPCHU_RULES.reviewBonus} 💡` : ""}`} tone="mint" onPress={onReview} />}
        <Button label="Ván mới" tone="mint" onPress={onNewRound} />
        <Button label="Về bản đồ" onPress={onMap} />
        {rows.map(({ wordId, outcome }) => {
          const puzzle = puzzles.find((p) => p.wordId === wordId);
          if (!puzzle) return null;
          return (
            <View key={wordId} style={[styles.row, outcome === "revealed" && styles.missed]}>
              <View style={styles.flex}>
                <Text style={styles.word}>{puzzle.word}</Text>
                <Text style={styles.sub}>{`${puzzle.meaningVi}${outcome === "clean" ? "" : " · nên ôn"}`}</Text>
              </View>
              <MockButton accessibilityLabel={`Nghe ${puzzle.word}`} onPress={() => speak(puzzle.word)}><Text>🔊</Text></MockButton>
            </View>
          );
        })}
      </ScrollView>
      {earned > 1 && !reduce && <Confetti />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  content: { padding: 16, gap: 12, alignItems: "center" },
  card: { alignSelf: "stretch", padding: 14, gap: 4, backgroundColor: game.card, borderRadius: 18 },
  line: { fontSize: 15, fontWeight: "800", color: game.ink, textAlign: "center" },
  row: { alignSelf: "stretch", flexDirection: "row", alignItems: "center", gap: 10, padding: 10, backgroundColor: game.card, borderRadius: 14, borderWidth: 2, borderColor: game.card },
  missed: { borderColor: game.red },
  word: { fontSize: 17, fontWeight: "900", color: game.ink },
  sub: { fontSize: 13, fontWeight: "700", color: game.muted },
});
