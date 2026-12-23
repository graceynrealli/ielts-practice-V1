/** Pieces of the approved mock (docs/planning/features/FEAT-019-tro-choi/mock/tim-tu.html) shared by the Tìm từ screens. */
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import * as Speech from "expo-speech";
import type { WordSearchLevel } from "@ielts/shared";

import { Text } from "../text";
import { game } from "../theme";

/** The mock's CSS variables that differ from the app palette. */
export const mock = {
  muted: "#4f6158",
  /** Text on the coloured fills. */
  on: "#0f2a1e",
  /** --c0 to --c7: one colour per found word. */
  found: ["#7be0ae", "#8cc8ff", "#ffd65c", "#ffa79f", "#cdb4ff", "#ffbd7a", "#8fe3e8", "#f7aede"],
};

export const LEVELS: Record<WordSearchLevel, { name: string; text: string }> = {
  easy: { name: "Dễ", text: "Thấy sẵn từ tiếng Anh. Chỉ nằm ngang và dọc." },
  mid: { name: "Vừa", text: "Đọc nghĩa, biết chữ đầu. Có thêm đường chéo." },
  hard: { name: "Khó", text: "Chỉ có nghĩa và số chữ. Đủ 8 hướng." },
};

export const speak = (word: string): void => Speech.speak(word, { language: "en-US", rate: 0.85 });
export const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

const shadow = (depth: number, color: string): string => `0px ${depth}px 0px ${color}`;

interface ButtonProps extends Omit<PressableProps, "style" | "children"> {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Colour and depth of the hard shadow under the button. */
  edge?: string;
  depth?: number;
}

/** The mock's <button>: it sinks 3 px into its shadow while pressed. */
export function MockButton({ children, style, edge = game.line, depth = 4, ...props }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      style={({ pressed }) => {
        const flat = StyleSheet.flatten([styles.button, style]);
        if (depth === 0) return flat;
        return [flat, { boxShadow: shadow(pressed ? depth - 3 : depth, edge), transform: [{ translateY: pressed ? 3 : 0 }] }];
      }}
    >
      {children}
    </Pressable>
  );
}

export function PrimaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <MockButton accessibilityLabel={label} onPress={onPress} edge={game.mintDark} depth={5} style={styles.primary}>
      <Text style={styles.primaryText}>{label}</Text>
    </MockButton>
  );
}

/** Children in two equal columns; cards in one row share its height. */
export function TwoColumns({ items, gap }: { items: ReactNode[]; gap: number }) {
  const rows = Array.from({ length: Math.ceil(items.length / 2) }, (_, i) => [items[i * 2], items[i * 2 + 1]]);
  return (
    <View style={{ gap }}>
      {rows.map(([left, right], i) => (
        <View key={i} style={{ flexDirection: "row", gap }}>
          <View style={styles.column}>{left}</View>
          <View style={styles.column}>{right}</View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 48, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: game.card, borderWidth: 2, borderColor: game.line, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  primary: { minHeight: 56, alignSelf: "stretch", backgroundColor: game.mint, borderColor: game.mint },
  primaryText: { fontSize: 18, fontWeight: "800", color: mock.on, textAlign: "center" },
  column: { flex: 1 },
});
