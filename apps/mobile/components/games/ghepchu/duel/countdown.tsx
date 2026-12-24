import { secondsLeft, type DuelView } from "@ielts/shared";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { Text } from "../../../text";
import { game } from "../../../theme";
import { Avatar, duelStyles } from "./parts";

const TICK_MS = 200;

/** Seconds to the start, by the server's clock: a phone's own clock is often off. */
export function Countdown({ view, deadlineAt, clockOffset, offline }: { view: DuelView; deadlineAt: string; clockOffset: number; offline: boolean }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, []);
  // `now` can be older than the newest clock offset until the next tick.
  const left = secondsLeft(deadlineAt, clockOffset, Math.max(now, Date.now()));

  return (
    <View style={styles.box}>
      <View style={styles.versus}>
        {view.players.map((player) => (
          <View key={player.seat} style={styles.side}>
            <Avatar name={player.seat === view.you ? "Bạn" : player.nickname} mine={player.seat === view.you} size={76} />
            <Text style={duelStyles.body}>{player.seat === view.you ? "Bạn" : player.nickname}</Text>
          </View>
        ))}
      </View>
      {/* Offline the start cannot be heard: a number stuck at the end would look broken. */}
      {!offline && <Text style={styles.number} allowFontScaling={false} accessibilityLiveRegion="assertive">{left}</Text>}
      <Text style={styles.title} accessibilityRole="header">{offline ? "Đang kết nối lại..." : "Chuẩn bị nhé!"}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, padding: 16, gap: 24, alignItems: "center", justifyContent: "center" },
  versus: { flexDirection: "row", gap: 28 },
  side: { alignItems: "center", gap: 6 },
  number: { fontSize: 140, fontWeight: "900", color: game.mintInk },
  title: { fontSize: 22, fontWeight: "900", color: game.ink },
});
