"use client";

import { segmentLesson, type Section } from "@ielts/shared";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useReducer, useRef } from "react";
import { buildSteps, initialStepState, parseStepHash, stepFraction, stepHash, stepReducer } from "../lib/lesson-steps";
import { SectionView } from "./lesson-sections";
import { LessonStepper } from "./lesson-stepper";
import { Mascot } from "./practice/mascot";
import "./roadmap.css";

export interface PracticeInfo {
  levels: number;
  questions: number;
}

interface Props {
  slug: string;
  title: string;
  levelLabel: string;
  sections: Section[];
  /** null when the lesson has no questions. */
  practice: PracticeInfo | null;
}

/** One segment of the theory at a time, then the practice step. State lives here; `#phan-n` deep-links a step. */
export const LessonViewer = ({ slug, title, levelLabel, sections, practice }: Props) => {
  const steps = useMemo(() => buildSteps(segmentLesson(sections), practice !== null), [sections, practice]);
  const [state, dispatch] = useReducer(stepReducer, steps.length, (n: number) => initialStepState(n));
  const touched = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Deep link on load, and the browser's own hash changes (back button, edited URL).
  useEffect(() => {
    const fromHash = () => {
      const index = parseStepHash(window.location.hash, steps.length);
      if (index !== null) dispatch({ type: "reset", index });
    };
    fromHash();
    const onHash = () => {
      touched.current = true;
      fromHash();
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [steps.length]);

  // After the learner moves: keep the URL in step, go to the top and move focus to the step title.
  useEffect(() => {
    if (!touched.current) return;
    const hash = stepHash(state.current);
    if (window.location.hash !== hash) window.history.replaceState(null, "", hash);
    window.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
    // Keep the current pill visible in the horizontally scrolling stepper (no animation when the user prefers less motion).
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document
      .querySelector(".segs [aria-current='step']")
      ?.scrollIntoView({ inline: "center", block: "nearest", behavior: reduce ? "auto" : "smooth" });
  }, [state.current]);

  const go = useCallback((action: Parameters<typeof dispatch>[0]) => {
    touched.current = true;
    dispatch(action);
  }, []);

  const step = steps[state.current];
  const next = steps[state.current + 1];
  const last = state.current === steps.length - 1;

  return (
    <article className="les-page">
      <Link href="/roadmap" className="back-link">← Lộ trình</Link>
      <header className="les-head">
        <Mascot mood="happy" size={64} />
        <div>
          <span className="stat-chip">{levelLabel}</span>
          <h1>{title}</h1>
        </div>
      </header>

      {steps.length > 0 && step ? (
        <>
          <LessonStepper steps={steps} state={state} onSelect={(index) => go({ type: "goto", index })} />
          <div
            className="segprog"
            role="progressbar"
            aria-label="Tiến độ bài học"
            aria-valuemin={0}
            aria-valuemax={steps.length}
            aria-valuenow={state.current + 1}
            aria-valuetext={`Phần ${state.current + 1} / ${steps.length}`}
          >
            <b style={{ width: `${Math.round(stepFraction(state) * 100)}%` }} />
          </div>

          <section className="card seg-card" aria-labelledby="seg-title">
            <span className="stat-chip">{state.current + 1}/{steps.length} · {step.title}</span>
            <h2 id="seg-title" ref={headingRef} tabIndex={-1} className="sr-only">{step.title}</h2>
            {step.kind === "segment" ? (
              step.segment.sections.map((section, index) => <SectionView key={`${step.id}-${index}`} section={section} />)
            ) : practice ? (
              <div className="practice-intro">
                <Mascot mood="cheer" size={96} />
                <p className="title">Sẵn sàng luyện tập chưa?</p>
                <p className="sub">
                  {practice.questions} câu, chia theo cấp Dễ, Vừa, Khó. Bạn chọn cấp vừa sức. Đúng hết thì đạt.
                </p>
              </div>
            ) : null}
          </section>

          <div className="cta-bar">
            <button type="button" className="btn btn-secondary" disabled={state.current === 0} onClick={() => go({ type: "prev" })}>
              ← Quay lại
            </button>
            <span className="cta-pos" aria-live="polite">Phần {state.current + 1} / {steps.length}</span>
            {last ? (
              practice ? (
                <Link href={`/lessons/${slug}/practice`} className="btn">Luyện tập</Link>
              ) : (
                <Link href="/roadmap" className="btn">Về lộ trình</Link>
              )
            ) : (
              <button type="button" className="btn" onClick={() => go({ type: "next" })}>
                <span className="cta-next">Tiếp: {next?.title} →</span>
              </button>
            )}
          </div>
        </>
      ) : (
        <p className="empty">Bài này chưa có nội dung.</p>
      )}
    </article>
  );
};
