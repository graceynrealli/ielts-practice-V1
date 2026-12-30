import { useEffect, useRef, useState } from "react";
import { Animated, StyleSheet, View, type GestureResponderEvent } from "react-native";
import { snapSelection, type WordSearchRound } from "@ielts/shared";

import type { BoardCell } from "../../lib/word-search";
import { useReduceMotion } from "../../lib/use-reduce-motion";
import { Text } from "../text";
import { game } from "../theme";
import { mock } from "./word-search-ui";

const BORDER = 2;
const PADDING = 6;
/** From the board's outer edge, where locationX/Y start, to the first cell. */
const INSET = BORDER + PADDING;
const SCREEN_MARGIN = 16;
const MAX_COLUMN = 460;
const MIN_BOARD = 320;
const BOARD_HEIGHT_SHARE = 0.52;
/** A finger must travel this share of a cell before a touch counts as a drag, so a shaky tap stays a tap. */
const DRAG_THRESHOLD = 0.5;
const BLINK_MS = 700;
const BLINKS = 4;
const HOP_MS = 450;
const HOP_STEP_MS = 45;

export const boardMetrics = (screenWidth: number, screenHeight: number, size: number): { width: number; padding: number; cell: number } => {
  const column = Math.min(screenWidth, MAX_COLUMN) - SCREEN_MARGIN * 2;
  const width = Math.max(Math.min(column, screenHeight * BOARD_HEIGHT_SHARE), Math.min(column, MIN_BOARD));
  return { width, padding: INSET, cell: (width - INSET * 2) / size };
};

/** `color` overrides the colour a found word gets from its place in the list. */
export type FoundLine = { from: BoardCell; to: BoardCell; color?: string };

const cellsOf = ({ from, to }: FoundLine): BoardCell[] => {
  const steps = Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]));
  return Array.from({ length: steps + 1 }, (_, i): BoardCell => [from[0] + Math.sign(to[0] - from[0]) * i, from[1] + Math.sign(to[1] - from[1]) * i]);
};

interface Props {
  round: Pick<WordSearchRound, "size" | "cells">;
  screenWidth: number;
  screenHeight: number;
  found: readonly FoundLine[];
  /** `turn` restarts the blinking when the same cell is hinted again. */
  hint: { cell: BoardCell; turn: number } | null;
  /** Every change of the line being picked, so the screen can show the letters. */
  onSelecting: (cells: BoardCell[]) => void;
  onSelect: (cells: BoardCell[]) => void;
  onDragging: (dragging: boolean) => void;
  /** A board to look at: it takes no touches and offers a screen reader nothing to press. */
  readOnly?: boolean;
}

/** A rounded bar from the centre of one cell to the centre of another. */
function Capsule({ from, to, color, cell }: FoundLine & { color: string; cell: number }) {
  const dx = (to[1] - from[1]) * cell;
  const dy = (to[0] - from[0]) * cell;
  const thickness = cell * 0.82;
  const length = Math.hypot(dx, dy) + thickness;
  return (
    <View
      style={{
        position: "absolute",
        left: (from[1] + 0.5) * cell + dx / 2 - length / 2,
        top: (from[0] + 0.5) * cell + dy / 2 - thickness / 2,
        width: length,
        height: thickness,
        borderRadius: thickness / 2,
        backgroundColor: color,
        transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }],
      }}
    />
  );
}

/** A gold ring whose fill blinks a few times; with reduced motion the fill just stays. */
function HintRing({ at, cell }: { at: BoardCell; cell: number }) {
  const reduce = useReduceMotion();
  const fill = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    fill.setValue(reduce ? 1 : 0);
    if (reduce) return;
    const half = (toValue: number) => Animated.timing(fill, { toValue, duration: BLINK_MS / 2, useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([half(1), half(0)]), { iterations: BLINKS });
    loop.start();
    return () => loop.stop();
  }, [reduce, fill]);
  return (
    <View style={{ position: "absolute", left: at[1] * cell, top: at[0] * cell, width: cell, height: cell }}>
      <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: cell / 2, backgroundColor: game.sun, opacity: fill }]} />
      <View style={[StyleSheet.absoluteFill, { borderRadius: cell / 2, borderWidth: 3, borderColor: game.sunDark }]} />
    </View>
  );
}

/** A letter; it jumps once, after `hopDelay`, when its word is found. */
function Letter({ text, size, color, hopDelay }: { text: string; size: number; color: string; hopDelay: number | null }) {
  const reduce = useReduceMotion();
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduce || hopDelay === null) return;
    const half = (toValue: number) => Animated.timing(scale, { toValue, duration: HOP_MS / 2, useNativeDriver: true });
    const hop = Animated.sequence([Animated.delay(hopDelay), half(1.35), half(1)]);
    hop.start();
    return () => {
      hop.stop();
      scale.setValue(1);
    };
  }, [reduce, hopDelay, scale]);
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Text allowFontScaling={false} style={[styles.letter, { fontSize: size, color }]}>{text.toUpperCase()}</Text>
    </Animated.View>
  );
}

/** Drag across the letters, or touch the first and then the last one. */
export function WordSearchBoard({ round, screenWidth, screenHeight, found, hint, onSelecting, onSelect, onDragging, readOnly = false }: Props) {
  const { width, padding, cell } = boardMetrics(screenWidth, screenHeight, round.size);
  const fontSize = Math.max(17, Math.min(24, screenWidth * 0.054));
  const [line, setLine] = useState<BoardCell[]>([]);
  const drag = useRef<{ from: BoardCell; down: BoardCell; x: number; y: number; moved: boolean } | null>(null);
  const anchor = useRef<BoardCell | null>(null);

  const cellAt = (event: GestureResponderEvent): BoardCell => {
    const clamp = (value: number): number => Math.max(0, Math.min(round.size - 1, Math.floor((value - padding) / cell)));
    return [clamp(event.nativeEvent.locationY), clamp(event.nativeEvent.locationX)];
  };
  const same = (a: BoardCell, b: BoardCell): boolean => a[0] === b[0] && a[1] === b[1];
  const pick = (cells: BoardCell[]): void => {
    setLine(cells);
    onSelecting(cells);
  };

  const grant = (event: GestureResponderEvent): void => {
    const at = cellAt(event);
    const { locationX: x, locationY: y } = event.nativeEvent;
    drag.current = { from: anchor.current ?? at, down: at, x, y, moved: false };
    onDragging(true);
    pick(snapSelection(drag.current.from, at, round.size));
  };
  const move = (event: GestureResponderEvent): void => {
    const state = drag.current;
    if (!state) return;
    const at = cellAt(event);
    if (!state.moved) {
      const travelled = Math.hypot(event.nativeEvent.locationX - state.x, event.nativeEvent.locationY - state.y);
      if (same(at, state.down) || travelled < cell * DRAG_THRESHOLD) return;
      state.moved = true;
      state.from = state.down;
      anchor.current = null;
    }
    pick(snapSelection(state.from, at, round.size));
  };
  const release = (event: GestureResponderEvent): void => {
    const state = drag.current;
    if (!state) return;
    drag.current = null;
    onDragging(false);
    if (!state.moved && !anchor.current) {
      anchor.current = state.down;
      pick([state.down]);
      return;
    }
    anchor.current = null;
    setLine([]);
    onSelect(snapSelection(state.from, state.moved ? cellAt(event) : state.down, round.size));
  };
  const cancel = (): void => {
    drag.current = null;
    anchor.current = null;
    onDragging(false);
    pick([]);
  };
  /** Screen readers cannot drag: activating two cells picks the line between them. */
  const activate = (at: BoardCell): void => {
    if (!anchor.current) {
      anchor.current = at;
      pick([at]);
      return;
    }
    const cells = snapSelection(anchor.current, at, round.size);
    anchor.current = null;
    setLine([]);
    onSelect(cells);
  };

  const filled = new Set([...found.flatMap(cellsOf), ...line].map(String));
  // Only the word found last jumps, letter after letter.
  const last = found.at(-1);
  const hops = new Map((last ? cellsOf(last) : []).map((at, i) => [String(at), i * HOP_STEP_MS]));

  return (
    <View
      testID="word-search-board"
      style={[styles.board, { width, height: width }]}
      {...(!readOnly && {
        onStartShouldSetResponder: () => true,
        onMoveShouldSetResponder: () => true,
        onResponderTerminationRequest: () => false,
        onResponderGrant: grant,
        onResponderMove: move,
        onResponderRelease: release,
        onResponderTerminate: cancel,
      })}
    >
      {/* Nothing inside takes the touch, so locationX/Y stay relative to the board. */}
      <View pointerEvents="none" style={{ width: cell * round.size, height: cell * round.size }}>
        {found.map((f, i) => (
          <Capsule key={i} from={f.from} to={f.to} color={f.color ?? mock.found[i % mock.found.length]!} cell={cell} />
        ))}
        {line.length > 0 && <Capsule from={line[0]!} to={line.at(-1)!} color={game.sun} cell={cell} />}
        {hint && <HintRing key={hint.turn} at={hint.cell} cell={cell} />}
        {round.cells.map((row, r) => (
          <View key={r} style={styles.row}>
            {row.map((letter, c) => (
              <View
                key={c}
                accessible={!readOnly}
                accessibilityRole="button"
                accessibilityLabel={`Chữ ${letter}, hàng ${r + 1}, cột ${c + 1}`}
                // accessibilityActions works with VoiceOver and TalkBack; onAccessibilityTap is iOS only.
                accessibilityActions={[{ name: "activate" }]}
                onAccessibilityAction={() => activate([r, c])}
                style={[styles.cell, { width: cell, height: cell }]}
              >
                <Letter text={letter} size={fontSize} color={filled.has(String([r, c])) ? mock.on : game.ink} hopDelay={hops.get(String([r, c])) ?? null} />
              </View>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  board: { alignSelf: "center", padding: PADDING, backgroundColor: game.card, borderWidth: BORDER, borderColor: game.line, borderRadius: 22, boxShadow: `0px 5px 0px ${game.line}` },
  row: { flexDirection: "row" },
  cell: { alignItems: "center", justifyContent: "center" },
  letter: { fontWeight: "900" },
});
