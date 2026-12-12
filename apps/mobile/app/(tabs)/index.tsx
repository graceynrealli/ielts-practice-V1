import { useCallback, useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { levelProgress, nextLesson, type Track } from "@ielts/shared";
import { ContinueButton } from "../../components/continue-button";
import { LevelSection } from "../../components/level-section";
import { ErrorView, LoadingView, MessageView } from "../../components/state-view";
import { colors } from "../../components/theme";
import { TrackTabs } from "../../components/track-tabs";
import { api } from "../../lib/api";
import { progressById } from "../../lib/me-data";
import { DEFAULT_TRACK, TRACK_LABELS, isRoadmapEmpty, toLevelRows } from "../../lib/roadmap";
import { useProgressBlock } from "../../lib/use-progress";
import { useAsync } from "../../lib/use-async";

export default function RoadmapScreen() {
  const [track, setTrack] = useState<Track>(DEFAULT_TRACK);
  const load = useCallback(() => api.getRoadmap(track), [track]);
  const { state, retry } = useAsync(load);
  // Progress is optional here: while it loads or fails, the roadmap still works without x/y.
  const progress = useProgressBlock().state;
  const entries = progress.status === "ready" ? progress.data : null;
  const byId = useMemo(() => (entries ? progressById(entries) : null), [entries]);

  return (
    <SafeAreaView style={styles.safe} edges={["left", "right"]}>
      <TrackTabs value={track} onChange={setTrack} />
      <ScrollView contentContainerStyle={styles.content}>
        {state.status === "loading" && <LoadingView label="Đang tải lộ trình..." />}
        {state.status === "error" && <ErrorView message="Không tải được lộ trình." onRetry={retry} />}
        {state.status === "ready" &&
          (isRoadmapEmpty(state.data) ? (
            <MessageView title={`${TRACK_LABELS[track]}: đang soạn`} body="Bài học của phần này sắp có." />
          ) : (
            <>
              {entries ? <ContinueButton next={nextLesson(state.data, entries)} /> : null}
              {toLevelRows(state.data).map((row) => (
                <LevelSection
                  key={row.level}
                  row={row}
                  summary={entries ? levelProgress(state.data, entries).find((p) => p.level === row.level) : undefined}
                  progress={byId}
                />
              ))}
            </>
          ))}
        <Text style={styles.hint}>Chọn một bài để bắt đầu học.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 32 },
  hint: { fontSize: 16, color: colors.muted, marginTop: 8 },
});
