import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";

import { CustomFontContext } from "../components/text";
import { game } from "../components/theme";
import { useAppFonts } from "../lib/fonts";
import { SessionProvider } from "../lib/session";

export default function RootLayout() {
  const { ready, useCustom } = useAppFonts();
  // Neutral view until Nunito is ready; on error or timeout useAppFonts reports ready with the system font.
  if (!ready) return <View style={{ flex: 1, backgroundColor: game.bg }} />;
  return (
    <CustomFontContext.Provider value={useCustom}>
      <SessionProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: game.bg } }} />
      </SessionProvider>
    </CustomFontContext.Provider>
  );
}
