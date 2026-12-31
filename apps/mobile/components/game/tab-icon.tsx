import { StyleSheet, View } from "react-native";
import { game } from "../theme";
import { CardsIcon, HomeIcon, PathIcon, UserIcon } from "./icons";

export const TAB_ICON_BOX = { width: 56, height: 28 } as const;
const GLYPH_SIZE = 24;
const GLYPHS = { home: HomeIcon, user: UserIcon, cards: CardsIcon, path: PathIcon } as const;

/** Bottom-tab icon: in colour when its tab is focused, grey otherwise. */
export function TabIcon({ name, focused }: { name: keyof typeof GLYPHS; focused: boolean }) {
  const Glyph = GLYPHS[name];
  return (
    <View style={[styles.pill, focused && styles.pillOn]}>
      <View testID="tab-icon-box" style={styles.box} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Glyph size={GLYPH_SIZE} gray={!focused} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { width: 56, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  pillOn: { backgroundColor: game.mintSoft },
  box: { ...TAB_ICON_BOX, alignItems: "center", justifyContent: "center" },
});
