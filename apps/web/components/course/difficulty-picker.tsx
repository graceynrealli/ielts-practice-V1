"use client";

import { DIFFICULTIES, DIFFICULTY_LABEL, type Difficulty } from "@ielts/shared";
import { useState } from "react";
import { StarIcon } from "../icons";

export const DifficultyPicker = ({ passed, onStart }: { passed: readonly Difficulty[]; onStart: (difficulty: Difficulty) => void }) => {
  const [chosen, setChosen] = useState<Difficulty>("easy");
  return (
    <section className="card course-picker">
      <h1>Chọn độ khó</h1>
      <div className="course-seg" role="group" aria-label="Độ khó">
        {DIFFICULTIES.map((d) => (
          <button key={d} type="button" aria-pressed={d === chosen} onClick={() => setChosen(d)}>
            {DIFFICULTY_LABEL[d]}
            {passed.includes(d) ? <span className="course-passed" role="img" aria-label="đã đạt"><StarIcon /></span> : null}
          </button>
        ))}
      </div>
      <button type="button" className="btn btn-block" onClick={() => onStart(chosen)}>Bắt đầu bài tập</button>
    </section>
  );
};
