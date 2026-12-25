import { useEffect, useRef } from "react";
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from "react-native";
import { Text } from "./text";
import { pillState, type PillState, type Step } from "../lib/lesson-steps";
import { MIN_TAP, game } from "./theme";

const STATE_WORD: Record<PillState, string> = { done: "đã xem", current: "đang xem", todo: "chưa xem" };
const PILL_WIDTH_GUESS = 64; // only until the pill has been measured

/** Row of pills, one per step: green with a check when done, yellow and named when current, grey otherwise. Tap to jump. */
export function StepPills({ steps, current, onSelect }: { steps: readonly Step[]; current: number; onSelect: (index: number) => void }) {
  const scroll = useRef<ScrollViewInstance>(null);
  const offsets = useRef<Record<number, number>>({});
  const reveal = (index: number) => {
    // Keep the current pill in view on narrow screens, leaving the previous pill peeking.
    const x = offsets.current[index] ?? index * PILL_WIDTH_GUESS;
    scroll.current?.scrollTo({ x: Math.max(0, x - PILL_WIDTH_GUESS), animated: false });
  };
  useEffect(() => reveal(current), [current]);
  return (
    <ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} accessibilityRole="tablist">
      {steps.map((step, i) => {
        const state = pillState(i, current);
        const p = PILLS[state];
        return (
          <Pressable
            key={step.id}
            style={[styles.pill, { backgroundColor: p.bg, borderColor: p.border }]}
            accessibilityRole="tab"
            accessibilityLabel={`Phần ${i + 1}: ${step.title}, ${STATE_WORD[state]}`}
            accessibilityState={{ selected: state === "current" }}
            onLayout={(e) => {
              offsets.current[i] = e.nativeEvent.layout.x;
              if (i === current) reveal(i);
            }}
            onPress={() => onSelect(i)}
          >
            <View style={[styles.dot, { backgroundColor: p.dot }]}>
              <Text style={[styles.dotText, { color: p.dotInk }]}>{state === "done" ? "✓" : i + 1}</Text>
            </View>
            {state === "current" ? <Text style={styles.name} numberOfLines={1}>{step.title}</Text> : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const PILLS: Record<PillState, { bg: string; border: string; dot: string; dotInk: string }> = {
  done: { bg: game.mintSoft, border: game.mint, dot: game.mint, dotInk: game.onMint },
  current: { bg: game.sunSoft, border: game.sun, dot: game.sun, dotInk: game.onSun },
  todo: { bg: game.card, border: game.line, dot: game.line, dotInk: game.muted },
};

const styles = StyleSheet.create({
  row: { gap: 8, paddingVertical: 2, paddingRight: 8 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: MIN_TAP,
    minWidth: MIN_TAP,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  dot: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  dotText: { fontSize: 14, fontWeight: "900" },
  name: { maxWidth: 150, fontSize: 16, fontWeight: "800", color: game.ink, paddingRight: 4 },
});
