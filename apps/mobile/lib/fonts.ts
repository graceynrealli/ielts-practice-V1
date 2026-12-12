import { useEffect, useState } from "react";
import { useFonts } from "expo-font";
import { Nunito_600SemiBold } from "@expo-google-fonts/nunito/600SemiBold";
import { Nunito_700Bold } from "@expo-google-fonts/nunito/700Bold";
import { Nunito_800ExtraBold } from "@expo-google-fonts/nunito/800ExtraBold";
import { Nunito_900Black } from "@expo-google-fonts/nunito/900Black";

import { font } from "../components/theme";

/** Give up waiting for the fonts after this long and show the app in the system font. */
export const FONT_TIMEOUT_MS = 4000;

export const fontSources = {
  [font.regular]: Nunito_600SemiBold,
  [font.bold]: Nunito_700Bold,
  [font.extraBold]: Nunito_800ExtraBold,
  [font.black]: Nunito_900Black,
};

type FontStatus = { loaded: boolean; error: unknown };

/** Pure decision: should the splash go away, and should the custom family be used? */
export function resolveFontState(status: FontStatus, timedOut: boolean): { ready: boolean; useCustom: boolean } {
  if (status.loaded) return { ready: true, useCustom: true };
  if (status.error || timedOut) return { ready: true, useCustom: false };
  return { ready: false, useCustom: false };
}

/** Loads Nunito. Never blocks forever: on error or timeout `ready` is true and `useCustom` false. */
export function useAppFonts(): { ready: boolean; useCustom: boolean } {
  const [loaded, error] = useFonts(fontSources);
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setTimedOut(true), FONT_TIMEOUT_MS);
    return () => clearTimeout(id);
  }, []);
  return resolveFontState({ loaded, error }, timedOut);
}
