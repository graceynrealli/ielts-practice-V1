import { useCallback, useRef } from "react";
import { Alert, ScrollView, View } from "react-native";

import { useDuelSession } from "../../../../lib/use-duel-session";
import { LoadingView } from "../../../state-view";
import { Text } from "../../../text";
import { CloseButton } from "../../word-search-screens";
import { Button } from "../ui";
import { Countdown } from "./countdown";
import { MatchStage } from "./match-stage";
import { duelStyles } from "./parts";
import { WaitingRoom } from "./waiting-room";

const ENDED = {
  gone: "Bạn không còn ở trong phòng này.",
  replaced: "Phòng này vừa được mở trên thiết bị khác.",
  expired: "Phòng đã hết hạn.",
};

/** One room, from waiting to the match. Leaving the screen drops the connection. */
export function Room({ roomId, onExit }: { roomId: string; onExit: () => void }) {
  const { state, session } = useDuelSession(roomId);
  const leaving = useRef(false);
  const { status, view, clockOffset } = state;

  const leave = useCallback(async (): Promise<void> => {
    if (leaving.current) return;
    leaving.current = true;
    // Offline the server cannot be told: it frees the seat by itself.
    await session?.leave();
    onExit();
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

  const ended = status === "gone" || status === "replaced" ? status : view?.roomStatus === "expired" || view?.roomStatus === "closed" ? "expired" : null;
  if (ended) {
    return (
      <ScrollView contentContainerStyle={duelStyles.content}>
        <Text style={duelStyles.alert} accessibilityRole="alert">{ENDED[ended]}</Text>
        <Button label="Về trang đấu" tone="mint" onPress={onExit} />
      </ScrollView>
    );
  }

  const offline = status === "offline";
  if (!view || !session) {
    return (
      <ScrollView contentContainerStyle={duelStyles.content}>
        <View style={duelStyles.close}>
          <CloseButton onPress={onExit} />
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
        ? <Countdown view={view} deadlineAt={match.deadlineAt} clockOffset={clockOffset} />
        : match
          ? <MatchStage view={view} session={session} clockOffset={clockOffset} onLeave={confirmLeave} />
          : <WaitingRoom view={view} session={session} onLeave={confirmLeave} />}
    </>
  );
}
