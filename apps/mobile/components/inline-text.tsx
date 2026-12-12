import { type StyleProp, type TextStyle } from "react-native";
import { Text } from "./text";
import { splitBold } from "../lib/inline-text";

/** Renders `**bold**` markers as bold text. */
export function InlineText({ text, style }: { text: string; style?: StyleProp<TextStyle> }) {
  return (
    <Text style={style}>
      {splitBold(text).map((part, index) => (
        <Text key={index} style={part.bold ? { fontWeight: "700" } : undefined}>
          {part.text}
        </Text>
      ))}
    </Text>
  );
}
