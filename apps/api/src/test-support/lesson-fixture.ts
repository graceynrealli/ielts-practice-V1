import { exercisesForDifficulty, fixTargets, type AnswerRecord, type Difficulty, type Lesson } from "@ielts/shared";

/** A small lesson with one graded exercise per difficulty except medium, which has only `open` items. */
export const FIXTURE_ID = "x1-01-demo";
export const fixtureLesson = (): Lesson => ({
  id: FIXTURE_ID,
  slug: "demo",
  title: "Demo",
  level: "A1",
  order: 1,
  version: 1,
  tracks: ["grammar"],
  sections: [{ type: "text", body: "x" }],
  exercises: [
    { type: "fill", difficulty: "easy", title: "e", instruction: "i", items: [{ prompt: "I ___ happy.", answers: ["am"], explanation: "e" }, { prompt: "She ___ happy.", answers: ["is"], explanation: "e" }] },
    { type: "open", difficulty: "medium", title: "m", instruction: "i", items: [{ prompt: "Write a sentence.", rubric: "r", explanation: "e" }] },
    { type: "choice", difficulty: "hard", title: "h", instruction: "i", items: [{ prompt: "Pick", options: ["a", "b"], answer: 1, explanation: "e" }] },
  ],
} as unknown as Lesson);

/** Right answers for every item of one difficulty, keyed like the client does (index in the whole lesson). */
export const correctAnswers = (lesson: Lesson, difficulty: Difficulty): Record<string, AnswerRecord> => {
  const { exercises, indexMap } = exercisesForDifficulty(lesson, difficulty);
  const answers: Record<string, AnswerRecord> = {};
  exercises.forEach((exercise, position) => {
    exercise.items.forEach((item, i) => {
      const key = `${indexMap[position]}:${i}`;
      switch (exercise.type) {
        case "choice": answers[key] = { value: (item as { answer: number }).answer, correct: true }; break;
        case "tap": answers[key] = { value: (item as { answerIndex: number }).answerIndex, correct: true }; break;
        case "fill":
        case "translate": answers[key] = { value: (item as { answers: string[] }).answers[0] ?? "", correct: true }; break;
        case "order": answers[key] = { value: (item as { answer: string }).answer, correct: true }; break;
        case "fix": {
          const target = fixTargets(item as Parameters<typeof fixTargets>[0])[0];
          answers[key] = { value: { wordIndex: target?.index ?? 0, text: target?.correction ?? "" }, correct: true };
          break;
        }
        case "open": answers[key] = { value: "my answer", correct: null }; break;
      }
    });
  });
  return answers;
};
