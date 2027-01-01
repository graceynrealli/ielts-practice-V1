import { GHEPCHU_RULES, isPermanentSendError, type GhepChuProgress, type GhepChuRound, type RoundResult } from "@ielts/shared";
import { Stack, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AccountSection } from "../../components/account-section";
import { EndScreen } from "../../components/games/ghepchu/end-screen";
import { HintSheet } from "../../components/games/ghepchu/hint-sheet";
import { MapScreen, type Size } from "../../components/games/ghepchu/map-screen";
import { PlayScreen } from "../../components/games/ghepchu/play-screen";
import { Button } from "../../components/games/ghepchu/ui";
import { CloseButton } from "../../components/games/word-search-screens";
import { ErrorView, LoadingView } from "../../components/state-view";
import { Text } from "../../components/text";
import { game } from "../../components/theme";
import { api } from "../../lib/api";
import { useDuelEnabled } from "../../lib/use-duel-enabled";
import { useSession } from "../../lib/session";

type Choice = { size?: number; topic?: string; reviewOf?: string };
type Phase =
  | { kind: "loading"; label: string }
  | { kind: "error"; text: string; retry: () => void; label?: string }
  | { kind: "map" }
  | { kind: "playing"; round: GhepChuRound; isReview: boolean }
  | { kind: "result"; round: GhepChuRound; isReview: boolean; result: RoundResult };

const tzOffsetMinutes = (): number => -new Date().getTimezoneOffset();
const statusOf = (error: unknown): unknown => (error as { status?: unknown } | null)?.status;

export default function GhepChuRoute() {
  const router = useRouter();
  const { ready, user, refreshXp } = useSession();
  const signedIn = user !== null;
  const [phase, setPhase] = useState<Phase>({ kind: "loading", label: "Đang mở bản đồ..." });
  const [progress, setProgress] = useState<GhepChuProgress | null>(null);
  const [size, setSize] = useState<Size>(GHEPCHU_RULES.sizes[0]);
  const [notice, setNotice] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [running, setRunning] = useState(false);
  /** The size and topic picked on the map, for "Ván mới". */
  const picked = useRef<Choice>({});
  const exit = useCallback(() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/games")), [router]);

  // Only the newest deal may show: a late answer must not replace what the learner moved on to.
  const deal = useRef(0);
  const openMap = useCallback(async (): Promise<void> => {
    deal.current += 1;
    setPhase({ kind: "loading", label: "Đang mở bản đồ..." });
    try {
      setProgress(await api.getGhepChuProgress(tzOffsetMinutes()));
      setPhase({ kind: "map" });
    } catch (error) {
      // The app and the API ship separately: a 404 means the API is still the old one.
      const text = statusOf(error) === 404 ? "Game đang được cập nhật. Bạn thử lại sau ít phút nhé." : "Không tải được bản đồ. Kiểm tra mạng rồi thử lại.";
      setPhase({ kind: "error", text, retry: () => void openMap() });
    }
  }, []);

  // The same learner signing in again keeps the screen, so an unsent result survives. A ván
  // being played cannot: its board is gone with the screen, so that one goes back to the map.
  const openedFor = useRef<string | null>(null);
  const kind = useRef(phase.kind);
  kind.current = phase.kind;
  const userId = user?.id ?? null;
  // The way into the online duel stays hidden unless the API says it is switched on.
  const duelOn = useDuelEnabled(userId).availability.kind === "on";
  useEffect(() => {
    if (userId === null || (openedFor.current === userId && kind.current !== "playing")) return;
    openedFor.current = userId;
    void openMap();
  }, [userId, openMap]);

  const start = async (choice: Choice): Promise<void> => {
    const mine = ++deal.current;
    setNotice(null);
    setPhase({ kind: "loading", label: "Đang gieo hạt..." });
    try {
      const round = await api.startGhepChuRound(choice);
      if (mine === deal.current) setPhase({ kind: "playing", round, isReview: choice.reviewOf !== undefined });
    } catch (error) {
      if (mine !== deal.current) return;
      if (statusOf(error) === 409) {
        setNotice("Chưa đủ từ cho lựa chọn này. Bạn chọn chủ đề khác nhé.");
        void openMap();
        return;
      }
      setPhase({ kind: "error", text: "Không tải được ván chơi. Kiểm tra mạng và đăng nhập rồi thử lại.", retry: () => void start(choice) });
    }
  };

  const finish = (round: GhepChuRound, isReview: boolean, durationMs: number): void => {
    const body = { durationMs, tzOffsetMinutes: tzOffsetMinutes() };
    // Sending twice is safe (the API counts a ván once), so a failed send is retried as is.
    const send = async (): Promise<void> => {
      setPhase({ kind: "loading", label: "Đang gửi kết quả..." });
      try {
        setPhase({ kind: "result", round, isReview, result: await api.completeRound(round.roundId, body) });
        refreshXp();
      } catch (error) {
        setPhase(isPermanentSendError(error)
          ? { kind: "error", text: "Ván này không gửi được nên không tính XP.", retry: () => void openMap(), label: "Về bản đồ" }
          : { kind: "error", text: "Không gửi được kết quả. Kiểm tra mạng rồi thử lại.", retry: () => void send() });
      }
    };
    void send();
  };

  const claim = async (): Promise<void> => {
    try {
      const { added } = await api.claimGhepChuGift(tzOffsetMinutes());
      setNotice(added > 0 ? `+${added} 💡 quà hôm nay` : "Kho gợi ý đã đầy");
    } catch (error) {
      // 409: already claimed on another device.
      if (statusOf(error) !== 409) setNotice("Chưa nhận được quà. Bạn thử lại nhé.");
    }
    try {
      setProgress(await api.getGhepChuProgress(tzOffsetMinutes()));
    } catch {
      // The map on screen stays; it refreshes on the next visit.
    }
  };

  const body = () => {
    if (!ready) return <LoadingView />;
    if (!signedIn) {
      return (
        <ScrollView contentContainerStyle={styles.content}>
          <CloseButton onPress={exit} />
          <Text style={styles.prompt}>Đăng nhập để chơi và nhận XP.</Text>
          <AccountSection />
        </ScrollView>
      );
    }
    if (phase.kind === "playing") {
      return <PlayScreen key={phase.round.roundId} round={phase.round} onExit={() => void openMap()} onFinish={(ms) => finish(phase.round, phase.isReview, ms)} onRunningChange={setRunning} />;
    }
    if (phase.kind === "result") {
      return (
        <EndScreen
          result={phase.result}
          puzzles={phase.round.puzzles}
          isReview={phase.isReview}
          onReview={() => void start({ reviewOf: phase.round.roundId })}
          onNewRound={() => void start(picked.current)}
          onMap={() => void openMap()}
        />
      );
    }
    if (phase.kind === "map" && progress) {
      return (
        <>
          <MapScreen
            progress={progress}
            size={size}
            notice={notice}
            onSize={setSize}
            onStart={(topic) => {
              picked.current = topic ? { size, topic } : { size };
              void start(picked.current);
            }}
            onGift={() => void claim()}
            onHints={() => setSheet(true)}
            onClose={exit}
            {...(duelOn ? { onDuel: () => router.push("/games/ghep-chu-duel") } : {})}
          />
          {sheet && <HintSheet hints={progress.hints} onClose={() => setSheet(false)} />}
        </>
      );
    }
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <CloseButton onPress={() => { deal.current += 1; exit(); }} />
        {phase.kind === "error"
          ? <ErrorView message={phase.text} onRetry={phase.retry} {...(phase.label ? { retryLabel: phase.label } : {})} />
          : <LoadingView {...(phase.kind === "loading" ? { label: phase.label } : {})} />}
        {phase.kind === "error" && progress && !phase.label && <Button label="Về bản đồ" onPress={() => void openMap()} />}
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
