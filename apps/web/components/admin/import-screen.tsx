"use client";

import Link from "next/link";
import { useCallback, useState, type ChangeEvent } from "react";
import { adminApi } from "../../lib/admin-api";
import { isDeckFile } from "../../lib/import-kind";
import { useCan } from "./admin-shell";
import { CourseImport } from "./course-import";
import { LessonImport } from "./lesson-import";
import { LoadFailed, useLoad } from "./load-state";

type Picked = { kind: "lesson"; file: File } | { kind: "decks"; files: File[] };

/** One screen for lesson files and deck files (FEAT-038 AC16). */
export const ImportScreen = ({ programId }: { programId: string }) => {
  const canLesson = useCan("lesson.edit");
  const canRead = useCan("vocab.read");
  const canCards = useCan("vocab.edit") && canRead;
  const page = useLoad(useCallback(async () => {
    const [program, scales] = await Promise.all([adminApi.program(programId), adminApi.levelScales()]);
    return { program, levels: scales.find((s) => s.id === program.levelScaleId)?.levels ?? [] };
  }, [programId]));
  const [groupId, setGroupId] = useState("");
  const [levelCode, setLevelCode] = useState("");
  const [picked, setPicked] = useState<Picked | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!canLesson && !canCards) return <p className="empty">Bạn chưa được cấp quyền vào mục này.</p>;
  if (page.failed) return <LoadFailed what="khoá" onRetry={() => void page.reload()} />;
  if (!page.data) return <p className="empty">Đang tải…</p>;
  const { program, levels } = page.data;
  const placement = groupId ? { programId, groupId, levelCode: levelCode || null } : undefined;

  const choose = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const files = [...(input.files ?? [])];
    input.value = "";
    const [first] = files;
    if (!first) return;
    setError(null);
    const decks = await Promise.all(files.map(async (f) => isDeckFile(await f.text())));
    if (decks.every(Boolean)) {
      if (!canCards) return setError("Bạn chưa có quyền nhập bộ thẻ.");
      // A group holds one deck, so two deck files would write over each other.
      if (placement && files.length > 1) return setError("Khi đã chọn nhóm, mỗi lần chỉ nhập một file bộ thẻ.");
      return setPicked({ kind: "decks", files });
    }
    if (files.length > 1) return setError("Mỗi lần một file bài học (một file có thể chứa nhiều bài).");
    if (!canLesson) return setError("Bạn chưa có quyền nhập bài học.");
    setPicked({ kind: "lesson", file: first });
  };

  return (
    <div>
      <p><Link href={`/admin/courses/${programId}`} className="back">← {program.name}</Link></p>
      <h1>Nhập vào {program.name}</h1>
      <p className="muted">Nhận file bài học hoặc file bộ thẻ. Nhập chỉ tạo bản nháp.</p>
      <div className="adm-card adm-course-form">
        <div className="adm-inline">
          <label className="field adm-field"><span>Nhóm</span>
            <select value={groupId} disabled={picked !== null} onChange={(e) => setGroupId(e.target.value)}>
              <option value="">Theo nội dung file</option>
              {program.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </label>
          {levels.length > 0 ? (
            <label className="field adm-field"><span>Trình độ</span>
              <select value={levelCode} disabled={picked !== null || !groupId} onChange={(e) => setLevelCode(e.target.value)}>
                <option value="">Theo nội dung file</option>
                {levels.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
              </select>
            </label>
          ) : null}
        </div>
        <p className="muted">Nhóm chọn ở đây chỉ áp dụng cho bài tạo mới; bài đã có giữ nguyên chỗ xếp. Với file bộ thẻ, bài vào bộ thẻ của nhóm; số bài (order) đã có bài khác thì file bị từ chối.</p>
        {picked ? null : (
          <label className="field adm-field"><span>File JSON</span>
            <input type="file" multiple accept=".json,application/json" onChange={(e) => void choose(e)} />
          </label>
        )}
        {error ? <p role="alert" className="adm-error">{error}</p> : null}
      </div>
      {picked?.kind === "lesson" ? <LessonImport placement={placement} file={picked.file} onRestart={() => setPicked(null)} /> : null}
      {picked?.kind === "decks" ? <CourseImport placement={placement} files={picked.files} onRestart={() => setPicked(null)} /> : null}
    </div>
  );
};
