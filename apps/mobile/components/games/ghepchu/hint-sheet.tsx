import { Modal, ScrollView, StyleSheet, View } from "react-native";
import { GHEPCHU_RULES as R } from "@ielts/shared";

import { Text } from "../../text";
import { game } from "../../theme";
import { Button } from "./ui";

const WAYS: readonly (readonly [string, number])[] = [
  [`Đúng ngay ${R.streakEvery} từ liên tiếp`, R.streakBonus],
  ["Xong ván, tự ghép được một nửa", R.finishBonus],
  ["Đạt 3 sao", R.perfectBonus],
  [`Ôn đúng từ ${R.reviewMinWords} từ cần ôn (mỗi ván một lần)`, R.reviewBonus],
  ["Quà mỗi ngày", R.giftBonus],
];

/** How many hints are left and how to get more. */
export function HintSheet({ hints, onClose }: { hints: number; onClose: () => void }) {
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.veil}>
        <ScrollView style={styles.sheet} contentContainerStyle={styles.content}>
          <Text style={styles.title} accessibilityRole="header">{`💡 Bạn có ${hints}/${R.hintCap} gợi ý`}</Text>
          <Text style={styles.note}>{`Mỗi gợi ý mở 1 chữ. Mỗi từ dùng tối đa ${R.hintPerWord} lần và chữ cuối bạn luôn tự ghép.`}</Text>
          {WAYS.map(([text, value]) => (
            <View key={text} style={styles.way}>
              <Text style={styles.wayText}>{text}</Text>
              <Text style={styles.wayValue}>{`+${value}`}</Text>
            </View>
          ))}
          <Text style={styles.note}>{`Hết gợi ý vẫn chơi tiếp được: nghe và câu ví dụ luôn miễn phí, sai ${R.revealAfterWrong} lần thì xem được đáp án.`}</Text>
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
  title: { fontSize: 22, fontWeight: "900", color: game.ink },
  note: { fontSize: 14, fontWeight: "600", color: game.muted },
  way: { flexDirection: "row", justifyContent: "space-between", gap: 12, padding: 12, backgroundColor: game.card, borderRadius: 14 },
  wayText: { flex: 1, fontSize: 15, fontWeight: "700", color: game.ink },
  wayValue: { fontSize: 15, fontWeight: "900", color: game.ink },
});
