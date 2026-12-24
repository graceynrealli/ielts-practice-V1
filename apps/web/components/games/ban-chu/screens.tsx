import { BAN_CHU_TEXT, banChuSummary, banChuXpText, type banChuRecord, type BanChuResult, type BanChuState } from "@ielts/shared";
import type { ReactNode } from "react";
import { Mascot, type MascotMood } from "../../practice/mascot";

export const Sheet = ({ mood, title, children }: { mood: MascotMood; title: string; children: ReactNode }) => (
  <div className="bc-sheet" role="dialog" aria-label={title}>
    <Mascot mood={mood} size={110} />
    <h2>{title}</h2>
    {children}
  </div>
);

const BackToGames = () => <a className="bc-btn bc-btn-alt" href="/games">Về danh sách game</a>;

export const StartScreen = ({ busy, onStart }: { busy: boolean; onStart: () => void }) => (
  <Sheet mood="cheer" title={BAN_CHU_TEXT.title}>
    <ul className="bc-rules">{BAN_CHU_TEXT.rules.map((rule) => <li key={rule}>{rule}</li>)}</ul>
    <button type="button" className="bc-btn" disabled={busy} onClick={onStart}>{busy ? "Đang chia từ…" : "Bắt đầu"}</button>
    <BackToGames />
  </Sheet>
);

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
          <progress className="bc-xp" max={saving.result.dailyCap} value={saving.result.dailyXpToday} aria-label="XP game hôm nay" />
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
