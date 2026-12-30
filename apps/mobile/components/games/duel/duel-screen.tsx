import { Stack, useRouter } from "expo-router";
import { type DuelGame, type DuelRoomRef } from "@ielts/shared";
import { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { forgetRoom, recallRoom, rememberRoom } from "../../../lib/duel-room-memory";
import { useDuelEnabled } from "../../../lib/use-duel-enabled";
import { useSession } from "../../../lib/session";
import { AccountSection } from "../../account-section";
import { ErrorView, LoadingView } from "../../state-view";
import { Text } from "../../text";
import { game as theme } from "../../theme";
import { CloseButton } from "../word-search-screens";
import { Lobby } from "./lobby";
import { DUEL_OFF_MESSAGE, httpMessage } from "./messages";
import { duelStyles } from "./parts";
import { DUEL_UIS } from "./registry";
import { Room } from "./room";

/** One game's duel: create or join a room, then everything that happens in it. A code of another game opens that game. */
export function DuelScreen({ game: screenGame }: { game: DuelGame }) {
  const router = useRouter();
  const { ready, user } = useSession();
  const userId = user?.id ?? null;
  const { availability, retry } = useDuelEnabled(userId);
  /** The room belongs to the account that entered it. */
  const [room, setRoom] = useState<(DuelRoomRef & { userId: string }) | null>(null);
  const [game, setGame] = useState(screenGame);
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
    setGame(ref.game);
    setRoom({ ...ref, userId: owner });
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
    if (room && room.userId === userId) return <Room key={room.roomId} game={room.game} roomId={room.roomId} onExit={toLobby} />;
    // A switched-off game still offers the way back: whoever is seated may return.
    const open = availability.kind === "on" && DUEL_UIS[game] !== null && (availability.games[game] || saved?.game === game);
    if (open) return <Lobby key={game} game={game} saved={saved} onExit={exit} onRoom={(ref) => enter(ref, userId)} />;
    return (
      <ScrollView contentContainerStyle={duelStyles.content}>
        <CloseButton onPress={exit} />
        {availability.kind === "loading" && <LoadingView />}
        {(availability.kind === "off" || availability.kind === "on") && <Text style={duelStyles.alert} accessibilityRole="alert">{DUEL_OFF_MESSAGE}</Text>}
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

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: theme.bg } });
