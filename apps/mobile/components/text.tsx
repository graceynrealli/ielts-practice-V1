import { createContext, useContext } from "react";
import { StyleSheet, Text as RNText, TextInput as RNTextInput, type TextInputProps, type StyleProp, type TextProps, type TextStyle } from "react-native";

import { font } from "./theme";

/** True once Nunito is loaded; otherwise text keeps the system font and its fontWeight. */
export const CustomFontContext = createContext(false);

/** True inside a wrapper Text, so a nested Text without its own weight inherits the parent's family. */
const NestedTextContext = createContext(false);

/**
 * Maps a fontWeight to the Nunito family for that weight.
 * 400/500/600 all map to the 600 file (font.regular) because it is the lightest weight loaded.
 */
export function familyForWeight(weight: TextStyle["fontWeight"]): string {
  switch (String(weight ?? "")) {
    case "900":
    case "1000":
      return font.black;
    case "800":
      return font.extraBold;
    case "700":
    case "bold":
      return font.bold;
    default:
      return font.regular;
  }
}

/** Replaces fontWeight with the matching family (never both: Android would fall back to the system font). */
export function withFontFamily(style: StyleProp<TextStyle>, nested = false): TextStyle {
  const flat = StyleSheet.flatten(style) ?? {};
  const { fontWeight, ...rest } = flat;
  if (rest.fontFamily) return { ...rest, fontWeight };
  // Nested without a weight: leave untouched so it inherits the parent's family.
  if (nested && fontWeight === undefined) return flat;
  return { ...rest, fontFamily: familyForWeight(fontWeight) };
}

/** Drop-in for react-native Text that applies Nunito by weight. Use it instead of importing Text from react-native. */
export function Text({ style, ...props }: TextProps) {
  const custom = useContext(CustomFontContext);
  const nested = useContext(NestedTextContext);
  return (
    <NestedTextContext.Provider value>
      <RNText {...props} style={custom ? withFontFamily(style, nested) : style} />
    </NestedTextContext.Provider>
  );
}

/** Drop-in for react-native TextInput; typed text uses the regular Nunito weight. */
export function TextInput({ style, ...props }: TextInputProps) {
  const custom = useContext(CustomFontContext);
  return <RNTextInput {...props} style={custom ? withFontFamily(style) : style} />;
}

/** For options that are not a Text (navigation header/tab label): the style for a weight, given the load state. */
export function useWeightStyle(weight: NonNullable<TextStyle["fontWeight"]>): TextStyle {
  const custom = useContext(CustomFontContext);
  return custom ? { fontFamily: familyForWeight(weight) } : { fontWeight: weight };
}
