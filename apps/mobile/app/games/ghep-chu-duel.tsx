import { useRouter } from "expo-router";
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
import { duelApi } from "../../lib/duel-api";
import { useSession } from "../../lib/session";

type Gate = { kind: "loading" } | { kind: "open" } | { kind: "closed"; text: string; retry: boolean };

export default function GhepChuDuelRoute() {
  const router = useRouter();
  const { ready, user } = useSession();
  const userId = user?.id ?? null;
  const [gate, setGate] = useState<Gate>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  /** The room belongs to the account that entered it. */
  const [room, setRoom] = useState<{ roomId: string; userId: string } | null>(null);
  const exit = useCallback(() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/games")), [router]);
  const toLobby = useCallback(() => setRoom(null), []);

  useEffect(() => {
    if (userId === null) return;
    let alive = true;
    setGate({ kind: "loading" });
    duelApi.enabled().then(
      (enabled) => { if (alive) setGate(enabled ? { kind: "open" } : { kind: "closed", text: DUEL_OFF_MESSAGE, retry: false }); },
      (error: unknown) => { if (alive) setGate({ kind: "closed", text: httpMessage(error), retry: true }); },
    );
    return () => { alive = false; };
  }, [userId, attempt]);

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
    if (gate.kind === "open") return <Lobby onExit={exit} onRoom={({ roomId }) => setRoom({ roomId, userId })} />;
    return (
      <ScrollView contentContainerStyle={duelStyles.content}>
        <CloseButton onPress={exit} />
        {gate.kind === "loading" && <LoadingView />}
        {gate.kind === "closed" && (gate.retry
          ? <ErrorView message={gate.text} onRetry={() => setAttempt((n) => n + 1)} />
          : <Text style={duelStyles.alert} accessibilityRole="alert">{gate.text}</Text>)}
      </ScrollView>
    );
  };

  return <SafeAreaView style={styles.safe}>{body()}</SafeAreaView>;
}

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: game.bg } });
