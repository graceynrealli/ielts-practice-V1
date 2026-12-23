import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import * as Speech from "expo-speech";
import {
  clueFor, createRng, rememberRecent, VOCAB_TOPIC_LABELS, WORD_SEARCH_LEVELS, wordSearchStars,
  type WordSearchLevel,
} from "@ielts/shared";

import { dealRound, spell, findWord, topicCounts, WORDS, type BoardCell, type SearchRound, type SearchWord } from "../../lib/word-search";
import { GameButton } from "../practice/game-button";
import { Mascot } from "../practice/mascot";
import { Text } from "../text";
import { game, MIN_TAP } from "../theme";
import { FOUND_COLORS, WordSearchBoard, type FoundLine } from "./word-search-board";

const LEVELS: Record<WordSearchLevel, { name: string; text: string }> = {
  easy: { name: "Dễ", text: "Thấy sẵn từ tiếng Anh. Chỉ nằm ngang và dọc." },
  mid: { name: "Vừa", text: "Đọc nghĩa, biết chữ đầu. Có thêm đường chéo." },
  hard: { name: "Khó", text: "Chỉ có nghĩa và số chữ. Đủ 8 hướng." },
};
const RESULT_DELAY_MS = 1400;

const speak = (word: string): void => Speech.speak(word, { language: "en-US", rate: 0.85 });
const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/** The clue as a screen reader says it: the same hint the card shows. */
const spokenClue = (level: WordSearchLevel, { word, meaningVi }: SearchWord): string => {
  if (level === "easy") return `Nghĩa: ${meaningVi}, từ ${word}`;
  const start = level === "mid" ? `, bắt đầu bằng ${word[0]}` : "";
  return `Nghĩa: ${meaningVi}, ${word.length} chữ cái${start}`;
};

type Found = FoundLine & { word: string };
type Play = { round: SearchRound; found: Found[]; helped: string[]; hint: BoardCell | null; seconds: number };
/** What the strip above the board says. */
type Note = { kind: "start" } | { kind: "live"; text: string } | { kind: "word"; word: SearchWord } | { kind: "miss"; text: string } | { kind: "hint"; word: SearchWord };

interface Props {
  onExit: () => void;
  /** Fixes the deal (tests). */
  seed?: number;
}

export function WordSearchScreen({ onExit, seed }: Props) {
  const { width } = useWindowDimensions();
  const rng = useRef(createRng(seed ?? Math.floor(Math.random() * 0x7fffffff))).current;
  const seen = useRef<string[]>([]);
  const [level, setLevel] = useState<WordSearchLevel>("easy");
  const [topic, setTopic] = useState<string | null>(null);
  const [screen, setScreen] = useState<"home" | "play" | "end">("home");
  const [play, setPlay] = useState<Play | null>(null);
  const [note, setNote] = useState<Note>({ kind: "start" });
  const [dragging, setDragging] = useState(false);

  const done = play !== null && play.found.length === play.round.words.length;

  useEffect(() => {
    if (screen !== "play" || done) return;
    const timer = setInterval(() => setPlay((p) => p && { ...p, seconds: p.seconds + 1 }), 1000);
    return () => clearInterval(timer);
  }, [screen, done]);

  useEffect(() => {
    if (screen !== "play" || !done) return;
    const timer = setTimeout(() => setScreen("end"), RESULT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [screen, done]);

  useEffect(() => () => void Speech.stop(), []);

  const start = (): void => {
    const round = dealRound(level, topic, rng, seen.current);
    if (!round) return;
    seen.current = rememberRecent(seen.current, round.words.map((w) => w.word), WORDS.length);
    setPlay({ round, found: [], helped: [], hint: null, seconds: 0 });
    setNote({ kind: "start" });
    setScreen("play");
  };

  const select = (cells: BoardCell[]): void => {
    if (!play) return;
    const word = findWord(play.round, play.found.map((f) => f.word), cells);
    if (!word) {
      setNote(cells.length > 1 ? { kind: "miss", text: spell(play.round, cells) } : { kind: "start" });
      return;
    }
    speak(word.word);
    const hinted = play.hint && play.hint[0] === word.row && play.hint[1] === word.col;
    setPlay({ ...play, found: [...play.found, { word: word.word, from: cells[0]!, to: cells.at(-1)! }], hint: hinted ? null : play.hint });
    setNote({ kind: "word", word });
  };

  const hint = (): void => {
    if (!play) return;
    const word = play.round.words.find((w) => !play.found.some((f) => f.word === w.word));
    if (!word) return;
    setPlay({ ...play, hint: [word.row, word.col], helped: play.helped.includes(word.word) ? play.helped : [...play.helped, word.word] });
    setNote({ kind: "hint", word });
  };

  if (screen === "home" || !play) {
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable accessibilityRole="button" accessibilityLabel="Đóng" onPress={onExit} style={styles.close}>
          <Text style={styles.closeText}>✕</Text>
        </Pressable>
        <View style={styles.hero}>
          <Mascot mood="happy" size={84} decorative />
          <View style={styles.flex}>
            <Text style={styles.title}>Tìm từ</Text>
            <Text style={styles.sub}>Đọc nghĩa, khoanh từ tiếng Anh trong bảng chữ.</Text>
          </View>
        </View>
        <Text style={styles.heading}>Độ khó</Text>
        {(Object.keys(LEVELS) as WordSearchLevel[]).map((key) => (
          <Option key={key} title={`${LEVELS[key].name} · ${WORD_SEARCH_LEVELS[key].count} từ`} text={LEVELS[key].text} selected={level === key} onPress={() => setLevel(key)} />
        ))}
        <Text style={styles.heading}>Chủ đề</Text>
        <View style={styles.grid}>
          <Option half title="Trộn tất cả" text={`${WORDS.length} từ`} selected={topic === null} onPress={() => setTopic(null)} />
          {topicCounts().map(({ key, count }) => (
            <Option half key={key} title={VOCAB_TOPIC_LABELS[key] ?? key} text={`${count} từ`} selected={topic === key} onPress={() => setTopic(key)} />
          ))}
        </View>
        <GameButton label="Bắt đầu chơi" onPress={start} />
      </ScrollView>
    );
  }

  const { round, found, helped, seconds } = play;
  if (screen === "end") {
    const stars = wordSearchStars(helped.length);
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.center}>
          <Mascot mood="cheer" size={110} decorative />
          <Text accessibilityLabel={`${stars} sao`} style={styles.stars}>{"★".repeat(stars) + "☆".repeat(3 - stars)}</Text>
          <Text style={styles.title}>{`Tìm đủ ${round.words.length} từ`}</Text>
          <Text style={styles.sub}>{`${LEVELS[round.level].name} · ${clock(seconds)} · ${helped.length ? `${helped.length} lần gợi ý` : "không cần gợi ý"}`}</Text>
        </View>
        {round.words.map((w) => (
          <Pressable key={w.word} accessibilityRole="button" accessibilityLabel={`Nghe ${w.word}`} onPress={() => speak(w.word)} style={styles.option}>
            <Text style={styles.optionTitle}>{`${w.word} · ${w.meaningVi}  🔊`}</Text>
            <Text style={styles.optionText}>{helped.includes(w.word) ? `${w.exampleEn} · đã dùng gợi ý` : w.exampleEn}</Text>
          </Pressable>
        ))}
        <GameButton label="Ván mới" onPress={start} />
        <GameButton label="Đổi độ khó, chủ đề" tone="plain" onPress={() => setScreen("home")} />
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.content} scrollEnabled={!dragging}>
      <View style={styles.top}>
        <Pressable accessibilityRole="button" accessibilityLabel="Thoát ván" onPress={() => setScreen("home")} style={styles.close}>
          <Text style={styles.closeText}>✕</Text>
        </Pressable>
        <View style={styles.bar}>
          <View style={[styles.barFill, { width: `${(found.length / round.words.length) * 100}%` }]} />
        </View>
        <Text style={styles.count}>{`${found.length}/${round.words.length}`}</Text>
        <Text style={styles.count}>{clock(seconds)}</Text>
      </View>
      <View style={styles.strip} accessibilityLiveRegion="polite">
        <NoteView note={note} />
      </View>
      <WordSearchBoard
        round={round}
        screenWidth={width}
        found={found}
        hint={play.hint}
        onSelecting={(cells) => cells.length > 0 && setNote({ kind: "live", text: spell(round, cells) })}
        onSelect={select}
        onDragging={setDragging}
      />
      <View style={styles.grid}>
        {round.words.map((w) => {
          const index = found.findIndex((f) => f.word === w.word);
          const got = index >= 0;
          return (
            <Pressable
              key={w.word}
              accessibilityRole="button"
              accessibilityLabel={got ? `Đã tìm thấy ${w.word}, nghe phát âm` : spokenClue(round.level, w)}
              onPress={() => {
                if (!got) return;
                speak(w.word);
                setNote({ kind: "word", word: w });
              }}
              style={[styles.option, styles.half, got && { backgroundColor: FOUND_COLORS[index % FOUND_COLORS.length], borderColor: FOUND_COLORS[index % FOUND_COLORS.length] }]}
            >
              <Text style={styles.clueMeaning}>{w.meaningVi}</Text>
              <Text style={[styles.clueWord, got && styles.clueFound]}>{got ? `${w.word} 🔊` : clueFor(round.level, w.word)}</Text>
            </Pressable>
          );
        })}
      </View>
      <GameButton label="💡 Gợi ý một từ" tone="plain" small onPress={hint} />
    </ScrollView>
  );
}

function NoteView({ note }: { note: Note }) {
  if (note.kind === "live") return <Text style={styles.live}>{note.text.toUpperCase()}</Text>;
  if (note.kind === "miss") return <Text style={styles.noteTitle}>{`“${note.text}” không có trong danh sách. Thử lại nhé.`}</Text>;
  const [title, text] =
    note.kind === "word" ? [`${note.word.word} · ${note.word.meaningVi}`, note.word.exampleEn]
    : note.kind === "hint" ? [`Tìm chữ “${note.word.word[0]!.toUpperCase()}” đang nhấp nháy`, `Từ có nghĩa: ${note.word.meaningVi}`]
    : ["Kéo ngón tay qua các chữ cái", "hoặc chạm chữ đầu rồi chạm chữ cuối"];
  return (
    <View style={styles.center}>
      <Text style={styles.noteTitle}>{title}</Text>
      <Text style={styles.optionText}>{text}</Text>
    </View>
  );
}

function Option({ title, text, selected, half, onPress }: { title: string; text: string; selected: boolean; half?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${text}`}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.option, half && styles.half, selected && styles.selected]}
    >
      <Text style={styles.optionTitle}>{title}</Text>
      <Text style={styles.optionText}>{text}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12 },
  flex: { flex: 1 },
  center: { alignItems: "center", gap: 4 },
  hero: { flexDirection: "row", alignItems: "center", gap: 14 },
  title: { fontSize: 28, fontWeight: "900", color: game.ink, textAlign: "center" },
  sub: { fontSize: 15, fontWeight: "600", color: game.muted },
  heading: { fontSize: 16, fontWeight: "900", color: game.ink },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 8 },
  option: { backgroundColor: game.card, borderWidth: 2, borderBottomWidth: 4, borderColor: game.line, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, minHeight: MIN_TAP },
  half: { width: "48.5%" },
  selected: { backgroundColor: game.sunSoft, borderColor: game.sunDark },
  optionTitle: { fontSize: 16, fontWeight: "900", color: game.ink },
  optionText: { fontSize: 13, fontWeight: "600", color: game.muted, textAlign: "left" },
  top: { flexDirection: "row", alignItems: "center", gap: 10 },
  close: { width: MIN_TAP, height: MIN_TAP, alignItems: "center", justifyContent: "center", backgroundColor: game.card, borderWidth: 2, borderColor: game.line, borderRadius: 14 },
  closeText: { fontSize: 20, fontWeight: "900", color: game.ink },
  bar: { flex: 1, height: 14, borderRadius: 7, backgroundColor: game.line, overflow: "hidden" },
  barFill: { height: "100%", backgroundColor: game.mint },
  count: { fontSize: 14, fontWeight: "900", color: game.muted, fontVariant: ["tabular-nums"] },
  strip: { minHeight: 52, alignItems: "center", justifyContent: "center" },
  live: { fontSize: 28, fontWeight: "900", letterSpacing: 4, color: game.ink },
  noteTitle: { fontSize: 18, fontWeight: "900", color: game.ink, textAlign: "center" },
  clueMeaning: { fontSize: 15, fontWeight: "800", color: game.ink },
  clueWord: { fontSize: 14, fontWeight: "800", color: game.muted, letterSpacing: 1 },
  clueFound: { fontSize: 16, fontWeight: "900", color: game.ink, letterSpacing: 0 },
  stars: { fontSize: 40, color: game.sunDark, letterSpacing: 6 },
});
