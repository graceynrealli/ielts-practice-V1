import type { ItemResponse } from "@ielts/shared";
import { splitWords } from "@ielts/shared";
import { useState } from "react";
import { View } from "react-native";
import { Text } from "../text";
import { Chip, shared } from "./ui";

type TapItemData = { sentence: string; answerIndex: number };

interface Props {
  item: TapItemData;
  locked: boolean;
  onChange: (response: ItemResponse | null) => void;
}

/** `tap`: touch the one word that is wrong. */
export function TapItem({ item, locked, onChange }: Props) {
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <View>
      <Text style={shared.muted}>Chạm vào một từ trong câu.</Text>
      <View style={[shared.row, { gap: 12 }]} accessibilityLabel="Chạm vào một từ">
        {splitWords(item.sentence).map((word, index) => (
          <Chip
            key={index}
            label={word}
            selected={picked === index}
            status={locked ? (index === item.answerIndex ? "right" : picked === index ? "wrong" : undefined) : undefined}
            disabled={locked}
            onPress={() => {
              setPicked(index);
              onChange({ type: "tap", wordIndex: index });
            }}
          />
        ))}
      </View>
    </View>
  );
}
