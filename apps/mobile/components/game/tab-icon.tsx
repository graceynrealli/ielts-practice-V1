import { StyleSheet, View } from "react-native";
import { CardsIcon, HomeIcon, UserIcon } from "./icons";

export const TAB_ICON_BOX = { width: 40, height: 26 } as const;
const GLYPH_SIZE = 24;
const GLYPHS = { home: HomeIcon, user: UserIcon, cards: CardsIcon } as const;

/** Bottom-tab icon: in colour when its tab is focused, grey otherwise. */
export function TabIcon({ name, focused }: { name: keyof typeof GLYPHS; focused: boolean }) {
  const Glyph = GLYPHS[name];
  return (
    <View testID="tab-icon-box" style={styles.box} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Glyph size={GLYPH_SIZE} gray={!focused} />
    </View>
  );
}

const styles = StyleSheet.create({ box: { ...TAB_ICON_BOX, alignItems: "center", justifyContent: "center" } });
