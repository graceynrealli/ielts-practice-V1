import { useCallback, useMemo, useState } from "react";
import { ScrollView, StyleSheet, useWindowDimensions } from "react-native";
import { Text } from "../../components/text";
import { SafeAreaView } from "react-native-safe-area-context";
import { levelProgress, nextLesson, type ProgressEntry, type Roadmap, type Track } from "@ielts/shared";
import { ContinueButton } from "../../components/continue-button";
import { DeckList } from "../../components/course/deck-list";
import { PronunciationEntry } from "../../components/ipa/entry-card";
import { LevelSection } from "../../components/level-section";
import { ErrorView, LoadingView, MessageView } from "../../components/state-view";
import { game } from "../../components/theme";
import { TrackTabs } from "../../components/track-tabs";
import { api } from "../../lib/api";
import { progressById } from "../../lib/me-data";
import { DEFAULT_TRACK, TRACK_LABELS, isRoadmapEmpty, toLevelRows } from "../../lib/roadmap";
import { useProgressBlock } from "../../lib/use-progress";
import { useAsync } from "../../lib/use-async";

/** The winding path of one track: "Học tiếp" button, then a banner and round nodes per level. */
function PathView({ roadmap, entries, byId, width }: {
  roadmap: Roadmap;
  entries: readonly ProgressEntry[] | null;
  byId: ReadonlyMap<string, ProgressEntry> | null;
  width: number;
}) {
  const next = entries ? nextLesson(roadmap, entries) : null;
  const current = next && next.kind !== "done" ? next : null;
  const summaries = entries ? levelProgress(roadmap, entries) : null;
  return (
    <>
      {next ? <ContinueButton next={next} /> : null}
      {toLevelRows(roadmap).map((row) => (
        <LevelSection
          key={row.level}
          row={row}
          summary={summaries?.find((p) => p.level === row.level)}
          progress={byId}
          currentId={current?.lesson.id ?? null}
          currentKind={current?.kind ?? "start"}
          width={width}
        />
      ))}
    </>
  );
}

export default function RoadmapScreen() {
  const [track, setTrack] = useState<Track>(DEFAULT_TRACK);
  const load = useCallback(() => api.getRoadmap(track), [track]);
  const { state, retry } = useAsync(load);
  // Published vocabulary decks take the place of the lesson path on the CEFR tab (FEAT-031 R4).
  // A failed read gives no decks, so the tab keeps its lessons.
  const loadDecks = useCallback(async () => (track === "cefr" ? await api.getCourseDecks().catch(() => []) : []), [track]);
  const decks = useAsync(loadDecks).state;
  const deckList = track === "cefr" && decks.status === "ready" ? decks.data : [];
  // Progress is optional here: while it loads or fails, the roadmap still works without x/y.
  const progress = useProgressBlock().state;
  const entries = progress.status === "ready" ? progress.data : null;
  const byId = useMemo(() => (entries ? progressById(entries) : null), [entries]);
  const { width } = useWindowDimensions();

  return (
    <SafeAreaView style={styles.safe} edges={["left", "right"]}>
      <TrackTabs value={track} onChange={setTrack} />
      <ScrollView contentContainerStyle={styles.content}>
        <PronunciationEntry />
        {state.status === "loading" && <LoadingView label="Đang tải lộ trình..." />}
        {state.status === "error" && <ErrorView message="Không tải được lộ trình." onRetry={retry} />}
        {deckList.length > 0 && <DeckList decks={deckList} />}
        {state.status === "ready" && deckList.length === 0 &&
          (isRoadmapEmpty(state.data) ? (
            <MessageView title={`${TRACK_LABELS[track]}: đang soạn`} body="Bài học của phần này sắp có." />
          ) : (
            <PathView roadmap={state.data} entries={entries} byId={byId} width={width} />
          ))}
        {deckList.length > 0 || (state.status === "ready" && !isRoadmapEmpty(state.data)) ? (
          <Text style={styles.hint}>Chọn một bài để bắt đầu học.</Text>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: game.bg },
  content: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 32 },
  hint: { fontSize: 16, fontWeight: "600", color: game.muted, marginTop: 8, textAlign: "center" },
});
