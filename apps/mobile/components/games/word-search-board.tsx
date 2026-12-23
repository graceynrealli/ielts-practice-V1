import { useEffect, useRef, useState } from "react";
import { Animated, StyleSheet, View, type GestureResponderEvent } from "react-native";
import { snapSelection } from "@ielts/shared";

import type { BoardCell, SearchRound } from "../../lib/word-search";
import { useReduceMotion } from "../../lib/use-reduce-motion";
import { Text } from "../text";
import { game } from "../theme";

export const FOUND_COLORS = ["#7be0ae", "#8cc8ff", "#ffd65c", "#ffa79f", "#cdb4ff", "#ffbd7a", "#8fe3e8", "#f7aede"];
const PADDING = 6;
const SCREEN_MARGIN = 16;
const MAX_BOARD = 460;
/** A finger must travel this share of a cell before a touch counts as a drag, so a shaky tap stays a tap. */
const DRAG_THRESHOLD = 0.5;

export const boardMetrics = (screenWidth: number, size: number): { width: number; padding: number; cell: number } => {
  const width = Math.min(screenWidth - SCREEN_MARGIN * 2, MAX_BOARD);
  return { width, padding: PADDING, cell: (width - PADDING * 2) / size };
};

export type FoundLine = { from: BoardCell; to: BoardCell };

interface Props {
  round: SearchRound;
  screenWidth: number;
  found: readonly FoundLine[];
  hint: BoardCell | null;
  /** Every change of the line being picked, so the screen can show the letters. */
  onSelecting: (cells: BoardCell[]) => void;
  onSelect: (cells: BoardCell[]) => void;
  onDragging: (dragging: boolean) => void;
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

function HintRing({ at, cell }: { at: BoardCell; cell: number }) {
  const reduce = useReduceMotion();
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduce) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.2, duration: 350, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 350, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduce, pulse]);
  return (
    <Animated.View
      style={{ position: "absolute", left: at[1] * cell, top: at[0] * cell, width: cell, height: cell, borderRadius: cell / 2, backgroundColor: game.sun, opacity: pulse }}
    />
  );
}

/** Drag across the letters, or touch the first and then the last one. */
export function WordSearchBoard({ round, screenWidth, found, hint, onSelecting, onSelect, onDragging }: Props) {
  const { width, padding, cell } = boardMetrics(screenWidth, round.size);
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

  return (
    <View
      testID="word-search-board"
      style={[styles.board, { width, height: width, padding: padding - BORDER }]}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={grant}
      onResponderMove={move}
      onResponderRelease={release}
      onResponderTerminate={cancel}
    >
      {/* Nothing inside takes the touch, so locationX/Y stay relative to the board. */}
      <View pointerEvents="none" style={{ width: cell * round.size, height: cell * round.size }}>
        {found.map((f, i) => (
          <Capsule key={i} from={f.from} to={f.to} color={FOUND_COLORS[i % FOUND_COLORS.length]!} cell={cell} />
        ))}
        {line.length > 0 && <Capsule from={line[0]!} to={line.at(-1)!} color={game.sun} cell={cell} />}
        {hint && <HintRing at={hint} cell={cell} />}
        {round.cells.map((row, r) => (
          <View key={r} style={styles.row}>
            {row.map((letter, c) => (
              <View
                key={c}
                accessible
                accessibilityRole="button"
                accessibilityLabel={`Chữ ${letter}, hàng ${r + 1}, cột ${c + 1}`}
                // accessibilityActions works with VoiceOver and TalkBack; onAccessibilityTap is iOS only.
                accessibilityActions={[{ name: "activate" }]}
                onAccessibilityAction={() => activate([r, c])}
                style={[styles.cell, { width: cell, height: cell }]}
              >
                <Text allowFontScaling={false} style={[styles.letter, { fontSize: cell * 0.55 }]}>{letter.toUpperCase()}</Text>
              </View>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

const BORDER = 2;

const styles = StyleSheet.create({
  board: { alignSelf: "center", backgroundColor: game.card, borderWidth: BORDER, borderColor: game.line, borderRadius: 22 },
  row: { flexDirection: "row" },
  cell: { alignItems: "center", justifyContent: "center" },
  letter: { fontWeight: "900", color: game.ink },
});
