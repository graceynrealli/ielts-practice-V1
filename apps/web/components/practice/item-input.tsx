"use client";

import type { Exercise, ItemResponse } from "@ielts/shared";
import { useState } from "react";
import { InlineText } from "../inline-text";
import { splitWords } from "./practice-state";

interface Props {
  exercise: Exercise;
  itemIndex: number;
  /** true after "Kiểm tra": the answer can no longer change. */
  locked: boolean;
  /** Current answer, or null while it is not ready to check. */
  onChange: (response: ItemResponse | null) => void;
}

type ChoiceExercise = Extract<Exercise, { type: "choice" }>;
type FillExercise = Extract<Exercise, { type: "fill" }>;
type OrderExercise = Extract<Exercise, { type: "order" }>;
type TapExercise = Extract<Exercise, { type: "tap" }>;
interface SubProps<E> { exercise: E; itemIndex: number; locked: boolean; onChange: Props["onChange"] }

const ChoiceInput = ({ exercise, itemIndex, locked, onChange }: SubProps<ChoiceExercise>) => {
  const item = exercise.items[itemIndex];
  const [picked, setPicked] = useState<number | null>(null);
  if (!item) return null;
  return (
    <div>
      <p className="q-prompt"><InlineText text={item.prompt} /></p>
      <div className="options" role="radiogroup" aria-label="Chọn một đáp án">
        {item.options.map((option, index) => (
          <button
            key={index}
            type="button"
            role="radio"
            aria-checked={picked === index}
            disabled={locked}
            className={`option${picked === index ? " option-picked" : ""}`}
            onClick={() => { setPicked(index); onChange({ type: "choice", index }); }}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
};

const FillInput = ({ exercise, itemIndex, locked, onChange }: SubProps<FillExercise>) => {
  const item = exercise.items[itemIndex];
  const [text, setText] = useState("");
  if (!item) return null;
  return (
    <div>
      <p className="q-prompt"><InlineText text={item.prompt} /></p>
      <label className="field">
        <span>Gõ đáp án của bạn</span>
        <input
          type="text"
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
      <p className="q-prompt"><InlineText text={item.prompt} /></p>
      <div className="answer-line" aria-live="polite" aria-label="Câu của bạn">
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
      <p className="muted">{exercise.instruction}</p>
      <div className="chips" role="radiogroup" aria-label="Chạm vào một từ">
        {splitWords(item.sentence).map((word, index) => (
          <button
            key={index}
            type="button"
            role="radio"
            aria-checked={picked === index}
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

export const ItemInput = ({ exercise, itemIndex, locked, onChange }: Props) => {
  const common = { itemIndex, locked, onChange };
  switch (exercise.type) {
    case "choice": return <ChoiceInput exercise={exercise} {...common} />;
    case "fill": return <FillInput exercise={exercise} {...common} />;
    case "order": return <OrderInput exercise={exercise} {...common} />;
    case "tap": return <TapInput exercise={exercise} {...common} />;
    default: return null;
  }
};
