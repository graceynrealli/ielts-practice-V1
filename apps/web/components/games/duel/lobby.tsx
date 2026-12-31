"use client";

import { DUEL_CODE_LENGTH, VOCAB_TOPIC_LABELS, type DuelGame, type DuelRoomRef } from "@ielts/shared";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { createRoom, duelErrorText, isAlreadyInRoom, joinRoom, lastRoom, normalizeCode } from "../../../lib/games/duel-client";
import { DUEL_INFO } from "./info";
import { DUEL_UIS, SHOWABLE_GAMES } from "./registry";
import { AppLink } from "../../app-link";

export const Lobby = ({ game, invitedCode, onRoom }: { game: DuelGame; invitedCode: string; onRoom: (ref: DuelRoomRef) => void }) => {
  const ui = DUEL_UIS[game]!;
  /** Topics with enough words; empty while loading or on failure, which leaves "Trộn tất cả". */
  const [topics, setTopics] = useState<string[]>([]);
  const [topic, setTopic] = useState<string | null>(null);
  const [options, setOptions] = useState(ui.defaultOptions);
  const [code, setCode] = useState(invitedCode);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** The room of the unfinished match, when this device knows it. */
  const [unfinished, setUnfinished] = useState<string | null>(null);
  const autoJoined = useRef(false);
  const { Options } = ui;

  useEffect(() => {
    ui.loadTopics().then(setTopics).catch(() => undefined);
  }, [ui]);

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

  const join = useCallback((typed: string) => open(() => joinRoom(typed, SHOWABLE_GAMES)), [open]);

  useEffect(() => {
    if (autoJoined.current || invitedCode.length !== DUEL_CODE_LENGTH) return;
    autoJoined.current = true;
    void join(invitedCode);
  }, [invitedCode, join]);

  const submitCode = (event: FormEvent) => {
    event.preventDefault();
    if (code.length !== DUEL_CODE_LENGTH) return setError(`Mã phòng có ${DUEL_CODE_LENGTH} ký tự. Bạn nhập đủ nhé.`);
    void join(code);
  };

  return (
    <div className="gc">
      <div className="gc-column">
        <div className="gc-hud">
          <span className="gc-grow" />
          <AppLink className="gc-pill gc-close" href={DUEL_INFO[game].exitPath} aria-label="Thoát">✕</AppLink>
        </div>
        <div className="gc-title">
          <h1>{ui.title}</h1>
          <p>{ui.tagline}</p>
        </div>
        {error && <p className="gc-notice" role="alert">{error}</p>}
        {unfinished && (
          <button type="button" className="gc-primary" disabled={busy} onClick={() => void join(unfinished)}>Quay lại phòng {unfinished}</button>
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
          {Options && <Options value={options} onChange={setOptions} />}
        </section>
        <button type="button" className="gc-primary" disabled={busy} onClick={() => void open(() => createRoom(ui.createInput(topic, options)))}>Tạo phòng</button>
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
