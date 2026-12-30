import { isPermanentSendError, roundDurationMs, type MemoryGameState, type MemoryRound, type RoundResult } from "@ielts/shared";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { DuelEntry } from "../../components/games/duel/entry";
import { MemoryGame, MemoryResult } from "../../components/games/memory-game";
import { ErrorView, LoadingView } from "../../components/state-view";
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
  const { refreshXp } = useSession();
  const [phase, setPhase] = useState<Phase>({ kind: "loading" });
  const startedAt = useRef(0);
  const exit = useCallback(() => router.back(), [router]);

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

  useEffect(() => {
    void load();
  }, [load]);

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

  return (
    <SafeAreaView style={styles.safe}>
      {phase.kind === "loading" && <LoadingView label="Đang chia từ..." />}
      {phase.kind === "error" && <ErrorView message={phase.text} onRetry={phase.retry} {...(phase.label ? { retryLabel: phase.label } : {})} />}
      {phase.kind === "playing" && <MemoryGame key={phase.round.roundId} boards={phase.round.boards} look={phase.round.style} onFinish={finish} onExit={exit} duel={<DuelEntry game="memory" />} />}
      {phase.kind === "result" && <MemoryResult end={phase.end} result={phase.result} onAgain={() => void load()} onExit={exit} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: game.bg } });
