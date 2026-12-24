"use client";

import { DUEL_CODE_LENGTH, GHEPCHU_DUEL_RULES, GHEPCHU_RULES, VOCAB_TOPIC_LABELS, type DuelRoomRef } from "@ielts/shared";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { getGhepChuProgress } from "../../../../lib/games/client";
import { createRoom, duelErrorText, isAlreadyInRoom, joinRoom, lastRoom, normalizeCode } from "../../../../lib/games/duel-client";

type Size = (typeof GHEPCHU_DUEL_RULES.sizes)[number];

export const Lobby = ({ invitedCode, onRoom }: { invitedCode: string; onRoom: (ref: DuelRoomRef) => void }) => {
  /** Topics with enough words; empty while loading or on failure, which leaves "Trộn tất cả". */
  const [topics, setTopics] = useState<string[]>([]);
  const [topic, setTopic] = useState<string | null>(null);
  const [size, setSize] = useState<Size>(GHEPCHU_DUEL_RULES.sizes[0]);
  const [code, setCode] = useState(invitedCode);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** The room of the unfinished match, when this device knows it. */
  const [unfinished, setUnfinished] = useState<string | null>(null);
  const autoJoined = useRef(false);

  useEffect(() => {
    getGhepChuProgress()
      .then((progress) => setTopics(progress.topics.filter((t) => t.total >= GHEPCHU_RULES.minWords).map((t) => t.key)))
      .catch(() => undefined);
  }, []);

  const open = useCallback(
    async (request: () => Promise<DuelRoomRef>) => {
      setBusy(true);
      setError(null);
      setUnfinished(null);
      try {
        onRoom(await request());
      } catch (failure) {
        setError(duelErrorText(failure));
        if (isAlreadyInRoom(failure)) setUnfinished(lastRoom());
        setBusy(false);
      }
    },
    [onRoom],
  );

  useEffect(() => {
    if (autoJoined.current || invitedCode.length !== DUEL_CODE_LENGTH) return;
    autoJoined.current = true;
    void open(() => joinRoom(invitedCode));
  }, [invitedCode, open]);

  const submitCode = (event: FormEvent) => {
    event.preventDefault();
    if (code.length !== DUEL_CODE_LENGTH) return setError(`Mã phòng có ${DUEL_CODE_LENGTH} ký tự. Bạn nhập đủ nhé.`);
    void open(() => joinRoom(code));
  };

  return (
    <div className="gc">
      <div className="gc-column">
        <div className="gc-hud">
          <span className="gc-grow" />
          <a className="gc-pill gc-close" href="/games/ghepchu" aria-label="Thoát">✕</a>
        </div>
        <div className="gc-title">
          <h1>Đấu Ghép chữ</h1>
          <p>2 người, cùng từ, cùng lúc</p>
        </div>
        {error && <p className="gc-notice" role="alert">{error}</p>}
        {unfinished && (
          <button type="button" className="gc-primary" disabled={busy} onClick={() => void open(() => joinRoom(unfinished))}>Quay lại phòng {unfinished}</button>
        )}
        <section className="gcd-card">
          <h2>Chủ đề</h2>
          <div className="gcd-topics" role="group" aria-label="Chủ đề">
            {[null, ...topics].map((key) => (
              <button key={key ?? "mix"} type="button" className="gcd-chip" aria-pressed={topic === key} onClick={() => setTopic(key)}>
                {key === null ? "Trộn tất cả" : (VOCAB_TOPIC_LABELS[key] ?? key)}
              </button>
            ))}
          </div>
          <h2>Số từ</h2>
          <div className="gcd-row" role="group" aria-label="Số từ mỗi trận">
            {GHEPCHU_DUEL_RULES.sizes.map((value) => (
              <button key={value} type="button" className="gcd-chip" aria-pressed={size === value} onClick={() => setSize(value)}>{value}</button>
            ))}
          </div>
        </section>
        <button type="button" className="gc-primary" disabled={busy} onClick={() => void open(() => createRoom(topic ? { size, topic } : { size }))}>Tạo phòng</button>
        <form className="gcd-card" onSubmit={submitCode}>
          <label htmlFor="duel-code">Có mã phòng?</label>
          <div className="gcd-row">
            {/* No maxLength: a pasted code may carry spaces or dashes, which normalizeCode drops. */}
            <input id="duel-code" value={code} onChange={(event) => setCode(normalizeCode(event.target.value))} placeholder="Nhập 6 ký tự" autoComplete="off" autoCapitalize="characters" spellCheck={false} />
            <button type="submit" className="gcd-join" disabled={busy}>Vào</button>
          </div>
        </form>
        {busy && <p className="gcd-small gcd-center" role="status">Đang vào phòng…</p>}
      </div>
    </div>
  );
};
