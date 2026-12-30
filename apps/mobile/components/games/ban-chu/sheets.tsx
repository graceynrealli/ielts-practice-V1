import { BAN_CHU, BAN_CHU_TEXT, GAME_START_TEXT, banChuSummary, banChuXpText, bonusLine, type banChuRecord, type BanChuResult, type BanChuState } from "@ielts/shared";
import { useEffect, useState, type ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { GameButton } from "../../practice/game-button";
import { Mascot, type Mood } from "../../practice/mascot";
import { Text } from "../../text";
import { game } from "../../theme";
import { deviceStore } from "../../../lib/storage";
import { FirstWinPill } from "../start/first-win-pill";
import { Pill, SoloButton, StartShell } from "../start/start-screen";

/** A full screen over the court: it hides the board, so a pause gives no extra thinking time (AC37). */
function Sheet({ mood, title, children }: { mood: Mood; title: string; children: ReactNode }) {
  return (
    <View style={styles.cover}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Mascot mood={mood} size={96} decorative />
        <Text style={styles.title} accessibilityRole="header">{title}</Text>
        {children}
      </ScrollView>
    </View>
  );
}

/** One picture per rule after the first, which is the tagline. */
const RULE_ICONS = ["🎯", "💣", "❤️"];

/** This device's best score; 0 before the first ván or when storage fails. */
const useRecord = (): number => {
  const [best, setBest] = useState(0);
  useEffect(() => {
    void deviceStore.getItem(BAN_CHU.recordKey).then((stored) => setBest(Number(stored) || 0)).catch(() => undefined);
  }, []);
  return best;
};

export function StartSheet({ busy, onStart, onExit }: { busy: boolean; onStart: () => void; onExit: () => void }) {
  const best = useRecord();
  return (
    <StartShell title={BAN_CHU_TEXT.title} tagline={BAN_CHU_TEXT.rules[0] ?? ""} onClose={onExit}>
      <SoloButton busy={busy} onPress={onStart} />
      <Pill text={best > 0 ? `${GAME_START_TEXT.record(best)} · ${GAME_START_TEXT.xpReward}` : GAME_START_TEXT.xpReward} />
      <FirstWinPill />
      {BAN_CHU_TEXT.rules.slice(1).map((rule, i) => (
        <View key={rule} style={styles.card}>
          <Text style={styles.cardIcon}>{RULE_ICONS[i]}</Text>
          <Text style={styles.cardText}>{rule}</Text>
        </View>
      ))}
    </StartShell>
  );
}

export function PauseSheet({ leaving, onResume, onAskLeave, onLeave }: { leaving: boolean; onResume: () => void; onAskLeave: () => void; onLeave: () => void }) {
  return (
    <Sheet mood="happy" title={leaving ? "Kết thúc ván?" : "Tạm dừng"}>
      {leaving ? <Text style={styles.rule}>{BAN_CHU_TEXT.quitAsk}</Text> : null}
      <View style={styles.full}>
        <GameButton label={leaving ? "Ở lại" : "Tiếp tục"} onPress={onResume} />
        <GameButton label={leaving ? "Kết thúc" : "Thoát"} tone="plain" onPress={leaving ? onLeave : onAskLeave} />
      </View>
    </Sheet>
  );
}

export type Saving = { kind: "sending" } | { kind: "saved"; result: BanChuResult } | { kind: "failed"; retry?: () => void };

export function ResultSheet({ state, saving, record, onAgain, onExit, children }: { state: BanChuState; saving: Saving; record?: ReturnType<typeof banChuRecord> | undefined; onAgain: () => void; onExit: () => void; children?: ReactNode }) {
  const { score, hits, shots, bestCombo, missed } = banChuSummary(state);
  const bonus = saving.kind === "saved" ? bonusLine(saving.result.xpBonus) : null;
  return (
    <Sheet mood={record?.isNew || state.lives ? "cheer" : "sad"} title={BAN_CHU_TEXT.overTitle(state.lives)}>
      <Text style={styles.big}>{score}</Text>
      {record ? <Text style={styles.rule}>{BAN_CHU_TEXT.record(record.best, record.isNew)}</Text> : null}
      <Text style={styles.rule}>{`Phát đúng ${hits}/${shots} · Chuỗi dài nhất ${bestCombo}`}</Text>
      {saving.kind === "sending" ? <Text style={styles.rule}>Đang lưu XP...</Text> : null}
      {saving.kind === "saved" ? (
        <>
          <Text style={styles.rule}>{banChuXpText(saving.result)}</Text>
          {bonus ? <Text style={styles.rule}>{bonus}</Text> : null}
          {saving.result.dailyCap > 0 ? (
            <View testID="daily-xp-bar" style={styles.track}>
              <View style={[styles.fill, { width: `${Math.min(100, (saving.result.dailyXpToday / saving.result.dailyCap) * 100)}%` }]} />
            </View>
          ) : null}
        </>
      ) : null}
      {saving.kind === "failed" ? <Text style={styles.rule}>Chưa lưu được XP.</Text> : null}
      {children}
      {missed.map((w) => <Text key={w.id} style={styles.missed}>{`${w.word} · ${w.meaningVi}`}</Text>)}
      <View style={styles.full}>
        {saving.kind === "failed" && saving.retry ? <GameButton label="Thử lại" onPress={saving.retry} /> : null}
        <GameButton label="Chơi lại" onPress={onAgain} />
        <GameButton label="Về danh sách game" tone="plain" onPress={onExit} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  cover: { position: "absolute", left: 0, top: 0, right: 0, bottom: 0, backgroundColor: game.bg },
  scroll: { flexGrow: 1, alignItems: "center", justifyContent: "center", gap: 10, padding: 24 },
  title: { fontSize: 28, fontWeight: "900", color: game.ink },
  rule: { fontSize: 16, fontWeight: "700", color: game.ink, textAlign: "center" },
  big: { fontSize: 48, fontWeight: "900", color: game.sunInk },
  track: { alignSelf: "stretch", height: 12, borderRadius: 6, backgroundColor: game.line, overflow: "hidden" },
  fill: { height: 12, backgroundColor: game.mint },
  missed: { fontSize: 15, fontWeight: "800", color: game.redInk, backgroundColor: game.redSoft, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, overflow: "hidden" },
  full: { alignSelf: "stretch", gap: 10 },
  card: { flexDirection: "row", alignItems: "center", gap: 12, padding: 10, backgroundColor: game.card, borderRadius: 18, boxShadow: `0px 4px 0px ${game.line}` },
  cardIcon: { fontSize: 24 },
  cardText: { flex: 1, fontSize: 15, fontWeight: "800", color: game.ink },
});
