import { isPermanentSendError, roundDurationMs, type MemoryGameState, type MemoryRound, type RoundResult } from "@ielts/shared";
import { Stack, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AccountSection } from "../../components/account-section";
import { DuelEntry } from "../../components/games/duel/entry";
import { MemoryGame, MemoryResult } from "../../components/games/memory-game";
import { CloseButton } from "../../components/games/word-search-screens";
import { ErrorView, LoadingView } from "../../components/state-view";
import { Text } from "../../components/text";
import { game } from "../../components/theme";
import { api } from "../../lib/api";
import { useSession } from "../../lib/session";

type Phase =
  | { kind: "loading" }
  | { kind: "error"; text: string; retry: () => void; label?: string }
  | { kind: "playing"; round: MemoryRound }
  | { kind: "result"; end: MemoryGameState; result: RoundResult };

export default function MemoryScreen() {
  const router = useRouter();
  const { ready, user, refreshXp } = useSession();
  const [phase, setPhase] = useState<Phase>({ kind: "loading" });
  const [running, setRunning] = useState(false);
  const startedAt = useRef(0);
  const exit = useCallback(() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/games")), [router]);

  const load = useCallback(async (): Promise<void> => {
    setPhase({ kind: "loading" });
    try {
      const round = await api.startMemoryRound();
      startedAt.current = Date.now();
      setPhase({ kind: "playing", round });
    } catch {
      setPhase({ kind: "error", text: "Không tải được ván chơi. Kiểm tra mạng và đăng nhập rồi thử lại.", retry: () => void load() });
    }
  }, []);

  // The same learner signing in again keeps the screen, so an unsent result survives. A ván
  // being played cannot: its board is gone with the screen, so a new one is dealt.
  const openedFor = useRef<string | null>(null);
  const kind = useRef(phase.kind);
  kind.current = phase.kind;
  const userId = user?.id ?? null;
  useEffect(() => {
    if (userId === null || (openedFor.current === userId && kind.current !== "playing")) return;
    openedFor.current = userId;
    void load();
  }, [userId, load]);

  const roundId = phase.kind === "playing" ? phase.round.roundId : null;
  const finish = useCallback((end: MemoryGameState): void => {
    if (!roundId) return;
    const body = { pairs: end.matched.length, moves: end.moves, durationMs: roundDurationMs(startedAt.current, Date.now()), tzOffsetMinutes: -new Date().getTimezoneOffset() };
    // Sending twice is safe (the API counts a ván once), so a failed send is retried as is.
    const send = async (): Promise<void> => {
      try {
        setPhase({ kind: "result", end, result: await api.completeRound(roundId, body) });
        refreshXp();
      } catch (error) {
        setPhase(isPermanentSendError(error)
          ? { kind: "error", text: "Ván này không gửi được nên không tính XP.", retry: () => void load(), label: "Chơi ván mới" }
          : { kind: "error", text: "Không gửi được kết quả. Kiểm tra mạng rồi thử lại.", retry: () => void send() });
      }
    };
    void send();
  }, [roundId, load, refreshXp]);

  const body = () => {
    if (!ready) return <LoadingView />;
    if (!user) {
      return (
        <ScrollView contentContainerStyle={styles.content}>
          <CloseButton onPress={exit} />
          <Text style={styles.prompt}>Đăng nhập để chơi và nhận XP.</Text>
          <AccountSection />
        </ScrollView>
      );
    }
    if (phase.kind === "playing") {
      return <MemoryGame key={phase.round.roundId} boards={phase.round.boards} look={phase.round.style} onFinish={finish} onExit={exit} onRunningChange={setRunning} duel={<DuelEntry game="memory" />} />;
    }
    if (phase.kind === "result") return <MemoryResult end={phase.end} result={phase.result} onAgain={() => void load()} onExit={exit} />;
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <CloseButton onPress={exit} />
        {phase.kind === "error"
          ? <ErrorView message={phase.text} onRetry={phase.retry} {...(phase.label ? { retryLabel: phase.label } : {})} />
          : <LoadingView label="Đang chia từ..." />}
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* A drag near the edge must not leave the ván. */}
      <Stack.Screen options={{ gestureEnabled: !running }} />
      {body()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: game.bg },
  content: { padding: 16, gap: 12 },
  prompt: { fontSize: 16, fontWeight: "700", color: game.muted },
});
