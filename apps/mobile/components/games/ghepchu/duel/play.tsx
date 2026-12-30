import { boardFor, filled, filledSlots, isFull, letterAt, place, unplace, type DuelSession, type DuelSessionReply, type DuelView, type GhepChuBoard } from "@ielts/shared";
import { useRef, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { Mascot } from "../../../practice/mascot";
import { Text } from "../../../text";
import { game } from "../../../theme";
import { Slots, Tray, boardStyles, kindLine } from "../board";
import { Button } from "../ui";
import { ghepChuAckMessage } from "./ack";
import { LostOverlay } from "../../duel/lost-overlay";
import { sidesOf } from "../../duel/parts";
import { useSecondsLeft } from "../../duel/use-seconds-left";
import { Hud } from "./hud";
import { LOST_NOTE } from "./lost-note";
import { WASTED_HINT_MESSAGE } from "../../duel/messages";

type Props = { view: DuelView; session: DuelSession; clockOffset: number; offline: boolean; onLeave: () => void };

/** One open word. Remounted for every word, so nothing typed carries over. */
export function Play({ view, session, clockOffset, offline, onLeave }: Props) {
  const match = view.match!;
  const puzzle = match.puzzle!;
  const { openedHints, yourResult } = match;
  const { me, other } = sidesOf(view);
  const left = useSecondsLeft(match.deadlineAt, clockOffset);
  const [typed, setTyped] = useState<GhepChuBoard | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);

  const board = boardFor(puzzle, openedHints, typed);
  const turnKey = `${match.matchId}:${match.roundIndex}`;
  const submitted = yourResult !== null;
  const timeUp = left === 0;
  const free = !submitted && !busy && !timeUp;
  const hintsLeft = me?.hintsLeft ?? 0;
  const wordOpenedOut = openedHints.length >= puzzle.maxHints;
  const openedOut = useRef(wordOpenedOut);
  openedOut.current = wordOpenedOut;
  const name = other?.nickname ?? "Bạn kia";

  // Once submitted, what was sent is shown: it survives a reconnect, the board does not have to.
  const sentLetter = (position: number): string => {
    if (!yourResult) return letterAt(board, position);
    return puzzle.slots[position] ?? yourResult.letters[puzzle.slots.slice(0, position).filter((slot) => slot === null).length] ?? "";
  };
  const slotStyle = (position: number) => {
    if (yourResult && puzzle.slots[position] === null) return yourResult.correct ? boardStyles.right : boardStyles.wrong;
    return puzzle.slots[position] !== null || board.locked[position] ? boardStyles.fixed : undefined;
  };

  const send = async (action: () => Promise<DuelSessionReply>, explain = ghepChuAckMessage): Promise<void> => {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError(null);
    const reply = await action();
    sending.current = false;
    setBusy(false);
    setError(explain(reply));
  };

  // The server answers WORD_LIMIT both when the word has had all its hints (free) and when there was nothing
  // safe to open (charged). The state it sends first tells them apart.
  const hintRefusal = (reply: DuelSessionReply): string | null =>
    !reply.ok && reply.code === "WORD_LIMIT" && !openedOut.current ? WASTED_HINT_MESSAGE : ghepChuAckMessage(reply);

  return (
    <View style={styles.screen}>
      <Hud view={view} secondsLeft={left} onLeave={onLeave} />
      <ScrollView style={styles.flex} contentContainerStyle={styles.scene}>
        <LostOverlay view={view} clockOffset={clockOffset} note={LOST_NOTE} />
        <View style={boardStyles.board}>
          <Text style={[boardStyles.small, boardStyles.kind]}>{kindLine(puzzle)}</Text>
          <Slots board={board} turnKey={turnKey} free={free} onRemove={(i) => setTyped(unplace(board, i))} letterOf={sentLetter} slotStyle={slotStyle} />
          {!submitted && <Tray board={board} turnKey={turnKey} free={free} onPut={(tile) => setTyped(place(board, tile))} />}
        </View>
        <View style={boardStyles.speak}>
          <Mascot mood={!yourResult ? "happy" : yourResult.correct ? "cheer" : "sad"} size={56} decorative still />
          <View style={boardStyles.bubble}>
            <Text style={boardStyles.meaning}>{puzzle.meaningVi}</Text>
          </View>
        </View>
      </ScrollView>

      <View style={boardStyles.deck}>
        {error && !yourResult && <Text style={styles.msg} accessibilityRole="alert">{error}</Text>}
        {yourResult ? (
          <>
            <Text style={styles.verdict} accessibilityRole="alert">{yourResult.correct ? "Đúng rồi!" : "Chưa đúng"}</Text>
            <Text style={styles.msg}>{`Chờ ${name} ghép xong...`}</Text>
          </>
        ) : (
          <>
            <Text style={styles.msg}>{left === 0 ? "Hết giờ!" : other?.submitted ? `${name} đã nộp` : `${name} đang ghép...`}</Text>
            <View style={styles.tools}>
              <View style={styles.flex}>
                <Button
                  label={hintsLeft > 0 ? "Mở 1 chữ" : "Hết gợi ý"}
                  note={wordOpenedOut ? "Phần còn lại tự ghép" : `Còn ${hintsLeft} gợi ý`}
                  tone="sun"
                  disabled={offline || busy || timeUp || hintsLeft < 1 || wordOpenedOut}
                  onPress={() => void send(() => session.hint(filledSlots(board)), hintRefusal)}
                />
              </View>
              <View style={styles.flex}>
                <Button label="Nộp" note="Chỉ 1 lần" tone="mint" disabled={offline || busy || timeUp || !isFull(board)} onPress={() => void send(() => session.submit(filled(board)))} />
              </View>
            </View>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: game.skySoft },
  flex: { flex: 1 },
  scene: { flexGrow: 1, gap: 8, paddingHorizontal: 10, paddingBottom: 8 },
  tools: { flexDirection: "row", gap: 8 },
  msg: { fontSize: 15, fontWeight: "800", color: game.ink, textAlign: "center" },
  verdict: { fontSize: 24, fontWeight: "900", color: game.ink, textAlign: "center" },
});
