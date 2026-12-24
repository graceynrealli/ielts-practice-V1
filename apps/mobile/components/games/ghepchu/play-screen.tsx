import { useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import {
  ApiError, GHEPCHU_ERRORS, GHEPCHU_RULES, VOCAB_TOPIC_LABELS, applyHint, filled, filledSlots, hintTarget, initBoard, isFull, keepCorrect, letterAt, place, unplace,
  type GhepChuBoard, type GhepChuPuzzle, type GhepChuRound, type Outcome,
} from "@ielts/shared";

import { api } from "../../../lib/api";
import { useReduceMotion } from "../../../lib/use-reduce-motion";
import { Confetti } from "../../practice/confetti";
import { Mascot } from "../../practice/mascot";
import { Text } from "../../text";
import { game } from "../../theme";
import { MockButton } from "../word-search-ui";
import { Garden } from "./garden";
import { HintSheet } from "./hint-sheet";
import { Button, speak } from "./ui";

const POS_TEXT: Record<string, string> = { n: "danh từ", v: "động từ", adj: "tính từ", adv: "trạng từ" };

type Status = "playing" | "busy" | "wrong" | "right" | "shown";
/** Everything about the word on screen. */
type Turn = { index: number; board: GhepChuBoard; status: Status; attempts: number; wrong: number; hintsUsed: number; example: boolean };

const startTurn = (puzzle: GhepChuPuzzle, index: number): Turn => ({ index, board: initBoard(puzzle), status: "playing", attempts: 0, wrong: 0, hintsUsed: 0, example: false });

interface Props {
  round: GhepChuRound;
  onExit: () => void;
  onFinish: (durationMs: number) => void;
}

export function PlayScreen({ round, onExit, onFinish }: Props) {
  const { puzzles, roundId } = round;
  const [turn, setTurn] = useState<Turn>(() => startTurn(puzzles[0]!, 0));
  const [hints, setHints] = useState(round.hints);
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [streak, setStreak] = useState(0);
  const [sheet, setSheet] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  /** A request that did not get through; sending it again is safe. */
  const [retry, setRetry] = useState<{ send: () => void } | null>(null);
  const [dead, setDead] = useState(false);
  const reduce = useReduceMotion();
  const startedAt = useRef(Date.now());
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const puzzle = puzzles[turn.index]!;

  /** Runs one request, keeping the board when the network fails. */
  const send = (request: () => Promise<void>): void => {
    const attempt = (): void => {
      setRetry(null);
      setTurn((t) => ({ ...t, status: "busy" }));
      request().catch((error: unknown) => {
        if (!alive.current) return;
        const { status, code } = error instanceof ApiError ? error : { status: 0, code: undefined };
        if (code === GHEPCHU_ERRORS.noHints) {
          setHints(0);
          setSheet(true);
        } else if (code === GHEPCHU_ERRORS.wordLimit) {
          setTurn((t) => ({ ...t, hintsUsed: GHEPCHU_RULES.hintPerWord }));
        } else if (status === 409 || status === 404) {
          setDead(true);
        } else {
          setRetry({ send: attempt });
        }
        setTurn((t) => ({ ...t, status: "playing" }));
      });
    };
    attempt();
  };

  const check = (current: Turn, board: GhepChuBoard): void => {
    const word = puzzles[current.index]!;
    const attempt = current.attempts + 1;
    send(async () => {
      const result = await api.checkGhepChuWord(roundId, { index: current.index, letters: filled(board), attempt });
      if (!alive.current) return;
      setHints(result.hints);
      setStreak(result.streak);
      if (result.added > 0) setToast(`+${result.added} 💡 chuỗi ${result.streak}`);
      if (result.correct) {
        speak(word.word);
        setOutcomes((list) => [...list, current.wrong > 0 || current.hintsUsed > 0 ? "helped" : "clean"]);
      }
      setTurn((t) => ({ ...t, board, attempts: attempt, wrong: result.wrongCount, status: result.correct ? "right" : "wrong" }));
    });
  };

  // While a request waits to be resent the board must stay as it was sent.
  const free = turn.status === "playing" && retry === null;

  const put = (tile: number): void => {
    if (!free) return;
    const board = place(turn.board, tile);
    if (board === turn.board) return;
    setToast(null);
    setTurn({ ...turn, board });
    if (isFull(board)) check(turn, board);
  };

  const hint = (): void => {
    const current = turn;
    send(async () => {
      const result = await api.takeGhepChuHint(roundId, { index: current.index, filled: filledSlots(current.board), use: current.hintsUsed + 1 });
      if (!alive.current) return;
      const board = applyHint(current.board, result, puzzle.word);
      setHints(result.hints);
      setTurn((t) => ({ ...t, board, hintsUsed: result.used, status: "playing" }));
      if (isFull(board)) check({ ...current, hintsUsed: result.used }, board);
    });
  };

  const reveal = (): void => {
    const { index } = turn;
    send(async () => {
      await api.revealGhepChuWord(roundId, index);
      if (!alive.current) return;
      setOutcomes((list) => [...list, "revealed"]);
      setStreak(0);
      setTurn((t) => ({ ...t, status: "shown" }));
    });
  };

  const last = turn.index + 1 === puzzles.length;
  const next = (): void => {
    setToast(null);
    if (!last) return setTurn(startTurn(puzzles[turn.index + 1]!, turn.index + 1));
    onFinish(Date.now() - startedAt.current);
  };

  const { board, status } = turn;
  const over = status === "right" || status === "shown";
  const noHintLeft = turn.hintsUsed >= puzzle.maxHints || hintTarget(puzzle.word, puzzle.slots, filledSlots(board)) === null;
  const nextBlank = status === "playing" ? board.slots.findIndex((shown, i) => shown === null && board.placed[i] === null) : -1;
  const slotStyle = (position: number) => {
    if (status === "right") return styles.right;
    if (board.slots[position] !== null || board.locked[position]) return styles.fixed;
    if (status === "wrong" && letterAt(board, position) !== puzzle.word.charAt(position)) return styles.wrong;
    return position === nextBlank ? styles.next : undefined;
  };
  const revealButton = turn.wrong >= GHEPCHU_RULES.revealAfterWrong && retry === null && <Button label="Xem đáp án" note="Từ này không có XP" onPress={reveal} />;

  return (
    <View style={styles.screen}>
      <View style={styles.hud}>
        <MockButton accessibilityLabel="Thoát ván" onPress={onExit}><Text style={styles.strong}>✕</Text></MockButton>
        <View style={styles.bar} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: puzzles.length, now: outcomes.length }}>
          <View style={[styles.barFill, { width: `${(outcomes.length / puzzles.length) * 100}%` }]} />
        </View>
        <Text style={styles.strong} accessibilityLabel={`Chuỗi đúng ngay ${streak}`}>{`🔥 ${streak}`}</Text>
        <MockButton accessibilityLabel={`Kho gợi ý: ${hints}`} onPress={() => setSheet(true)}><Text style={styles.strong}>{`💡 ${hints}`}</Text></MockButton>
      </View>

      <View style={styles.sky}>
        <View style={styles.sun} />
        <View style={styles.cloud} />
        <View style={styles.hill} />
        {toast && <Text style={styles.toast}>{toast}</Text>}
        <ScrollView style={styles.flex} contentContainerStyle={styles.scene}>
          <View style={styles.board}>
            <Text style={[styles.small, styles.kind]}>{[VOCAB_TOPIC_LABELS[puzzle.topic], POS_TEXT[puzzle.pos], `${puzzle.length} chữ cái`].filter(Boolean).join(" · ")}</Text>
            <View style={styles.slots}>
              {board.slots.map((shown, i) => {
                const letter = status === "shown" ? puzzle.word.charAt(i) : letterAt(board, i);
                return (
                  <MockButton
                    key={`${turn.index}-${i}`}
                    accessibilityLabel={letter ? `Ô ${i + 1}: ${letter}` : `Ô trống ${i + 1}`}
                    disabled={!free || shown !== null || board.locked[i]}
                    onPress={() => setTurn({ ...turn, board: unplace(board, i) })}
                    depth={0}
                    style={[styles.slot, slotStyle(i)]}
                  >
                    <Text allowFontScaling={false} style={[styles.letter, puzzle.length > 7 && styles.letterSmall]}>{letter.toUpperCase()}</Text>
                  </MockButton>
                );
              })}
            </View>

            {!dead && !over && status !== "wrong" && (
                <View style={styles.tray}>
                  {board.tiles.map((letter, t) => {
                    const used = board.placed.includes(t);
                    return (
                      <MockButton
                        key={`${turn.index}-${t}`}
                        accessibilityLabel={`Chọn chữ ${letter}`}
                        accessibilityState={{ disabled: used || !free }}
                        disabled={used || !free}
                        onPress={() => put(t)}
                        edge={game.skyDark}
                        style={[styles.tile, used && styles.used]}
                      >
                        <Text allowFontScaling={false} style={styles.letter}>{letter.toUpperCase()}</Text>
                      </MockButton>
                    );
                  })}
                </View>
            )}
          </View>

          <Garden outcomes={outcomes} total={puzzles.length} current={turn.index} />
        </ScrollView>
        <View style={styles.speak}>
          <Mascot mood={status === "right" ? "cheer" : status === "wrong" || status === "shown" ? "sad" : "happy"} size={56} decorative still />
          <View style={styles.bubble}>
            <Text style={styles.meaning}>{puzzle.meaningVi}</Text>
            {turn.example && !over && <Text style={styles.small}>{puzzle.exampleEn.replace(new RegExp(puzzle.word, "gi"), "_____")}</Text>}
          </View>
        </View>
      </View>

      <View style={styles.deck}>
        {dead ? (
          <>
            <Text style={styles.msg} accessibilityRole="alert">Ván này không còn chơi tiếp được.</Text>
            <Button label="Về bản đồ" tone="mint" onPress={onExit} />
          </>
        ) : over ? (
          <>
            <View style={styles.answer}>
              <View style={styles.flex}>
                <Text style={styles.meaning}>{puzzle.word}</Text>
                <Text style={styles.small}>{puzzle.exampleEn}</Text>
              </View>
              <MockButton accessibilityLabel="Nghe lại" onPress={() => speak(puzzle.word)}><Text style={styles.strong}>🔊</Text></MockButton>
            </View>
            <Button label={last ? "Xem khu vườn" : "Trồng cây tiếp theo"} tone="mint" onPress={next} />
          </>
        ) : status === "wrong" ? (
          <>
            <Text style={styles.msg} accessibilityRole="alert">Chưa đúng. Ô đỏ đang sai chữ.</Text>
            <Button label="Giữ chữ đúng, thử lại" tone="mint" onPress={() => setTurn({ ...turn, board: keepCorrect(board, puzzle.word), status: "playing" })} />
            {revealButton}
          </>
        ) : (
          <>
            {retry && (
              <>
                <Text style={styles.msg} accessibilityRole="alert">Mất kết nối.</Text>
                <Button label="Thử lại" tone="mint" onPress={retry.send} />
              </>
            )}
            <View style={styles.tools}>
              <View style={styles.flex}><Button label="🔊 Nghe" note="Miễn phí" onPress={() => speak(puzzle.word)} /></View>
              <View style={styles.flex}><Button label="📖 Ví dụ" note="Miễn phí" onPress={() => setTurn({ ...turn, example: true })} /></View>
              <View style={styles.flex}>
                {hints < 1
                  ? <Button label="Hết gợi ý" note="Cách lấy thêm" tone="sun" onPress={() => setSheet(true)} />
                  : <Button label="Mở 1 chữ" note={noHintLeft ? "Phần còn lại tự ghép" : `Còn ${puzzle.maxHints - turn.hintsUsed} lần`} tone="sun" disabled={noHintLeft || !free} onPress={hint} />}
              </View>
            </View>
            {status === "playing" && revealButton}
          </>
        )}
      </View>
      {status === "right" && !reduce && <Confetti key={turn.index} />}
      {sheet && <HintSheet hints={hints} onClose={() => setSheet(false)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: game.skySoft },
  flex: { flex: 1 },
  hud: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12 },
  strong: { fontSize: 16, fontWeight: "900", color: game.ink },
  bar: { flex: 1, height: 16, borderRadius: 8, overflow: "hidden", backgroundColor: game.line },
  barFill: { height: "100%", backgroundColor: game.sun },
  board: { gap: 10, marginVertical: "auto", padding: 10, paddingVertical: 14, backgroundColor: game.sunSoft, borderRadius: 26 },
  kind: { textAlign: "center" },
  sky: { flex: 1, gap: 8, paddingHorizontal: 10, paddingBottom: 8, overflow: "hidden" },
  scene: { flexGrow: 1, justifyContent: "flex-end", gap: 8, paddingTop: 8 },
  sun: { position: "absolute", top: 14, right: 28, width: 46, height: 46, borderRadius: 23, backgroundColor: "#ffe27a" },
  cloud: { position: "absolute", top: 70, left: 24, width: 72, height: 24, borderRadius: 12, backgroundColor: "#fff", opacity: 0.85 },
  hill: { position: "absolute", left: -60, right: -60, bottom: -70, height: 220, borderTopLeftRadius: 220, borderTopRightRadius: 220, backgroundColor: "#8ddb7c" },
  toast: { alignSelf: "center", paddingHorizontal: 16, paddingVertical: 8, borderRadius: 99, backgroundColor: game.sun, fontSize: 15, fontWeight: "900", color: game.onSun },
  speak: { flexDirection: "row", alignItems: "center", gap: 8 },
  bubble: { flex: 1, paddingHorizontal: 14, paddingVertical: 8, gap: 2, backgroundColor: game.card, borderRadius: 20, borderBottomLeftRadius: 4 },
  small: { fontSize: 13, fontWeight: "700", color: game.muted },
  meaning: { fontSize: 22, fontWeight: "900", color: game.ink },
  deck: { gap: 10, padding: 10, paddingTop: 14, backgroundColor: game.sunSoft, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  slots: { flexDirection: "row", justifyContent: "center", gap: 4 },
  slot: { flex: 1, maxWidth: 50, minHeight: 52, paddingHorizontal: 0, borderRadius: 10 },
  next: { borderColor: game.sky, borderWidth: 3 },
  fixed: { backgroundColor: game.sunSoft, borderColor: game.sunDark },
  right: { backgroundColor: game.mint, borderColor: game.mintDark },
  wrong: { backgroundColor: game.redSoft, borderColor: game.red },
  letter: { fontSize: 24, fontWeight: "900", color: game.ink },
  letterSmall: { fontSize: 18 },
  msg: { fontSize: 15, fontWeight: "800", color: game.ink, textAlign: "center" },
  answer: { flexDirection: "row", alignItems: "center", gap: 10 },
  tools: { flexDirection: "row", gap: 8 },
  tray: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8 },
  tile: { width: 50, minHeight: 54, paddingHorizontal: 0, backgroundColor: game.sky, borderColor: game.sky },
  used: { opacity: 0.2 },
});
