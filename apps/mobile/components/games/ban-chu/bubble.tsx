import { BAN_CHU, BAN_CHU_COLORS, BAN_CHU_ROCK, bubbleFontSize, squeezeToBubble, type BanChuBubble, type Point } from "@ielts/shared";
import { memo, useEffect, useState } from "react";
import { View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { Text } from "../../text";
import { game } from "../../theme";

export const toScreen = ({ x, y }: Point, scale: number): Point => ({ x: x * scale, y: (y - BAN_CHU.court.top) * scale });

export const Bubble = memo(function Bubble({ bubble, center, scale, ring = false }: { bubble: BanChuBubble; center: Point; scale: number; ring?: boolean }) {
  const look = BAN_CHU_COLORS[bubble.color] ?? BAN_CHU_ROCK;
  const size = BAN_CHU.bubble.radius * 2 * scale;
  const at = toScreen(center, scale);
  // Measured once drawn, so a long word is narrowed to its bubble instead of spilling out (AC34).
  const [textWidth, setTextWidth] = useState(0);
  const maxWidth = BAN_CHU.bubble.textWidth * scale;
  return (
    <View
      style={{
        position: "absolute", left: at.x - size / 2, top: at.y - size / 2, width: size, height: size, borderRadius: size / 2,
        backgroundColor: look.bg, borderColor: look.edge, borderBottomWidth: 4 * scale, alignItems: "center", justifyContent: "center",
        // The bubble that should have been hit (AC19).
        ...(ring ? { borderWidth: 4, borderBottomWidth: 4, borderColor: game.ink, zIndex: 1 } : null),
      }}
    >
      <View style={{ position: "absolute", top: 5 * scale, left: 13 * scale, width: 18 * scale, height: 9 * scale, borderRadius: 9 * scale, backgroundColor: "#ffffff", opacity: 0.45 }} />
      {bubble.word ? (
        <>
          <Text allowFontScaling={false} style={{ position: "absolute", top: 6 * scale, color: look.fg, opacity: 0.55, fontSize: 10 * scale }}>
            {"symbol" in look ? look.symbol : ""}
          </Text>
          {/* Wider than the bubble, so the word lays out on one line and can be measured. */}
          <View style={{ width: size * 3, alignItems: "center" }}>
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              onLayout={(e) => setTextWidth(e.nativeEvent.layout.width)}
              style={{ color: look.fg, fontWeight: "900", fontSize: bubbleFontSize(bubble.word.word, scale) * scale, transform: [{ scaleX: squeezeToBubble(textWidth, maxWidth) }] }}
            >
              {bubble.word.word}
            </Text>
          </View>
        </>
      ) : null}
    </View>
  );
});

/** A bubble leaving the board: popping in place or falling off. */
export function Ghost({ bubble, center, scale, falls }: { bubble: BanChuBubble; center: Point; scale: number; falls: boolean }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(1, { duration: falls ? 700 : 350, easing: falls ? Easing.in(Easing.quad) : Easing.out(Easing.quad) });
  }, [falls, p]);
  const at = toScreen(center, scale);
  const style = useAnimatedStyle(() => ({
    opacity: 1 - p.value,
    transform: falls
      ? [{ translateY: p.value * 500 * scale }, { rotate: `${p.value * 40}deg` }]
      : [{ translateX: at.x }, { translateY: at.y }, { scale: 1 + p.value * 0.6 }, { translateX: -at.x }, { translateY: -at.y }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, top: 0 }, style]}>
      <Bubble bubble={bubble} center={center} scale={scale} />
    </Animated.View>
  );
}
