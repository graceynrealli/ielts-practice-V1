"use client";

import { DIFFICULTY_LABEL, levelStatusOf, type Difficulty, type DifficultySummary, type LevelState, type LevelStatus } from "@ielts/shared";
import Link from "next/link";
import "./practice.css";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { cardLabel, levelHref, nextCardIndex, STATUS_GLYPH, STATUS_TEXT } from "../../lib/practice-level";
import { currentXpConfig, fetchXpConfigFromBff, loadXpConfig } from "../../lib/xp-config";
import type { XpValues } from "@ielts/shared";
import { StarIcon } from "../icons";
import { ProgressProvider, useProgress } from "../progress-provider";
import { Mascot } from "./mascot";

const STARS: Record<Difficulty, number> = { easy: 1, medium: 2, hard: 3 };

interface Props {
  lessonId: string;
  slug: string;
  title: string;
  summary: readonly DifficultySummary[];
}

/** XP per difficulty: the cached/default value first, then the server's. Never throws, never blocks the cards. */
const useXpConfig = (): XpValues | null => {
  const [config, setConfig] = useState<XpValues | null>(null);
  useEffect(() => {
    let alive = true;
    setConfig(currentXpConfig(window.localStorage));
    void loadXpConfig(window.localStorage, fetchXpConfigFromBff).then((fresh) => alive && setConfig(fresh));
    return () => {
      alive = false;
    };
  }, []);
  return config;
};

const Stars = ({ difficulty }: { difficulty: Difficulty }) => (
  <span className="lv-stars" aria-hidden="true">
    {Array.from({ length: STARS[difficulty] }, (_, i) => <StarIcon key={i} />)}
  </span>
);

const Inner = ({ lessonId, slug, title, summary }: Props) => {
  const { ready, signedIn, byLesson, saveStatus, pending } = useProgress();
  const xp = useXpConfig();
  const listRef = useRef<HTMLUListElement>(null);
  const levels: readonly LevelState[] = byLesson.get(lessonId)?.levels ?? [];
  const waiting = pending > 0 || saveStatus === "queued";

  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const links = Array.from(listRef.current?.querySelectorAll<HTMLAnchorElement>("a.lv-card") ?? []);
    const index = links.findIndex((l) => l === document.activeElement);
    if (index < 0) return;
    const next = nextCardIndex(event.key, index, links.length);
    if (next === null) return;
    event.preventDefault();
    links[next]?.focus();
  };

  return (
    <div className="lv-wrap">
      <Link href={`/lessons/${slug}`} className="stat-chip back">← Về bài học</Link>
      <header className="lv-head">
        <Mascot mood="cheer" size={72} />
        <div>
          <h1>Chọn cấp luyện tập</h1>
          <p className="sub">{title}. Đạt khi đúng hết các câu của cấp.</p>
        </div>
      </header>

      {!ready ? (
        <ul className="lv-list" aria-busy="true" aria-label="Đang tải các cấp">
          {summary.map((s) => <li key={s.difficulty} className="lv-skeleton" aria-hidden="true" />)}
        </ul>
      ) : (
        <ul className="lv-list" aria-label="Các cấp luyện tập" ref={listRef} onKeyDown={onKeyDown}>
          {summary.map((s) => {
            const status: LevelStatus = levelStatusOf(levels, s.difficulty);
            const maxXp = xp ? xp[s.difficulty] : null;
            return (
              <li key={s.difficulty}>
                <Link
                  href={levelHref(slug, s.difficulty)}
                  className={`lv-card lv-${s.difficulty}`}
                  aria-label={cardLabel({ difficulty: s.difficulty, questions: s.questions, status, maxXp })}
                >
                  <Stars difficulty={s.difficulty} />
                  <span className="lv-name" aria-hidden="true">{DIFFICULTY_LABEL[s.difficulty]}</span>
                  <span className="lv-meta" aria-hidden="true">
                    <span>{s.questions} câu</span>
                    <span className={`lv-state lv-state-${status}`}>
                      <span>{STATUS_GLYPH[status]}</span> {STATUS_TEXT[status]}
                    </span>
                    {status !== "passed" && maxXp !== null && maxXp > 0 && <span className="lv-xp">tối đa +{maxXp} XP</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {ready && signedIn === false && (
        <p className="muted" role="note">Đăng nhập để giữ tiến độ trên mọi thiết bị.</p>
      )}
      {ready && waiting && <p className="muted" role="status">Đã lưu trên máy, sẽ đồng bộ khi có mạng</p>}
    </div>
  );
};

export const LevelPicker = (props: Props) => (
  <ProgressProvider>
    <Inner {...props} />
  </ProgressProvider>
);
