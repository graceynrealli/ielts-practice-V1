"use client";

import type { Lesson } from "@ielts/shared";
import { buildAnswers, canComplete, scoreOf } from "@ielts/shared";
import { useCallback } from "react";
import { PROGRESS_CHANGED_EVENT } from "../../lib/merge-guest";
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

const Inner = ({ lesson, nextSlug }: { lesson: Lesson; nextSlug: string | null }) => {
  const { markStarted, saveResult } = useProgress();
  const onStart = useCallback(() => { void markStarted(lesson.id); }, [markStarted, lesson.id]);
  const onFinish = useCallback((run: FinishedRun) => {
    // The lesson score is the FIRST full run; a retry only adds an attempt of its own (AC6).
    // Tell the header (streak) and other readers once the attempt is stored or queued.
    void saveResult({
      lessonId: lesson.id,
      clientAttemptId: newId(),
      score: scoreOf(run.results),
      answers: buildAnswers(run.results),
      completes: canComplete(run.mode, run.results),
    }).then(() => window.dispatchEvent(new Event(PROGRESS_CHANGED_EVENT)));
  }, [saveResult, lesson.id]);
  return (
    <>
      <PracticeShell lesson={lesson} nextSlug={nextSlug} onStart={onStart} onFinish={onFinish} />
      <SaveNotice />
    </>
  );
};

export const PracticeWithSave = (props: { lesson: Lesson; nextSlug: string | null }) => (
  <ProgressProvider>
    <Inner {...props} />
  </ProgressProvider>
);
