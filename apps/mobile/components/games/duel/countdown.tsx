import { type DuelRoomView } from "@ielts/shared";
import { StyleSheet, View } from "react-native";

import { Text } from "../../text";
import { game } from "../../theme";
import { Avatar, duelStyles } from "./parts";
import { useSecondsLeft } from "./use-seconds-left";

export function Countdown({ view, deadlineAt, clockOffset, offline }: { view: DuelRoomView; deadlineAt: string; clockOffset: number; offline: boolean }) {
  const left = useSecondsLeft(deadlineAt, clockOffset);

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
