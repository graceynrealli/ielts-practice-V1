import { BAN_CHU, BAN_CHU_TEXT, GAME_START_TEXT, banChuSummary, banChuXpText, type banChuRecord, type BanChuResult, type BanChuState } from "@ielts/shared";
import { useEffect, useState, type ReactNode } from "react";
import { Mascot, type MascotMood } from "../../practice/mascot";
import { BonusLine } from "../bonus-line";
import { Reward, SoloButton, StartShell } from "../start/start-screen";
import { AppLink } from "../../app-link";

export const Sheet = ({ mood, title, children }: { mood: MascotMood; title: string; children: ReactNode }) => (
  <div className="bc-sheet" role="dialog" aria-label={title}>
    <Mascot mood={mood} size={110} />
    <h2>{title}</h2>
    {children}
  </div>
);

const BackToGames = () => <AppLink className="bc-btn bc-btn-alt" href="/games">Về danh sách game</AppLink>;

/** One picture per rule after the first, which is the tagline. */
const RULE_ICONS = ["🎯", "💣", "❤️"];

/** This device's best score; 0 before the first ván or when storage is blocked. */
const useRecord = (): number => {
  const [best, setBest] = useState(0);
  useEffect(() => {
    try { setBest(Number(window.localStorage.getItem(BAN_CHU.recordKey)) || 0); } catch { /* no record line */ }
  }, []);
  return best;
};

export const StartScreen = ({ busy, onStart }: { busy: boolean; onStart: () => void }) => {
  const best = useRecord();
  return (
    <StartShell title={BAN_CHU_TEXT.title} tagline={BAN_CHU_TEXT.rules[0] ?? ""}>
      <SoloButton busy={busy} onClick={onStart} />
      <Reward text={best > 0 ? `${GAME_START_TEXT.record(best)} · ${GAME_START_TEXT.xpReward}` : GAME_START_TEXT.xpReward} />
      <ul className="gc-rules">
        {BAN_CHU_TEXT.rules.slice(1).map((rule, i) => <li key={rule}><span aria-hidden="true">{RULE_ICONS[i]}</span>{rule}</li>)}
      </ul>
    </StartShell>
  );
};

export const ErrorScreen = ({ text, onRetry }: { text: string; onRetry?: (() => void) | undefined }) => (
  <Sheet mood="sad" title={BAN_CHU_TEXT.title}>
    <p role="alert">{text}</p>
    {onRetry && <button type="button" className="bc-btn" onClick={onRetry}>Thử lại</button>}
    <BackToGames />
  </Sheet>
);

export type Saving = { kind: "sending" } | { kind: "saved"; result: BanChuResult } | { kind: "failed"; retry?: () => void };

export const EndScreen = ({ state, saving, record, onAgain }: { state: BanChuState; saving: Saving; record?: ReturnType<typeof banChuRecord> | undefined; onAgain: () => void }) => {
  const { score, hits, shots, bestCombo, missed } = banChuSummary(state);
  return (
    <Sheet mood={record?.isNew || state.lives ? "cheer" : "sad"} title={BAN_CHU_TEXT.overTitle(state.lives)}>
      <dl className="bc-stats">
        <div><dt>điểm</dt><dd>{score}</dd></div>
        <div><dt>phát đúng</dt><dd>{hits}/{shots}</dd></div>
        <div><dt>chuỗi dài nhất</dt><dd>{bestCombo}</dd></div>
      </dl>
      {record && <p>{BAN_CHU_TEXT.record(record.best, record.isNew)}</p>}
      {saving.kind === "sending" && <p>Đang lưu XP…</p>}
      {saving.kind === "saved" && (
        <>
          <p>{banChuXpText(saving.result)}</p>
          <BonusLine xpBonus={saving.result.xpBonus} />
          <progress className="bc-xp" max={Math.max(saving.result.dailyCap, 1)} value={saving.result.dailyXpToday} aria-label="XP game hôm nay" />
        </>
      )}
      {saving.kind === "failed" && (
        <>
          <p role="alert">Chưa lưu được XP.</p>
          {saving.retry && <button type="button" className="bc-btn" onClick={saving.retry}>Thử lại</button>}
        </>
      )}
      <button type="button" className="bc-btn" onClick={onAgain}>Chơi lại</button>
      <BackToGames />
      {missed.length > 0 && (
        <ul className="bc-words">
          {missed.map((w) => <li key={w.id}><strong lang="en">{w.word}</strong><span>{w.meaningVi}</span></li>)}
        </ul>
      )}
    </Sheet>
  );
};
