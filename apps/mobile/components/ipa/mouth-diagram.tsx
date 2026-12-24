import { MOUTH_LABELS, MOUTH_VIEW_BOX, mouthShapes, type MouthShape, type Pose } from "@ielts/shared";
import { Canvas, Group, Path } from "@shopify/react-native-skia";
import { StyleSheet, View } from "react-native";

import { Text } from "../text";
import { game } from "../theme";

const [, , VIEW_WIDTH = 400, VIEW_HEIGHT = 300] = MOUTH_VIEW_BOX.split(" ").map(Number);
const LABEL_SIZE = 11;
const TONGUE = "#f4a7b9";
const TONGUE_EDGE = "#b4546c";
const TOOTH = "#ffffff";

type Paint = { color: string; stroke?: number };

/** Fill first, then outline: the same colours as the web's ipa.css. */
const paintsOf = (role: MouthShape["role"], voiced: boolean): Paint[] => {
  switch (role) {
    case "tongue": return [{ color: TONGUE }, { color: TONGUE_EDGE, stroke: 2 }];
    case "tooth": return [{ color: TOOTH }, { color: game.ink, stroke: 2 }];
    case "air": return [{ color: game.skyDark, stroke: 3 }];
    case "voice": return [{ color: voiced ? game.redDark : game.ink, stroke: 3 }];
    case "line": return [{ color: game.ink, stroke: 3 }];
  }
};

/** Side view of the mouth. The geometry is shared with the web; only the drawing lives here. */
export function MouthDiagram({ pose, label, width }: { pose: Pose; label: string; width: number }) {
  const scale = width / VIEW_WIDTH;
  return (
    <View style={{ width, height: VIEW_HEIGHT * scale }} accessible accessibilityRole="image" accessibilityLabel={label}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Group transform={[{ scale }]}>
          {mouthShapes(pose).map((shape) =>
            paintsOf(shape.role, pose.voiced).map((paint, i) => (
              <Path
                key={`${shape.id}-${i}`}
                path={shape.d}
                color={paint.color}
                opacity={shape.opacity}
                style={paint.stroke ? "stroke" : "fill"}
                strokeWidth={paint.stroke ?? 0}
                strokeCap="round"
                strokeJoin="round"
              />
            )),
          )}
        </Group>
      </Canvas>
      {MOUTH_LABELS.map((l) => (
        // SVG places text on its baseline; a View places it by its top edge
        <Text key={l.text} allowFontScaling={false} style={[styles.label, { left: l.x * scale, top: (l.y - LABEL_SIZE) * scale, fontSize: LABEL_SIZE * scale }]}>
          {l.text}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { position: "absolute", color: game.muted, fontWeight: "700" },
});
