import { Stack, useRouter } from "expo-router";
import { type DuelRoomRef } from "@ielts/shared";
import { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AccountSection } from "../../components/account-section";
import { Lobby } from "../../components/games/ghepchu/duel/lobby";
import { DUEL_OFF_MESSAGE, httpMessage } from "../../components/games/ghepchu/duel/messages";
import { duelStyles } from "../../components/games/ghepchu/duel/parts";
import { Room } from "../../components/games/ghepchu/duel/room";
import { CloseButton } from "../../components/games/word-search-screens";
import { ErrorView, LoadingView } from "../../components/state-view";
import { Text } from "../../components/text";
import { game } from "../../components/theme";
import { forgetRoom, recallRoom, rememberRoom } from "../../lib/duel-room-memory";
import { useDuelEnabled } from "../../lib/use-duel-enabled";
import { useSession } from "../../lib/session";

export default function GhepChuDuelRoute() {
  const router = useRouter();
  const { ready, user } = useSession();
  const userId = user?.id ?? null;
  const { availability, retry } = useDuelEnabled(userId);
  /** The room belongs to the account that entered it. */
  const [room, setRoom] = useState<{ roomId: string; userId: string } | null>(null);
  const [saved, setSaved] = useState<DuelRoomRef | null>(null);
  const exit = useCallback(() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/games")), [router]);
  const toLobby = useCallback((keepSeat?: boolean) => {
    if (!keepSeat) {
      forgetRoom();
      setSaved(null);
    }
    setRoom(null);
  }, []);

  useEffect(() => {
    setSaved(null);
    if (userId === null) return;
    let alive = true;
    void recallRoom(userId).then((found) => { if (alive) setSaved(found); });
    return () => { alive = false; };
  }, [userId]);

  const enter = (ref: DuelRoomRef, owner: string): void => {
    rememberRoom(owner, ref);
    setSaved(ref);
    setRoom({ roomId: ref.roomId, userId: owner });
  };

  const body = () => {
    if (!ready) return <LoadingView />;
    if (userId === null) {
      return (
        <ScrollView contentContainerStyle={duelStyles.content}>
          <CloseButton onPress={exit} />
          <Text style={duelStyles.body}>Đăng nhập để đấu với bạn.</Text>
          <AccountSection />
        </ScrollView>
      );
    }
    if (room && room.userId === userId) return <Room key={room.roomId} roomId={room.roomId} onExit={toLobby} />;
    if (availability.kind === "on") return <Lobby saved={saved} onExit={exit} onRoom={(ref) => enter(ref, userId)} />;
    return (
      <ScrollView contentContainerStyle={duelStyles.content}>
        <CloseButton onPress={exit} />
        {availability.kind === "loading" && <LoadingView />}
        {availability.kind === "off" && <Text style={duelStyles.alert} accessibilityRole="alert">{DUEL_OFF_MESSAGE}</Text>}
        {availability.kind === "unreachable" && <ErrorView message={httpMessage(availability.error)} onRetry={retry} />}
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* In a room the swipe back would walk out without asking. */}
      <Stack.Screen options={{ gestureEnabled: !(room && room.userId === userId) }} />
      {body()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: game.bg } });
