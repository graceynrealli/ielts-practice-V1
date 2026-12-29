import { type DuelReportInput } from "@ielts/shared";
import { useRef, useState } from "react";
import { Modal, ScrollView, StyleSheet, View } from "react-native";

import { duelApi } from "../../../../lib/duel-api";
import { Text } from "../../../text";
import { game } from "../../../theme";
import { Button } from "../ui";
import { duelStyles } from "./parts";

const REASONS: readonly (readonly [NonNullable<DuelReportInput["reason"]>, string])[] = [
  ["nickname", "Tên không phù hợp"],
  ["cheating", "Chơi gian lận"],
  ["other", "Lý do khác"],
];

type Props = { matchId: string; name: string; onSent: (blocked: boolean) => void; onClose: () => void };

export function ReportSheet({ matchId, name, onSent, onClose }: Props) {
  const [reason, setReason] = useState<DuelReportInput["reason"]>(undefined);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);

  const send = async (block: boolean): Promise<void> => {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setFailed(false);
    try {
      await duelApi.report(reason ? { matchId, block, reason } : { matchId, block });
      onSent(block);
    } catch {
      setFailed(true);
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.veil}>
        <ScrollView style={styles.sheet} contentContainerStyle={styles.content}>
          <Text style={duelStyles.heading} accessibilityRole="header">{`Báo cáo hoặc chặn ${name}`}</Text>
          <Text style={styles.note}>Chọn lý do (không bắt buộc). Chặn thì hai người không gặp lại nhau.</Text>
          {REASONS.map(([key, label]) => (
            <Button key={key} label={label} tone={reason === key ? "sun" : "plain"} selected={reason === key} onPress={() => setReason(key)} />
          ))}
          {failed && <Text style={duelStyles.alert} accessibilityRole="alert">Chưa gửi được. Kiểm tra mạng rồi thử lại.</Text>}
          <Button label="Chặn người này" tone="mint" disabled={busy} onPress={() => void send(true)} />
          <Button label="Chỉ báo cáo" disabled={busy} onPress={() => void send(false)} />
          <Button label="Đóng" onPress={onClose} />
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  veil: { flex: 1, justifyContent: "flex-end", backgroundColor: "#0009" },
  sheet: { flexGrow: 0, maxHeight: "90%", backgroundColor: game.sunSoft, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  content: { padding: 16, paddingBottom: 32, gap: 10 },
  note: { fontSize: 14, fontWeight: "600", color: game.muted },
});
