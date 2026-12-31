import type { MemoryCard, MemoryStyle } from "@ielts/shared";
import { useEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, View } from "react-native";
import { useReduceMotion } from "../../lib/use-reduce-motion";
import { Mascot } from "../practice/mascot";
import { Text } from "../text";
import { game } from "../theme";

const FLIP_HALF_MS = 110;

type Size = { width: number; height: number };
type Tone = { fill: string; edge: string };

const FRONT: Record<"word" | "meaning" | "matched" | "miss", Tone> = {
  word: { fill: game.skySoft, edge: game.skyDark },
  meaning: { fill: game.sunSoft, edge: game.sunDark },
  matched: { fill: game.mintSoft, edge: game.mintDark },
  miss: { fill: game.redSoft, edge: game.redDark },
};

/** Who took a pair in a duel. */
const OWNER: Record<"mine" | "theirs", Tone> = { mine: { fill: "#ffd65c", edge: "#b98500" }, theirs: { fill: "#8cc8ff", edge: game.skyDark } };

/** Two leaves on a stem, drawn with Views. */
function Leaf({ size }: { size: number }) {
  return (
    <View style={{ width: size, height: size }}>
      <View style={[styles.stem, { left: size * 0.45, top: size * 0.45, width: size * 0.1, height: size * 0.5 }]} />
      <View style={[styles.leaf, { left: size * 0.04, top: size * 0.24, width: size * 0.46, height: size * 0.28, borderRadius: size * 0.16, transform: [{ rotate: "28deg" }] }]} />
      <View style={[styles.leaf, { left: size * 0.5, top: size * 0.18, width: size * 0.46, height: size * 0.28, borderRadius: size * 0.16, transform: [{ rotate: "-28deg" }] }]} />
    </View>
  );
}

/** A pointy-top hexagon from a block and two triangles, so no drawing library is needed. */
function Hexagon({ width, height, color }: Size & { color: string }) {
  const tip = { width: 0, height: 0, borderLeftWidth: width / 2, borderRightWidth: width / 2, borderLeftColor: "transparent", borderRightColor: "transparent" } as const;
  return (
    <View style={StyleSheet.absoluteFill}>
      <View style={[tip, { borderBottomWidth: height / 4, borderBottomColor: color }]} />
      <View style={{ width, height: height / 2, backgroundColor: color }} />
      <View style={[tip, { borderTopWidth: height / 4, borderTopColor: color }]} />
    </View>
  );
}

function Back({ look, size }: { look: MemoryStyle; size: Size }) {
  if (look === "hive") {
    return (
      <View style={styles.fill}>
        <Hexagon {...size} color={game.sun} />
        <Leaf size={size.width * 0.5} />
      </View>
    );
  }
  if (look === "seeds") {
    return (
      <View style={[styles.fill, styles.seed, { borderRadius: size.width / 2 }]}>
        <Leaf size={size.width * 0.55} />
      </View>
    );
  }
  const face = size.width * 0.56;
  return (
    <View style={[styles.fill, styles.paper, look === "table" && styles.tableBack]}>
      <View style={[styles.inner, look === "table" ? styles.innerDashed : styles.innerMint]}>
        <View style={[styles.badge, { width: face, height: face, borderRadius: face / 2 }]}>
          <Mascot mood="happy" size={face * 0.86} decorative still />
        </View>
      </View>
    </View>
  );
}

function Front({ look, size, tone, card }: { look: MemoryStyle; size: Size; tone: Tone; card: MemoryCard }) {
  const text = (
    <Text
      style={[styles.text, { fontSize: Math.max(12, Math.min(18, size.width * 0.2)), width: size.width - 8 }]}
      // A phrase wraps at its spaces; a single word shrinks instead of breaking.
      numberOfLines={card.side !== "word" ? 3 : card.text.includes(" ") ? 3 : 1}
      adjustsFontSizeToFit
    >
      {card.text}
    </Text>
  );
  if (look === "hive") {
    return (
      <View style={styles.fill}>
        <Hexagon {...size} color={tone.fill} />
        {text}
      </View>
    );
  }
  return (
    <View style={[styles.fill, styles.front, { backgroundColor: tone.fill, borderColor: tone.edge }, look === "seeds" && { borderRadius: size.width / 2 }]}>
      {text}
    </View>
  );
}

/** Turns by squeezing to nothing and back: rotateY with a hidden back face is unreliable on Android. */
export function MemoryTile({ look, size, card, index, up, matched, miss, onPress, label, owner, mark, inactive }: {
  look: MemoryStyle; size: Size; card: MemoryCard; index: number; up: boolean; matched: boolean; miss: boolean; onPress: () => void;
  /** The duel says what a screen reader hears, colours and names the taker, and says when a card cannot be turned. */
  label?: string; owner?: "mine" | "theirs"; mark?: string; inactive?: boolean;
}) {
  const reduce = useReduceMotion();
  const [shown, setShown] = useState(up);
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (shown === up) return;
    if (reduce) {
      setShown(up);
      return;
    }
    Animated.timing(scale, { toValue: 0, duration: FLIP_HALF_MS, useNativeDriver: true }).start(() => {
      setShown(up);
      Animated.timing(scale, { toValue: 1, duration: FLIP_HALF_MS, useNativeDriver: true }).start();
    });
  }, [up, shown, reduce, scale]);

  const tilt = look !== "table" ? "0deg" : index % 3 === 0 ? "-4deg" : index % 3 === 1 ? "3deg" : "0deg";
  return (
    <Animated.View style={[size, { transform: [{ rotate: tilt }, { scaleX: scale }] }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label ?? (matched ? `${card.text}, đã ghép` : up ? card.text : `Thẻ úp số ${index + 1}`)}
        {...(inactive === undefined ? {} : { accessibilityState: { disabled: inactive } })}
        onPress={onPress}
        style={[styles.fill, matched && styles.faded]}
      >
        {shown ? <Front look={look} size={size} card={card} tone={owner ? OWNER[owner] : FRONT[matched ? "matched" : miss ? "miss" : card.side]} /> : <Back look={look} size={size} />}
        {mark && (
          <View style={styles.markRow} pointerEvents="none">
            <Text style={styles.mark} allowFontScaling={false}>{mark}</Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { width: "100%", height: "100%", alignItems: "center", justifyContent: "center" },
  faded: { opacity: 0.35 },
  markRow: { position: "absolute", left: 0, right: 0, bottom: 7, alignItems: "center" },
  mark: { paddingHorizontal: 5, fontSize: 11, lineHeight: 16, fontWeight: "900", color: game.ink, backgroundColor: game.card, borderWidth: 1, borderColor: game.ink, borderRadius: 8, overflow: "hidden" },
  front: { borderWidth: 2, borderBottomWidth: 5, borderRadius: 12, padding: 2 },
  text: { fontWeight: "900", color: game.ink, textAlign: "center" },
  stem: { position: "absolute", backgroundColor: "#ffffff", borderRadius: 3 },
  leaf: { position: "absolute", backgroundColor: "#ffffff" },
  seed: { backgroundColor: game.mint, borderBottomWidth: 6, borderBottomColor: game.mintDark },
  paper: { padding: 4, backgroundColor: game.card, borderRadius: 12, borderBottomWidth: 4, borderBottomColor: game.lineDark },
  tableBack: { backgroundColor: game.card, borderBottomColor: "#0d4a2f" },
  inner: { flex: 1, alignSelf: "stretch", alignItems: "center", justifyContent: "center", borderRadius: 8 },
  innerMint: { backgroundColor: game.mintDark },
  innerDashed: { backgroundColor: game.sunSoft, borderWidth: 2, borderStyle: "dashed", borderColor: game.sunDark },
  badge: { alignItems: "center", justifyContent: "center", backgroundColor: game.card },
});
