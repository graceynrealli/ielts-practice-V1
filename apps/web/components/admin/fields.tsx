"use client";

import type { ContentIssue } from "@ielts/shared";
import { createContext, useContext, type ReactNode } from "react";
import { removeAt, replaceAt, words } from "../../lib/lesson-draft";
import { issuePlace } from "../../lib/issue-text";

type IssueScope = { issues: readonly ContentIssue[]; base: string };
const IssueContext = createContext<IssueScope>({ issues: [], base: "" });

/** Makes the lesson's issues available to every field below it. */
export const IssuesProvider = ({ issues, children }: { issues: readonly ContentIssue[]; children: ReactNode }) => (
  <IssueContext.Provider value={{ issues, base: "" }}>{children}</IssueContext.Provider>
);

/** Fields below this point are named relative to `path`, e.g. `exercises.0.items.1`. */
export const FieldScope = ({ path, children }: { path: string; children: ReactNode }) => {
  const { issues } = useContext(IssueContext);
  return <IssueContext.Provider value={{ issues, base: path }}>{children}</IssueContext.Provider>;
};

const join = (base: string, name: string): string => (base === "" ? name : name === "" ? base : `${base}.${name}`);

/** Messages for one field. `deep` also takes issues of its children (the rows of a list). */
export const useFieldMessages = (name: string | undefined, deep = false): string[] => {
  const { issues, base } = useContext(IssueContext);
  if (name === undefined) return [];
  const full = join(base, name);
  return issues.filter((i) => i.path === full || (deep && i.path.startsWith(`${full}.`))).map((i) => i.message);
};

/** The field's full path, so that a problem in the list can find and focus it. */
export const useFieldPath = (name: string | undefined): string | undefined => {
  const { base } = useContext(IssueContext);
  return name === undefined ? undefined : join(base, name);
};

/** Error text shown right under the input it belongs to. */
export const FieldErrors = ({ name, deep = false }: { name?: string; deep?: boolean }) => {
  const messages = useFieldMessages(name, deep);
  if (messages.length === 0) return null;
  return <>{messages.map((m, k) => <small key={k} className="adm-field-error" role="alert">{m}</small>)}</>;
};

export const Field = ({ label, value, onChange, multiline = false, hint, name }: {
  label: string; value: string; onChange: (value: string) => void; multiline?: boolean; hint?: string;
  /** Path of this field inside the current scope; its issues show right below the input. */
  name?: string;
}) => {
  const invalid = useFieldMessages(name).length > 0;
  const path = useFieldPath(name);
  return (
    <label data-path={path} className="field adm-field">
      <span>{label}</span>
      {multiline
        ? <textarea rows={3} value={value} aria-invalid={invalid} onChange={(e) => onChange(e.target.value)} />
        : <input type="text" value={value} aria-invalid={invalid} onChange={(e) => onChange(e.target.value)} />}
      <FieldErrors name={name} />
      {hint && <small className="muted">{hint}</small>}
    </label>
  );
};

export const NumberField = ({ label, value, onChange, min = 0, name }: { label: string; value: number; onChange: (value: number) => void; min?: number; name?: string }) => {
  const path = useFieldPath(name);
  return (
  <label data-path={path} className="field adm-field adm-narrow">
    <span>{label}</span>
    <input type="number" min={min} value={Number.isFinite(value) ? value : ""} onChange={(e) => onChange(Number(e.target.value))} />
    <FieldErrors name={name} />
  </label>
  );
};

export const SelectField = <T extends string>({ label, value, options, onChange, name }: {
  label: string; value: T; options: readonly { value: T; label: string }[]; onChange: (value: T) => void; name?: string;
}) => {
  const path = useFieldPath(name);
  return (
  <label data-path={path} className="field adm-field adm-narrow">
    <span>{label}</span>
    <select value={value} onChange={(e) => { const next = options.find((o) => o.value === e.target.value); if (next) onChange(next.value); }}>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
    <FieldErrors name={name} />
  </label>
  );
};

/** A list of short strings (options, accepted answers, words) with add and remove. */
export const StringList = ({ label, values, onChange, min = 0, addLabel = "+ Thêm", name }: {
  label: string; values: readonly string[]; onChange: (values: string[]) => void; min?: number; addLabel?: string;
  /** Path of the list; an issue on `name.N` shows under row N, one on `name` under the list. */
  name?: string;
}) => (
  <fieldset className="adm-list">
    <legend>{label}</legend>
    {values.map((v, i) => (
      <div key={i}>
        <div className="adm-row">
          <input type="text" value={v} aria-label={`${label} ${i + 1}`} onChange={(e) => onChange(replaceAt(values, i, e.target.value))} />
          <button type="button" className="adm-x" aria-label={`Xóa ${label} ${i + 1}`} disabled={values.length <= min} onClick={() => onChange(removeAt(values, i))}>×</button>
        </div>
        <FieldErrors name={name === undefined ? undefined : `${name}.${i}`} deep />
      </div>
    ))}
    <FieldErrors name={name} />
    <button type="button" className="btn btn-secondary btn-small" onClick={() => onChange([...values, ""])}>{addLabel}</button>
  </fieldset>
);

/** The sentence split into words; the author taps the word(s) that count. */
export const WordPicker = ({ label, sentence, picked, onPick, name }: {
  label: string; sentence: string; picked: readonly number[]; onPick: (index: number) => void; name?: string;
}) => (
  <div className="adm-pick">
    <span className="adm-label">{label}</span>
    <div className="chips" role="group" aria-label={label}>
      {words(sentence).length === 0 && <span className="muted">Nhập câu trước.</span>}
      {words(sentence).map((w, i) => (
        <button key={i} type="button" aria-pressed={picked.includes(i)} className={`chip${picked.includes(i) ? " chip-chosen" : ""}`} onClick={() => onPick(i)}>{w}</button>
      ))}
    </div>
    <FieldErrors name={name} />
  </div>
);

/** Each problem says where it is in words (AC15); with `onPick` it is a button that goes there. */
export const Issues = ({ issues, onPick }: { issues: readonly ContentIssue[]; onPick?: (issue: ContentIssue) => void }) =>
  issues.length === 0 ? null : (
    <ul className="adm-issues" role="alert">
      {issues.map((i, k) => {
        const where = issuePlace(i.path);
        const text = where ? `${where}: ${i.message}` : i.message;
        return <li key={k}>{onPick ? <button type="button" className="adm-issue" onClick={() => onPick(i)}>{text}</button> : text}</li>;
      })}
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
