import { buildHistory, levelProgress, nextLesson } from "@ielts/shared";
import { router } from "expo-router";
import { useCallback, useMemo } from "react";
import { ScrollView, StyleSheet } from "react-native";
import { Text } from "../../components/text";
import { AccountSection } from "../../components/account-section";
import { Block } from "../../components/me/block";
import { ContinueCard } from "../../components/me/continue-card";
import { HistoryList } from "../../components/me/history-list";
import { LevelProgressList } from "../../components/me/level-progress-list";
import { GameButton } from "../../components/practice/game-button";
import { StatCards } from "../../components/me/stat-cards";
import { WeekCard } from "../../components/me/week-card";
import { XpCard } from "../../components/me/xp-card";
import { game } from "../../components/theme";
import { api } from "../../lib/api";
import { DEFAULT_TRACK } from "../../lib/roadmap";
import { useSession } from "../../lib/session";
import { useAttemptsBlock, useProgressBlock, useStreakBlock, useXpBlock } from "../../lib/use-progress";
import { combineAsync, useAsync } from "../../lib/use-async";

export default function MeScreen() {
  const { ready, user } = useSession();
  const loadRoadmap = useCallback(() => api.getRoadmap(DEFAULT_TRACK), []);
  const roadmap = useAsync(loadRoadmap);
  const progress = useProgressBlock();
  const attempts = useAttemptsBlock();
  const streak = useStreakBlock();
  const xp = useXpBlock();
  const progressState = combineAsync(roadmap.state, progress.state);
  const historyState = combineAsync(roadmap.state, attempts.state);
  // A failed roadmap is retried together with the block that needed it.
  const retryProgress = () => { if (roadmap.state.status === "error") roadmap.retry(); progress.retry(); };
  const retryHistory = () => { if (roadmap.state.status === "error") roadmap.retry(); attempts.retry(); };
  const now = useMemo(() => new Date(), [attempts.state]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title} accessibilityRole="header">Của tôi</Text>
      {ready && user === null ? (
        <Text style={styles.muted}>Bạn đang học với tư cách khách: tiến độ lưu trên máy này. Đăng nhập để lưu và đồng bộ.</Text>
      ) : null}
      <AccountSection />
      <StatCards streak={streak.state} progress={progressState} />
      <Block state={xp.state} label="điểm XP" onRetry={xp.retry}>
        {(summary) => <XpCard xp={summary} guest={ready && user === null} />}
      </Block>
      <WeekCard attempts={attempts.state} now={now} />
      <Block state={progressState} label="tiến độ" onRetry={retryProgress}>
        {([rm, entries]) => (
          <>
            <ContinueCard next={nextLesson(rm, entries)} />
            <LevelProgressList items={levelProgress(rm, entries)} />
          </>
        )}
      </Block>
      <Block state={historyState} label="lịch sử làm bài" onRetry={retryHistory}>
        {([rm, items]) => {
          const first = nextLesson(rm, []);
          return <HistoryList items={buildHistory(items, rm, now)} startSlug={first.kind === "done" ? null : first.lesson.slug} />;
        }}
      </Block>
      <GameButton label="Nguồn dữ liệu" tone="plain" small onPress={() => router.push("/data-sources")} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: game.bg },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  title: { fontSize: 28, lineHeight: 36, fontWeight: "800", color: game.ink },
  muted: { fontSize: 16, fontWeight: "600", color: game.muted },
});
