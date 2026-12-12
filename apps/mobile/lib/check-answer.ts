import { isTextAnswerCorrect } from "@ielts/shared";

/** Grade a typed answer with the shared grading function (proves Metro can bundle @ielts/shared). */
export function checkTypedAnswer(input: string, accepted: string[]): boolean {
  return isTextAnswerCorrect(input, accepted);
}
