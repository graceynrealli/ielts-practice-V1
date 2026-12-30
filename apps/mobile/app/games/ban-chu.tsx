import { BAN_CHU, banChuRecord, isPermanentSendError, type BanChuRound, type BanChuState } from "@ielts/shared";
import { Stack, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AccountSection } from "../../components/account-section";
import { BanChuGame } from "../../components/games/ban-chu/game";
import { ResultSheet, StartSheet, type Saving } from "../../components/games/ban-chu/sheets";
import { CloseButton } from "../../components/games/word-search-screens";
import { ErrorView } from "../../components/state-view";
import { Text } from "../../components/text";
import { game } from "../../components/theme";
import { api } from "../../lib/api";
import { useSession } from "../../lib/session";
import { deviceStore } from "../../lib/storage";

type Phase =
  | { kind: "start"; busy: boolean }
  | { kind: "error"; text: string; retry?: () => void }
  | { kind: "playing"; round: BanChuRound }
  | { kind: "result"; round: BanChuRound; end: BanChuState };

const startError = (error: unknown): { text: string; retry: boolean } => {
  const status = (error as { status?: unknown } | null)?.status;
  if (status === 409) return { text: "Chưa đủ từ cho game này.", retry: false };
  if (status === 404) return { text: "Game đang tắt. Bạn quay lại sau nhé!", retry: false };
  return { text: "Không tải được ván chơi. Kiểm tra mạng và đăng nhập rồi thử lại.", retry: true };
};

export default function BanChuRoute() {
  const router = useRouter();
  const { ready, user, refreshXp } = useSession();
  const [phase, setPhase] = useState<Phase>({ kind: "start", busy: false });
  const [saving, setSaving] = useState<Saving>({ kind: "sending" });
  const [record, setRecord] = useState<ReturnType<typeof banChuRecord>>();
  const dealing = useRef(false);
  /** The ván whose result is on screen: a slow answer for an earlier one is dropped. */
  const shown = useRef<string | null>(null);
  const exit = useCallback(() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/games")), [router]);

  const start = useCallback(async (): Promise<void> => {
    if (dealing.current) return;
    dealing.current = true;
    setPhase({ kind: "start", busy: true });
    try {
      setPhase({ kind: "playing", round: await api.startBanChuRound() });
    } catch (error) {
      const { text, retry } = startError(error);
      setPhase({ kind: "error", text, ...(retry ? { retry: () => void start() } : {}) });
    } finally {
      dealing.current = false;
    }
  }, []);

  const round = phase.kind === "playing" ? phase.round : null;
  const finish = useCallback((end: BanChuState): void => {
    if (!round) return;
    const body = { correctWordIds: end.correctWordIds, seenWordIds: end.seenWordIds, tzOffsetMinutes: -new Date().getTimezoneOffset(), supportsConfiguredXp: true };
    // Sending twice is safe (the API counts a ván once), so a failed send is retried as is.
    shown.current = round.roundId;
    const settle = (next: Saving) => { if (shown.current === round.roundId) setSaving(next); };
    const send = async (): Promise<void> => {
      setSaving({ kind: "sending" });
      try {
        settle({ kind: "saved", result: await api.completeBanChuRound(round.roundId, body) });
        refreshXp();
      } catch (error) {
        settle(isPermanentSendError(error) ? { kind: "failed" } : { kind: "failed", retry: () => void send() });
      }
    };
    setPhase({ kind: "result", round, end });
    setRecord(undefined);
    // Storage failing only loses the record line.
    void deviceStore.getItem(BAN_CHU.recordKey).then(async (stored) => {
      const next = banChuRecord(stored, end.score);
      if (shown.current === round.roundId) setRecord(next);
      if (next.isNew) await deviceStore.setItem(BAN_CHU.recordKey, String(next.best));
    }).catch(() => undefined);
    void send();
  }, [round, refreshXp]);

  const body = () => {
    // A session that ends mid-ván must not take the court away; only the result needs signing in.
    if (phase.kind === "playing") return <BanChuGame key={phase.round.roundId} words={phase.round.words} onEnd={finish} />;
    if (phase.kind === "result") {
      return (
        // A session that ran out mid-ván: sign in here, then "Thử lại" sends the same ván.
        <ResultSheet state={phase.end} saving={saving} record={record} onAgain={() => void start()} onExit={exit}>
          {user ? null : <AccountSection />}
        </ResultSheet>
      );
    }
    if (!ready || !user) {
      return (
        <ScrollView contentContainerStyle={styles.content}>
          <CloseButton onPress={exit} />
          <Text style={styles.prompt}>Đăng nhập để chơi và nhận XP.</Text>
          <AccountSection />
        </ScrollView>
      );
    }
    if (phase.kind === "error") {
      return (
        <ScrollView contentContainerStyle={styles.content}>
          <CloseButton onPress={exit} />
          {phase.retry
            ? <ErrorView message={phase.text} onRetry={phase.retry} />
            : <ErrorView message={phase.text} onRetry={exit} retryLabel="Về danh sách game" />}
        </ScrollView>
      );
    }
    return <StartSheet busy={phase.busy} onStart={() => void start()} onExit={exit} />;
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* A drag near the edge must not leave the ván (AC45). */}
      <Stack.Screen options={{ gestureEnabled: phase.kind !== "playing" }} />
      {body()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: game.bg },
  content: { padding: 16, gap: 12 },
  prompt: { fontSize: 16, fontWeight: "700", color: game.muted },
});
