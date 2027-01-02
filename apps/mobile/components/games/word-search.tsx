import { useEffect, useRef, useState } from "react";
import { Animated, AppState, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import * as Speech from "expo-speech";
import { clueFor, roundDurationMs, type WordSearchEntry, type WordSearchLevel, type WordSearchRound } from "@ielts/shared";

import { findWord, spell, type BoardCell } from "../../lib/word-search";
import { useReduceMotion } from "../../lib/use-reduce-motion";
import { confirmLeave, useRunGuard } from "../../lib/use-run-guard";
import { Mascot } from "../practice/mascot";
import { Text } from "../text";
import { game } from "../theme";
import { WordSearchBoard, type FoundLine } from "./word-search-board";
import { clock, mock, MockButton, speak, TwoColumns } from "./word-search-ui";

/** Time to see the last word before the result replaces the board. */
const RESULT_DELAY_MS = 1400;
const BAR_MS = 400;

/** What a finished ván hands back: the words to send and what the result screen shows. */
export type WordSearchSummary = { foundWords: string[]; helped: string[]; durationMs: number; seconds: number };

/** The clue as a screen reader says it: the same hint the card shows. */
const spokenClue = (level: WordSearchLevel, { word, meaningVi }: WordSearchEntry): string => {
  if (level === "easy") return `Nghĩa: ${meaningVi}, từ ${word}`;
  const start = level === "mid" ? `, bắt đầu bằng ${word[0]}` : "";
  return `Nghĩa: ${meaningVi}, ${word.length} chữ cái${start}`;
};

type Found = FoundLine & { word: string };
/** What the strip above the board says; `idle` shows the last word found, or how to play. */
type Note = { kind: "idle" } | { kind: "live"; text: string } | { kind: "miss"; text: string } | { kind: "hint"; word: WordSearchEntry };

interface Props {
  round: WordSearchRound;
  onFinish: (summary: WordSearchSummary) => void;
  onExit: () => void;
  onRunningChange?: (running: boolean) => void;
}

export function WordSearchPlay({ round, onFinish, onExit, onRunningChange }: Props) {
  useRunGuard(true, () => confirmLeave(onExit), onRunningChange);
  const { width, height } = useWindowDimensions();
  const startedAt = useRef(Date.now());
  const [found, setFound] = useState<Found[]>([]);
  const [helped, setHelped] = useState<string[]>([]);
  const [hinted, setHinted] = useState<{ entry: WordSearchEntry; turn: number } | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [note, setNote] = useState<Note>({ kind: "idle" });
  const [shown, setShown] = useState<WordSearchEntry | null>(null);
  const [dragging, setDragging] = useState(false);
  const [summary, setSummary] = useState<WordSearchSummary | null>(null);
  const finish = useRef(onFinish);
  finish.current = onFinish;

  // The clock only counts while the app is on screen.
  useEffect(() => {
    if (summary) return;
    const timer = setInterval(() => {
      if (AppState.currentState !== "background") setSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [summary]);

  useEffect(() => {
    if (!summary) return;
    const timer = setTimeout(() => finish.current(summary), RESULT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [summary]);

  useEffect(() => () => void Speech.stop(), []);

  const show = (entry: WordSearchEntry): void => {
    speak(entry.word);
    setShown(entry);
    setNote({ kind: "idle" });
  };

  const select = (cells: BoardCell[]): void => {
    const entry = findWord(round, found.map((f) => f.word), cells);
    if (!entry) {
      setNote(cells.length > 1 ? { kind: "miss", text: spell(round, cells) } : { kind: "idle" });
      return;
    }
    show(entry);
    setHinted(null);
    const next = [...found, { word: entry.word, from: cells[0]!, to: cells.at(-1)! }];
    setFound(next);
    if (next.length === round.entries.length) {
      setSummary({ foundWords: next.map((f) => f.word), helped, durationMs: roundDurationMs(startedAt.current, Date.now()), seconds });
    }
  };

  const hint = (): void => {
    const entry = round.entries.find((e) => !found.some((f) => f.word === e.word));
    if (!entry) return;
    setHinted((h) => ({ entry, turn: (h?.turn ?? 0) + 1 }));
    if (!helped.includes(entry.word)) setHelped([...helped, entry.word]);
    setNote({ kind: "hint", word: entry });
  };

  return (
    <ScrollView contentContainerStyle={styles.content} scrollEnabled={!dragging}>
      <View style={styles.top}>
        <MockButton accessibilityLabel="Thoát ván" onPress={onExit} style={styles.icon}>
          <Text style={styles.iconText}>✕</Text>
        </MockButton>
        <ProgressBar share={found.length / round.entries.length} />
        <Text style={styles.num}>{`${found.length}/${round.entries.length}`}</Text>
        <Text style={styles.num}>{clock(seconds)}</Text>
      </View>
      <View style={styles.strip} accessibilityLiveRegion="polite">
        <Strip note={note} shown={shown} />
      </View>
      <WordSearchBoard
        round={round}
        screenWidth={width}
        screenHeight={height}
        found={found}
        hint={hinted ? { cell: [hinted.entry.row, hinted.entry.col], turn: hinted.turn } : null}
        onSelecting={(cells) => setNote(cells.length > 0 ? { kind: "live", text: spell(round, cells) } : { kind: "idle" })}
        onSelect={select}
        onDragging={setDragging}
      />
      <TwoColumns
        gap={8}
        items={round.entries.map((e) => {
          const index = found.findIndex((f) => f.word === e.word);
          const got = index >= 0;
          const color = mock.found[index % mock.found.length];
          return (
            <MockButton
              key={e.word}
              accessibilityLabel={got ? `Đã tìm thấy ${e.word}, nghe phát âm` : spokenClue(round.level, e)}
              onPress={() => got && show(e)}
              depth={got ? 0 : 4}
              style={[styles.clue, got && { backgroundColor: color!, borderColor: color! }]}
            >
              <Text style={[styles.clueMeaning, got && styles.clueGot]}>{e.meaningVi}</Text>
              <Text style={[styles.clueWord, got && styles.clueFound]}>{got ? `${e.word} 🔊` : clueFor(round.level, e.word)}</Text>
            </MockButton>
          );
        })}
      />
      <MockButton accessibilityLabel="💡 Gợi ý một từ" onPress={hint}>
        <Text style={styles.toolText}>💡 Gợi ý một từ</Text>
      </MockButton>
    </ScrollView>
  );
}

function ProgressBar({ share }: { share: number }) {
  const reduce = useReduceMotion();
  const value = useRef(new Animated.Value(share)).current;
  useEffect(() => {
    if (reduce) {
      value.setValue(share);
      return;
    }
    const grow = Animated.timing(value, { toValue: share, duration: BAR_MS, useNativeDriver: true });
    grow.start();
    return () => grow.stop();
  }, [share, reduce, value]);
  return (
    <View style={styles.bar}>
      <Animated.View style={[styles.barFill, { transform: [{ scaleX: value }] }]} />
    </View>
  );
}

function Strip({ note, shown }: { note: Note; shown: WordSearchEntry | null }) {
  if (note.kind === "live") return <Text style={styles.live}>{note.text.toUpperCase()}</Text>;
  if (note.kind === "miss") return <Text style={styles.stripTitle}>{`“${note.text}” không có trong danh sách. Thử lại nhé.`}</Text>;
  if (note.kind === "hint") {
    return (
      <View style={styles.stripText}>
        <Text style={styles.stripTitle}>{`Tìm chữ “${note.word.word[0]!.toUpperCase()}” đang nhấp nháy`}</Text>
        <Text style={styles.stripSmall}>{`Từ có nghĩa: ${note.word.meaningVi}`}</Text>
      </View>
    );
  }
  return (
    <>
      <Mascot mood={shown ? "cheer" : "happy"} size={52} decorative still />
      <View style={styles.stripText}>
        {shown ? (
          <Text style={styles.stripLine}>
            <Text style={styles.stripTitle}>{shown.word}</Text>
            {` · ${shown.meaningVi}`}
          </Text>
        ) : (
          <Text style={styles.stripTitle}>Kéo ngón tay qua các chữ cái</Text>
        )}
        <Text style={styles.stripSmall}>{shown ? shown.exampleEn : "hoặc chạm chữ đầu rồi chạm chữ cuối"}</Text>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  content: { width: "100%", maxWidth: 460, alignSelf: "center", padding: 16, gap: 12 },
  top: { flexDirection: "row", alignItems: "center", gap: 10 },
  icon: { width: 48, paddingHorizontal: 0 },
  iconText: { fontSize: 20, fontWeight: "800", color: game.ink },
  bar: { flex: 1, height: 16, borderRadius: 9, backgroundColor: game.line, overflow: "hidden" },
  barFill: { width: "100%", height: "100%", backgroundColor: game.mint, transformOrigin: "left" },
  num: { minWidth: 34, textAlign: "right", fontSize: 14, fontWeight: "900", color: mock.muted, fontVariant: ["tabular-nums"] },
  strip: { minHeight: 64, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  stripText: { flexShrink: 1, alignItems: "center" },
  stripLine: { fontSize: 16, lineHeight: 25, fontWeight: "600", color: game.ink, textAlign: "center" },
  stripTitle: { flexShrink: 1, fontSize: 20, lineHeight: 25, fontWeight: "900", color: game.ink, textAlign: "center" },
  stripSmall: { fontSize: 13, lineHeight: 17, fontWeight: "600", color: mock.muted, textAlign: "center" },
  live: { fontSize: 28, fontWeight: "900", letterSpacing: 4, color: game.ink },
  clue: { flexGrow: 1, minHeight: 56, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, alignItems: "flex-start" },
  clueMeaning: { fontSize: 15, lineHeight: 18, fontWeight: "800", color: game.ink },
  clueGot: { color: mock.on },
  clueWord: { fontSize: 14, lineHeight: 17, fontWeight: "800", color: mock.muted, letterSpacing: 1, fontVariant: ["tabular-nums"] },
  clueFound: { fontSize: 16, lineHeight: 19, fontWeight: "900", color: mock.on, letterSpacing: 0 },
  toolText: { fontSize: 15, fontWeight: "800", color: game.ink, textAlign: "center" },
});
