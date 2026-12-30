import { DEFAULT_MEMORY_STYLE, MEMORY_RULES, memoryCellSize, memoryReview, memoryStage, memoryStars, type MemoryCard, type MemoryGameState, type MemoryStyle, type RoundResult } from "@ielts/shared";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { useMemoryGame } from "../../lib/use-memory-game";
import { GameButton } from "../practice/game-button";
import { Mascot, type Mood } from "../practice/mascot";
import { Text } from "../text";
import { MemoryTile } from "./memory-card";
import { MIN_TAP, game, radius } from "../theme";

/** Lets the last animation play before the result is sent. */
const FINISH_AFTER_MS = 900;
const SIDE = 16;
/** Header, mascot line and footer around the board. */
const CHROME_HEIGHT = 230;
const FELT_PAD = 18;

const buddy = (s: MemoryGameState): { mood: Mood; text: string } => {
  if (s.phase === "peek") return { mood: "happy", text: "Nhớ vị trí nhé!" };
  if (s.phase === "miss") return { mood: "sad", text: "Chưa khớp, nhớ chỗ nhé." };
  if (s.streak >= 3) return { mood: "cheer", text: `Đúng ${s.streak} cặp liền!` };
  if (s.streak > 0) return { mood: "cheer", text: "Đúng rồi!" };
  return { mood: "happy", text: "Lật hai thẻ: một từ, một nghĩa." };
};

export function MemoryGame({ boards, look = DEFAULT_MEMORY_STYLE, onFinish, onExit, duel }: { boards: MemoryCard[][]; look?: MemoryStyle; onFinish: (end: MemoryGameState) => void; onExit: () => void; duel?: ReactNode }) {
  const { state, started, paused, start, pause, resume, flip } = useMemoryGame(boards);
  const sent = useRef(false);
  // A first guess until the board area has been measured.
  const window = useWindowDimensions();
  const [space, setSpace] = useState({ width: window.width - 2 * SIDE, height: window.height - CHROME_HEIGHT });
  const over = state.phase === "over";

  useEffect(() => {
    if (!over || sent.current) return;
    const timer = setTimeout(() => {
      sent.current = true;
      onFinish(state);
    }, FINISH_AFTER_MS);
    return () => clearTimeout(timer);
  }, [over, state, onFinish]);

  const cards = state.boards[state.board] ?? [];
  const { cols } = memoryStage(state.board);
  const rows = Array.from({ length: cards.length / cols }, (_, r) => cards.slice(r * cols, (r + 1) * cols));
  const gap = look === "hive" ? 4 : 8;
  const pad = look === "table" ? FELT_PAD : 0;
  const size = memoryCellSize(look, { width: space.width - 2 * pad, height: space.height - 2 * pad }, cols, rows.length, gap);
  const { mood, text } = buddy(state);
  const seconds = Math.ceil(state.timeMs / 1000);
  const banner = state.phase === "cleared" ? `Sạch bàn! +${MEMORY_RULES.boardBonus}` : started && state.phase === "peek" ? String(Math.ceil(state.phaseMs / 1000)) : null;

  if (!started) {
    return (
      <View style={styles.center}>
        <Mascot mood="cheer" size={128} decorative />
        <Text style={styles.title}>Lật thẻ</Text>
        <Text style={styles.lead}>Nhìn thật nhanh, rồi lật từng đôi: một từ tiếng Anh, một nghĩa tiếng Việt.</Text>
        <View style={styles.full}>
          <GameButton label="Bắt đầu" onPress={start} />
          {duel}
          <GameButton label="Để sau" tone="plain" onPress={onExit} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.hud}>
        <Pressable accessibilityRole="button" accessibilityLabel="Tạm dừng" onPress={pause} style={styles.icon}>
          <Text style={styles.iconText}>❚❚</Text>
        </Pressable>
        <View style={styles.time} accessibilityLabel={`Còn ${seconds} giây`}>
          <View style={[styles.timeFill, state.timeMs <= MEMORY_RULES.warnMs && styles.timeWarn, { width: `${(state.timeMs / MEMORY_RULES.durationMs) * 100}%` }]} />
          <Text style={styles.timeText}>{seconds}</Text>
        </View>
        <Text style={styles.score} accessibilityLabel={`Điểm ${state.score}`}>{state.score}</Text>
      </View>
      <View style={styles.buddy}>
        <Mascot mood={mood} size={58} decorative />
        <Text style={styles.bubble} accessibilityLiveRegion="polite">{text}</Text>
        {state.streak > 1 && <Text style={styles.combo}>x{state.streak}</Text>}
      </View>
      <View style={styles.stage} onLayout={(e) => setSpace(e.nativeEvent.layout)}>
        <View key={state.board} style={[styles.board, look === "table" && styles.felt, { gap: look === "hive" ? -size.height / 4 + gap : gap }]}>
          {rows.map((row, r) => (
            <View
              key={r}
              style={[styles.row, { gap }, look === "hive" && (r % 2 ? { paddingLeft: (size.width + gap) / 2 } : { paddingRight: (size.width + gap) / 2 })]}
            >
              {row.map((card, c) => {
                const matched = state.matched.includes(card.wordId);
                return (
                  <MemoryTile
                    key={card.cardId}
                    look={look}
                    size={size}
                    card={card}
                    index={r * cols + c}
                    matched={matched}
                    up={matched || state.phase === "peek" || state.open.includes(card.cardId)}
                    miss={state.phase === "miss" && state.open.includes(card.cardId)}
                    onPress={() => flip(card.cardId)}
                  />
                );
              })}
            </View>
          ))}
        </View>
      </View>
      <View style={styles.foot}>
        <Text style={styles.muted}>Bàn {state.board + 1}</Text>
        <Text style={styles.muted}>Đã ghép {state.matched.length} cặp</Text>
      </View>
      {banner && (
        <View style={styles.banner} pointerEvents="none">
          <Text style={styles.bannerText}>{banner}</Text>
        </View>
      )}
      {paused && !over && (
        <View style={[styles.center, styles.overlay]}>
          <Mascot mood="happy" size={128} decorative />
          <Text style={styles.title}>Tạm dừng</Text>
          <View style={styles.full}>
            <GameButton label="Chơi tiếp" onPress={resume} />
            <GameButton label="Thoát ván" tone="plain" onPress={onExit} />
          </View>
        </View>
      )}
    </View>
  );
}

const xpText = (result: RoundResult): string => {
  if (result.reason === "too_fast") return "Ván này quá nhanh nên chưa được tính XP.";
  if (result.reason === "incomplete") return `Ghép ít nhất ${MEMORY_RULES.stages[0].pairs} cặp để được XP.`;
  if (result.xpEarned > result.xpAwarded) return `+${result.xpAwarded} XP. Hôm nay bạn đã đạt trần XP từ game.`;
  return `+${result.xpAwarded} XP (${result.dailyXpToday}/${result.dailyCap} hôm nay)`;
};

export function MemoryResult({ end, result, onAgain, onExit }: { end: MemoryGameState; result: RoundResult; onAgain: () => void; onExit: () => void }) {
  const pairs = end.matched.length;
  const stars = memoryStars(pairs);
  const stats = [[end.score, "điểm"], [pairs, "cặp đã ghép"], [end.bestStreak, "chuỗi dài nhất"]] as const;
  return (
    <ScrollView contentContainerStyle={styles.result}>
      <Mascot mood={stars ? "cheer" : "happy"} size={128} decorative />
      <Text style={styles.title}>{stars === 3 ? "Xuất sắc!" : stars ? "Giỏi lắm!" : "Thử lại nhé!"}</Text>
      <View style={styles.stars} accessible accessibilityLabel={`${stars} trên 3 sao`}>
        {[0, 1, 2].map((i) => <Text key={i} style={[styles.star, i < stars && styles.starOn]}>★</Text>)}
      </View>
      <View style={styles.stats}>
        {stats.map(([value, label]) => (
          <View key={label} style={styles.stat}>
            <Text style={styles.statValue}>{value}</Text>
            <Text style={styles.muted}>{label}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.lead}>{xpText(result)}</Text>
      <View style={styles.full}>
        <GameButton label="Chơi ván mới" onPress={onAgain} />
        <GameButton label="Về danh sách game" tone="plain" onPress={onExit} />
      </View>
      {memoryReview(end).map((item) => (
        <View key={item.wordId} style={[styles.review, item.missed && styles.reviewMissed]} accessible accessibilityLabel={`${item.word}: ${item.meaning}${item.missed ? ", cần ôn" : ""}`}>
          <Text style={styles.reviewWord}>{item.word}</Text>
          <Text style={styles.reviewMeaning}>{item.meaning}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 16, paddingVertical: 8, gap: 10 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14, padding: 24, backgroundColor: game.bg },
  overlay: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
  full: { alignSelf: "stretch", gap: 10 },
  title: { fontSize: 32, fontWeight: "900", color: game.ink },
  lead: { fontSize: 17, fontWeight: "700", color: game.muted, textAlign: "center" },
  muted: { fontSize: 14, fontWeight: "700", color: game.muted },
  hud: { flexDirection: "row", alignItems: "center", gap: 10 },
  icon: { width: MIN_TAP, height: MIN_TAP, alignItems: "center", justifyContent: "center", backgroundColor: game.card, borderWidth: 2, borderBottomWidth: 5, borderColor: game.line, borderRadius: 14 },
  iconText: { fontSize: 14, color: game.ink },
  time: { flex: 1, height: 22, justifyContent: "center", overflow: "hidden", backgroundColor: game.card, borderWidth: 2, borderColor: game.line, borderRadius: radius.pill },
  timeFill: { position: "absolute", left: 0, top: 0, bottom: 0, backgroundColor: game.mint },
  timeWarn: { backgroundColor: game.red },
  timeText: { fontSize: 12, fontWeight: "900", color: game.ink, textAlign: "center" },
  score: { minWidth: 56, fontSize: 22, fontWeight: "900", color: game.ink, textAlign: "right" },
  buddy: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 62 },
  bubble: { flex: 1, padding: 10, fontSize: 15, fontWeight: "800", color: game.ink, backgroundColor: game.card, borderWidth: 2, borderColor: game.line, borderRadius: radius.card },
  combo: { paddingHorizontal: 10, paddingVertical: 6, fontWeight: "900", color: game.onSun, backgroundColor: game.sun, borderRadius: 14 },
  stage: { flex: 1, alignItems: "center", justifyContent: "center" },
  board: { alignItems: "center" },
  row: { flexDirection: "row" },
  felt: { padding: FELT_PAD, backgroundColor: "#1f7a50", borderWidth: 7, borderColor: "#a9713f", borderRadius: 28, margin: -7 },
  foot: { flexDirection: "row", justifyContent: "space-between" },
  banner: { position: "absolute", left: 0, right: 0, top: "42%", alignItems: "center" },
  bannerText: { paddingHorizontal: 26, paddingVertical: 12, fontSize: 26, fontWeight: "900", color: game.onSun, backgroundColor: game.sun, borderRadius: 22, overflow: "hidden" },
  result: { alignItems: "center", gap: 12, padding: 24 },
  stars: { flexDirection: "row", gap: 8 },
  star: { fontSize: 44, color: game.line },
  starOn: { color: game.sun },
  stats: { flexDirection: "row", gap: 8, alignSelf: "stretch" },
  stat: { flex: 1, alignItems: "center", padding: 8, backgroundColor: game.card, borderWidth: 2, borderColor: game.line, borderRadius: radius.card },
  statValue: { fontSize: 22, fontWeight: "900", color: game.ink },
  review: { alignSelf: "stretch", flexDirection: "row", justifyContent: "space-between", gap: 12, padding: 12, backgroundColor: game.card, borderWidth: 2, borderColor: game.line, borderRadius: 14 },
  reviewMissed: { backgroundColor: game.redSoft, borderColor: game.red },
  reviewWord: { fontSize: 16, fontWeight: "900", color: game.ink },
  reviewMeaning: { flexShrink: 1, fontSize: 16, fontWeight: "700", color: game.ink, textAlign: "right" },
});
