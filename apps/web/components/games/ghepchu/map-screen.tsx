"use client";

import { GHEPCHU_RULES, VOCAB_TOPIC_LABELS, type GhepChuProgress } from "@ielts/shared";
import { useCallback, useEffect, useState } from "react";
import { GameApiError, claimGhepChuGift, getGhepChuProgress, type RoundOptions } from "../../../lib/games/client";
import { DUEL_PATH, getDuelEnabled } from "../../../lib/games/duel-client";
import { playSound } from "../../../lib/sound";
import { Mascot } from "../../practice/mascot";
import { HintSheet } from "./hint-sheet";
import "./duel/duel.css";

const TOPIC_ICONS: Record<string, string> = {
  family: "👪", food: "🍎", home: "🏠", animals: "🐱", colors: "🎨", body: "✋", nature: "🌳", school: "🎒",
  daily: "⏰", feelings: "😊", travel: "✈️", clothes: "👕", jobs: "🧑‍⚕️", time: "📅", actions: "🏃",
};
/** Sideways step of the path between two topics, in pixels. */
const SWAY = 80;

type Size = (typeof GHEPCHU_RULES.sizes)[number];
type MapScreenProps = { notice: string | null; onStart: (options: RoundOptions) => void };

export const MapScreen = ({ notice, onStart }: MapScreenProps) => {
  const [progress, setProgress] = useState<GhepChuProgress | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [size, setSize] = useState<Size>(GHEPCHU_RULES.sizes[0]);
  const [sheet, setSheet] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [duelOn, setDuelOn] = useState(false);

  useEffect(() => {
    // No entry while it cannot be asked: the duel page itself retries.
    void getDuelEnabled().then(setDuelOn, () => undefined);
  }, []);

  const load = useCallback(() => {
    setFailed(null);
    getGhepChuProgress().then(setProgress).catch((error: unknown) => {
      // Web and API ship separately: a 404 means the API is still the old one.
      setFailed(error instanceof GameApiError && error.status === 404 ? "Game đang được cập nhật. Bạn thử lại sau ít phút nhé." : "Không tải được bản đồ. Kiểm tra mạng rồi thử lại.");
    });
  }, []);
  useEffect(load, [load]);

  const claim = async (): Promise<void> => {
    try {
      const { added } = await claimGhepChuGift();
      playSound("correct");
      setToast(added > 0 ? `+${added} 💡 quà hôm nay` : "Kho gợi ý đã đầy");
    } catch (error) {
      // 409: already claimed on another device.
      if (!(error instanceof GameApiError && error.status === 409)) setToast("Chưa nhận được quà. Bạn thử lại nhé.");
    }
    load();
  };

  const topics = progress?.topics ?? [];
  const mixedTotal = topics.reduce((sum, t) => sum + t.total, 0);
  const mixedLearned = topics.reduce((sum, t) => sum + t.learned, 0);

  return (
    <div className="gc">
      <div className="gc-column">
        <div className="gc-hud">
          <button type="button" className="gc-pill" onClick={() => setSheet(true)} disabled={!progress} aria-label="Kho gợi ý">💡 {progress?.hints ?? "…"} ＋</button>
          <span className="gc-grow" />
          <a className="gc-pill gc-close" href="/games" aria-label="Đóng game">✕</a>
        </div>
        <div className="gc-title">
          <Mascot mood="happy" size={88} />
          <h1>Ghép chữ</h1>
          <p>Đọc nghĩa, ghép từ, trồng cả khu vườn.</p>
        </div>
        {duelOn && <a className="gc-primary gcd-entry" href={DUEL_PATH}>⚔️ Đấu 2 người</a>}
        {notice && <p className="gc-notice" role="alert">{notice}</p>}
        {toast && <p className="gc-notice" role="status">{toast}</p>}
        {failed && (
          <div className="gc-center">
            <p>{failed}</p>
            <button type="button" className="gc-primary" onClick={load}>Thử lại</button>
          </div>
        )}
        {!progress && !failed && <p className="gc-center">Đang mở bản đồ…</p>}
        {progress && (
          <>
            {progress.giftAvailable && (
              <button type="button" className="gc-gift" onClick={() => void claim()}>🎁 Quà hôm nay: +{GHEPCHU_RULES.giftBonus} 💡</button>
            )}
            <div className="gc-sizes" role="group" aria-label="Số từ mỗi ván">
              {GHEPCHU_RULES.sizes.map((value) => (
                <button key={value} type="button" aria-pressed={size === value} onClick={() => setSize(value)}>{value} từ</button>
              ))}
            </div>
            <button type="button" className="gc-primary" onClick={() => onStart({ size })}>🌈 Trộn tất cả · {mixedLearned}/{mixedTotal} từ</button>
            <div className="gc-path">
              {topics.map((topic, i) => (
                <button
                  key={topic.key}
                  type="button"
                  className="gc-node"
                  style={{ transform: `translateX(${Math.round(Math.sin(i * 1.1) * SWAY)}px)` }}
                  disabled={topic.total < GHEPCHU_RULES.minWords}
                  onClick={() => onStart({ size, topic: topic.key })}
                >
                  <span className="gc-disc" aria-hidden="true">{TOPIC_ICONS[topic.key] ?? "🌱"}</span>
                  <span className="gc-name">{VOCAB_TOPIC_LABELS[topic.key] ?? topic.key}</span>
                  <span className="gc-stars" aria-label={`${topic.stars} sao`}>{"★".repeat(topic.stars)}<i>{"★".repeat(3 - topic.stars)}</i></span>
                  <small>{topic.learned}/{topic.total} từ</small>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      {sheet && progress && (
        <HintSheet hints={progress.hints} giftAvailable={progress.giftAvailable} onGift={() => { setSheet(false); void claim(); }} onClose={() => setSheet(false)} />
      )}
    </div>
  );
};
