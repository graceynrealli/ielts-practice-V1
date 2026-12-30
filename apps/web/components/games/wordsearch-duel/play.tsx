"use client";

import { WORDSEARCH_DUEL_RULES as RULES, secondsLeft, snapSelection, type SoundEvent, type WordSearchDuelView } from "@ielts/shared";
import { useEffect, useState, type CSSProperties } from "react";
import { avatarText, roomSeats } from "../../../lib/games/duel-client";
import { spell, type Cell } from "../../../lib/games/wordsearch-state";
import { playSound, preloadSounds } from "../../../lib/sound";
import { speak } from "../../../lib/speak";
import { LostOverlay } from "../duel/lost-overlay";
import type { DuelMatchProps } from "../duel/types";
import { useNow } from "../duel/use-now";
import { useWordSearchBoard, WordSearchBoard } from "../wordsearch-board";
import { claimText, clueLabel, clueText, sideOf, type MatchState } from "./claims";
import type { ClaimNews } from "./use-claim-news";

const SOUNDS: readonly SoundEvent[] = ["tap", "correct", "wrong"];
/** Told apart from both players' colours. */
const PICKING_COLOR = "#cdb4ff";
const LOST_NOTE = "Trận còn giờ mà hết hạn giữ chỗ thì bạn thắng; hết 120 giây thì tính theo số từ. Trận được hủy nếu chưa ai lấy từ nào.";

const newsText = (news: ClaimNews, you: number, name: string): string =>
  news.takenBy === you ? `Bạn lấy được “${news.word}”` : `${name} vừa lấy “${news.word}”`;

/** The race itself: one board for both, first come first served. */
export const Play = ({ view, session, clockOffset, online, onAskLeave, dialog, news }: DuelMatchProps<WordSearchDuelView> & { news: ClaimNews | null }) => {
  const now = useNow();
  const match = view.match as MatchState;
  const { me, other } = roomSeats(view);
  const name = other?.nickname ?? "Bạn kia";
  const left = secondsLeft(match.deadlineAt, clockOffset, now);
  const hurry = left <= RULES.warnMs / 1000;
  const [problem, setProblem] = useState<string | null>(null);
  const taken = match.words.filter((clue) => clue.takenBy !== null);

  // Taking the last word also brings the deadline to now: that is not time running out.
  const timeUp = left === 0 && taken.length < match.words.length;

  useEffect(() => preloadSounds(SOUNDS), []);
  useEffect(() => {
    if (!news) return;
    setProblem(null);
    if (news.takenBy === view.you) playSound("correct");
  }, [news, view.you]);

  const claim = async (from: Cell, to: Cell): Promise<void> => {
    const line = snapSelection(from, to, match.size);
    const end = line[line.length - 1];
    if (line.length < 2 || !end) return;
    setProblem(null);
    const reply = await session.move("duel:claim", `${from.join()}-${end.join()}`, { start: from, end });
    setProblem(claimText(reply));
    if (!reply.ok) playSound("wrong");
  };
  const board = useWordSearchBoard({ size: match.size, disabled: left === 0, onSelect: (from, to) => void claim(from, to) });
  const lines = taken.map((clue) => ({ from: clue.start as Cell, to: clue.end as Cell, color: sideOf(clue.takenBy!, view.you).color }));

  const pill = () => {
    if (timeUp) return <p className="wsd-pill" role="status">Hết giờ! Đang tính kết quả…</p>;
    if (board.preview) return <p className="wsd-pill wsd-live" lang="en">{spell(match.cells, board.preview)}</p>;
    if (problem) return <p className="wsd-pill wsd-problem" role="alert">{problem}</p>;
    return (
      <p className="wsd-pill" role="status">
        {news ? newsText(news, view.you, name) : match.level === "easy" ? "Đang đua: tìm các từ trong bảng" : "Đang đua: tìm từ theo nghĩa"}
      </p>
    );
  };

  return (
    <div className="gc">
      <div className="gc-column wsd">
        <div className="gc-hud wsd-hud">
          <button type="button" className="gc-pill gc-close" onClick={onAskLeave} aria-label="Rời trận">✕</button>
          <span className="gc-pill">Còn {match.words.length - taken.length} từ</span>
          <span className="gc-pill wsd-time" role="timer" aria-label="Thời gian còn lại" data-hurry={hurry}>⏱ {left}s</span>
        </div>
        <div className="wsd-score" role="group" aria-label={`Tỉ số: Bạn ${me?.score ?? 0}, ${name} ${other?.score ?? 0}`}>
          <span><span className="gcd-avatar" data-me="true" aria-hidden="true">B</span><span>Bạn</span></span>
          <b aria-hidden="true">{me?.score ?? 0} : {other?.score ?? 0}</b>
          <span><span>{name}</span><span className="gcd-avatar" data-me="false" aria-hidden="true">{avatarText(name)}</span></span>
        </div>
        {!online && <p className="gc-notice" role="alert">Mất kết nối. Đang nối lại… Đoạn khoanh lúc này không được tính, đồng hồ vẫn chạy.</p>}
        <LostOverlay view={view} clockOffset={clockOffset} note={LOST_NOTE} />
        {pill()}
        <div className="ws wsd-ws">
          <WordSearchBoard board={board} cells={match.cells} lines={lines} previewColor={PICKING_COLOR} />
          <ul className="ws-clues">
            {match.words.map((clue) => {
              const side = clue.takenBy === null ? null : sideOf(clue.takenBy, view.you);
              const owner = clue.takenBy === view.you ? "Bạn" : name;
              return (
                <li key={clue.index}>
                  <button
                    type="button"
                    className={side ? "ws-clue ws-got" : "ws-clue"}
                    style={side ? ({ "--c": side.color } as CSSProperties) : undefined}
                    aria-label={side ? `${clue.word}, ${clue.meaningVi}, ${owner} đã lấy. Nghe phát âm` : clueLabel(clue)}
                    onClick={() => {
                      if (side && clue.word) speak(clue.word, true);
                    }}
                  >
                    <span className="ws-vi">{clue.meaningVi}</span>
                    <span className="ws-en" lang="en">{side ? `${side.mark} ${clue.word} · ${owner}` : clueText(clue)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <p className="wsd-how">Vuốt trên bảng, hoặc chạm chữ đầu rồi chữ cuối. Ai tìm trước lấy từ đó.</p>
      </div>
      {dialog}
    </div>
  );
};
