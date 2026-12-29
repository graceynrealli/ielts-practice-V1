import { useEffect, useRef } from "react";
import { Animated, Easing, Pressable, StyleSheet, View } from "react-native";
import { Text } from "./text";
import { mascotSide, NODE_WIDTH, type NodeState } from "../lib/path-layout";
import { useReduceMotion } from "../lib/use-reduce-motion";
import { Mascot } from "./practice/mascot";
import { game } from "./theme";

const NODE_HEIGHT = 76;
const NODE_EDGE = 7;

const FILL: Record<NodeState, { bg: string; edge: string; ink: string }> = {
  done: { bg: game.mint, edge: game.mintDark, ink: game.onMint },
  current: { bg: game.sun, edge: game.sunDark, ink: game.onSun },
  todo: { bg: game.line, edge: game.lineDark, ink: game.muted },
};
/** Gold ring around the current node. */
const RING = 8;

interface Props {
  state: NodeState;
  title: string;
  /** "Cao nhất: 90%" or null. */
  detail: string | null;
  /** "Mức Khó": the highest difficulty passed, or null. */
  badge?: string | null;
  /** "BẮT ĐẦU" / "HỌC TIẾP" bubble over the current node. */
  bubble: string;
  /** Sideways shift on the winding path, in dp. */
  offset: number;
  accessibilityLabel: string;
  onPress: () => void;
}

/** A small padlock drawn with Views, for lessons not started yet. */
function LockGlyph({ color }: { color: string }) {
  return (
    <View style={styles.lock}>
      <View style={[styles.shackle, { borderColor: color }]} />
      <View style={[styles.lockBody, { backgroundColor: color }]} />
    </View>
  );
}

function Bubble({ text }: { text: string }) {
  const reduce = useReduceMotion();
  const lift = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    lift.setValue(0);
    if (reduce) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(lift, { toValue: -5, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(lift, { toValue: 0, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduce, lift]);
  return (
    <Animated.View style={[styles.bubbleBox, { transform: [{ translateY: lift }] }]} pointerEvents="none">
      <View style={styles.bubble}>
        <Text style={styles.bubbleText}>{text}</Text>
      </View>
      <View style={styles.bubbleTip} />
    </Animated.View>
  );
}

/** One lesson on the path: a round 3D node (check / star / book), its name, and for the current one a bubble and a cheering mascot. */
export function PathNode({ state, title, detail, badge = null, bubble, offset, accessibilityLabel, onPress }: Props) {
  const f = FILL[state];
  const current = state === "current";
  const side = mascotSide(offset);
  return (
    <Pressable
      style={[styles.wrap, { transform: [{ translateX: offset }] }]}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
    >
      {({ pressed }) => (
        <>
          <View style={styles.nodeBox}>
            {current ? <View style={styles.ring} pointerEvents="none" /> : null}
            <View
              style={[
                styles.node,
                { backgroundColor: f.bg, borderBottomColor: f.edge },
                pressed && { borderBottomWidth: 2, marginTop: NODE_EDGE - 2 },
              ]}
            >
              {state === "done" ? <Text style={[styles.glyph, { color: f.ink }]}>✓</Text> : null}
              {current ? <Text style={[styles.glyph, { color: f.ink }]}>▶</Text> : null}
              {state === "todo" ? <LockGlyph color={f.ink} /> : null}
            </View>
            {current ? <Bubble text={bubble} /> : null}
            {current ? (
              <View style={[styles.mascot, side === "right" ? { left: NODE_WIDTH + 10 } : { right: NODE_WIDTH + 10 }]} pointerEvents="none">
                <Mascot mood="cheer" size={74} decorative />
              </View>
            ) : null}
          </View>
          <Text style={styles.name}>{title}</Text>
          {detail ? <Text style={styles.detail}>{detail}</Text> : null}
          {badge ? <Text style={styles.badge}>{`★ ${badge}`}</Text> : null}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", minHeight: 48 },
  nodeBox: { width: NODE_WIDTH, height: NODE_HEIGHT + NODE_EDGE },
  node: {
    width: NODE_WIDTH,
    height: NODE_HEIGHT + NODE_EDGE,
    borderRadius: NODE_WIDTH / 2,
    borderBottomWidth: NODE_EDGE,
    alignItems: "center",
    justifyContent: "center",
  },
  glyph: { fontSize: 36, fontWeight: "900", lineHeight: 42, includeFontPadding: false },
  ring: {
    position: "absolute",
    top: -RING,
    left: -RING,
    right: -RING,
    bottom: -RING + NODE_EDGE,
    borderRadius: (NODE_WIDTH + RING * 2) / 2,
    backgroundColor: game.sunSoft,
  },
  lock: { alignItems: "center" },
  shackle: { width: 16, height: 14, borderWidth: 4, borderBottomWidth: 0, borderTopLeftRadius: 8, borderTopRightRadius: 8 },
  lockBody: { width: 26, height: 18, borderRadius: 5 },
  name: {
    marginTop: 10,
    maxWidth: 220,
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: "hidden",
    backgroundColor: game.card,
    fontSize: 15,
    fontWeight: "800",
    color: game.ink,
    textAlign: "center",
  },
  detail: { fontSize: 14, fontWeight: "700", color: game.muted, textAlign: "center" },
  badge: {
    marginTop: 2,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: "hidden",
    fontSize: 13,
    fontWeight: "900",
    color: game.sunInk,
    backgroundColor: game.sunSoft,
  },
  mascot: { position: "absolute", top: -6 },
  bubbleBox: { position: "absolute", top: -40, left: -40, right: -40, alignItems: "center" },
  bubble: {
    backgroundColor: game.card,
    borderWidth: 2,
    borderColor: game.sun,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 3,
  },
  bubbleText: { fontSize: 14, fontWeight: "800", color: game.brown },
  bubbleTip: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 8,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: game.sun,
  },
});
