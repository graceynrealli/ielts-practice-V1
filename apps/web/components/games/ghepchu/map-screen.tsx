"use client";

import { GAME_START_TEXT, GHEPCHU_RULES, VOCAB_TOPIC_LABELS, type GhepChuProgress } from "@ielts/shared";
import { useCallback, useEffect, useState } from "react";
import { GameApiError, claimGhepChuGift, getGhepChuProgress, type RoundOptions } from "../../../lib/games/client";
import { playSound } from "../../../lib/sound";
import { DuelEntry } from "../duel/entry";
import { Reward, SoloButton, StartShell, TopicPath } from "../start/start-screen";
import { HintSheet } from "./hint-sheet";

type Size = (typeof GHEPCHU_RULES.sizes)[number];
type MapScreenProps = { notice: string | null; onStart: (options: RoundOptions) => void };

export const MapScreen = ({ notice, onStart }: MapScreenProps) => {
  const [progress, setProgress] = useState<GhepChuProgress | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [size, setSize] = useState<Size>(GHEPCHU_RULES.sizes[0]);
  const [sheet, setSheet] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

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
    <StartShell
      title="Ghép chữ"
      tagline="Đọc nghĩa, ghép từ, trồng cả khu vườn."
      hud={<button type="button" className="gc-pill" onClick={() => setSheet(true)} disabled={!progress} aria-label="Kho gợi ý">💡 {progress?.hints ?? "…"} ＋</button>}
    >
      {notice && <p className="gc-notice" role="alert">{notice}</p>}
      {toast && <p className="gc-notice" role="status">{toast}</p>}
      {failed && (
        <div className="gc-center">
          <p>{failed}</p>
          <button type="button" className="gc-primary" onClick={load}>Thử lại</button>
        </div>
      )}
      {!progress && !failed && <p className="gc-center">Đang mở bản đồ…</p>}
      {progress?.giftAvailable && (
        <button type="button" className="gc-gift" onClick={() => void claim()}>🎁 Quà hôm nay: +{GHEPCHU_RULES.giftBonus} 💡</button>
      )}
      {progress && (
        <>
          <div className="gc-sizes" role="group" aria-label="Số từ mỗi ván">
            {GHEPCHU_RULES.sizes.map((value) => (
              <button key={value} type="button" aria-pressed={size === value} onClick={() => setSize(value)}>{value} từ</button>
            ))}
          </div>
          <SoloButton note={`${GAME_START_TEXT.mixed} · ${mixedLearned}/${mixedTotal} từ`} onClick={() => onStart({ size })} />
        </>
      )}
      <DuelEntry game="ghepchu" />
      {progress && (
        <>
          <Reward />
          <TopicPath
            nodes={topics.map((topic) => ({
              key: topic.key,
              name: VOCAB_TOPIC_LABELS[topic.key] ?? topic.key,
              small: `${topic.learned}/${topic.total} từ`,
              disabled: topic.total < GHEPCHU_RULES.minWords,
              extra: <span className="gc-stars" aria-label={`${topic.stars} sao`}>{"★".repeat(topic.stars)}<i>{"★".repeat(3 - topic.stars)}</i></span>,
            }))}
            onPick={(topic) => onStart({ size, topic })}
          />
        </>
      )}
      {sheet && progress && (
        <HintSheet hints={progress.hints} giftAvailable={progress.giftAvailable} onGift={() => { setSheet(false); void claim(); }} onClose={() => setSheet(false)} />
      )}
    </StartShell>
  );
};
