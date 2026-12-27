import type { SpeakingCategory } from "./speaking-question";
import type { Course } from "./bank";
import type { Entry } from "./contracts";
// Public study read models. Publishing and AI exports still use Library.
export type StudyManifest = Course & {
  revision: number;
  epochs: Record<string, number>;
};
export type StudyQuestionSummary = Pick<
  Entry["q"],
  | "id"
  | "title"
  | "en"
  | "zh"
  | "p"
  | "questionType"
  | "taskType"
  | "answerMode"
  | "topics"
  | "difficulty"
> & {
  single: boolean;
  speakingCategory?: SpeakingCategory;
  speakingSeconds?: number;
};
export type StudyIndex = { revision: number; items: StudyQuestionSummary[] };
export const studyQuestionBatchSize = 40;
