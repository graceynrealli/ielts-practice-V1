import { useRouter } from "expo-router";
import { levelProgressLabel, type LevelProgress, type ProgressEntry } from "@ielts/shared";
import { StyleSheet, View } from "react-native";
import { Text } from "./text";
import { STATUS_LABELS, bestScoreLabel, highestBadge, statusOf } from "../lib/me-data";
import { nodeState, pathOffset } from "../lib/path-layout";
import { LEVEL_LABELS, type LevelRow } from "../lib/roadmap";
import { PathNode } from "./path-node";
import { game } from "./theme";

/**
 * One level: a coloured banner, then its lessons as round nodes on a winding path.
 * `progress` is null until it is known (or when it failed): the banner then shows only the lesson count and all nodes look unstarted.
 * `currentId` is the lesson "Học tiếp" points to; it gets the star, the bubble and the mascot.
 */
export function LevelSection({ row, summary, progress, currentId = null, currentKind = "start", width }: {
  row: LevelRow;
  summary?: LevelProgress | undefined;
  progress?: ReadonlyMap<string, ProgressEntry> | null;
  currentId?: string | null;
  currentKind?: "start" | "continue";
  /** Screen width in dp, so the path stays on screen. */
  width: number;
}) {
  const router = useRouter();
  const count = row.lessons.length;
  const countText = count === 0 ? "Đang soạn" : summary ? `${levelProgressLabel(summary.completed, summary.total)} bài hoàn thành` : `${count} bài`;
  const fraction = summary && summary.total > 0 ? Math.min(1, summary.completed / summary.total) : 0;
  return (
    <View style={styles.section}>
      <View style={styles.banner} accessibilityRole="header">
        <View style={styles.bannerTop}>
          <Text style={styles.title}>{LEVEL_LABELS[row.level]}</Text>
          <Text style={styles.count}>{countText}</Text>
        </View>
        {summary ? (
          <View style={styles.track} accessible={false} importantForAccessibility="no-hide-descendants">
            <View style={[styles.fill, { width: `${Math.round(fraction * 100)}%` }]} />
          </View>
        ) : null}
      </View>
      <View style={styles.path}>
        {row.lessons.map((lesson, index) => {
          const entry = progress?.get(lesson.id);
          const status = progress ? statusOf(entry) : null;
          const best = bestScoreLabel(entry);
          const badge = highestBadge(entry);
          const state = nodeState(lesson.id, currentId, progress ?? null);
          return (
            <PathNode
              key={lesson.id}
              state={state}
              title={lesson.title}
              detail={best}
              badge={badge}
              bubble={currentKind === "continue" ? "HỌC TIẾP" : "BẮT ĐẦU"}
              offset={pathOffset(index, width)}
              accessibilityLabel={`Bài: ${lesson.title}${status ? `, ${STATUS_LABELS[status]}` : ""}${best ? `, ${best}` : ""}${badge ? `, mức cao nhất đã đạt: ${badge.replace("Mức ", "")}` : ""}${state === "current" ? ", bài tiếp theo" : ""}`}
              onPress={() => router.push({ pathname: "/lessons/[slug]", params: { slug: lesson.slug } })}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 18, marginBottom: 24 },
  banner: {
    gap: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: game.line,
    backgroundColor: game.card,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  bannerTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  title: { flexShrink: 1, fontSize: 20, fontWeight: "800", color: game.ink },
  count: { fontSize: 15, fontWeight: "800", color: game.mintInk },
  track: { height: 14, borderRadius: 999, backgroundColor: game.line, overflow: "hidden" },
  fill: { height: 14, borderRadius: 999, backgroundColor: game.mint, borderTopWidth: 3, borderTopColor: "rgba(255,255,255,0.35)" },
  path: { gap: 22, alignItems: "center", paddingTop: 36, paddingBottom: 8 },
});
