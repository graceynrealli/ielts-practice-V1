"use client";

import type { ContentIssue } from "@ielts/shared";
import type { ReactNode } from "react";
import { removeAt, replaceAt, words } from "../../lib/lesson-draft";

export const Field = ({ label, value, onChange, multiline = false, hint }: {
  label: string; value: string; onChange: (value: string) => void; multiline?: boolean; hint?: string;
}) => (
  <label className="field adm-field">
    <span>{label}</span>
    {multiline
      ? <textarea rows={3} value={value} onChange={(e) => onChange(e.target.value)} />
      : <input type="text" value={value} onChange={(e) => onChange(e.target.value)} />}
    {hint && <small className="muted">{hint}</small>}
  </label>
);

export const NumberField = ({ label, value, onChange, min = 0 }: { label: string; value: number; onChange: (value: number) => void; min?: number }) => (
  <label className="field adm-field adm-narrow">
    <span>{label}</span>
    <input type="number" min={min} value={Number.isFinite(value) ? value : ""} onChange={(e) => onChange(Number(e.target.value))} />
  </label>
);

export const SelectField = <T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: readonly { value: T; label: string }[]; onChange: (value: T) => void;
}) => (
  <label className="field adm-field adm-narrow">
    <span>{label}</span>
    <select value={value} onChange={(e) => { const next = options.find((o) => o.value === e.target.value); if (next) onChange(next.value); }}>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </label>
);

/** A list of short strings (options, accepted answers, words) with add and remove. */
export const StringList = ({ label, values, onChange, min = 0, addLabel = "+ Thêm" }: {
  label: string; values: readonly string[]; onChange: (values: string[]) => void; min?: number; addLabel?: string;
}) => (
  <fieldset className="adm-list">
    <legend>{label}</legend>
    {values.map((v, i) => (
      <div key={i} className="adm-row">
        <input type="text" value={v} aria-label={`${label} ${i + 1}`} onChange={(e) => onChange(replaceAt(values, i, e.target.value))} />
        <button type="button" className="adm-x" aria-label={`Xóa ${label} ${i + 1}`} disabled={values.length <= min} onClick={() => onChange(removeAt(values, i))}>×</button>
      </div>
    ))}
    <button type="button" className="btn btn-secondary btn-small" onClick={() => onChange([...values, ""])}>{addLabel}</button>
  </fieldset>
);

/** The sentence split into words; the author taps the word(s) that count. */
export const WordPicker = ({ label, sentence, picked, onPick }: {
  label: string; sentence: string; picked: readonly number[]; onPick: (index: number) => void;
}) => (
  <div className="adm-pick">
    <span className="adm-label">{label}</span>
    <div className="chips" role="group" aria-label={label}>
      {words(sentence).length === 0 && <span className="muted">Nhập câu trước.</span>}
      {words(sentence).map((w, i) => (
        <button key={i} type="button" aria-pressed={picked.includes(i)} className={`chip${picked.includes(i) ? " chip-chosen" : ""}`} onClick={() => onPick(i)}>{w}</button>
      ))}
    </div>
  </div>
);

export const Issues = ({ issues }: { issues: readonly ContentIssue[] }) =>
  issues.length === 0 ? null : (
    <ul className="adm-issues" role="alert">
      {issues.map((i, k) => <li key={k}>{i.message}{i.path ? <code>{i.path}</code> : null}</li>)}
    </ul>
  );

/** Move up / down / delete for one block of a list. */
export const BlockTools = ({ index, count, onMove, onRemove, removeDisabled = false }: {
  index: number; count: number; onMove: (delta: -1 | 1) => void; onRemove: () => void; removeDisabled?: boolean;
}) => (
  <div className="adm-tools">
    <button type="button" className="adm-x" aria-label="Chuyển lên" disabled={index === 0} onClick={() => onMove(-1)}>↑</button>
    <button type="button" className="adm-x" aria-label="Chuyển xuống" disabled={index === count - 1} onClick={() => onMove(1)}>↓</button>
    <button type="button" className="adm-x" aria-label="Xóa" disabled={removeDisabled} onClick={onRemove}>×</button>
  </div>
);

export const Card = ({ title, tools, children }: { title: string; tools?: ReactNode; children: ReactNode }) => (
  <section className="adm-card">
    <div className="adm-card-head"><h3>{title}</h3>{tools}</div>
    {children}
  </section>
);
