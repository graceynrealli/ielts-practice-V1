import { StyleSheet, View, type ColorValue } from "react-native";

/** Home glyph drawn with Views (roof triangle + body), tinted by `color`. */
export function HomeIcon({ color, size = 26 }: { color: ColorValue; size?: number }) {
  const k = size / 26;
  return (
    <View style={{ width: size, height: size, alignItems: "center" }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <View
        style={{
          width: 0, height: 0,
          borderLeftWidth: 13 * k, borderRightWidth: 13 * k, borderBottomWidth: 11 * k,
          borderLeftColor: "transparent", borderRightColor: "transparent", borderBottomColor: color,
        }}
      />
      <View style={{ width: 18 * k, height: 12 * k, backgroundColor: color, borderBottomLeftRadius: 3 * k, borderBottomRightRadius: 3 * k }} />
    </View>
  );
}

/** Person glyph: round head and a rounded shoulder block. */
export function UserIcon({ color, size = 26 }: { color: ColorValue; size?: number }) {
  const k = size / 26;
  return (
    <View style={[styles.col, { width: size, height: size }]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <View style={{ width: 11 * k, height: 11 * k, borderRadius: 6 * k, backgroundColor: color }} />
      <View style={{ width: 22 * k, height: 11 * k, marginTop: 3 * k, backgroundColor: color, borderTopLeftRadius: 11 * k, borderTopRightRadius: 11 * k, borderBottomLeftRadius: 2 * k, borderBottomRightRadius: 2 * k }} />
    </View>
  );
}

const styles = StyleSheet.create({ col: { alignItems: "center" } });
