import { type DuelView } from "@ielts/shared";
import { useEffect } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { useReduceMotion } from "../../../../lib/use-reduce-motion";
import { Confetti } from "../../../practice/confetti";
import { Mascot } from "../../../practice/mascot";
import { Text } from "../../../text";
import { game } from "../../../theme";
import { MockButton } from "../../word-search-ui";
import { boardStyles } from "../board";
import { speak } from "../ui";
import { LostOverlay } from "../../duel/lost-overlay";
import { duelStyles } from "../../duel/parts";
import { useSecondsLeft } from "../../duel/use-seconds-left";
import { Hud } from "./hud";
import { LOST_NOTE } from "./lost-note";

type Props = { view: DuelView; clockOffset: number; onLeave: () => void };

const secondsText = (ms: number): string => `${(ms / 1000).toFixed(1).replace(".", ",")} giây`;

/** The word, and what each player made of it. */
export function Reveal({ view, clockOffset, onLeave }: Props) {
  const match = view.match!;
  const { word, answers } = match.reveal!;
  const puzzle = match.puzzle!;
  const left = useSecondsLeft(match.deadlineAt, clockOffset);
  const reduce = useReduceMotion();
  const right = answers.some((a) => a.seat === view.you && a.correct);
  const last = match.roundIndex + 1 === match.total;

  // Only now may the word be heard.
  useEffect(() => {
    speak(word);
  }, [word]);

  const spelled = (letters: string[]): string => {
    let next = 0;
    return puzzle.slots.map((shown) => shown ?? letters[next++] ?? "").join("");
  };

  return (
    <View style={styles.screen}>
      <Hud view={view} onLeave={onLeave} />
      <ScrollView contentContainerStyle={duelStyles.content}>
        <LostOverlay view={view} clockOffset={clockOffset} note={LOST_NOTE} />
        <View style={styles.answer}>
          <Mascot mood={right ? "cheer" : "sad"} size={72} decorative still />
          <Text style={styles.word} accessibilityRole="header" adjustsFontSizeToFit numberOfLines={1}>{word}</Text>
          <Text style={boardStyles.meaning}>{puzzle.meaningVi}</Text>
          <MockButton accessibilityLabel="Nghe lại" onPress={() => speak(word)}><Text style={duelStyles.body}>🔊 Nghe lại</Text></MockButton>
        </View>
        {answers.map((answer) => {
          const name = answer.seat === view.you ? "Bạn" : (view.players.find((p) => p.seat === answer.seat)?.nickname ?? "Bạn kia");
          const text = answer.letters ? spelled(answer.letters) : null;
          const time = answer.ms === null ? null : secondsText(answer.ms);
          return (
            <View
              key={answer.seat}
              style={[styles.row, answer.correct ? boardStyles.right : boardStyles.wrong]}
              accessible
              accessibilityLabel={text ? [`${name}: ${text}`, answer.correct ? "đúng" : "sai", time].filter(Boolean).join(", ") : `${name}: không nộp`}
            >
              <Text style={styles.who}>{name}</Text>
              <Text style={styles.typed}>{text ? text.toUpperCase() : "Không nộp"}</Text>
              <Text style={styles.verdict}>{[answer.correct ? "✓" : "✗", time].filter(Boolean).join(" ")}</Text>
            </View>
          );
        })}
        <Text style={duelStyles.note}>{last ? "Sắp có kết quả..." : `Từ tiếp theo sau ${left} giây`}</Text>
      </ScrollView>
      {right && !reduce && <Confetti />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: game.skySoft },
  answer: { alignItems: "center", gap: 6, padding: 14, backgroundColor: game.sunSoft, borderRadius: 26 },
  word: { fontSize: 40, fontWeight: "900", color: game.ink },
  row: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: 14, borderWidth: 2 },
  who: { flex: 1, fontSize: 14, fontWeight: "800", color: game.ink },
  typed: { fontSize: 18, fontWeight: "900", color: game.ink },
  verdict: { minWidth: 76, fontSize: 14, fontWeight: "800", color: game.ink, textAlign: "right" },
});
