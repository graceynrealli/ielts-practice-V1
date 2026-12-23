"use client";

import { MEMORY_STYLES, MEMORY_STYLE_INFO, type MemoryCard, type MemoryGameConfigAdmin, type MemoryStyle } from "@ielts/shared";
import { useCallback, useEffect, useState } from "react";
import { adminApi } from "../../lib/admin-api";
import { MemoryBack, MemoryBoard } from "../games/memory-board";
import { useCan } from "./admin-shell";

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

  const choose = async (style: MemoryStyle): Promise<void> => {
    setBusy(true);
    setMessage(null);
    try {
      setLoad({ status: "ready", config: await adminApi.saveMemoryConfig(style) });
      setMessage("Đã lưu. Ván mới sẽ dùng kiểu này.");
    } catch {
      setMessage("Không lưu được. Kiểm tra mạng rồi thử lại.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h1>Game</h1>
      <p className="muted">Chọn kiểu màn chơi Lật thẻ. Áp dụng cho web và app, từ ván mới tiếp theo.</p>
      <fieldset className="adm-card" disabled={busy}>
        <legend>Kiểu thẻ Lật thẻ</legend>
        {MEMORY_STYLES.map((style) => (
          <label key={style} className="adm-card">
            <span className="adm-card-head">
              <strong>{MEMORY_STYLE_INFO[style].label}</strong>
              <input type="radio" name="memory-style" checked={load.config.style === style} onChange={() => void choose(style)} />
            </span>
            <span className="muted">{MEMORY_STYLE_INFO[style].hint}</span>
            <Sample style={style} />
          </label>
        ))}
      </fieldset>
      {message && <p role="status">{message}</p>}
    </div>
  );
};
