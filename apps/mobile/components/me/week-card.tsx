import { VN_TZ_OFFSET_MINUTES, type AttemptSummary } from "@ielts/shared";
import { StyleSheet, View } from "react-native";
import { Text } from "../text";
import type { AsyncState } from "../../lib/use-async";
import { WEEK_DAYS, todayIndex, weekActivity } from "../../lib/week";
import { GameCard } from "../game/card";
import { game } from "../theme";

/** "Tuần này": seven dots, Monday first, flame on the days with an attempt. Hidden if the history failed (the dots are optional). */
export function WeekCard({ attempts, now }: { attempts: AsyncState<AttemptSummary[]>; now: Date }) {
  if (attempts.status === "error") return null;
  const dates = attempts.status === "ready" ? attempts.data.map((a) => a.createdAt) : [];
  const days = weekActivity(dates, now, VN_TZ_OFFSET_MINUTES);
  const today = todayIndex(now, VN_TZ_OFFSET_MINUTES);
  const learned = WEEK_DAYS.filter((_, i) => days[i]);
  const summary = learned.length === 0 ? "chưa có ngày nào" : `đã học ${learned.join(", ")}`;
  return (
    <GameCard>
      <Text style={styles.title} accessibilityRole="header">Tuần này</Text>
      <View style={styles.row} accessible accessibilityLabel={`Tuần này: ${summary}`}>
        {WEEK_DAYS.map((name, i) => (
          <View key={name} style={styles.day}>
            <Text style={[styles.name, i === today && styles.today]}>{name}</Text>
            <View style={[styles.dot, days[i] && styles.dotOn, i === today && styles.dotToday]}>
              {days[i] ? <Text style={styles.flame} importantForAccessibility="no">🔥</Text> : null}
            </View>
          </View>
        ))}
      </View>
    </GameCard>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 18, fontWeight: "900", color: game.ink },
  row: { flexDirection: "row", gap: 6 },
  day: { flex: 1, alignItems: "center", gap: 4 },
  name: { fontSize: 13, fontWeight: "800", color: game.muted },
  today: { color: game.skyDark },
  dot: { width: 32, height: 32, borderRadius: 16, backgroundColor: game.line, alignItems: "center", justifyContent: "center" },
  dotOn: { backgroundColor: game.sunSoft },
  dotToday: { borderWidth: 3, borderColor: game.sky },
  flame: { fontSize: 16 },
});
