/** The word board of Ghép chữ, shared by the single-player ván and the duel. */
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { VOCAB_TOPIC_LABELS, letterAt, type GhepChuBoard } from "@ielts/shared";

import { Text } from "../../text";
import { game } from "../../theme";
import { MockButton } from "../word-search-ui";

const POS_TEXT: Record<string, string> = { n: "danh từ", v: "động từ", adj: "tính từ", adv: "trạng từ" };

export const kindLine = (puzzle: { topic: string; pos: string; length: number }): string =>
  [VOCAB_TOPIC_LABELS[puzzle.topic], POS_TEXT[puzzle.pos], `${puzzle.length} chữ cái`].filter(Boolean).join(" · ");

interface SlotsProps {
  board: GhepChuBoard;
  /** Changes with the word, so a new word never reuses the last one's buttons. */
  turnKey: number | string;
  /** Whether letters can be taken back now. */
  free: boolean;
  onRemove: (position: number) => void;
  /** Shown instead of what is on the board. */
  letterOf?: (position: number) => string;
  slotStyle?: (position: number) => StyleProp<ViewStyle>;
}

export function Slots({ board, turnKey, free, onRemove, letterOf = (i) => letterAt(board, i), slotStyle }: SlotsProps) {
  return (
    <View style={boardStyles.slots}>
      {board.slots.map((shown, i) => {
        const letter = letterOf(i);
        return (
          <MockButton
            key={`${turnKey}-${i}`}
            accessibilityLabel={letter ? `Ô ${i + 1}: ${letter}` : `Ô trống ${i + 1}`}
            disabled={!free || shown !== null || board.locked[i]}
            onPress={() => onRemove(i)}
            depth={0}
            style={[boardStyles.slot, slotStyle?.(i)]}
          >
            <Text allowFontScaling={false} style={[boardStyles.letter, board.slots.length > 7 && boardStyles.letterSmall]}>{letter.toUpperCase()}</Text>
          </MockButton>
        );
      })}
    </View>
  );
}

export function Tray({ board, turnKey, free, onPut }: { board: GhepChuBoard; turnKey: number | string; free: boolean; onPut: (tile: number) => void }) {
  return (
    <View style={boardStyles.tray}>
      {board.tiles.map((letter, t) => {
        const used = board.placed.includes(t);
        return (
          <MockButton
            key={`${turnKey}-${t}`}
            accessibilityLabel={`Chọn chữ ${letter}`}
            accessibilityState={{ disabled: used || !free }}
            disabled={used || !free}
            onPress={() => onPut(t)}
            edge={game.skyDark}
            style={[boardStyles.tile, used && boardStyles.used]}
          >
            <Text allowFontScaling={false} style={boardStyles.letter}>{letter.toUpperCase()}</Text>
          </MockButton>
        );
      })}
    </View>
  );
}

export const boardStyles = StyleSheet.create({
  board: { gap: 10, marginVertical: "auto", padding: 10, paddingVertical: 14, backgroundColor: game.sunSoft, borderRadius: 26 },
  small: { fontSize: 13, fontWeight: "700", color: game.muted },
  kind: { textAlign: "center" },
  slots: { flexDirection: "row", justifyContent: "center", gap: 4 },
  slot: { flex: 1, maxWidth: 50, minHeight: 52, paddingHorizontal: 0, borderRadius: 10 },
  next: { borderColor: game.sky, borderWidth: 3 },
  fixed: { backgroundColor: game.sunSoft, borderColor: game.sunDark },
  right: { backgroundColor: game.mint, borderColor: game.mintDark },
  wrong: { backgroundColor: game.redSoft, borderColor: game.red },
  letter: { fontSize: 24, fontWeight: "900", color: game.ink },
  letterSmall: { fontSize: 18 },
  tray: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8 },
  tile: { width: 50, minHeight: 54, paddingHorizontal: 0, backgroundColor: game.sky, borderColor: game.sky },
  used: { opacity: 0.2 },
  speak: { flexDirection: "row", alignItems: "center", gap: 8 },
  bubble: { flex: 1, paddingHorizontal: 14, paddingVertical: 8, gap: 2, backgroundColor: game.card, borderRadius: 20, borderBottomLeftRadius: 4 },
  meaning: { fontSize: 22, fontWeight: "900", color: game.ink },
  deck: { gap: 10, padding: 10, paddingTop: 14, backgroundColor: game.sunSoft, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
});
