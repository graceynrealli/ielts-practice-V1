import { View, type ViewStyle } from "react-native";
import { game } from "../theme";

/** Both glyphs are laid out on a square of this many units and scaled to `size`. */
const GRID = 48;
const SKIN = "#ffd9a8";

interface IconProps {
  size: number;
  /** Draw without colour (same brightness), for tabs that are not focused. */
  gray?: boolean;
}

/** Grey with the brightness of a "#rrggbb" colour. Done by hand because iOS has no grayscale filter. */
function toGray(hex: string): string {
  const channel = (start: number) => parseInt(hex.slice(start, start + 2), 16);
  const level = Math.round(0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)).toString(16).padStart(2, "0");
  return `#${level}${level}${level}`;
}

const keepColor = (hex: string) => hex;

/** Absolutely positioned block in grid units. */
function block(k: number, left: number, top: number, width: number, height: number, color: string): ViewStyle {
  return { position: "absolute", left: left * k, top: top * k, width: width * k, height: height * k, backgroundColor: color };
}

/** House with a red roof, drawn with Views (no SVG dependency). */
export function HomeIcon({ size, gray }: IconProps) {
  const k = size / GRID;
  const paint = gray ? toGray : keepColor;
  const roof = (left: number, angle: string): ViewStyle => ({ ...block(k, left, 11.5, 33.5, 8, paint(game.red)), borderRadius: 4 * k, transform: [{ rotate: angle }] });
  return (
    <View style={{ width: size, height: size }}>
      <View style={[block(k, 10, 21, 28, 22, paint(game.sun)), { borderRadius: 5 * k, borderBottomWidth: 5 * k, borderBottomColor: paint(game.sunDark) }]} />
      <View style={[block(k, 19, 28, 10, 15, paint(game.brown)), { borderTopLeftRadius: 5 * k, borderTopRightRadius: 5 * k }]} />
      <View style={roof(-2.25, "-41.8deg")} />
      <View style={roof(16.75, "41.8deg")} />
    </View>
  );
}

/** Smiling person in a mint shirt. */
export function UserIcon({ size, gray }: IconProps) {
  const k = size / GRID;
  const paint = gray ? toGray : keepColor;
  const eye = (left: number) => <View style={[block(k, left, 18, 4.5, 4.5, paint(game.ink)), { borderRadius: 2.25 * k }]} />;
  return (
    <View style={{ width: size, height: size }}>
      <View style={[block(k, 7, 29, 34, 15, paint(game.mint)), { borderTopLeftRadius: 15 * k, borderTopRightRadius: 15 * k }]} />
      <View style={[block(k, 11, 5, 26, 26, paint(SKIN)), { borderRadius: 13 * k, overflow: "hidden" }]}>
        <View style={[block(k, 0, 0, 26, 9, paint(game.brown)), { borderBottomLeftRadius: 4 * k, borderBottomRightRadius: 10 * k }]} />
      </View>
      {eye(17.25)}
      {eye(26.25)}
      <View style={[block(k, 20, 24.5, 8, 4, paint(game.ink)), { borderBottomLeftRadius: 4 * k, borderBottomRightRadius: 4 * k }]} />
    </View>
  );
}

/** Two playing cards, the front one with a sprout-green back. */
export function CardsIcon({ size, gray }: IconProps) {
  const k = size / GRID;
  const paint = gray ? toGray : keepColor;
  return (
    <View style={{ width: size, height: size }}>
      <View style={[block(k, 8, 7, 22, 30, paint(game.sun)), { borderRadius: 5 * k, borderBottomWidth: 4 * k, borderBottomColor: paint(game.sunDark), transform: [{ rotate: "-12deg" }] }]} />
      <View style={[block(k, 19, 11, 22, 30, paint(game.mint)), { borderRadius: 5 * k, borderBottomWidth: 4 * k, borderBottomColor: paint(game.mintDark), transform: [{ rotate: "10deg" }] }]} />
    </View>
  );
}

/** A winding path between two stops, for the roadmap tab. */
export function PathIcon({ size, gray }: IconProps) {
  const k = size / GRID;
  const paint = gray ? toGray : keepColor;
  const road = (left: number, top: number, width: number, height: number) => <View style={[block(k, left, top, width, height, paint(game.lineDark)), { borderRadius: 3 * k }]} />;
  const stop = (left: number, top: number, color: string) => <View style={[block(k, left, top, 14, 14, paint(color)), { borderRadius: 7 * k }]} />;
  return (
    <View style={{ width: size, height: size }}>
      {road(14, 35, 22, 6)}
      {road(30, 21, 6, 20)}
      {road(12, 21, 24, 6)}
      {road(12, 7, 6, 20)}
      {road(12, 7, 22, 6)}
      {stop(4, 31, game.mint)}
      {stop(30, 3, game.red)}
    </View>
  );
}
