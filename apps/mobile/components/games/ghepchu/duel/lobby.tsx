import { GHEPCHU_DUEL_RULES, GHEPCHU_RULES, duelJoinSchema, type DuelRoomRef, type GhepChuProgress } from "@ielts/shared";
import { useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { duelApi } from "../../../../lib/duel-api";
import { api } from "../../../../lib/api";
import { Text, TextInput } from "../../../text";
import { game } from "../../../theme";
import { CloseButton } from "../../word-search-screens";
import { Button } from "../ui";
import { extractCode } from "./invite";
import { BAD_CODE_MESSAGE, httpMessage } from "./messages";
import { duelStyles, topicName } from "./parts";

/** Create a room, enter a friend's code, or go back to the room this device is still in. */
export function Lobby({ saved, onRoom, onExit }: { saved: DuelRoomRef | null; onRoom: (room: DuelRoomRef) => void; onExit: () => void }) {
  const [topics, setTopics] = useState<GhepChuProgress["topics"]>([]);
  const [topic, setTopic] = useState<string | null>(null);
  const [size, setSize] = useState<(typeof GHEPCHU_DUEL_RULES.sizes)[number]>(GHEPCHU_DUEL_RULES.sizes[0]);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    // Without the list a room can still be created with every topic mixed.
    api.getGhepChuProgress(-new Date().getTimezoneOffset()).then(
      (progress) => { if (alive.current) setTopics(progress.topics.filter((t) => t.total >= GHEPCHU_RULES.minWords)); },
      () => undefined,
    );
    return () => { alive.current = false; };
  }, []);

  const enter = async (request: () => Promise<DuelRoomRef>): Promise<void> => {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError(null);
    try {
      const room = await request();
      if (alive.current) onRoom(room);
    } catch (e) {
      if (alive.current) setError(httpMessage(e));
    } finally {
      sending.current = false;
      if (alive.current) setBusy(false);
    }
  };

  const join = (): void => {
    const parsed = duelJoinSchema.safeParse({ code });
    if (!parsed.success) {
      setError(BAD_CODE_MESSAGE);
      return;
    }
    void enter(() => duelApi.joinRoom(parsed.data.code));
  };

  return (
    <ScrollView contentContainerStyle={duelStyles.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <View style={duelStyles.close}>
        <CloseButton onPress={onExit} />
      </View>
      <View>
        <Text style={duelStyles.title} accessibilityRole="header">Đấu Ghép chữ</Text>
        <Text style={duelStyles.note}>2 người, cùng từ, cùng lúc</Text>
      </View>
      {error && <Text style={duelStyles.alert} accessibilityRole="alert">{error}</Text>}
      {saved && <Button label={`Quay lại phòng ${saved.code}`} tone="sun" onPress={() => onRoom(saved)} />}
      <View style={duelStyles.card}>
        <Text style={duelStyles.heading}>Chủ đề</Text>
        <View style={styles.topics}>
          {[null, ...topics.map((t) => t.key)].map((key) => (
            <View key={key ?? "all"} style={styles.topic}>
              <Button label={topicName(key)} tone={topic === key ? "sun" : "plain"} selected={topic === key} onPress={() => setTopic(key)} />
            </View>
          ))}
        </View>
        <Text style={duelStyles.heading}>Số từ</Text>
        <View style={styles.row}>
          {GHEPCHU_DUEL_RULES.sizes.map((value) => (
            <View key={value} style={styles.flex}>
              <Button label={`${value} từ`} tone={size === value ? "sun" : "plain"} selected={size === value} onPress={() => setSize(value)} />
            </View>
          ))}
        </View>
      </View>
      <Button label="Tạo phòng" tone="mint" disabled={busy} onPress={() => void enter(() => duelApi.createRoom(topic ? { size, topic } : { size }))} />
      <View style={duelStyles.card}>
        <Text style={duelStyles.heading}>Có mã phòng?</Text>
        <View style={styles.row}>
          <TextInput
            style={styles.input}
            accessibilityLabel="Mã phòng"
            placeholder="Nhập 6 ký tự"
            placeholderTextColor={game.muted}
            autoCapitalize="characters"
            autoCorrect={false}
            returnKeyType="go"
            value={code}
            onChangeText={(text) => setCode(extractCode(text))}
            onSubmitEditing={join}
          />
          <View style={styles.go}>
            <Button label="Vào" disabled={busy} onPress={join} />
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  topics: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 10 },
  topic: { width: "48%" },
  row: { flexDirection: "row", gap: 10 },
  flex: { flex: 1 },
  go: { width: 90 },
  input: { flex: 1, minWidth: 0, minHeight: 52, borderWidth: 2, borderColor: game.lineDark, borderRadius: 14, paddingHorizontal: 12, fontSize: 18, fontWeight: "900", color: game.ink, backgroundColor: game.card },
});
