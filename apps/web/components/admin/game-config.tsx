"use client";

import { MEMORY_STYLES, MEMORY_STYLE_INFO, type MemoryCard, type MemoryGameConfigAdmin, type MemoryStyle } from "@ielts/shared";
import { useCallback, useEffect, useState } from "react";
import { adminApi } from "../../lib/admin-api";
import { MemoryBack, MemoryBoard } from "../games/memory-board";
import { useCan } from "./admin-shell";
import { PageHeader } from "./page-header";

const SAMPLE: MemoryCard[] = [1, 2, 3].map((n) => ({ cardId: `sample-${n}`, wordId: `sample-${n}`, side: "word", text: "house" }));

/** The real board with three cards, the middle one turned up. */
const Sample = ({ style }: { style: MemoryStyle }) => (
  <div className="mm-stage mm-sample" aria-hidden="true">
    <MemoryBoard
      style={style}
      cards={SAMPLE}
      cols={3}
      renderCard={(card, i) => (
        <div key={card.cardId} className="mm-cell">
          <span className="mm-card" data-up={i === 1}>
            <span className="mm-in">
              <MemoryBack style={style} />
              <span className="mm-face mm-front mm-word">{card.text}</span>
            </span>
          </span>
        </div>
      )}
    />
  </div>
);

type Load = { status: "loading" } | { status: "error" } | { status: "ready"; config: MemoryGameConfigAdmin };

export const GameConfig = () => {
  const allowed = useCan("game.manage");
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  /** The style picked but not applied yet. */
  const [picked, setPicked] = useState<MemoryStyle | null>(null);

  const fetchConfig = useCallback(() => {
    setLoad({ status: "loading" });
    adminApi.memoryConfig().then((config) => setLoad({ status: "ready", config })).catch(() => setLoad({ status: "error" }));
  }, []);

  useEffect(() => {
    if (allowed) fetchConfig();
  }, [allowed, fetchConfig]);

  if (!allowed) return <p className="empty">Bạn chưa được cấp quyền vào mục này.</p>;
  if (load.status === "loading") return <p className="empty">Đang tải…</p>;
  if (load.status === "error") {
    return (
      <div>
        <p className="empty" role="alert">Không tải được cài đặt game.</p>
        <button type="button" className="btn" onClick={fetchConfig}>Thử lại</button>
      </div>
    );
  }

  const current = load.config.style;
  const selected = picked ?? current;

  const save = async (style: MemoryStyle): Promise<void> => {
    setBusy(true);
    setMessage(null);
    try {
      setLoad({ status: "ready", config: await adminApi.saveMemoryConfig(style) });
      setPicked(null);
      setMessage("Đã lưu. Ván mới sẽ dùng kiểu này.");
    } catch {
      setMessage("Không lưu được. Kiểm tra mạng rồi thử lại.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader route="/admin/games" title="Kiểu thẻ game" purpose="Kiểu màn chơi Lật thẻ trên web và app, áp dụng từ ván mới tiếp theo." />
      <fieldset className="adm-card" disabled={busy}>
        <legend>Kiểu thẻ Lật thẻ</legend>
        {MEMORY_STYLES.map((style) => (
          <label key={style} className="adm-card">
            <span className="adm-card-head">
              <strong>{MEMORY_STYLE_INFO[style].label}</strong>
              {style === current ? <span className="adm-status adm-published">Đang dùng</span> : null}
              <input type="radio" name="memory-style" checked={selected === style} onChange={() => { setPicked(style); setMessage(null); }} />
            </span>
            <span className="muted">{MEMORY_STYLE_INFO[style].hint}</span>
            <Sample style={style} />
          </label>
        ))}
      </fieldset>
      {message && <p role="status">{message}</p>}
      <div className="adm-actions">
        <button type="button" className="btn" disabled={busy || selected === current} onClick={() => void save(selected)}>Áp dụng</button>
      </div>
    </div>
  );
};
