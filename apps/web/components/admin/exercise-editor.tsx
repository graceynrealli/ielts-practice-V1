"use client";

import { DIFFICULTY_LABEL, type Exercise } from "@ielts/shared";
import { useId, type ReactNode } from "react";
import {
  blankItem, changeExerciseType, DIFFICULTY_OPTIONS, EXERCISE_TYPES, move, removeAt, replaceAt, without, type ExerciseType, type Item,
} from "../../lib/lesson-draft";
import { BlockTools, Card, Field, FieldErrors, FieldScope, StringList, WordPicker } from "./fields";

type ItemProps<T extends ExerciseType> = { item: Item<T>; onChange: (item: Item<T>) => void };

const ChoiceItem = ({ item, onChange }: ItemProps<"choice">) => {
  // One radio group per question card: the text of two questions can be the same.
  const group = useId();
  return (
    <>
      <Field name="prompt" label="Câu hỏi" value={item.prompt} onChange={(prompt) => onChange({ ...item, prompt })} multiline />
      <StringList name="options" label="Lựa chọn" values={item.options} min={2} onChange={(options) => onChange({ ...item, options, answer: Math.min(item.answer, options.length - 1) })} />
      <fieldset className="adm-list">
        <legend>Đáp án đúng</legend>
        {item.options.map((o, i) => (
          <label key={i} className="adm-check">
            <input type="radio" name={group} checked={item.answer === i} onChange={() => onChange({ ...item, answer: i })} />
            {o || `Lựa chọn ${i + 1}`}
          </label>
        ))}
        <FieldErrors name="answer" />
      </fieldset>
      <Field name="explanation" label="Giải thích" value={item.explanation} onChange={(explanation) => onChange({ ...item, explanation })} multiline />
    </>
  );
};

const FillItem = ({ item, onChange }: ItemProps<"fill">) => (
  <>
    <Field name="prompt" label="Câu (dùng ___ cho chỗ trống)" value={item.prompt} onChange={(prompt) => onChange({ ...item, prompt })} multiline />
    <StringList name="answers" label="Đáp án chấp nhận" values={item.answers} min={1} onChange={(answers) => onChange({ ...item, answers })} />
    <Field name="explanation" label="Giải thích" value={item.explanation} onChange={(explanation) => onChange({ ...item, explanation })} multiline />
  </>
);

const FixItem = ({ item, onChange }: ItemProps<"fix">) => {
  const alt = item.alsoWrong ?? [];
  const setAlt = (alsoWrong: typeof alt) => {
    const rest = without(item, "alsoWrong");
    onChange(alsoWrong.length === 0 ? rest : { ...rest, alsoWrong });
  };
  const toggleAlt = (index: number) => {
    if (index === item.wrongIndex) return;
    const exists = alt.some((a) => a.index === index);
    setAlt(exists ? alt.filter((a) => a.index !== index) : [...alt, { index, correction: "" }]);
  };
  return (
    <>
      <Field name="sentence" label="Câu có từ sai (tách từ bằng dấu cách)" value={item.sentence} onChange={(sentence) => onChange({ ...item, sentence })} />
      <WordPicker name="wrongIndex" label="Từ sai chính (chạm để chọn)" sentence={item.sentence} picked={[item.wrongIndex]} onPick={(wrongIndex) => onChange({ ...item, wrongIndex, alsoWrong: alt.filter((a) => a.index !== wrongIndex) })} />
      <WordPicker label="Từ sai khác cũng được chấp nhận (tùy chọn)" sentence={item.sentence} picked={alt.map((a) => a.index)} onPick={toggleAlt} />
      <label className="adm-check">
        <input type="checkbox" checked={item.remove === true} onChange={(e) => onChange({ ...item, remove: e.target.checked })} />
        Chỉ cần chạm từ sai, không gõ lại (câu bỏ từ)
      </label>
      <Field name="correction" label="Từ đúng (hoặc ghi chú như “bỏ a”)" value={item.correction} onChange={(correction) => onChange({ ...item, correction })} />
      {item.remove !== true && (
        <StringList name="accepted" label="Cách gõ khác được chấp nhận (tùy chọn)" values={item.accepted ?? []} onChange={(accepted) => {
          const rest = without(item, "accepted");
          onChange(accepted.length === 0 ? rest : { ...rest, accepted });
        }} />
      )}
      {alt.map((a, i) => (
        <Field key={a.index} name={`alsoWrong.${i}.correction`} label={`Từ đúng khi chạm “${item.sentence.trim().split(/\s+/)[a.index] ?? ""}”`} value={a.correction} onChange={(correction) => setAlt(replaceAt(alt, i, { ...a, correction }))} />
      ))}
      <Field name="hint" label="Gợi ý (tùy chọn)" value={item.hint ?? ""} onChange={(hint) => {
        const rest = without(item, "hint");
        onChange(hint === "" ? rest : { ...rest, hint });
      }} />
      <Field name="explanation" label="Giải thích" value={item.explanation} onChange={(explanation) => onChange({ ...item, explanation })} multiline />
    </>
  );
};

const OrderItem = ({ item, onChange }: ItemProps<"order">) => (
  <>
    <Field name="prompt" label="Yêu cầu / nghĩa tiếng Việt" value={item.prompt} onChange={(prompt) => onChange({ ...item, prompt })} multiline />
    <StringList name="words" label="Các từ (thứ tự tùy ý)" values={item.words} min={2} onChange={(words) => onChange({ ...item, words })} />
    <Field name="answer" label="Câu đúng chuẩn" value={item.answer} onChange={(answer) => onChange({ ...item, answer })} />
    <StringList name="alsoAccept" label="Câu đúng khác (tùy chọn)" values={item.alsoAccept ?? []} onChange={(alsoAccept) => {
      const rest = without(item, "alsoAccept");
      onChange(alsoAccept.length === 0 ? rest : { ...rest, alsoAccept });
    }} />
    <Field name="explanation" label="Giải thích" value={item.explanation} onChange={(explanation) => onChange({ ...item, explanation })} multiline />
  </>
);

const TapItem = ({ item, onChange }: ItemProps<"tap">) => (
  <>
    <Field name="sentence" label="Câu (tách từ bằng dấu cách)" value={item.sentence} onChange={(sentence) => onChange({ ...item, sentence })} />
    <WordPicker name="answerIndex" label="Từ đúng (chạm để chọn)" sentence={item.sentence} picked={[item.answerIndex]} onPick={(answerIndex) => onChange({ ...item, answerIndex })} />
    <Field name="explanation" label="Giải thích" value={item.explanation} onChange={(explanation) => onChange({ ...item, explanation })} multiline />
  </>
);

const TranslateItem = ({ item, onChange }: ItemProps<"translate">) => (
  <>
    <Field name="prompt" label="Câu tiếng Việt cần dịch" value={item.prompt} onChange={(prompt) => onChange({ ...item, prompt })} multiline />
    <StringList name="answers" label="Bản dịch được chấp nhận" values={item.answers} min={1} onChange={(answers) => onChange({ ...item, answers })} />
    <Field name="modelAnswer" label="Bản dịch mẫu (hiển thị)" value={item.modelAnswer} onChange={(modelAnswer) => onChange({ ...item, modelAnswer })} hint="Nên có trong danh sách chấp nhận ở trên." />
    <Field name="hint" label="Gợi ý (tùy chọn)" value={item.hint ?? ""} onChange={(hint) => {
      const rest = without(item, "hint");
      onChange(hint === "" ? rest : { ...rest, hint });
    }} />
  </>
);

const OpenItem = ({ item, onChange }: ItemProps<"open">) => (
  <>
    <Field name="prompt" label="Đề bài" value={item.prompt} onChange={(prompt) => onChange({ ...item, prompt })} multiline />
    <Field name="rubric" label="Tiêu chí tự đối chiếu" value={item.rubric} onChange={(rubric) => onChange({ ...item, rubric })} multiline />
    <Field name="sample" label="Bài mẫu (tùy chọn)" value={item.sample ?? ""} onChange={(sample) => {
      const rest = without(item, "sample");
      onChange(sample === "" ? rest : { ...rest, sample });
    }} multiline />
  </>
);

type ListEditorProps<T> = {
  items: readonly T[]; pathOf: (i: number) => string;
  onItems: (items: T[]) => void; blank: () => T; render: (item: T, onChange: (item: T) => void) => ReactNode;
};

const ItemList = <T,>({ items, pathOf, onItems, blank, render }: ListEditorProps<T>) => (
  <>
    {items.map((item, i) => (
      <Card key={i} title={`Câu ${i + 1} / ${items.length}`} tools={<BlockTools index={i} count={items.length} removeDisabled={items.length <= 1} onMove={(d) => onItems(move(items, i, d))} onRemove={() => onItems(removeAt(items, i))} />}>
        <FieldScope path={pathOf(i)}>
          {render(item, (next) => onItems(replaceAt(items, i, next)))}
          <FieldErrors name="" />
        </FieldScope>
      </Card>
    ))}
    <button type="button" className="btn btn-secondary btn-small" onClick={() => onItems([...items, blank()])}>+ Thêm câu</button>
  </>
);

const ExerciseItems = ({ exercise, path, onChange }: { exercise: Exercise; path: string; onChange: (e: Exercise) => void }) => {
  const pathOf = (i: number) => `${path}.items.${i}`;
  switch (exercise.type) {
    case "choice":
      return <ItemList items={exercise.items} pathOf={pathOf} blank={() => blankItem("choice") as Item<"choice">} onItems={(items) => onChange({ ...exercise, items })} render={(item, set) => <ChoiceItem item={item} onChange={set} />} />;
    case "fill":
      return <ItemList items={exercise.items} pathOf={pathOf} blank={() => blankItem("fill") as Item<"fill">} onItems={(items) => onChange({ ...exercise, items })} render={(item, set) => <FillItem item={item} onChange={set} />} />;
    case "fix":
      return <ItemList items={exercise.items} pathOf={pathOf} blank={() => blankItem("fix") as Item<"fix">} onItems={(items) => onChange({ ...exercise, items })} render={(item, set) => <FixItem item={item} onChange={set} />} />;
    case "order":
      return <ItemList items={exercise.items} pathOf={pathOf} blank={() => blankItem("order") as Item<"order">} onItems={(items) => onChange({ ...exercise, items })} render={(item, set) => <OrderItem item={item} onChange={set} />} />;
    case "tap":
      return <ItemList items={exercise.items} pathOf={pathOf} blank={() => blankItem("tap") as Item<"tap">} onItems={(items) => onChange({ ...exercise, items })} render={(item, set) => <TapItem item={item} onChange={set} />} />;
    case "translate":
      return <ItemList items={exercise.items} pathOf={pathOf} blank={() => blankItem("translate") as Item<"translate">} onItems={(items) => onChange({ ...exercise, items })} render={(item, set) => <TranslateItem item={item} onChange={set} />} />;
    case "open":
      return <ItemList items={exercise.items} pathOf={pathOf} blank={() => blankItem("open") as Item<"open">} onItems={(items) => onChange({ ...exercise, items })} render={(item, set) => <OpenItem item={item} onChange={set} />} />;
  }
};

/** One level of exercises: pick its type, then edit its items with the form of that type. */
export const ExerciseEditor = ({ exercise, index, count, prefilled = false, onConfirm, onChange, onMove, onRemove }: {
  exercise: Exercise; index: number; count: number;
  /** The difficulty was filled in by rule D1 and the author has not confirmed it yet. */
  prefilled?: boolean;
  onConfirm?: () => void;
  onChange: (e: Exercise) => void; onMove: (d: -1 | 1) => void; onRemove: () => void;
}) => {
  const path = `exercises.${index}`;
  return (
    <FieldScope path={path}>
    <section className="adm-level">
      <div className="adm-card-head">
        <h2>Cấp {index + 1}<span className="adm-tag">{DIFFICULTY_LABEL[exercise.difficulty]}</span></h2>
        <BlockTools index={index} count={count} removeDisabled={count <= 1} onMove={onMove} onRemove={onRemove} />
      </div>
      <div className="adm-diff">
        <span className="adm-label" id={`${path}-diff`}>Mức độ (bắt buộc)</span>
        <div className="adm-diff-pick" role="group" aria-labelledby={`${path}-diff`}>
          {DIFFICULTY_OPTIONS.map((o) => (
            <button key={o.value} type="button" aria-pressed={exercise.difficulty === o.value}
              className={`chip${exercise.difficulty === o.value ? " chip-chosen" : ""}`}
              onClick={() => onChange({ ...exercise, difficulty: o.value })}>
              {o.label}
            </button>
          ))}
        </div>
        {prefilled && (
          <p className="adm-flag" role="status">
            Mức này được điền sẵn theo quy tắc chia đều ({DIFFICULTY_LABEL[exercise.difficulty]}). Hãy kiểm tra, rồi chọn lại mức hoặc bấm{" "}
            <button type="button" className="btn btn-secondary btn-small" onClick={onConfirm}>Giữ mức này</button>
          </p>
        )}
        <FieldErrors name="difficulty" />
      </div>
      <div className="adm-pick">
        <span className="adm-label">Loại bài tập</span>
        <div className="chips" role="group" aria-label="Loại bài tập">
          {EXERCISE_TYPES.map((t) => (
            <button key={t.type} type="button" aria-pressed={exercise.type === t.type} className={`chip${exercise.type === t.type ? " chip-chosen" : ""}`}
              onClick={() => {
                if (t.type !== exercise.type && !window.confirm("Đổi loại sẽ xóa các câu hiện có của cấp này. Tiếp tục?")) return;
                onChange(changeExerciseType(exercise, t.type));
              }}>
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <Field name="title" label="Tiêu đề cấp" value={exercise.title} onChange={(title) => onChange({ ...exercise, title })} />
      <Field name="instruction" label="Hướng dẫn cho học viên" value={exercise.instruction} onChange={(instruction) => onChange({ ...exercise, instruction })} />
      <ExerciseItems exercise={exercise} path={path} onChange={onChange} />
      <FieldErrors name="items" />
      <FieldErrors name="" />
    </section>
    </FieldScope>
  );
};
