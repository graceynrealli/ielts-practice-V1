import {
  VOCAB_TOPIC_LABELS, WORD_SEARCH_LEVELS, wordSearchStars,
  type GameTopic, type RoundResult, type WordSearchEntry, type WordSearchLevel,
} from "@ielts/shared";
import { formatClock } from "../../lib/games/wordsearch-state";
import { speak } from "../../lib/speak";
import { Mascot } from "../practice/mascot";
import { DuelEntry } from "./duel/entry";
import type { RunnerStatus } from "./round-runner";
import "./wordsearch.css";

/** The fewest words a ván can be dealt with (AC2). */
const MIN_TOPIC_WORDS = 3;

const LEVEL_TEXT: Record<WordSearchLevel, { name: string; text: string }> = {
  easy: { name: "Dễ", text: "Thấy sẵn từ tiếng Anh. Chỉ nằm ngang và dọc." },
  mid: { name: "Vừa", text: "Đọc nghĩa, biết chữ đầu. Có thêm đường chéo." },
  hard: { name: "Khó", text: "Chỉ có nghĩa và số chữ. Đủ 8 hướng." },
};

type ChooserProps = {
  level: WordSearchLevel;
  topic: string | null;
  topics: readonly GameTopic[];
  notice: string | null;
  onLevel: (level: WordSearchLevel) => void;
  onTopic: (topic: string | null) => void;
  onStart: () => void;
};

export const WordSearchChooser = ({ level, topic, topics, notice, onLevel, onTopic, onStart }: ChooserProps) => {
  const total = topics.reduce((sum, t) => sum + t.count, 0);
  const choice = (key: string | null, name: string, count: number) => (
    <button key={key ?? "all"} type="button" className="ws-opt" aria-pressed={topic === key} onClick={() => onTopic(key)}>
      {name}
      {count > 0 && <small>{count} từ</small>}
    </button>
  );
  return (
    <div className="ws">
      <div className="ws-hero">
        <Mascot mood="happy" size={84} />
        <div>
          <h1>Tìm từ</h1>
          <p className="ws-sub">Đọc nghĩa, khoanh từ tiếng Anh trong bảng chữ.</p>
        </div>
        <a className="ws-close" href="/games" aria-label="Đóng game">✕</a>
      </div>
      <DuelEntry game="wordsearch" />
      {notice && <p className="ws-notice" role="alert">{notice}</p>}
      <h2 id="ws-level">Độ khó</h2>
      <div className="ws-levels" role="group" aria-labelledby="ws-level">
        {(Object.keys(LEVEL_TEXT) as WordSearchLevel[]).map((key) => (
          <button key={key} type="button" className="ws-opt" aria-pressed={level === key} onClick={() => onLevel(key)}>
            {`${LEVEL_TEXT[key].name} · ${WORD_SEARCH_LEVELS[key].count} từ`}
            <small>{LEVEL_TEXT[key].text}</small>
          </button>
        ))}
      </div>
      <h2 id="ws-topic">Chủ đề</h2>
      <div className="ws-topics" role="group" aria-labelledby="ws-topic">
        {choice(null, "Trộn tất cả", total)}
        {topics.filter((t) => t.count >= MIN_TOPIC_WORDS).map((t) => choice(t.key, VOCAB_TOPIC_LABELS[t.key] ?? t.key, t.count))}
      </div>
      <div className="ws-sticky">
        <button type="button" className="ws-primary" onClick={onStart}>Bắt đầu chơi</button>
      </div>
    </div>
  );
};

export const WordSearchStatus = ({ status, onExit }: { status: RunnerStatus; onExit: () => void }) => (
  <div className="ws ws-center">
    <Mascot mood={status.kind === "loading" ? "happy" : "worry"} size={110} />
    <p role="status">{status.kind === "loading" ? "Đang chia từ…" : status.text}</p>
    {status.kind === "error" && <button type="button" className="ws-primary" onClick={status.onAction}>{status.label}</button>}
    <button type="button" onClick={onExit}>Quay lại</button>
  </div>
);

const xpText = (result: RoundResult): string => {
  if (result.reason === "too_fast") return "Ván này quá nhanh nên chưa được tính XP.";
  if (result.reason === "incomplete") return "Tìm đủ các từ để được XP.";
  if (result.xpEarned > result.xpAwarded) return `+${result.xpAwarded} XP. Hôm nay bạn đã đạt trần XP từ game.`;
  return `+${result.xpAwarded} XP (${result.dailyXpToday}/${result.dailyCap} hôm nay)`;
};

type ResultProps = {
  level: WordSearchLevel;
  entries: readonly WordSearchEntry[];
  helped: readonly string[];
  seconds: number;
  result: RoundResult;
  onAgain: () => void;
  onExit: () => void;
};

export const WordSearchResult = ({ level, entries, helped, seconds, result, onAgain, onExit }: ResultProps) => {
  const stars = wordSearchStars(helped.length);
  return (
    <div className="ws">
      <div className="ws-end">
        <Mascot mood="cheer" size={110} />
        <div className="ws-stars" role="img" aria-label={`${stars} sao`}>{"★".repeat(stars) + "☆".repeat(3 - stars)}</div>
        <h1>Tìm đủ {entries.length} từ</h1>
        <p className="ws-sub">{`${LEVEL_TEXT[level].name} · ${formatClock(seconds)} · ${helped.length ? `${helped.length} lần gợi ý` : "không cần gợi ý"}`}</p>
        <p className="ws-sub">{xpText(result)}</p>
      </div>
      <ul className="ws-list">
        {entries.map((e) => (
          <li key={e.word}>
            <span>
              <b lang="en">{e.word}</b> · {e.meaningVi}
              <small>{e.exampleEn}{helped.includes(e.word) ? " · đã dùng gợi ý" : ""}</small>
            </span>
            <button type="button" className="ws-icon" aria-label={`Nghe ${e.word}`} onClick={() => speak(e.word, true)}>🔊</button>
          </li>
        ))}
      </ul>
      <div className="ws-sticky">
        <button type="button" className="ws-primary" onClick={onAgain}>Ván mới</button>
        <button type="button" onClick={onExit}>Đổi độ khó, chủ đề</button>
      </div>
    </div>
  );
};
