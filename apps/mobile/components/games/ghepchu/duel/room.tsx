import { useCallback, useRef } from "react";
import { Alert, ScrollView, View } from "react-native";

import { useDuelSession } from "../../../../lib/use-duel-session";
import { LoadingView } from "../../../state-view";
import { Text } from "../../../text";
import { CloseButton } from "../../word-search-screens";
import { Button } from "../ui";
import { Countdown } from "./countdown";
import { MatchStage } from "./match-stage";
import { DUEL_OFF_MESSAGE, NOT_IN_ROOM_MESSAGE } from "./messages";
import { duelStyles } from "./parts";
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
    if (view?.match?.status !== "in_progress") {
      void leave();
      return;
    }
    Alert.alert("Thoát trận?", "Thoát bây giờ là bạn thua trận này.", [
      { text: "Ở lại", style: "cancel" },
      { text: "Thoát", style: "destructive", onPress: () => void leave() },
    ]);
  };

  const ended = status === "gone" || status === "replaced" || status === "closed" ? status : view?.roomStatus === "expired" || view?.roomStatus === "closed" ? "expired" : null;
  if (ended) {
    return (
      <ScrollView contentContainerStyle={duelStyles.content}>
        <Text style={duelStyles.alert} accessibilityRole="alert">{ENDED[ended]}</Text>
        {ended === "replaced" && <Button label="Chơi ở đây" tone="mint" onPress={restart} />}
        <Button label="Về trang đấu" tone={ended === "replaced" ? "plain" : "mint"} onPress={() => onExit(ended === "replaced")} />
      </ScrollView>
    );
  }

  const offline = status === "offline";
  if (!view || !session) {
    return (
      <ScrollView contentContainerStyle={duelStyles.content}>
        <View style={duelStyles.close}>
          <CloseButton onPress={() => onExit(true)} />
        </View>
        {offline
          ? <Text style={duelStyles.alert} accessibilityRole="alert">Chưa kết nối được. Đang thử lại...</Text>
          : <LoadingView label="Đang vào phòng..." />}
      </ScrollView>
    );
  }

  const match = view.match;
  return (
    <>
      {offline && <Text style={duelStyles.alert} accessibilityRole="alert">Mất kết nối. Đang thử lại...</Text>}
      {match?.status === "countdown"
        ? <Countdown view={view} deadlineAt={match.deadlineAt} clockOffset={clockOffset} offline={offline} />
        : match
          ? <MatchStage view={view} session={session} clockOffset={clockOffset} onLeave={confirmLeave} />
          : <WaitingRoom view={view} session={session} onLeave={confirmLeave} />}
    </>
  );
}
