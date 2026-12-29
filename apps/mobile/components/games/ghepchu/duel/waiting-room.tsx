import { GHEPCHU_DUEL_RULES, type DuelSession, type DuelSessionReply, type DuelView } from "@ielts/shared";
import { useState } from "react";
import { ScrollView, Share, StyleSheet, View } from "react-native";

import { Text } from "../../../text";
import { game } from "../../../theme";
import { CloseButton } from "../../word-search-screens";
import { Button } from "../ui";
import { inviteMessage } from "./invite";
import { ackMessage } from "./messages";
import { Avatar, duelStyles, topicName } from "./parts";

const ROOM_MINUTES = GHEPCHU_DUEL_RULES.roomTtlMs / 60_000;

export function WaitingRoom({ view, session, onLeave }: { view: DuelView; session: DuelSession; onLeave: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const me = view.players.find((p) => p.seat === view.you);
  const other = view.players.find((p) => p.seat !== view.you);

  const act = async (action: () => Promise<DuelSessionReply>): Promise<void> => {
    setError(null);
    setError(ackMessage(await action()));
  };

  const share = (): void => {
    // EXPO_PUBLIC_* must be read with its literal name so Metro can inline it.
    Share.share({ message: inviteMessage(view.code, process.env.EXPO_PUBLIC_WEB_URL) }).catch(() =>
      setError("Không mở được mục chia sẻ. Bạn đọc mã cho bạn mình nhé."),
    );
  };

  const main = () => {
    if (!me?.owner) {
      const ready = me?.ready === true;
      return <Button label={ready ? "Bỏ sẵn sàng" : "Sẵn sàng"} tone={ready ? "plain" : "mint"} onPress={() => void act(() => session.ready(!ready))} />;
    }
    const waiting = !other ? "Chờ người chơi thứ hai" : !other.connected ? `Chờ ${other.nickname} kết nối lại` : !other.ready ? `Chờ ${other.nickname} sẵn sàng` : null;
    return <Button label={waiting ?? "Bắt đầu"} tone="mint" disabled={waiting !== null} onPress={() => void act(session.startMatch)} />;
  };

  return (
    <ScrollView contentContainerStyle={duelStyles.content}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">Phòng chờ</Text>
        <View style={duelStyles.close}>
          <CloseButton onPress={onLeave} />
        </View>
      </View>
      <View style={[duelStyles.card, styles.center]}>
        <Text style={duelStyles.note}>Mã phòng</Text>
        <Text style={styles.code} selectable accessibilityLabel={`Mã phòng ${view.code.split("").join(" ")}`} adjustsFontSizeToFit numberOfLines={1}>{view.code}</Text>
        <Button label="Chia sẻ link mời" onPress={share} />
        <Text style={duelStyles.note}>{`Phòng tự đóng sau ${ROOM_MINUTES} phút không bắt đầu`}</Text>
      </View>
      <View style={duelStyles.card}>
        {view.players.map((player) => {
          const mine = player.seat === view.you;
          const name = mine ? "Bạn" : player.nickname;
          const status = !player.connected ? "Đang mất kết nối" : player.ready || player.owner ? "✓ Sẵn sàng" : "Chưa sẵn sàng";
          return (
            <View key={player.seat} style={styles.player}>
              <Avatar name={name} mine={mine} />
              <View style={styles.who}>
                <Text style={duelStyles.body}>{name}</Text>
                <Text style={styles.role}>{[mine ? player.nickname : null, player.owner ? "Chủ phòng" : null].filter(Boolean).join(" · ")}</Text>
              </View>
              <Text style={[styles.status, status.startsWith("✓") && styles.ready]}>{status}</Text>
            </View>
          );
        })}
      </View>
      <View style={duelStyles.card}>
        <Text style={duelStyles.body}>{`${topicName(view.settings.topic)} · ${view.settings.size} từ · ${GHEPCHU_DUEL_RULES.roundMs / 1000} giây mỗi từ`}</Text>
        <Text style={styles.role}>Mỗi từ nộp 1 lần. Đúng được 1 điểm. Bằng điểm thì ai nhanh hơn thắng.</Text>
      </View>
      <View style={styles.actions}>
        {error && <Text style={duelStyles.alert} accessibilityRole="alert">{error}</Text>}
        {main()}
        <Button label="Rời phòng" onPress={onLeave} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 24, fontWeight: "900", color: game.ink },
  center: { alignItems: "center" },
  code: { fontSize: 40, fontWeight: "900", letterSpacing: 6, color: game.ink },
  player: { flexDirection: "row", alignItems: "center", gap: 10 },
  who: { flex: 1 },
  role: { fontSize: 14, fontWeight: "700", color: game.muted },
  status: { flexShrink: 1, fontSize: 14, fontWeight: "800", color: game.muted, textAlign: "right" },
  ready: { color: game.mintInk },
  actions: { marginTop: "auto", gap: 10 },
});
