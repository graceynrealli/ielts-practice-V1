export const designTokens = {
  font: "Nunito",
  color: {
    mint: "#22b573",
    mintDark: "#128a54",
    sun: "#ffc21a",
    sunDark: "#d99a00",
    sky: "#3aa0ff",
    skyDark: "#1c72c4",
    red: "#ff5a4e",
    redDark: "#c93a30",
    bg: "#eef6ef",
    card: "#ffffff",
    line: "#d6e3d9",
    ink: "#1e2b25",
    sunSoft: "#fff3cc",
    redSoft: "#ffe4e1",
    mintSoft: "#dff6e9",
    skySoft: "#e1f0ff",
  },
  edge: 5,
  press: 4,
  radius: { md: 18, lg: 22 },
  minTap: 48,
} as const;

export type DesignTokens = typeof designTokens;
