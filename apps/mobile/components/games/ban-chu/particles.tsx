import { Atlas, Canvas, Circle, Group, rect, useRSXformBuffer, useTexture } from "@shopify/react-native-skia";
import { BAN_CHU_COLORS } from "@ielts/shared";
import { memo } from "react";
import { StyleSheet } from "react-native";
import type { SharedValue } from "react-native-reanimated";

export const PARTICLES = 200;
const SIZE = 12;
const indexes = Array.from({ length: PARTICLES }, (_, i) => i);

export type Burst = { x: number; y: number };
type Props = { progress: SharedValue<number>; origin: SharedValue<Burst>; scale: number };

/** Where particle `i` is at time `p` (0..1). */
const place = (i: number, p: number, origin: Burst, scale: number) => {
  "worklet";
  const angle = i * 2.39996;
  const speed = (40 + (i % 7) * 22) * scale;
  return {
    x: origin.x + Math.cos(angle) * speed * p,
    y: origin.y + Math.sin(angle) * speed * p + 140 * scale * p * p,
    size: p > 0 && p < 1 ? (1 - p) * scale * 1.4 : 0,
  };
};

const sprites = indexes.map((i) => rect((i % 4) * SIZE, 0, SIZE, SIZE));

export const AtlasParticles = memo(function AtlasParticles({ progress, origin, scale }: Props) {
  const texture = useTexture(
    <Group>
      {BAN_CHU_COLORS.map((c, i) => (
        <Circle key={c.bg} cx={i * SIZE + SIZE / 2} cy={SIZE / 2} r={SIZE / 2} color={c.bg} />
      ))}
    </Group>,
    { width: SIZE * 4, height: SIZE },
  );
  const transforms = useRSXformBuffer(PARTICLES, (value, i) => {
    "worklet";
    const at = place(i, progress.value, origin.value, scale);
    value.set(at.size, 0, at.x - (SIZE / 2) * at.size, at.y - (SIZE / 2) * at.size);
  });
  return (
    <Canvas pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Atlas image={texture} sprites={sprites} transforms={transforms} />
    </Canvas>
  );
});
