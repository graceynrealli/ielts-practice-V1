import { DIFFICULTIES, DIFFICULTY_LABEL } from "@ielts/shared";
import { StyleSheet, View } from "react-native";
import { Text } from "../text";
import type { XpSummary } from "../../lib/me-data";
import { xpChipLabel, xpChipText } from "../../lib/xp-view";
import { game } from "../theme";
import { Card, cardStyles } from "./block";

export const XP_EMPTY_TEXT = "Hoàn thành một mức trong bài luyện tập để nhận XP.";
export const XP_UNKNOWN_TEXT = "Chưa có dữ liệu XP.";
export const XP_GUEST_TEXT = "XP đang lưu trên máy này. Đăng nhập để giữ XP trên mọi thiết bị.";

/** Total XP, the XP received at each difficulty (AC44) and from games (FEAT-032 AC30). `guest` adds the sign-in hint. */
export function XpCard({ xp, guest }: { xp: XpSummary; guest: boolean }) {
  if (xp.total === null) {
    return (
      <Card title="Điểm XP">
        <Text style={cardStyles.muted}>{XP_UNKNOWN_TEXT}</Text>
      </Card>
    );
  }
  const gameXp = xp.gameXp ?? 0;
  return (
    <Card title="Điểm XP">
      <View accessible accessibilityLabel={xpChipLabel(xp.total)}>
        <Text style={styles.total}>{xpChipText(xp.total)}</Text>
      </View>
      {xp.total === 0 && gameXp === 0 ? (
        <Text style={cardStyles.muted}>{XP_EMPTY_TEXT}</Text>
      ) : (
        <View style={styles.row}>
          {DIFFICULTIES.map((d) => (
            <View key={d} style={styles.cell} accessible accessibilityLabel={`Mức ${DIFFICULTY_LABEL[d]}: ${xp.byDifficulty[d]} điểm XP`}>
              <Text style={styles.value}>{xp.byDifficulty[d]}</Text>
              <Text style={styles.caption}>{DIFFICULTY_LABEL[d]}</Text>
            </View>
          ))}
          {gameXp > 0 ? (
            <View style={styles.cell} accessible accessibilityLabel={`Game: ${gameXp} điểm XP`}>
              <Text style={styles.value}>{gameXp}</Text>
              <Text style={styles.caption}>Game</Text>
            </View>
          ) : null}
        </View>
      )}
      {guest ? <Text style={cardStyles.muted}>{XP_GUEST_TEXT}</Text> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  total: { fontSize: 32, fontWeight: "900", color: game.sunInk },
  row: { flexDirection: "row", gap: 10 },
  cell: { flex: 1, alignItems: "center", paddingVertical: 8, borderRadius: 14, backgroundColor: game.sunSoft, minHeight: 48 },
  value: { fontSize: 20, fontWeight: "900", color: game.ink },
  caption: { fontSize: 14, fontWeight: "700", color: game.muted },
});
