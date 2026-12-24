import { BAN_CHU } from "@ielts/shared";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Platform, StyleSheet } from "react-native";

import { api } from "../../../lib/api";
import { GameCard } from "../../game/card";
import { GameButton } from "../../practice/game-button";
import { Text } from "../../text";
import { game } from "../../theme";

const supported = (BAN_CHU.mobilePlatforms as readonly string[]).includes(Platform.OS);

/** Absent while the game is off, on an untested platform, or when the API cannot say (AC51). */
export function BanChuEntry() {
  const router = useRouter();
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    if (supported) api.getBanChuConfig().then((c) => setEnabled(c.enabled)).catch(() => undefined);
  }, []);
  if (!enabled) return null;
  return (
    <GameCard style={styles.card}>
      <Text style={styles.name}>🎯 Bắn chữ</Text>
      <Text style={styles.body}>Bắn vào từ tiếng Anh đúng nghĩa trước khi bóng chạm vạch.</Text>
      <GameButton label="Chơi Bắn chữ" onPress={() => router.push("/games/ban-chu")} />
    </GameCard>
  );
}

const styles = StyleSheet.create({
  card: { gap: 10, padding: 16, borderBottomWidth: 5 },
  name: { fontSize: 20, fontWeight: "900", color: game.ink },
  body: { fontSize: 16, fontWeight: "700", color: game.muted },
});
