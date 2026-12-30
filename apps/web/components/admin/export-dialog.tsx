"use client";

import type { ExportSource } from "@ielts/shared";
import { useEffect, useRef, useState } from "react";

const SOURCES: readonly { value: ExportSource; label: string; hint: string }[] = [
  { value: "published", label: "Bản đang xuất bản", hint: "Đúng như học viên đang thấy." },
  { value: "latest", label: "Bản mới nhất", hint: "Gồm cả bản nháp và bản chờ duyệt." },
];

type Props = {
  count: number;
  /** Chosen lessons that "published" would leave out. */
  unpublished: readonly string[];
  busy: boolean;
  onCancel: () => void;
  onConfirm: (source: ExportSource) => void;
};

export const ExportDialog = ({ count, unpublished, busy, onCancel, onConfirm }: Props) => {
  const ref = useRef<HTMLDialogElement>(null);
  const [source, setSource] = useState<ExportSource>("published");
  const total = source === "published" ? count - unpublished.length : count;

  useEffect(() => ref.current?.showModal(), []);

  return (
    <dialog ref={ref} className="adm-card adm-dialog" aria-labelledby="export-title" onClose={onCancel}>
      <h2 id="export-title">Tải {count} bài</h2>
      {SOURCES.map((s) => (
        <label key={s.value} className="adm-choice">
          <input type="radio" name="source" checked={source === s.value} onChange={() => setSource(s.value)} />
          <span><strong>{s.label}</strong><small className="muted">{s.hint}</small></span>
        </label>
      ))}
      {source === "published" && unpublished.length > 0 && (
        <p className="muted">{unpublished.join(", ")} chưa từng xuất bản nên sẽ không có trong file.</p>
      )}
      <div className="adm-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>Hủy</button>
        <button type="button" className="btn" disabled={busy || total === 0} onClick={() => onConfirm(source)}>Tải {total} bài</button>
      </div>
    </dialog>
  );
};
