"use client";

import { difficultySummary, DIFFICULTY_LABEL, exercisesForDifficulty, lessonSchema, type Difficulty, type Exercise, type ExportSource, type Lesson } from "@ielts/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { adminApi, Conflict, ValidationFailed, type VersionDto } from "../../lib/admin-api";
import {
  LEVELS, TRACKS, blankExercise, blankLesson, difficultyGroups, draftIssues, isPublishBlocked, move, prefillDifficulty, PUBLISH_BLOCKED_TEXT,
  removeAt, replaceAt, EXERCISE_TYPES, previewLevels, unconfirmedBlockText, unconfirmedLevels, publishState,
} from "../../lib/lesson-draft";
import { editorExportSource } from "../../lib/lesson-transfer";
import { SectionView } from "../lesson-sections";
import { PracticeShell } from "../practice/practice-shell";
import { useCan } from "./admin-shell";
import { ExerciseEditor } from "./exercise-editor";
import { Field, FieldErrors, Issues, IssuesProvider, NumberField, SelectField } from "./fields";
import { downloadLessons } from "./lesson-download";
import { STATUS_LABEL } from "./lesson-list";
import { SectionsEditor } from "./section-editor";

type Tab = "info" | "theory" | "exercises" | "preview";
const TABS: readonly { id: Tab; label: string }[] = [
  { id: "info", label: "Thông tin" },
  { id: "theory", label: "Lý thuyết" },
  { id: "exercises", label: "Bài tập" },
  { id: "preview", label: "Xem trước" },
];

type Loaded = { versions: VersionDto[]; current: VersionDto };

/** null when stored content no longer matches the schema: the editor then refuses to open it rather than replace it with a blank lesson. */
const asDraft = (content: unknown): { lesson: Lesson; prefilled: number[] } | null => {
  // Drafts from before FEAT-014 have no difficulty: fill it by rule D1 and flag it for the author.
  const { content: filled, prefilled } = prefillDifficulty(content);
  const parsed = lessonSchema.safeParse(filled);
  return parsed.success ? { lesson: parsed.data, prefilled } : null;
};

/** Admin preview of a lesson: theory, then the same level picker learners get; each level runs without saving anything (AC22). */
const Preview = ({ lesson }: { lesson: Lesson }) => {
  const [picked, setPicked] = useState<Difficulty | null>(null);
  const valid = lessonSchema.safeParse(lesson).success;
  if (!valid) return <p className="empty">Sửa hết lỗi trước khi xem trước.</p>;
  const summary = previewLevels(difficultySummary(lesson));
  const run = picked ? exercisesForDifficulty(lesson, picked) : null;
  return (
    <div className="adm-preview">
      <p className="muted">Xem trước như học viên thấy. Làm bài ở đây không ghi tiến độ, lần làm hay điểm XP.</p>
      <h1>{lesson.title}</h1>
      {lesson.sections.map((s, i) => <SectionView key={i} section={s} />)}
      <h2>Bài tập</h2>
      {run && picked ? (
        <>
          <button type="button" className="btn btn-secondary btn-small" onClick={() => setPicked(null)}>← Chọn mức khác</button>
          <p className="muted">Đang xem mức {DIFFICULTY_LABEL[picked]}.</p>
          <PracticeShell key={picked} lesson={lesson} exercises={run.exercises} />
        </>
      ) : (
        <>
          <p className="muted">Chọn mức để chạy thử.</p>
          <ul className="lv-list" aria-label="Các mức luyện tập (xem trước)">
            {summary.map((s) => (
              <li key={s.difficulty}>
                <button type="button" className={`lv-card lv-${s.difficulty}`} style={{ width: "100%", font: "inherit", textAlign: "left", cursor: "pointer" }}
                  aria-label={`Mức ${DIFFICULTY_LABEL[s.difficulty]}. ${s.questions} câu`} onClick={() => setPicked(s.difficulty)}>
                  <span className="lv-name" aria-hidden="true">{DIFFICULTY_LABEL[s.difficulty]}</span>
                  <span className="lv-meta" aria-hidden="true"><span>{s.questions} câu</span></span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
};

export const LessonEditor = ({ lessonId, versionNumber }: { lessonId: string | null; versionNumber?: number }) => {
  const router = useRouter();
  const canEdit = useCan("lesson.edit");
  const canSubmit = useCan("lesson.submit");
  const canPublish = useCan("lesson.publish");
  const canArchive = useCan("lesson.archive");
  const canExport = useCan("lesson.read_draft");

  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [draft, setDraft] = useState<Lesson>(blankLesson);
  const [dirty, setDirty] = useState(false);
  const [tab, setTab] = useState<Tab>("info");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [serverIssues, setServerIssues] = useState<{ path: string; message: string }[]>([]);
  const [conflict, setConflict] = useState<VersionDto | null>(null);
  const [failed, setFailed] = useState(false);
  /** Parallel to `draft.exercises`: true while the level's difficulty came from rule D1 and is not confirmed. */
  const [unconfirmed, setUnconfirmed] = useState<boolean[]>([]);

  const open = useCallback((versions: VersionDto[], current: VersionDto) => {
    const parsed = asDraft(current.content);
    if (!parsed) {
      setFailed(true);
      return;
    }
    setLoaded({ versions, current });
    setDraft(parsed.lesson);
    setUnconfirmed(parsed.lesson.exercises.map((_, i) => parsed.prefilled.includes(i)));
    setDirty(parsed.prefilled.length > 0);
    setConflict(null);
    setServerIssues([]);
  }, []);

  useEffect(() => {
    if (lessonId === null) return;
    adminApi
      .versions(lessonId)
      .then((versions) => {
        const current = versions.find((v) => v.number === versionNumber) ?? versions[versions.length - 1];
        if (current) open(versions, current);
        else setFailed(true);
      })
      .catch(() => setFailed(true));
  }, [lessonId, versionNumber, open]);

  const editable = canEdit && (lessonId === null || loaded?.current.status === "draft" || loaded?.current.status === "in_review");
  /** Unsaved changes only exist in a version the author can edit; a read-only version never looks unsaved. */
  const unsaved = editable && dirty;

  // Closing the tab or leaving with unsaved edits would lose them: ask the browser to confirm.
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  const issues = useMemo(() => [...draftIssues(draft), ...serverIssues], [draft, serverIssues]);
  const status = loaded?.current.status;
  const publishing = status === "draft" || status === "in_review" ? publishState(status, unsaved) : null;

  const exportSource = loaded ? editorExportSource(loaded.versions, loaded.current) : null;
  const download = async (id: string, source: ExportSource) => {
    setBusy(true);
    setNotice(null);
    setNotice(await downloadLessons([id], source));
    setBusy(false);
  };

  const change = (next: Lesson) => {
    setDraft(next);
    setDirty(true);
    setNotice(null);
    setServerIssues([]);
  };

  const run = async (action: () => Promise<void>, publishing = false) => {
    setBusy(true);
    setNotice(null);
    try {
      await action();
    } catch (error) {
      if (error instanceof ValidationFailed) {
        setServerIssues(error.errors);
        setNotice({ kind: "error", text: publishing && isPublishBlocked(error.errors) ? PUBLISH_BLOCKED_TEXT : "Nội dung chưa hợp lệ, xem các lỗi bên dưới." });
      } else if (error instanceof Conflict) {
        setConflict(error.latest);
        setNotice({ kind: "error", text: error.latest ? "Bài này vừa được người khác sửa." : error.message });
      } else {
        setNotice({ kind: "error", text: "Có lỗi, thử lại sau." });
      }
    } finally {
      setBusy(false);
    }
  };

  const reload = async (id: string, number: number) => {
    const versions = await adminApi.versions(id);
    const current = versions.find((v) => v.number === number);
    if (current) open(versions, current);
  };

  const save = () => run(async () => {
    if (lessonId === null) {
      const created = await adminApi.create(draft);
      router.replace(`/admin/lessons/${encodeURIComponent(created.lessonId)}`);
      return;
    }
    if (!loaded) return;
    const saved = await adminApi.save(lessonId, loaded.current.number, draft, loaded.current.rowVersion);
    await reload(lessonId, saved.number);
    setNotice({ kind: "ok", text: "Đã lưu." });
  });

  /** Submitting or publishing with levels the author never confirmed would publish a guess: stop and say which. */
  const blockedByUnconfirmed = (action: "submit" | "publish"): boolean => {
    if (!editable) return false;
    const text = unconfirmedBlockText(unconfirmedLevels(unconfirmed, draft.exercises.length), action);
    if (!text) return false;
    setTab("exercises");
    setNotice({ kind: "error", text });
    return true;
  };

  const withSaved = (step: (id: string, number: number, rowVersion: number) => Promise<unknown>, okText: string) => () => run(async () => {
    if (!loaded || lessonId === null) return;
    const number = loaded.current.number;
    let { rowVersion } = loaded.current;
    if (unsaved) {
      ({ rowVersion } = await adminApi.save(lessonId, number, draft, rowVersion));
      // Pick up the saved version now, so a refused step does not leave the editor on a stale rowVersion.
      await reload(lessonId, number);
    }
    const result = await step(lessonId, number, rowVersion);
    const resultNumber = typeof result === "object" && result !== null && "number" in result && typeof result.number === "number" ? result.number : number;
    await reload(lessonId, resultNumber);
    setNotice({ kind: "ok", text: okText });
  }, step === adminApi.publish);

  const newDraft = () => run(async () => {
    if (lessonId === null) return;
    try {
      const created = await adminApi.newDraft(lessonId);
      await reload(lessonId, created.number);
    } catch (error) {
      if (error instanceof Conflict && error.latest) {
        await reload(lessonId, error.latest.number);
        setNotice({ kind: "ok", text: "Đang có bản nháp mở sẵn, đã chuyển tới đó." });
        return;
      }
      throw error;
    }
  });

  if (failed) return <p className="empty">Không tải được bài này, hoặc nội dung đã lưu không còn khớp khuôn bài. Không mở để tránh ghi đè.</p>;
  if (lessonId !== null && !loaded) return <p className="empty">Đang tải…</p>;

  const exercises = draft.exercises;
  const setExercises = (next: Exercise[], flags: boolean[] = unconfirmed) => {
    change({ ...draft, exercises: next });
    setUnconfirmed(flags);
  };
  const noLevel = issues.some((i) => i.path === "exercises");
  const groups = difficultyGroups(exercises);
  const typeLabel = (e: Exercise) => EXERCISE_TYPES.find((t) => t.type === e.type)?.label ?? e.type;

  return (
    <div>
      <div className="adm-bar">
        <div>
          <Link href="/admin" className="back">← Bài học</Link>
          <h1>{draft.title || (lessonId === null ? "Bài mới" : lessonId)}</h1>
        </div>
        <div className="adm-actions">
          {status && <span className={`adm-status adm-${status}`}>{STATUS_LABEL[status]} v{loaded?.current.number}</span>}
          {unsaved && <span className="muted">Chưa lưu</span>}
          {lessonId !== null && exportSource && canExport && (
            <button type="button" className="btn btn-secondary" disabled={busy || unsaved} title={unsaved ? "Lưu trước khi tải" : undefined}
              onClick={() => void download(lessonId, exportSource)}>Tải JSON</button>
          )}
          {editable && <button type="button" className="btn" disabled={busy || (!unsaved && lessonId !== null)} onClick={() => void save()}>Lưu</button>}
          {editable && status === "draft" && canSubmit && (
            <button type="button" className="btn btn-secondary" disabled={busy || issues.length > 0} onClick={() => { if (!blockedByUnconfirmed("submit")) void withSaved(adminApi.submit, "Đã gửi duyệt.")(); }}>Gửi duyệt</button>
          )}
          {lessonId !== null && publishing && canPublish && (
            <>
              <button type="button" className="btn" disabled={busy || issues.length > 0 || !publishing.enabled} onClick={() => { if (!blockedByUnconfirmed("publish")) void withSaved(adminApi.publish, "Đã xuất bản. Học viên thấy ngay.")(); }}>Xuất bản</button>
              {publishing.hint && <span className="muted">{publishing.hint}</span>}
            </>
          )}
          {lessonId !== null && (status === "published" || status === "superseded") && canEdit && (
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => void newDraft()}>Sửa (tạo bản nháp mới)</button>
          )}
          {status === "superseded" && canPublish && (
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => void withSaved(adminApi.publish, "Đã khôi phục bản này.")()}>Khôi phục bản này</button>
          )}
          {lessonId !== null && canArchive && (
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => {
              if (window.confirm("Lưu trữ bài này? Bài sẽ biến khỏi lộ trình của học viên.")) void run(async () => { await adminApi.archive(lessonId); router.replace("/admin"); });
            }}>Lưu trữ</button>
          )}
        </div>
      </div>

      {loaded && loaded.versions.length > 1 && (
        <label className="adm-versions">
          Phiên bản:{" "}
          <select value={loaded.current.number} onChange={(e) => {
            if (unsaved && !window.confirm("Bạn có thay đổi chưa lưu. Rời đi sẽ mất chúng. Tiếp tục?")) return;
            router.push(`/admin/lessons/${encodeURIComponent(lessonId ?? "")}?v=${e.target.value}`);
          }}>
            {loaded.versions.map((v) => <option key={v.number} value={v.number}>v{v.number} · {STATUS_LABEL[v.status]}</option>)}
          </select>
        </label>
      )}

      {notice && <p role={notice.kind === "error" ? "alert" : "status"} className={notice.kind === "error" ? "adm-error" : "adm-ok"}>{notice.text}</p>}
      {conflict && lessonId !== null && (
        <p className="adm-error" role="alert">
          Người khác đã lưu bản mới hơn.{" "}
          <button type="button" className="btn btn-secondary btn-small" onClick={() => { void reload(lessonId, conflict.number); }}>Tải bản mới (bỏ thay đổi của bạn)</button>
        </p>
      )}
      {noLevel && (status === "draft" || status === "in_review" || lessonId === null) && <p className="adm-error" role="alert">{PUBLISH_BLOCKED_TEXT}</p>}
      {issues.length > 0 && (
        <details className="adm-summary" open={tab !== "preview"}>
          <summary>{issues.length} chỗ cần sửa</summary>
          <Issues issues={issues} />
        </details>
      )}

      <div className="adm-tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={`adm-tab${tab === t.id ? " adm-tab-on" : ""}`} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>

      <IssuesProvider issues={issues}>
      <fieldset className="adm-fieldset" disabled={!editable || busy}>
        {tab === "info" && (
          <div className="adm-grid">
            <Field name="id" label="Mã bài (không đổi sau khi tạo)" value={draft.id} onChange={(id) => change({ ...draft, id })} />
            <Field name="slug" label="Slug (đường dẫn)" value={draft.slug} onChange={(slug) => change({ ...draft, slug })} />
            <Field name="title" label="Tên bài" value={draft.title} onChange={(title) => change({ ...draft, title })} />
            <SelectField name="level" label="Trình độ" value={draft.level} options={LEVELS.map((l) => ({ value: l, label: l }))} onChange={(level) => change({ ...draft, level })} />
            <NumberField name="order" label="Thứ tự trong trình độ" value={draft.order} min={1} onChange={(order) => change({ ...draft, order })} />
            <NumberField name="version" label="Phiên bản nội dung" value={draft.version} min={1} onChange={(version) => change({ ...draft, version })} />
            <div className="adm-pick">
              <span className="adm-label">Lộ trình</span>
              <div className="chips" role="group" aria-label="Lộ trình">
                {TRACKS.map((t) => {
                  const on = draft.tracks.includes(t);
                  return (
                    <button key={t} type="button" aria-pressed={on} className={`chip${on ? " chip-chosen" : ""}`}
                      onClick={() => change({ ...draft, tracks: on ? draft.tracks.filter((x) => x !== t) : [...draft.tracks, t] })}>{t}</button>
                  );
                })}
              </div>
              <FieldErrors name="tracks" />
            </div>
          </div>
        )}
        {tab === "theory" && <SectionsEditor sections={draft.sections} onChange={(sections) => change({ ...draft, sections })} />}
        {tab === "exercises" && (
          <div>
            <ul className="adm-groups" aria-label="Số cấp theo mức">
              {groups.map((g) => (
                <li key={g.difficulty} className={g.levels.length === 0 ? "adm-group-empty" : ""}>
                  {DIFFICULTY_LABEL[g.difficulty]}: {g.levels.length === 0 ? "chưa có cấp nào (học viên sẽ không thấy mức này)" : `cấp ${g.levels.join(", ")} · ${g.questions} câu`}
                </li>
              ))}
            </ul>
            {exercises.map((e, i) => (
              <ExerciseEditor key={i} exercise={e} index={i} count={exercises.length} prefilled={editable && unconfirmed[i] === true}
                onConfirm={() => setUnconfirmed(replaceAt(unconfirmed, i, false))}
                onChange={(next) => setExercises(replaceAt(exercises, i, next), next.difficulty !== e.difficulty ? replaceAt(unconfirmed, i, false) : unconfirmed)}
                onMove={(d) => setExercises(move(exercises, i, d), move(unconfirmed, i, d))}
                onRemove={() => setExercises(removeAt(exercises, i), removeAt(unconfirmed, i))} />
            ))}
            <div className="chips" role="group" aria-label="Thêm cấp bài tập">
              {EXERCISE_TYPES.map((t) => (
                <button key={t.type} type="button" className="btn btn-secondary btn-small" onClick={() => setExercises([...exercises, blankExercise(t.type)], [...unconfirmed, false])}>+ Cấp {t.label}</button>
              ))}
            </div>
            <p className="muted">Các cấp hiện có: {exercises.map(typeLabel).join(", ")}.</p>
          </div>
        )}
      </fieldset>
      </IssuesProvider>
      {tab === "preview" && <Preview lesson={draft} />}
    </div>
  );
};
