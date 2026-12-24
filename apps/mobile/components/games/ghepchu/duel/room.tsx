import { GHEPCHU_DUEL_RULES } from "@ielts/shared";
import { useCallback, useEffect, useRef } from "react";
import { Alert, BackHandler, ScrollView, View } from "react-native";

import { useDuelSession } from "../../../../lib/use-duel-session";
import { LoadingView } from "../../../state-view";
import { Text } from "../../../text";
import { CloseButton } from "../../word-search-screens";
import { Button } from "../ui";
import { Countdown } from "./countdown";
import { DUEL_OFF_MESSAGE, NOT_IN_ROOM_MESSAGE } from "./messages";
import { duelStyles } from "./parts";
import { Play } from "./play";
import { Result } from "./result";
import { Reveal } from "./reveal";
import { WaitingRoom } from "./waiting-room";

const ENDED = {
  gone: NOT_IN_ROOM_MESSAGE,
  replaced: "Phòng này vừa được mở trên thiết bị khác.",
  expired: "Phòng đã hết hạn.",
  closed: DUEL_OFF_MESSAGE,
};

/**
 * One room, from waiting to the match. Leaving the screen drops the connection.
 * `onExit(true)` means the seat may still be held, so the lobby should keep the way back.
 */
export function Room({ roomId, onExit }: { roomId: string; onExit: (keepSeat?: boolean) => void }) {
  const { state, session, restart } = useDuelSession(roomId);
  const leaving = useRef(false);
  const { status, view, clockOffset } = state;

  const leave = useCallback(async (): Promise<void> => {
    if (leaving.current) return;
    leaving.current = true;
    // Offline the server cannot be told: it frees the seat by itself.
    const reply = await session?.leave();
    onExit(reply?.ok !== true);
  }, [session, onExit]);

  // Walking out of a running match loses it, so ask first.
  const confirmLeave = (): void => {
    const running = view?.match?.status;
    if (running !== "countdown" && running !== "in_progress") {
      void leave();
      return;
    }
    const warning = running === "countdown" ? "Trận chưa bắt đầu sẽ bị hủy." : "Thoát bây giờ là bạn thua ngay và không được XP. Nếu chưa ai nộp từ nào thì trận bị hủy, không ai thua.";
    Alert.alert("Thoát trận?", warning, [
      { text: "Ở lại", style: "cancel" },
      { text: "Thoát", style: "destructive", onPress: () => void leave() },
    ]);
  };

  const ended = status === "gone" || status === "replaced" || status === "closed" ? status : view?.roomStatus === "expired" || view?.roomStatus === "closed" ? "expired" : null;
  // Android's back key does what the close button on screen would.
  const back = useRef<() => void>(() => undefined);
  back.current = () => {
    if (ended) onExit(ended === "replaced");
    else if (!view) onExit(true);
    else confirmLeave();
  };
  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      back.current();
      return true;
    });
    return () => subscription.remove();
  }, []);

  if (ended) {
    return (
      <ScrollView contentContainerStyle={duelStyles.content}>
        <Text style={duelStyles.alert} accessibilityRole="alert">{ENDED[ended]}</Text>
        {ended === "replaced" && <Button label="Chơi ở đây" tone="mint" onPress={restart} />}
        <Button label="Về trang đấu" tone={ended === "replaced" ? "plain" : "mint"} onPress={() => onExit(ended === "replaced")} />
      </ScrollView>
    );
  }

  // Reconnecting counts as offline: what is on screen may be old and nothing can be sent.
  const offline = status !== "online";
  if (!view || !session) {
    return (
      <ScrollView contentContainerStyle={duelStyles.content}>
        <View style={duelStyles.close}>
          <CloseButton onPress={() => onExit(true)} />
        </View>
        {status === "offline"
          ? (
            <>
              <Text style={duelStyles.alert} accessibilityRole="alert">Chưa kết nối được. Đang thử lại...</Text>
              <Button label="Thử lại ngay" tone="mint" onPress={() => session?.resume()} />
            </>
          )
          : <LoadingView label="Đang vào phòng..." />}
      </ScrollView>
    );
  }

  const match = view.match;
  const screen = () => {
    if (!match) return <WaitingRoom view={view} session={session} onLeave={confirmLeave} />;
    if (match.status === "countdown") return <Countdown view={view} deadlineAt={match.deadlineAt} clockOffset={clockOffset} offline={offline} />;
    if (match.result) return <Result key={match.matchId} view={view} session={session} offline={offline} onLeave={confirmLeave} />;
    if (!match.puzzle) return <LoadingView />;
    if (match.reveal) return <Reveal key={match.roundIndex} view={view} clockOffset={clockOffset} onLeave={confirmLeave} />;
    return <Play key={`${match.matchId}:${match.roundIndex}`} view={view} session={session} clockOffset={clockOffset} offline={offline} onLeave={confirmLeave} />;
  };

  return (
    <>
      {offline && (
        <>
          <Text style={duelStyles.alert} accessibilityRole="alert">Mất kết nối. Đang thử lại...</Text>
          {match?.status === "in_progress" && <Text style={duelStyles.note}>{`Trận vẫn chạy. Bạn có ${GHEPCHU_DUEL_RULES.graceMs / 1000} giây để quay lại.`}</Text>}
        </>
      )}
      {screen()}
    </>
  );
}
