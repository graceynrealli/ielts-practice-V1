"use client";

import { ApiError, VOCAB_LEVELS, VOCAB_TOPIC_LABELS, type AdminVocabWord } from "@ielts/shared";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { adminApi, Conflict, ValidationFailed } from "../../lib/admin-api";
import {
  conflictWord,
  draftErrors,
  draftOf,
  duplicateId,
  EMPTY_VOCAB_DRAFT,
  isDirty,
  runVocabAction,
  VOCAB_LIST_PATH as LIST_PATH,
  vocabFormRules,
  wordIdFromPath,
  type VocabDraft,
  type VocabFieldError,
  type VocabFormAction,
  type VocabFormApi,
} from "../../lib/vocab-form";
import { VOCAB_POS_LABEL, VOCAB_STATUS_LABEL } from "../../lib/vocab-list";
import { useCan } from "./admin-shell";
import { Field, IssuesProvider, SelectField } from "./fields";

const api: VocabFormApi = { create: adminApi.createVocab, save: adminApi.saveVocab, move: adminApi.moveVocab };

const DONE_TEXT: Record<VocabFormAction, string> = { save: "Đã lưu.", submit: "Đã gửi duyệt.", publish: "Đã xuất bản.", hide: "Đã ẩn khỏi game." };
const ACTION_LABEL: Record<VocabFormAction, string> = { save: "Lưu", submit: "Gửi duyệt", publish: "Xuất bản", hide: "Ẩn khỏi game" };

const POS_OPTIONS = Object.entries(VOCAB_POS_LABEL).map(([value, label]) => ({ value, label }));
const LEVEL_OPTIONS = VOCAB_LEVELS.map((level) => ({ value: level as string, label: level as string }));
const TOPIC_OPTIONS = [{ value: "", label: "Chọn chủ đề" }, ...Object.entries(VOCAB_TOPIC_LABELS).map(([value, label]) => ({ value, label }))];

type Problem =
  | { kind: "duplicate"; id: string; word: string }
  | { kind: "conflict"; message: string; latest: AdminVocabWord }
  | { kind: "other"; message: string };

export const VocabForm = ({ wordId: routeId }: { wordId: string | null }) => {
  const pathname = usePathname();
  // Read once: creating a word changes the address while the screen stays.
  const [wordId] = useState(() => routeId ?? wordIdFromPath(pathname));
  const canRead = useCan("vocab.read");
  const canEdit = useCan("vocab.edit");
  const canPublish = useCan("vocab.publish");
  const [word, setWord] = useState<AdminVocabWord | null>(null);
  const [draft, setDraft] = useState<VocabDraft>(EMPTY_VOCAB_DRAFT);
  const [load, setLoad] = useState<"loading" | "ready" | "missing" | "failed">(wordId ? "loading" : "ready");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<VocabFieldError[]>([]);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [done, setDone] = useState<string | null>(null);

  /** Takes the server's version of the word, replacing what was typed. */
  const adopt = useCallback((next: AdminVocabWord) => {
    setWord(next);
    setDraft(draftOf(next));
  }, []);

  const read = useCallback(async () => {
    if (!wordId) return;
    setLoad("loading");
    try {
      adopt(await adminApi.vocabWord(wordId));
      setLoad("ready");
    } catch (error) {
      setLoad(error instanceof ApiError && error.status === 404 ? "missing" : "failed");
    }
  }, [wordId, adopt]);

  useEffect(() => {
    if (canRead) void read();
  }, [canRead, read]);

  if (!canRead || (wordId === null && !canEdit)) return <p className="empty">Bạn chưa được cấp quyền vào mục này.</p>;
  if (load === "loading") return <p className="empty">Đang tải…</p>;
  if (load === "missing") return <p className="empty">Không có từ này. <Link href={LIST_PATH}>Về danh sách</Link></p>;
  if (load === "failed") {
    return (
      <p className="empty">
        Không tải được từ này.
        <button type="button" className="btn btn-secondary btn-small" onClick={() => void read()}>Thử lại</button>
      </p>
    );
  }

  const { editable, actions } = vocabFormRules(word?.status ?? null, canEdit, canPublish);
  const dirty = word !== null && isDirty(word, draft);
  const set = (key: keyof VocabDraft) => (value: string) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setDone(null);
  };

  const run = async (action: VocabFormAction) => {
    setProblem(null);
    setDone(null);
    // Hiding sends nothing that was typed.
    const found = action === "hide" ? [] : draftErrors(draft, word ? "edit" : "new");
    setErrors(found);
    if (found.length > 0) return;
    setBusy(true);
    let saved = word;
    try {
      await runVocabAction(api, action, word, draft, editable, (next) => {
        // A new word gets its own address without reloading the screen.
        if (!saved) window.history.replaceState(null, "", `${LIST_PATH}/${encodeURIComponent(next.id)}`);
        saved = next;
        setWord(next);
        // Hiding sends nothing typed; it stays only for someone who can still edit and save it.
        if (action !== "hide" || !vocabFormRules(next.status, canEdit, canPublish).editable) setDraft(draftOf(next));
      });
      setDone(action === "save" && saved?.status === "draft" ? "Đã lưu nháp." : DONE_TEXT[action]);
    } catch (error) {
      if (error instanceof ValidationFailed) setErrors(error.errors);
      else if (error instanceof Conflict) {
        const existing = duplicateId(error.body);
        const latest = conflictWord(error.body);
        if (existing) setProblem({ kind: "duplicate", id: existing, word: draft.word });
        else if (latest) setProblem({ kind: "conflict", message: error.message, latest });
        else setProblem({ kind: "other", message: error.message });
      } else if (error instanceof ApiError && error.status === 403) setProblem({ kind: "other", message: "Bạn không có quyền làm thao tác này." });
      else if (error instanceof ApiError && error.status === 401) setProblem({ kind: "other", message: "Phiên đăng nhập đã hết. Đăng nhập lại rồi thử lại." });
      // The content may already be saved when only the step after it failed.
      else if (saved !== word) setProblem({ kind: "other", message: "Đã lưu nội dung nhưng chưa đổi được trạng thái. Thử lại." });
      else setProblem({ kind: "other", message: "Không thực hiện được. Kiểm tra mạng rồi thử lại." });
    } finally {
      setBusy(false);
    }
  };

  /** A new or draft word is saved "as a draft"; a live word is just saved. */
  const label = (action: VocabFormAction) => (action === "save" && word?.status !== "published" ? "Lưu nháp" : ACTION_LABEL[action]);
  const primary = actions.includes("publish") ? "publish" : actions[actions.length - 1];

  return (
    <div className="adm-vocab-form">
      <p><Link href={LIST_PATH}>← Từ vựng</Link></p>
      <div className="adm-bar">
        <h1>
          {word ? <span lang="en">{word.word}</span> : "Thêm từ"}{" "}
          {word && <span className={`adm-status adm-${word.status}`}>{VOCAB_STATUS_LABEL[word.status]}</span>}
        </h1>
        {word && <span className="muted">{word.reviewedBy ? `Đã rà: ${word.reviewedBy.name || "có"}` : "Chưa rà"}</span>}
      </div>

      {word?.status === "published" && editable && <p className="adm-flag">Lưu là các ván mới hiện nội dung mới ngay.</p>}
      {word?.status === "in_review" && editable && <p className="adm-flag">Lưu thay đổi sẽ đưa từ về nháp, cần gửi duyệt lại.</p>}
      {done && <p className="adm-ok" role="status">{done}</p>}
      {problem?.kind === "duplicate" && (
        <p className="adm-error" role="alert">
          Từ này đã có. <Link href={`${LIST_PATH}/${encodeURIComponent(problem.id)}`}>Mở từ “{problem.word}”</Link>
        </p>
      )}
      {problem?.kind === "conflict" && (
        <p className="adm-error" role="alert">
          {problem.message}{" "}
          <button type="button" className="btn btn-secondary btn-small" onClick={() => { adopt(problem.latest); setProblem(null); setErrors([]); }}>Tải bản mới</button>
        </p>
      )}
      {problem?.kind === "other" && <p className="adm-error" role="alert">{problem.message}</p>}

      <IssuesProvider issues={errors}>
        <fieldset className="adm-fieldset adm-vocab-form" disabled={busy || !editable}>
          {/* The spelling is fixed once the word exists (R3), so it is only asked for a new one. */}
          {!word && <Field label="Từ" name="word" value={draft.word} onChange={(value) => set("word")(value.toLowerCase())} hint="3 đến 12 chữ a-z viết thường. Không sửa được sau khi lưu." />}
          <Field label="Nghĩa tiếng Việt" name="meaningVi" value={draft.meaningVi} onChange={set("meaningVi")} />
          <div className="adm-inline">
            <SelectField label="Loại" name="pos" value={draft.pos} options={POS_OPTIONS} onChange={set("pos")} />
            <SelectField label="Cấp" name="level" value={draft.level} options={LEVEL_OPTIONS} onChange={set("level")} />
            <SelectField label="Chủ đề" name="topic" value={draft.topic} options={TOPIC_OPTIONS} onChange={set("topic")} />
          </div>
          <Field label="Câu ví dụ tiếng Anh" name="exampleEn" multiline value={draft.exampleEn} onChange={set("exampleEn")} />
        </fieldset>
      </IssuesProvider>

      <div className="adm-vocab-form-actions">
        <Link className="btn btn-secondary" href={LIST_PATH}>{actions.length > 0 ? "Hủy" : "Đóng"}</Link>
        {actions.map((action) => (
          <button
            key={action}
            type="button"
            className={action === primary ? "btn" : "btn btn-secondary"}
            // Saving an unchanged word would only drop its reviewer.
            disabled={busy || (action === "save" && word !== null && !dirty)}
            onClick={() => void run(action)}
          >
            {label(action)}
          </button>
        ))}
      </div>
    </div>
  );
};
