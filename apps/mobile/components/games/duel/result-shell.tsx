import { bonusLine, type DuelBaseResult, type DuelRoomView, type DuelSession } from "@ielts/shared";
import { useEffect, useState, type ReactNode } from "react";
import { ScrollView, Share, StyleSheet, View } from "react-native";

import { useReduceMotion } from "../../../lib/use-reduce-motion";
import { useSession } from "../../../lib/session";
import { Confetti } from "../../practice/confetti";
import { Mascot } from "../../practice/mascot";
import { Text } from "../../text";
import { game } from "../../theme";
import { Button } from "../ghepchu/ui";
import { inviteMessage } from "./invite";
import { ackMessage } from "./messages";
import { duelStyles, sidesOf } from "./parts";
import { ReportSheet } from "./report-sheet";

type Props = {
  view: DuelRoomView;
  session: DuelSession<DuelRoomView>;
  offline: boolean;
  onLeave: () => void;
  /** Why the game called it off. */
  cancelledText: string;
  /** How a match played to the end was decided. */
  finishedText: string;
  /** The game's own review of the match. */
  children?: ReactNode;
};

/** How it ended, from where this player stands. */
const explain = (result: DuelBaseResult, won: boolean, name: string, texts: { cancelledText: string; finishedText: string }): string => {
  switch (result.endReason) {
    case "cancelled":
      return texts.cancelledText;
    case "left":
      return won ? `${name} đã thoát trận.` : "Bạn đã thoát trận.";
    case "disconnect_timeout":
      return won ? `${name} mất mạng quá lâu.` : "Bạn mất mạng quá lâu nên bị tính thua.";
    case "finished":
      return texts.finishedText;
  }
};

const titleOf = (result: DuelBaseResult, won: boolean): string =>
  result.endReason === "cancelled" ? "Trận bị hủy" : result.winnerSeat === null ? "Hòa nhau" : won ? "Bạn thắng!" : "Bạn thua rồi";

/** The end of a match. Key it by match, so a rematch request or a report does not carry over. */
export function ResultShell({ view, session, offline, onLeave, cancelledText, finishedText, children }: Props) {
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
  // A cap of 0 means the server could not write the match yet; it sends the XP when it has.
  const written = result.dailyCap > 0;
  // An API without capReached only sends the numbers.
  const capped = written && (result.capReached ?? result.dailyXpToday >= result.dailyCap);
  const bonus = bonusLine(result.xpBonus);
  const { refreshXp } = useSession();
  useEffect(() => {
    if (written) refreshXp();
  }, [written, match.matchId, refreshXp]);

  const rematch = async (): Promise<void> => {
    setError(null);
    setAsked(true);
    const reply = await session.rematch();
    if (reply.ok) return;
    setAsked(false);
    setError(reply.code === "NOT_READY" ? "Chưa đấu lại được. Bạn thoát ra rồi tạo phòng mới nhé." : ackMessage(reply));
  };

  const share = (): void => {
    Share.share({ message: inviteMessage(view.code, process.env.EXPO_PUBLIC_WEB_URL, view.game) }).catch(() =>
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
        <Text style={duelStyles.note}>{explain(result, won, name, { cancelledText, finishedText })}</Text>
        {!cancelled && (
          <View style={[duelStyles.card, styles.center]}>
            <Text style={duelStyles.note}>{`Bạn · ${name}`}</Text>
            <Text style={styles.score}>{`${me?.score ?? 0} : ${other?.score ?? 0}`}</Text>
            <Text style={duelStyles.body}>{written ? `+${result.xpAwarded} XP` : "Đang tính XP..."}</Text>
            {bonus ? <Text style={duelStyles.body}>{bonus}</Text> : null}
            {capped && <Text style={duelStyles.note}>Hôm nay bạn đã đạt trần XP từ game.</Text>}
          </View>
        )}
        {error && <Text style={duelStyles.alert} accessibilityRole="alert">{error}</Text>}
        {again()}
        <Button label="Về trang đấu" onPress={onLeave} />

        {children}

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
  center: { alignItems: "center" },
  score: { fontSize: 40, fontWeight: "900", color: game.ink },
});
