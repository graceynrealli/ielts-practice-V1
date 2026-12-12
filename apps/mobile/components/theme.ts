import { designTokens } from "@ielts/shared";

export const colors = {
  bg: "#ffffff",
  text: "#111827",
  muted: "#4b5563",
  border: "#d1d5db",
  primary: "#1d4ed8",
  primaryText: "#ffffff",
  tipBg: "#eff6ff",
  warnBg: "#fef3c7",
  error: "#b91c1c",
  soft: "#f3f4f6",
};
export const MIN_TOUCH = 44;

const t = designTokens.color;

/**
 * Game-style palette (mint / sun / sky / red, with a darker "edge" for 3D buttons). Colours that exist in
 * `designTokens` come from there, so web and mobile share one source; the rest are mobile-only text inks.
 * tests/theme.test.ts checks the two stay in step.
 */
export const game = {
  bg: t.bg,
  card: t.card,
  ink: t.ink,
  muted: "#4f6258",
  line: t.line,
  lineDark: "#b9c8bf",
  mint: t.mint,
  mintDark: t.mintDark,
  mintSoft: t.mintSoft,
  mintInk: "#0d6b3f",
  sun: t.sun,
  sunDark: t.sunDark,
  sunSoft: t.sunSoft,
  sunInk: "#8a5a00",
  sky: t.sky,
  skyDark: t.skyDark,
  skySoft: t.skySoft,
  red: t.red,
  redDark: t.redDark,
  redSoft: t.redSoft,
  redInk: "#a82a21",
  brown: "#5a3a00",
  /** Dark text for use on the bright fills (white on them does not reach AA contrast). */
  onMint: "#06241a",
  onSun: "#3a2500",
  onSky: "#06203a",
  onRed: "#2b0705",
};

export const radius = { button: 18, card: 16, pill: 999 };
/** Game buttons and answer rows are at least this high (dp). */
export const GAME_TOUCH = 56;
/** Smallest tap target for secondary controls (dp), from the shared design tokens. */
export const MIN_TAP = designTokens.minTap;
/** Thickness of the darker bottom edge that gives buttons their 3D look. */
export const EDGE: number = designTokens.edge;

/**
 * Nunito family names as registered by lib/fonts.ts. React Native custom fonts need one family per weight, so
 * styling picks a name from here (via the Text wrapper) instead of combining fontFamily with fontWeight.
 */
export const font = {
  regular: "Nunito_600SemiBold",
  bold: "Nunito_700Bold",
  extraBold: "Nunito_800ExtraBold",
  black: "Nunito_900Black",
} as const;
