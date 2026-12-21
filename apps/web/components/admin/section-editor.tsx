"use client";

import type { Section } from "@ielts/shared";
import { SECTION_TYPES, removeAt, replaceAt, blankSection } from "../../lib/lesson-draft";
import { Card, Field, FieldErrors, FieldScope, BlockTools, StringList } from "./fields";

const label = (type: Section["type"]): string => SECTION_TYPES.find((s) => s.type === type)?.label ?? type;

const optional = <K extends string, T extends Record<string, unknown>>(obj: T, key: K, value: string): T =>
  value === "" ? Object.fromEntries(Object.entries(obj).filter(([k]) => k !== key)) as T : { ...obj, [key]: value };

const TableBody = ({ section, onChange }: { section: Extract<Section, { type: "table" }>; onChange: (s: Section) => void }) => {
  const width = section.headers.length;
  return (
    <>
      <StringList name="headers" label="Tiêu đề cột" values={section.headers} min={1} onChange={(headers) => onChange({
        ...section, headers,
        rows: section.rows.map((r) => Array.from({ length: headers.length }, (_, i) => r[i] ?? "")),
      })} addLabel="+ Thêm cột" />
      <div className="adm-list">
        <span className="adm-label">Các hàng</span>
        {section.rows.map((row, r) => (
          <div key={r}>
          <div className="adm-row">
            {Array.from({ length: width }, (_, c) => (
              <input key={c} type="text" aria-label={`Hàng ${r + 1} cột ${c + 1}`} value={row[c] ?? ""}
                onChange={(e) => onChange({ ...section, rows: replaceAt(section.rows, r, replaceAt(Array.from({ length: width }, (_, i) => row[i] ?? ""), c, e.target.value)) })} />
            ))}
            <button type="button" className="adm-x" aria-label={`Xóa hàng ${r + 1}`} disabled={section.rows.length <= 1} onClick={() => onChange({ ...section, rows: removeAt(section.rows, r) })}>×</button>
          </div>
          <FieldErrors name={`rows.${r}`} deep />
          </div>
        ))}
        <FieldErrors name="rows" />
        <button type="button" className="btn btn-secondary btn-small" onClick={() => onChange({ ...section, rows: [...section.rows, Array.from({ length: width }, () => "")] })}>+ Thêm hàng</button>
      </div>
    </>
  );
};

const SectionBody = ({ section, onChange }: { section: Section; onChange: (s: Section) => void }) => {
  switch (section.type) {
    case "text":
      return (
        <>
          <Field name="title" label="Tiêu đề (tùy chọn)" value={section.title ?? ""} onChange={(v) => onChange(optional(section, "title", v))} />
          <Field name="body" label="Nội dung (dùng **đậm** để nhấn mạnh)" value={section.body} onChange={(body) => onChange({ ...section, body })} multiline />
        </>
      );
    case "table":
      return (
        <>
          <Field name="title" label="Tiêu đề (tùy chọn)" value={section.title ?? ""} onChange={(v) => onChange(optional(section, "title", v))} />
          <TableBody section={section} onChange={onChange} />
        </>
      );
    case "example":
      return (
        <>
          <Field name="en" label="Câu tiếng Anh" value={section.en} onChange={(en) => onChange({ ...section, en })} />
          <Field name="vi" label="Nghĩa tiếng Việt" value={section.vi} onChange={(vi) => onChange({ ...section, vi })} />
          <Field name="note" label="Ghi chú (tùy chọn)" value={section.note ?? ""} onChange={(v) => onChange(optional(section, "note", v))} />
        </>
      );
    case "pronunciation":
      return <p className="muted">Khối phát âm chưa có mẫu soạn trong trang này; sửa bằng JSON.</p>;
    case "tip":
      return (
        <>
          <div className="adm-pick">
            <span className="adm-label">Loại</span>
            <div className="chips" role="group" aria-label="Loại mẹo">
              {(["tip", "warning"] as const).map((kind) => (
                <button key={kind} type="button" aria-pressed={section.kind === kind} className={`chip${section.kind === kind ? " chip-chosen" : ""}`} onClick={() => onChange({ ...section, kind })}>
                  {kind === "tip" ? "Mẹo" : "Cảnh báo lỗi hay gặp"}
                </button>
              ))}
            </div>
          </div>
          <Field name="title" label="Tiêu đề (tùy chọn)" value={section.title ?? ""} onChange={(v) => onChange(optional(section, "title", v))} />
          <Field name="body" label="Nội dung" value={section.body} onChange={(body) => onChange({ ...section, body })} multiline />
        </>
      );
  }
};

export const SectionsEditor = ({ sections, onChange }: { sections: readonly Section[]; onChange: (s: Section[]) => void }) => (
  <div>
    {sections.map((section, i) => (
      <Card key={i} title={`${i + 1}. ${label(section.type)}`} tools={
        <BlockTools index={i} count={sections.length} removeDisabled={sections.length <= 1}
          onMove={(d) => { const t = i + d; const next = [...sections]; const a = next[i]; const b = next[t]; if (a && b) { next[i] = b; next[t] = a; onChange(next); } }}
          onRemove={() => onChange(removeAt(sections, i))} />
      }>
        <FieldScope path={`sections.${i}`}>
          <SectionBody section={section} onChange={(next) => onChange(replaceAt(sections, i, next))} />
          <FieldErrors name="" />
        </FieldScope>
      </Card>
    ))}
    <div className="chips" role="group" aria-label="Thêm khối lý thuyết">
      {SECTION_TYPES.map((t) => (
        <button key={t.type} type="button" className="btn btn-secondary btn-small" onClick={() => onChange([...sections, blankSection(t.type)])}>+ {t.label}</button>
      ))}
    </div>
  </div>
);
