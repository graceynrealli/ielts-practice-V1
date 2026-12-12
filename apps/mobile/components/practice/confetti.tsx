import { useEffect, useMemo, useRef } from "react";
import { Animated, Easing, StyleSheet, View, useWindowDimensions } from "react-native";

const COLORS = ["#22b573", "#ffc21a", "#3aa0ff", "#ff5a4e", "#8b5cf6"];
const PIECES = 36;

/** Paper bits burst from the middle and fall. Plain Animated Views; the caller skips it for reduced motion. */
export function Confetti() {
  const { width, height } = useWindowDimensions();
  const progress = useRef(new Animated.Value(0)).current;
  const pieces = useMemo(
    () =>
      Array.from({ length: PIECES }, (_, i) => ({
        color: COLORS[i % COLORS.length] ?? "#22b573",
        dx: (Math.random() - 0.5) * width * 0.9,
        peak: -(Math.random() * 0.25 + 0.1) * height,
        fall: (Math.random() * 0.3 + 0.35) * height,
        spin: `${Math.round((Math.random() - 0.5) * 900)}deg`,
        w: Math.random() * 6 + 7,
      })),
    [width, height],
  );
  useEffect(() => {
    const anim = Animated.timing(progress, { toValue: 1, duration: 2400, easing: Easing.linear, useNativeDriver: true });
    anim.start();
    return () => anim.stop();
  }, [progress]);
  const opacity = progress.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] });
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} importantForAccessibility="no-hide-descendants">
      {pieces.map((p, i) => {
        const translateX = progress.interpolate({ inputRange: [0, 1], outputRange: [0, p.dx] });
        const translateY = progress.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, p.peak, p.fall] });
        const rotate = progress.interpolate({ inputRange: [0, 1], outputRange: ["0deg", p.spin] });
        return (
          <Animated.View
            key={i}
            style={[
              styles.piece,
              { left: width / 2, top: height * 0.35, width: p.w, height: p.w * 0.6, backgroundColor: p.color, opacity, transform: [{ translateX }, { translateY }, { rotate }] },
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({ piece: { position: "absolute", borderRadius: 2 } });
