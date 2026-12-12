"use client";

import type { Difficulty, Exercise, Lesson } from "@ielts/shared";
import { buildAnswers, canComplete, isPassed, scoreOf } from "@ielts/shared";
import { useCallback, useEffect, useState } from "react";
import { PROGRESS_CHANGED_EVENT } from "../../lib/merge-guest";
import { reportTotalXp } from "../../lib/use-activity";
import { xpLineFor } from "../../lib/xp-line";
import { ProgressProvider, useProgress, type SaveStatus } from "../progress-provider";
import { PracticeShell, type FinishedRun } from "./practice-shell";

const newId = (): string => crypto.randomUUID();

const MESSAGES: Record<SaveStatus, string> = {
  idle: "",
  saving: "Đang lưu...",
  synced: "Đã lưu kết quả.",
  device: "Đã lưu trên máy. Đăng nhập để giữ tiến độ trên mọi thiết bị.",
  queued: "Đã lưu trên máy, sẽ đồng bộ khi có mạng",
  failed: "Chưa lưu được kết quả. Hãy giữ trang này mở rồi thử lại.",
};

const SaveNotice = () => {
  const { saveStatus, retrySync } = useProgress();
  if (saveStatus === "idle") return null;
  return (
    <div className="actions">
      {/* "Đang lưu..." never blocks reading the result: this is a status line, not a modal. */}
      <p className="muted" role="status">{MESSAGES[saveStatus]}</p>
      {(saveStatus === "queued" || saveStatus === "failed") && (
        <button type="button" className="btn btn-secondary" onClick={() => { void retrySync(); }}>
          Thử gửi lại
        </button>
      )}
    </div>
  );
};

interface Props {
  lesson: Lesson;
  difficulty: Difficulty;
  /** The exercises of `difficulty` and their indexes in the whole lesson (answer keys use the original, AC26). */
  exercises: readonly Exercise[];
  indexMap: readonly number[];
  nextSlug: string | null;
}

const Inner = ({ lesson, difficulty, exercises, indexMap, nextSlug }: Props) => {
  const { markStarted, saveResult, receipts, saveStatus } = useProgress();
  /** The run being saved: its receipt (server or device) drives the XP line of the result screen. */
  const [last, setLast] = useState<{ id: string; mode: "full" | "retry"; passed: boolean; saving: boolean } | null>(null);
  const onStart = useCallback(() => { void markStarted(lesson.id); }, [markStarted, lesson.id]);
  const onFinish = useCallback((run: FinishedRun) => {
    // The lesson score is the FIRST full run; a retry only adds an attempt of its own (AC6).
    // Tell the header (streak) and other readers once the attempt is stored or queued.
    const id = newId();
    const passed = isPassed(run.results);
    setLast({ id, mode: run.mode, passed, saving: true });
    void saveResult({
      lessonId: lesson.id,
      clientAttemptId: id,
      score: scoreOf(run.results),
      answers: buildAnswers(run.results, indexMap),
      completes: canComplete(run.mode, run.results),
      difficulty,
      mode: run.mode,
      passed,
    }).then(() => {
      setLast((prev) => (prev?.id === id ? { ...prev, saving: false } : prev));
      window.dispatchEvent(new Event(PROGRESS_CHANGED_EVENT));
    });
  }, [saveResult, lesson.id, indexMap, difficulty]);
  // AC43: the header chip updates at once from the total in the save response.
  const lastTotal = last ? (receipts.get(last.id)?.totalXp ?? null) : null;
  useEffect(() => {
    if (lastTotal !== null) reportTotalXp(lastTotal);
  }, [lastTotal]);
  const xpLine = last
    ? xpLineFor({
        mode: last.mode,
        passed: last.passed,
        receipt: receipts.get(last.id) ?? null,
        sync: last.saving || saveStatus === "saving" ? "saving" : saveStatus === "queued" || saveStatus === "failed" ? "pending" : "idle",
      })
    : undefined;
  return (
    <>
      <PracticeShell lesson={lesson} xpLine={xpLine} difficulty={difficulty} exercises={exercises} nextSlug={nextSlug} onStart={onStart} onFinish={onFinish} />
      <SaveNotice />
    </>
  );
};

export const PracticeWithSave = (props: Props) => (
  <ProgressProvider>
    <Inner {...props} />
  </ProgressProvider>
);
