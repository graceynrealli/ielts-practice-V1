import { isPermanentSendError, type GameTopic, type RoundResult, type WordSearchLevel, type WordSearchRoundCreated } from "@ielts/shared";
import { Stack, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AccountSection } from "../../components/account-section";
import { DuelEntry } from "../../components/games/duel/entry";
import { WordSearchPlay, type WordSearchSummary } from "../../components/games/word-search";
import { CloseButton, WordSearchHome, WordSearchResult } from "../../components/games/word-search-screens";
import { ErrorView, LoadingView } from "../../components/state-view";
import { Text } from "../../components/text";
import { game } from "../../components/theme";
import { api } from "../../lib/api";
import { useSession } from "../../lib/session";

type Phase =
  | { kind: "loading"; label: string }
  | { kind: "error"; text: string; retry: () => void; label?: string }
  | { kind: "home" }
  | { kind: "playing"; round: WordSearchRoundCreated }
  | { kind: "result"; round: WordSearchRoundCreated; summary: WordSearchSummary; result: RoundResult };

const NOT_ENOUGH_WORDS = 409;

export default function WordSearchRoute() {
  const router = useRouter();
  const { ready, user, refreshXp } = useSession();
  const signedIn = user !== null;
  const [phase, setPhase] = useState<Phase>({ kind: "loading", label: "Đang tải chủ đề..." });
  const [topics, setTopics] = useState<GameTopic[] | null>(null);
  const [level, setLevel] = useState<WordSearchLevel>("easy");
  const [topic, setTopic] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const exit = useCallback(() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/games")), [router]);
  const goHome = useCallback(() => setPhase({ kind: "home" }), []);

  const loadTopics = useCallback(async (): Promise<void> => {
    setPhase({ kind: "loading", label: "Đang tải chủ đề..." });
    try {
      setTopics(await api.getGameTopics());
      setPhase({ kind: "home" });
    } catch {
      setPhase({ kind: "error", text: "Không tải được chủ đề. Kiểm tra mạng rồi thử lại.", retry: () => void loadTopics() });
    }
  }, []);

  useEffect(() => {
    if (signedIn && topics === null) void loadTopics();
  }, [signedIn, topics, loadTopics]);

  // Only the newest deal may show: a late answer must not replace what the learner moved on to.
  const deal = useRef(0);
  const start = async (chosen: string | null = topic): Promise<void> => {
    const mine = ++deal.current;
    setPhase({ kind: "loading", label: "Đang chia từ..." });
    try {
      const round = await api.startWordSearchRound({ level, topic: chosen });
      if (mine === deal.current) setPhase({ kind: "playing", round });
    } catch (error) {
      if (mine !== deal.current) return;
      setPhase((error as { status?: unknown } | null)?.status === NOT_ENOUGH_WORDS
        ? { kind: "error", text: "Chủ đề này chưa đủ từ để chơi.", retry: goHome, label: "Chọn chủ đề khác" }
        : { kind: "error", text: "Không tải được ván chơi. Kiểm tra mạng và đăng nhập rồi thử lại.", retry: () => void start(chosen) });
    }
  };

  const finish = (round: WordSearchRoundCreated, summary: WordSearchSummary): void => {
    const body = { foundWords: summary.foundWords, durationMs: summary.durationMs, tzOffsetMinutes: -new Date().getTimezoneOffset() };
    // Sending twice is safe (the API counts a ván once), so a failed send is retried as is.
    const send = async (): Promise<void> => {
      setPhase({ kind: "loading", label: "Đang gửi kết quả..." });
      try {
        setPhase({ kind: "result", round, summary, result: await api.completeRound(round.roundId, body) });
        refreshXp();
      } catch (error) {
        setPhase(isPermanentSendError(error)
          ? { kind: "error", text: "Ván này không gửi được nên không tính XP.", retry: () => void start(), label: "Chơi ván mới" }
          : { kind: "error", text: "Không gửi được kết quả. Kiểm tra mạng rồi thử lại.", retry: () => void send() });
      }
    };
    void send();
  };

  // The phase stays in state while signed out, so an unsent result is still there after signing in again.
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
      return <WordSearchPlay key={phase.round.roundId} round={phase.round.grid} onFinish={(summary) => finish(phase.round, summary)} onExit={goHome} onRunningChange={setRunning} />;
    }
    if (phase.kind === "result") {
      return <WordSearchResult round={phase.round.grid} summary={phase.summary} result={phase.result} onAgain={() => void start()} onChange={goHome} />;
    }
    if (phase.kind === "home" && topics) {
      return (
        <WordSearchHome
          topics={topics}
          level={level}
          onLevel={setLevel}
          onStart={(chosen) => {
            setTopic(chosen);
            void start(chosen);
          }}
          onClose={exit}
          duel={<DuelEntry game="wordsearch" />}
        />
      );
    }
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <CloseButton onPress={() => { deal.current += 1; exit(); }} />
        {phase.kind === "error"
          ? <ErrorView message={phase.text} onRetry={phase.retry} {...(phase.label ? { retryLabel: phase.label } : {})} />
          : <LoadingView {...(phase.kind === "loading" ? { label: phase.label } : {})} />}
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
