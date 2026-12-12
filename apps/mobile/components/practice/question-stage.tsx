import { useEffect, useRef, type ReactNode } from "react";
import { Animated, Easing } from "react-native";

export type Outcome = "right" | "wrong" | "out" | null;

interface Props {
  /** A new key replays the slide-in. */
  stageKey: string;
  /** Right pops, wrong and timeout shake. */
  outcome: Outcome;
  reduceMotion: boolean;
  children: ReactNode;
}

/** Slides and fades the question in; pops on a right answer; shakes on a wrong one. Skipped for reduced motion. */
export function QuestionStage({ stageKey, outcome, reduceMotion, children }: Props) {
  const enter = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduceMotion) {
      enter.setValue(1);
      return;
    }
    enter.setValue(0);
    const anim = Animated.timing(enter, { toValue: 1, duration: 340, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    anim.start();
    return () => anim.stop();
  }, [stageKey, reduceMotion, enter]);

  useEffect(() => {
    if (reduceMotion || outcome === null) return;
    const anim =
      outcome === "right"
        ? Animated.sequence([
            Animated.timing(pop, { toValue: 1.05, duration: 140, useNativeDriver: true }),
            Animated.spring(pop, { toValue: 1, friction: 4, useNativeDriver: true }),
          ])
        : Animated.sequence([
            Animated.timing(shake, { toValue: 1, duration: 60, useNativeDriver: true }),
            Animated.timing(shake, { toValue: -1, duration: 120, useNativeDriver: true }),
            Animated.timing(shake, { toValue: 1, duration: 120, useNativeDriver: true }),
            Animated.timing(shake, { toValue: 0, duration: 60, useNativeDriver: true }),
          ]);
    anim.start();
    return () => {
      anim.stop();
      shake.setValue(0);
      pop.setValue(1);
    };
  }, [outcome, reduceMotion, shake, pop]);

  const slideX = enter.interpolate({ inputRange: [0, 1], outputRange: [26, 0] });
  const shakeX = shake.interpolate({ inputRange: [-1, 1], outputRange: [-9, 9] });
  return (
    <Animated.View style={{ opacity: enter, gap: 14, transform: [{ translateX: Animated.add(slideX, shakeX) }, { scale: pop }] }}>
      {children}
    </Animated.View>
  );
}
