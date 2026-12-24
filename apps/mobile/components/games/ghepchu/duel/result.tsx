import { type DuelSession, type DuelView } from "@ielts/shared";
import { useState } from "react";
import { ScrollView, Share, StyleSheet, View } from "react-native";

import { useReduceMotion } from "../../../../lib/use-reduce-motion";
import { Confetti } from "../../../practice/confetti";
import { Mascot } from "../../../practice/mascot";
import { Text } from "../../../text";
import { game } from "../../../theme";
import { MockButton } from "../../word-search-ui";
import { Button, speak } from "../ui";
import { sidesOf } from "./hud";
import { inviteMessage } from "./invite";
import { ackMessage } from "./messages";
import { duelStyles } from "./parts";
import { ReportSheet } from "./report-sheet";

type Props = { view: DuelView; session: DuelSession; offline: boolean; onLeave: () => void };
type Outcome = NonNullable<NonNullable<DuelView["match"]>["result"]>;

/** How it ended, from where this player stands. */
const explain = (result: Outcome, won: boolean, name: string, tied: boolean): string => {
  switch (result.endReason) {
    case "cancelled":
      return "Không ai thắng, không có XP. Trận dừng sớm vì có người rời khi chưa ai nộp từ nào, mất mạng quá lâu hoặc máy chủ gặp sự cố.";
    case "left":
      return won ? `${name} đã thoát trận.` : "Bạn đã thoát trận.";
    case "disconnect_timeout":
      return won ? `${name} mất mạng quá lâu.` : "Bạn mất mạng quá lâu nên bị tính thua.";
    case "finished":
      if (result.winnerSeat === null) return "Bằng điểm và bằng thời gian.";
      if (tied) return won ? "Bằng điểm, bạn nhanh hơn." : `Bằng điểm, ${name} nhanh hơn.`;
      return won ? "Bạn đúng nhiều hơn." : `${name} đúng nhiều hơn.`;
  }
};

const titleOf = (result: Outcome, won: boolean): string =>
  result.endReason === "cancelled" ? "Trận bị hủy" : result.winnerSeat === null ? "Hòa nhau" : won ? "Bạn thắng!" : "Bạn thua rồi";

/** Remounted for every match, so a rematch request or a report does not carry over. */
export function Result({ view, session, offline, onLeave }: Props) {
  const match = view.match!;
  const result = match.result!;
  const { me, other } = sidesOf(view);
  const reduce = useReduceMotion();
  const [asked, setAsked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [sent, setSent] = useState<{ blocked: boolean } | null>(null);

  const name = other?.nickname ?? "Bạn kia";
  const won = result.winnerSeat === view.you;
  const cancelled = result.endReason === "cancelled";
  // The server holds a seat (graceEndsAt) only for someone who may come back.
  const gone = !other || (!other.connected && other.graceEndsAt === null);
  const away = !gone && other?.connected === false;
  const capped = result.dailyCap > 0 && result.dailyXpToday >= result.dailyCap;

  const rematch = async (): Promise<void> => {
    setError(null);
    setAsked(true);
    const reply = await session.rematch();
    if (reply.ok) return;
    setAsked(false);
    setError(reply.code === "NOT_READY" ? "Chưa đấu lại được. Bạn thoát ra rồi tạo phòng mới nhé." : ackMessage(reply));
  };

  const share = (): void => {
    Share.share({ message: inviteMessage(view.code, process.env.EXPO_PUBLIC_WEB_URL) }).catch(() =>
      setError("Không mở được mục chia sẻ. Bạn đọc mã cho bạn mình nhé."),
    );
  };

  const again = () => {
    if (sent?.blocked) return null;
    if (gone) {
      return (
        <View style={duelStyles.card}>
          <Text style={duelStyles.body}>{`${name} đã rời phòng. Muốn đấu tiếp, gửi mã ${view.code} cho bạn của bạn.`}</Text>
          <Button label="Chia sẻ link mời" onPress={share} />
        </View>
      );
    }
    const label = away ? `Chờ ${name} kết nối lại` : asked ? `Chờ ${name} đồng ý` : "Đấu lại";
    return (
      <>
        {!away && !asked && other?.ready && <Text style={duelStyles.note} accessibilityRole="alert">{`${name} muốn đấu lại!`}</Text>}
        <Button label={label} tone="mint" disabled={away || asked || offline} onPress={() => void rematch()} />
      </>
    );
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={duelStyles.content}>
        <View style={styles.center}>
          <Mascot mood={won ? "cheer" : "happy"} size={104} decorative still />
        </View>
        <Text style={duelStyles.title} accessibilityRole="header">{titleOf(result, won)}</Text>
        <Text style={duelStyles.note}>{explain(result, won, name, me?.score === other?.score)}</Text>
        {!cancelled && (
          <View style={[duelStyles.card, styles.center]}>
            <Text style={duelStyles.note}>{`Bạn · ${name}`}</Text>
            <Text style={styles.score}>{`${me?.score ?? 0} : ${other?.score ?? 0}`}</Text>
            {/* A cap of 0 means the server could not write the match yet; it sends the XP when it has. */}
            <Text style={duelStyles.body}>{result.dailyCap === 0 ? "Đang tính XP..." : `+${result.xpAwarded} XP`}</Text>
            {capped && <Text style={duelStyles.note}>Hôm nay bạn đã đạt trần XP từ game.</Text>}
          </View>
        )}
        {error && <Text style={duelStyles.alert} accessibilityRole="alert">{error}</Text>}
        {again()}
        <Button label="Về trang đấu" onPress={onLeave} />

        {result.words.map((entry) => {
          const mine = entry.correct[view.you] === true;
          const theirs = entry.correct[view.you === 0 ? 1 : 0] === true;
          return (
            <View key={entry.word} style={styles.row}>
              <View style={styles.flex} accessible accessibilityLabel={`${entry.word}: ${entry.meaningVi}. Bạn ${mine ? "đúng" : "sai"}, ${name} ${theirs ? "đúng" : "sai"}`}>
                <Text style={duelStyles.body}>{entry.word}</Text>
                <Text style={styles.sub}>{entry.meaningVi}</Text>
                <Text style={styles.sub}>{`Bạn ${mine ? "✓" : "✗"} · ${name} ${theirs ? "✓" : "✗"}`}</Text>
              </View>
              <MockButton accessibilityLabel={`Nghe ${entry.word}`} onPress={() => speak(entry.word)}><Text>🔊</Text></MockButton>
            </View>
          );
        })}

        {sent
          ? <Text style={duelStyles.note} accessibilityRole="alert">{sent.blocked ? `Đã chặn ${name}. Hai bạn sẽ không gặp lại nhau.` : "Đã gửi báo cáo. Cảm ơn bạn."}</Text>
          : <Button label="Báo cáo hoặc chặn" onPress={() => setSheet(true)} />}
      </ScrollView>
      {won && !reduce && <Confetti />}
      {sheet && <ReportSheet matchId={match.matchId} name={name} onClose={() => setSheet(false)} onSent={(blocked) => { setSent({ blocked }); setSheet(false); }} />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  center: { alignItems: "center" },
  score: { fontSize: 40, fontWeight: "900", color: game.ink },
  row: { flexDirection: "row", alignItems: "center", gap: 10, padding: 10, backgroundColor: game.card, borderRadius: 14 },
  sub: { fontSize: 13, fontWeight: "700", color: game.muted },
});
