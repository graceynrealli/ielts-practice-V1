"use client";

import type { Exercise, ItemResponse } from "@ielts/shared";
import { useState, type KeyboardEvent } from "react";
import { InlineText } from "../inline-text";
import { splitWords } from "@ielts/shared";

interface Props {
  exercise: Exercise;
  itemIndex: number;
  /** true after "Kiểm tra": the answer can no longer change. */
  locked: boolean;
  /** Current answer, or null while it is not ready to check. */
  onChange: (response: ItemResponse | null) => void;
  /** Enter in a typed answer: the same as "Kiểm tra". Open questions keep Enter as a new line. */
  onSubmit?: () => void;
}

type ChoiceExercise = Extract<Exercise, { type: "choice" }>;
type FillExercise = Extract<Exercise, { type: "fill" }>;
type FixExercise = Extract<Exercise, { type: "fix" }>;
type TranslateExercise = Extract<Exercise, { type: "translate" }>;
type OpenExercise = Extract<Exercise, { type: "open" }>;
type OrderExercise = Extract<Exercise, { type: "order" }>;
type TapExercise = Extract<Exercise, { type: "tap" }>;
interface SubProps<E> { exercise: E; itemIndex: number; locked: boolean; onChange: Props["onChange"]; onSubmit?: Props["onSubmit"] }

/** Enter alone submits. Shift+Enter and the Enter that ends a Vietnamese keyboard composition do not. */
const submitOnEnter = (onSubmit: Props["onSubmit"]) => (e: KeyboardEvent): void => {
  if (!onSubmit || e.key !== "Enter" || e.shiftKey || e.repeat || e.nativeEvent.isComposing) return;
  e.preventDefault();
  onSubmit();
};

const ChoiceInput = ({ exercise, itemIndex, locked, onChange }: SubProps<ChoiceExercise>) => {
  const item = exercise.items[itemIndex];
  const [picked, setPicked] = useState<number | null>(null);
  if (!item) return null;
  return (
    <div>
      <div className="options" role="radiogroup" aria-label="Chọn một đáp án">
        {item.options.map((option, index) => (
          <label key={index} className={`option${picked === index ? " option-picked" : ""}`}>
            <input
              type="radio"
              name={`choice-${itemIndex}`}
              checked={picked === index}
              disabled={locked}
              onChange={() => { setPicked(index); onChange({ type: "choice", index }); }}
            />
            <span>{option}</span>
          </label>
        ))}
      </div>
    </div>
  );
};

const FillInput = ({ exercise, itemIndex, locked, onChange, onSubmit }: SubProps<FillExercise>) => {
  const item = exercise.items[itemIndex];
  const [text, setText] = useState("");
  if (!item) return null;
  return (
    <div>
      <label className="field">
        <span>Gõ đáp án của bạn</span>
        <input
          type="text"
          onKeyDown={submitOnEnter(onSubmit)}
          value={text}
          disabled={locked}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          onChange={(e) => {
            setText(e.target.value);
            onChange(e.target.value.trim() === "" ? null : { type: "fill", text: e.target.value });
          }}
        />
      </label>
    </div>
  );
};

const OrderInput = ({ exercise, itemIndex, locked, onChange }: SubProps<OrderExercise>) => {
  const item = exercise.items[itemIndex];
  /** Indices into `item.words`, in the order tapped (words can repeat, so track positions). */
  const [chosen, setChosen] = useState<readonly number[]>([]);
  if (!item) return null;
  const update = (next: readonly number[]) => {
    setChosen(next);
    onChange(next.length === 0 ? null : { type: "order", words: next.map((i) => item.words[i] ?? "") });
  };
  return (
    <div>
      <div className="answer-line" role="group" aria-label="Câu của bạn" aria-live="polite">
        {chosen.length === 0 && <span className="muted">Chạm các từ bên dưới để ghép câu</span>}
        {chosen.map((wordIndex, position) => (
          <button
            key={position}
            type="button"
            disabled={locked}
            className="chip chip-chosen"
            aria-label={`Bỏ từ ${item.words[wordIndex] ?? ""}`}
            onClick={() => update(chosen.filter((_, p) => p !== position))}
          >
            {item.words[wordIndex]}
          </button>
        ))}
      </div>
      <div className="chips">
        {item.words.map((word, index) => (
          <button
            key={index}
            type="button"
            disabled={locked || chosen.includes(index)}
            className="chip"
            onClick={() => update([...chosen, index])}
          >
            {word}
          </button>
        ))}
      </div>
      {!locked && chosen.length > 0 && (
        <button type="button" className="btn btn-secondary" onClick={() => update([])}>Xóa hết</button>
      )}
    </div>
  );
};

const TapInput = ({ exercise, itemIndex, locked, onChange }: SubProps<TapExercise>) => {
  const item = exercise.items[itemIndex];
  const [picked, setPicked] = useState<number | null>(null);
  if (!item) return null;
  return (
    <div>
      <div className="chips" role="group" aria-label="Chạm vào một từ">
        {splitWords(item.sentence).map((word, index) => (
          <button
            key={index}
            type="button"
            aria-pressed={picked === index}
            disabled={locked}
            className={`chip${picked === index ? " chip-chosen" : ""}`}
            onClick={() => { setPicked(index); onChange({ type: "tap", wordIndex: index }); }}
          >
            {word}
          </button>
        ))}
      </div>
    </div>
  );
};

const Hint = ({ text }: { text: string }) => {
  const [shown, setShown] = useState(false);
  if (text === "") return null;
  return shown
    ? <p className="hint">Gợi ý: <InlineText text={text} /></p>
    : <button type="button" className="btn btn-secondary btn-small" onClick={() => setShown(true)}>Gợi ý</button>;
};

const FixInput = ({ exercise, itemIndex, locked, onChange, onSubmit }: SubProps<FixExercise>) => {
  const item = exercise.items[itemIndex];
  const [picked, setPicked] = useState<number | null>(null);
  const [text, setText] = useState("");
  if (!item) return null;
  const remove = item.remove === true;
  const emit = (wordIndex: number | null, typed: string) => {
    if (wordIndex === null || (!remove && typed.trim() === "")) onChange(null);
    else onChange({ type: "fix", wordIndex, text: remove ? "" : typed });
  };
  return (
    <div>
      <p className="muted">Chạm vào từ sai{remove ? "." : ", rồi gõ từ đúng."}</p>
      <div className="chips" role="group" aria-label="Chạm vào từ sai">
        {splitWords(item.sentence).map((word, index) => (
          <button
            key={index}
            type="button"
            aria-pressed={picked === index}
            disabled={locked}
            className={`chip${picked === index ? " chip-chosen" : ""}`}
            onClick={() => { setPicked(index); emit(index, text); }}
          >
            {word}
          </button>
        ))}
      </div>
      {!remove && (
        <label className="field">
          <span>Gõ từ đúng</span>
          <input
            type="text"
            onKeyDown={submitOnEnter(onSubmit)}
            value={text}
            disabled={locked}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            onChange={(e) => { setText(e.target.value); emit(picked, e.target.value); }}
          />
        </label>
      )}
      {!locked && <Hint text={item.hint ?? ""} />}
    </div>
  );
};

const TextAreaInput = ({ label, locked, onText, onSubmit }: { label: string; locked: boolean; onText: (value: string) => void; onSubmit?: Props["onSubmit"] }) => {
  const [text, setText] = useState("");
  return (
    <label className="field">
      <span>{label}</span>
      <textarea
        rows={3}
        onKeyDown={submitOnEnter(onSubmit)}
        value={text}
        disabled={locked}
        autoComplete="off"
        spellCheck={false}
        onChange={(e) => { setText(e.target.value); onText(e.target.value); }}
      />
    </label>
  );
};

const TranslateInput = ({ exercise, itemIndex, locked, onChange, onSubmit }: SubProps<TranslateExercise>) => {
  const item = exercise.items[itemIndex];
  if (!item) return null;
  return (
    <div>
      <TextAreaInput
        label="Gõ câu tiếng Anh"
        onSubmit={onSubmit}
        locked={locked}
        onText={(v) => onChange(v.trim() === "" ? null : { type: "translate", text: v })}
      />
      {!locked && <Hint text={item.hint ?? ""} />}
    </div>
  );
};

const OpenInput = ({ exercise, itemIndex, locked, onChange }: SubProps<OpenExercise>) => {
  const item = exercise.items[itemIndex];
  if (!item) return null;
  return (
    <div>
      <TextAreaInput
        label="Gõ câu trả lời của bạn"
        locked={locked}
        onText={(v) => onChange(v.trim() === "" ? null : { type: "open", text: v })}
      />
    </div>
  );
};

/** The question text shown in the speech bubble. Tap and fix show their sentence as tappable words instead. */
export const bubblePrompt = (exercise: Exercise, itemIndex: number): string => {
  switch (exercise.type) {
    case "tap":
    case "fix":
      return "";
    case "choice":
    case "fill":
    case "order":
    case "translate":
    case "open":
      return exercise.items[itemIndex]?.prompt ?? "";
  }
};

export const ItemInput = ({ exercise, itemIndex, locked, onChange, onSubmit }: Props) => {
  const common = { itemIndex, locked, onChange, onSubmit };
  switch (exercise.type) {
    case "choice": return <ChoiceInput exercise={exercise} {...common} />;
    case "fill": return <FillInput exercise={exercise} {...common} />;
    case "order": return <OrderInput exercise={exercise} {...common} />;
    case "tap": return <TapInput exercise={exercise} {...common} />;
    case "fix": return <FixInput exercise={exercise} {...common} />;
    case "translate": return <TranslateInput exercise={exercise} {...common} />;
    case "open": return <OpenInput exercise={exercise} {...common} />;
  }
};
