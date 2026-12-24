import { BAN_CHU, BAN_CHU_TEXT, banChuOutcome, banChuSummary, banChuXpText, formatClock, type BanChuResult, type BanChuState } from "@ielts/shared";
import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { GameButton } from "../../practice/game-button";
import { Mascot, type Mood } from "../../practice/mascot";
import { Text } from "../../text";
import { game } from "../../theme";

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

export function StartSheet({ busy, onStart, onExit }: { busy: boolean; onStart: () => void; onExit: () => void }) {
  return (
    <Sheet mood="cheer" title={BAN_CHU_TEXT.title}>
      <Text style={styles.clock}>{formatClock(BAN_CHU.time.defaultSec * 1000)}</Text>
      {BAN_CHU_TEXT.rules.map((rule) => <Text key={rule} style={styles.rule}>{rule}</Text>)}
      <View style={styles.full}>
        <GameButton label={busy ? "Đang chia từ..." : "Bắt đầu"} disabled={busy} onPress={onStart} />
        <GameButton label="Để sau" tone="plain" onPress={onExit} />
      </View>
    </Sheet>
  );
}

export function PauseSheet({ leaving, onResume, onAskLeave, onLeave }: { leaving: boolean; onResume: () => void; onAskLeave: () => void; onLeave: () => void }) {
  return (
    <Sheet mood="happy" title={leaving ? "Thoát ván?" : "Tạm dừng"}>
      {leaving ? <Text style={styles.rule}>Thoát thì ván này không được tính XP.</Text> : null}
      <View style={styles.full}>
        <GameButton label={leaving ? "Ở lại" : "Tiếp tục"} onPress={onResume} />
        <GameButton label="Thoát" tone="plain" onPress={leaving ? onLeave : onAskLeave} />
      </View>
    </Sheet>
  );
}

export type Saving = { kind: "sending" } | { kind: "saved"; result: BanChuResult } | { kind: "failed"; retry?: () => void };

export function ResultSheet({ state, saving, onAgain, onExit, children }: { state: BanChuState; saving: Saving; onAgain: () => void; onExit: () => void; children?: ReactNode }) {
  const { score, hits, shots, bestCombo, missed } = banChuSummary(state);
  const won = banChuOutcome(state) === "won";
  return (
    <Sheet mood={won ? "cheer" : "sad"} title={won ? "Chiến thắng!" : "Thua rồi"}>
      <Text style={styles.big}>{score}</Text>
      <Text style={styles.rule}>{`Phát đúng ${hits}/${shots} · Chuỗi dài nhất ${bestCombo}`}</Text>
      {saving.kind === "sending" ? <Text style={styles.rule}>Đang lưu XP...</Text> : null}
      {saving.kind === "saved" ? (
        <>
          <Text style={styles.rule}>{banChuXpText(saving.result)}</Text>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.min(100, (saving.result.dailyXpToday / saving.result.dailyCap) * 100)}%` }]} />
          </View>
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
  clock: { fontSize: 20, fontWeight: "900", color: game.ink },
  rule: { fontSize: 16, fontWeight: "700", color: game.ink, textAlign: "center" },
  big: { fontSize: 48, fontWeight: "900", color: game.sunInk },
  track: { alignSelf: "stretch", height: 12, borderRadius: 6, backgroundColor: game.line, overflow: "hidden" },
  fill: { height: 12, backgroundColor: game.mint },
  missed: { fontSize: 15, fontWeight: "800", color: game.redInk, backgroundColor: game.redSoft, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, overflow: "hidden" },
  full: { alignSelf: "stretch", gap: 10 },
});
