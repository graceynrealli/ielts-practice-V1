"use client";

import {
  COURSE_MAX_CARDS,
  COURSE_MIN_CARDS,
  COURSE_POS_LABELS,
  courseLessonId,
  levelSchema,
  type AdminCourseLesson,
  type ContentIssue,
  type CourseDeckMeta,
  type CourseLessonContent,
  type CoursePos,
} from "@ielts/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { adminApi, ValidationFailed } from "../../lib/admin-api";
import {
  deckIssues,
  draftFromContent,
  emptyCard,
  emptyExample,
  emptyLessonDraft,
  parseDraft,
  suggestDeckId,
  type CardDraft,
  type LessonDraft,
} from "../../lib/course-draft";
import { addLesson, addPlacedLesson, createDeck, SaveRefused, updateLesson } from "../../lib/course-save";
import { move, removeAt, replaceAt } from "../../lib/lesson-draft";
import { LoadFailed, useLoad } from "./load-state";
import { useCan } from "./admin-shell";
import { BlockTools, Card, Field, FieldErrors, FieldScope, IssuesProvider, NumberField, SelectField } from "./fields";

/** The most examples one card may have; the shared schema checks it again. */
const MAX_EXAMPLES = 3;
const COURSE_PATH = "/admin/course";
const POS_OPTIONS = Object.entries(COURSE_POS_LABELS).map(([value, label]) => ({ value: value as CoursePos, label }));
const LEVEL_OPTIONS = levelSchema.options.map((value) => ({ value, label: value }));

const lessonPath = (id: string): string => `${COURSE_PATH}/lessons/${encodeURIComponent(id)}`;

const LEAVE_QUESTION = "Bạn có thay đổi chưa lưu. Rời đi sẽ mất chúng. Tiếp tục?";
/** Marks the extra history entry that catches the back button. */
const GUARD_KEY = "courseFormGuard";

const onGuardEntry = (): boolean => Boolean((window.history.state as Record<string, unknown> | null)?.[GUARD_KEY]);
const pushGuard = () => window.history.pushState({ ...(window.history.state as object | null), [GUARD_KEY]: true }, "", window.location.href);

/** Asks before unsaved typing is thrown away: by closing the tab, by a link in the app, or by going back. */
const useUnsavedWarning = (unsaved: boolean) => {
  const current = useRef(unsaved);
  useEffect(() => {
    current.current = unsaved;
  }, [unsaved]);

  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    const confirmLeave = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (!link || link.getAttribute("target") === "_blank" || window.confirm(LEAVE_QUESTION)) return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", confirmLeave, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", confirmLeave, true);
    };
  }, [unsaved]);

  // Going back inside the app unloads nothing and clicks nothing, so it gets a history entry to step over.
  const armed = useRef(false);
  const leaving = useRef(false);
  useEffect(() => {
    if (!unsaved || armed.current) return;
    armed.current = true;
    pushGuard();
  }, [unsaved]);

  useEffect(() => {
    const goBack = () => {
      if (!armed.current || leaving.current) return;
      if (current.current && !window.confirm(LEAVE_QUESTION)) return pushGuard();
      leaving.current = true;
      window.history.back();
    };
    window.addEventListener("popstate", goBack);
    return () => {
      window.removeEventListener("popstate", goBack);
      // Closing the form on the same page: drop the extra entry so one back still means one page.
      if (armed.current && !leaving.current && onGuardEntry()) window.history.back();
    };
  }, []);
};

const CardFields = ({ card, index, count, onChange, onMove, onRemove }: {
  card: CardDraft; index: number; count: number; onChange: (card: CardDraft) => void; onMove: (delta: -1 | 1) => void; onRemove: () => void;
}) => {
  const set = (patch: Partial<CardDraft>) => onChange({ ...card, ...patch });
  return (
    <FieldScope path={`cards.${index}`}>
      <Card title={`Thẻ ${index + 1}`} tools={<BlockTools index={index} count={count} onMove={onMove} onRemove={onRemove} removeDisabled={count <= COURSE_MIN_CARDS} />}>
        <div className="adm-inline">
          <Field label="Từ" name="word" value={card.word} onChange={(word) => set({ word })} />
          <SelectField label="Loại từ" name="pos" value={card.pos} options={POS_OPTIONS} onChange={(pos) => set({ pos })} />
          <Field label="Phiên âm (IPA)" name="ipa" value={card.ipa} onChange={(ipa) => set({ ipa })} />
        </div>
        <Field label="Nghĩa" name="meaningVi" value={card.meaningVi} onChange={(meaningVi) => set({ meaningVi })} />
        <Field label="Ghi chú (có thể bỏ)" name="noteVi" multiline value={card.noteVi} onChange={(noteVi) => set({ noteVi })} />
        {card.examples.map((example, k) => (
          <div key={k} className="adm-inline">
            <Field label={`Ví dụ ${k + 1} (tiếng Anh)`} name={`examples.${k}.en`} value={example.en} onChange={(en) => set({ examples: replaceAt(card.examples, k, { ...example, en }) })} />
            <Field label={`Ví dụ ${k + 1} (nghĩa)`} name={`examples.${k}.vi`} value={example.vi} onChange={(vi) => set({ examples: replaceAt(card.examples, k, { ...example, vi }) })} />
            {card.examples.length > 1 ? (
              <button type="button" className="adm-x" aria-label={`Xóa ví dụ ${k + 1} của thẻ ${index + 1}`} onClick={() => set({ examples: removeAt(card.examples, k) })}>×</button>
            ) : null}
          </div>
        ))}
        {card.examples.length < MAX_EXAMPLES ? (
          <button type="button" className="btn btn-secondary btn-small" onClick={() => set({ examples: [...card.examples, emptyExample()] })}>+ Thêm ví dụ</button>
        ) : null}
      </Card>
    </FieldScope>
  );
};

/** The lesson form shared by a new deck, a new lesson and an edit. */
const LessonForm = ({ heading, initial, check, changedOutside = false, onSave, onCancel, children }: {
  heading: string;
  initial: () => LessonDraft;
  /** Problems of the fields above the lesson (the deck's). */
  check?: () => ContentIssue[];
  changedOutside?: boolean;
  onSave: (content: CourseLessonContent) => Promise<void>;
  onCancel?: () => void;
  children?: ReactNode;
}) => {
  const [start] = useState(initial);
  const [draft, setDraft] = useState(start);
  // After the first try the form is checked while typing, so a fixed field loses its message.
  const [tried, setTried] = useState(false);
  const [serverIssues, setServerIssues] = useState<ContentIssue[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const dirty = changedOutside || JSON.stringify(draft) !== JSON.stringify(start);
  useUnsavedWarning(dirty);

  const setCards = (cards: CardDraft[]) => setDraft((current) => ({ ...current, cards }));

  const parsed = parseDraft(draft);
  const found = [...(check?.() ?? []), ...("issues" in parsed ? parsed.issues : [])];
  const issues = tried ? [...found, ...serverIssues] : [];

  const submit = async () => {
    setProblem(null);
    setServerIssues([]);
    setTried(true);
    if (found.length > 0 || !("content" in parsed)) return;
    setBusy(true);
    try {
      await onSave(parsed.content);
    } catch (error) {
      if (error instanceof ValidationFailed) {
        // The API names places inside the file it was sent.
        setServerIssues(error.errors.map((e) => ({ path: e.path.replace(/^file\./, "").replace(/^lessons\.0\./, ""), message: e.message })));
      } else setProblem(error instanceof SaveRefused ? error.message : "Không lưu được. Kiểm tra mạng rồi thử lại.");
      setBusy(false);
    }
  };

  const cancel = () => {
    if (dirty && !window.confirm("Bạn có thay đổi chưa lưu. Huỷ sẽ mất chúng. Tiếp tục?")) return;
    onCancel?.();
  };

  return (
    <div className="adm-course-form">
      <p><Link href={`${COURSE_PATH}/decks`}>← Bộ thẻ từ</Link></p>
      <h1>{heading}</h1>
      <p className="muted">Lưu chỉ tạo bản nháp. Người học thấy bài sau khi bạn xuất bản.</p>
      <IssuesProvider issues={issues}>
        <fieldset className="adm-fieldset adm-course-form" disabled={busy}>
          {children}
          <Field label="Tên bài" name="title" value={draft.title} onChange={(title) => setDraft((current) => ({ ...current, title }))} />
          {draft.cards.map((card, i) => (
            <CardFields
              key={i}
              card={card}
              index={i}
              count={draft.cards.length}
              onChange={(next) => setCards(replaceAt(draft.cards, i, next))}
              onMove={(delta) => setCards(move(draft.cards, i, delta))}
              onRemove={() => {
                const typed = JSON.stringify(card) !== JSON.stringify(emptyCard());
                if (typed && !window.confirm(card.word.trim() ? `Xóa thẻ "${card.word}"?` : `Xóa thẻ ${i + 1}?`)) return;
                setCards(removeAt(draft.cards, i));
              }}
            />
          ))}
          <FieldErrors name="cards" />
          <button type="button" className="btn btn-secondary" disabled={draft.cards.length >= COURSE_MAX_CARDS} onClick={() => setCards([...draft.cards, emptyCard()])}>+ Thêm thẻ</button>
        </fieldset>
      </IssuesProvider>
      {problem ? <p className="adm-error" role="alert">{problem}</p> : null}
      {issues.length > 0 ? <p className="adm-error" role="alert">Còn {issues.length} ô chưa đúng, xem chữ đỏ ở từng ô.</p> : null}
      <div className="adm-course-form-actions">
        {onCancel ? <button type="button" className="btn btn-secondary" disabled={busy} onClick={cancel}>Huỷ</button> : null}
        <button type="button" className="btn btn-sun" disabled={busy} onClick={() => void submit()}>Lưu nháp</button>
      </div>
    </div>
  );
};

/** Saving needs both: the form reads the course before it writes. */
const useCanWrite = (): boolean => {
  const canRead = useCan("vocab.read");
  const canEdit = useCan("vocab.edit");
  return canRead && canEdit;
};

const NoAccess = () => <p className="empty">Bạn chưa được cấp quyền vào mục này.</p>;

export const CourseNewDeck = () => {
  const canEdit = useCanWrite();
  const router = useRouter();
  const [deck, setDeck] = useState<CourseDeckMeta>({ id: "", level: "A1", title: "", order: 1 });
  // The id follows the name until someone types an id of their own.
  const [ownId, setOwnId] = useState<string | null>(null);
  const meta: CourseDeckMeta = { ...deck, id: ownId ?? (deck.title ? suggestDeckId(deck.level, deck.title) : "") };

  if (!canEdit) return <NoAccess />;
  return (
    <LessonForm
      heading="Thêm bộ từ"
      initial={emptyLessonDraft}
      changedOutside={deck.title !== "" || ownId !== null}
      check={() => deckIssues(meta)}
      onSave={async (content) => {
        await createDeck(adminApi, meta, content);
        router.replace(lessonPath(courseLessonId(meta.id, 1)));
      }}
    >
      <Card title="Bộ từ">
        <Field label="Tên bộ" name="deck.title" value={deck.title} onChange={(title) => setDeck((d) => ({ ...d, title }))} />
        <Field label="Mã bộ" name="deck.id" value={meta.id} onChange={setOwnId} hint="Chữ thường không dấu, số và gạch ngang. Không đổi được sau khi tạo." />
        <div className="adm-inline">
          <SelectField label="Cấp" name="deck.level" value={deck.level} options={LEVEL_OPTIONS} onChange={(level) => setDeck((d) => ({ ...d, level }))} />
          <NumberField label="Thứ tự" name="deck.order" min={1} value={deck.order} onChange={(order) => setDeck((d) => ({ ...d, order }))} />
        </div>
      </Card>
    </LessonForm>
  );
};

export const CourseNewLesson = ({ deckId }: { deckId: string }) => {
  const canEdit = useCanWrite();
  const router = useRouter();
  if (!canEdit) return <NoAccess />;
  return (
    <LessonForm
      heading="Thêm bài"
      initial={emptyLessonDraft}
      onSave={async (content) => router.replace(lessonPath(await addLesson(adminApi, deckId, content)))}
    />
  );
};

/** A new card lesson added from a program's content page: the group chosen here decides its deck. */
export const CourseNewPlacedLesson = ({ programId }: { programId: string }) => {
  const canEdit = useCanWrite();
  const router = useRouter();
  const page = useLoad(useCallback(async () => {
    const [program, scales] = await Promise.all([adminApi.program(programId), adminApi.levelScales()]);
    return { program, levels: scales.find((s) => s.id === program.levelScaleId)?.levels ?? [] };
  }, [programId]));
  const [groupId, setGroupId] = useState("");
  const [levelCode, setLevelCode] = useState("");

  if (!canEdit) return <NoAccess />;
  if (page.failed) return <LoadFailed what="khoá" onRetry={() => void page.reload()} />;
  if (!page.data) return <p className="empty">Đang tải…</p>;
  const { program, levels } = page.data;
  if (program.groups.length === 0) return <p className="empty">Khoá chưa có nhóm nào. Thêm nhóm trong phần cài đặt khoá trước.</p>;
  const group = program.groups.some((g) => g.id === groupId) ? groupId : (program.groups[0]?.id ?? "");
  const level = levels.some((l) => l.code === levelCode) ? levelCode : (levels[0]?.code ?? "");
  return (
    <LessonForm
      heading="Thêm bài thẻ"
      initial={emptyLessonDraft}
      changedOutside={groupId !== "" || levelCode !== ""}
      onSave={async (content) => router.replace(lessonPath(await addPlacedLesson(adminApi, { programId, groupId: group, levelCode: level || null }, content)))}
    >
      <Card title={`Chỗ xếp trong ${program.name}`}>
        <div className="adm-inline">
          <SelectField label="Nhóm" name="placement.groupId" value={group} options={program.groups.map((g) => ({ value: g.id, label: g.name }))} onChange={setGroupId} />
          {levels.length > 0 ? (
            <SelectField label="Trình độ" name="placement.levelCode" value={level} options={levels.map((l) => ({ value: l.code, label: l.name }))} onChange={setLevelCode} />
          ) : null}
        </div>
      </Card>
    </LessonForm>
  );
};

/** `onDone` gets the lesson as saved, or null when nothing was saved. */
export const CourseLessonEditor = ({ lesson, onDone }: { lesson: AdminCourseLesson; onDone: (saved: AdminCourseLesson | null) => void }) => {
  // The newest content: the draft when one waits, else what learners see.
  const content = lesson.draft ?? lesson.published;
  return (
    <LessonForm
      heading="Sửa bài"
      initial={() => (content ? draftFromContent(content) : emptyLessonDraft())}
      onSave={async (next) => onDone(await updateLesson(adminApi, lesson, next))}
      onCancel={() => onDone(null)}
    />
  );
};
