import type {
  AnswerMode,
  TaskType,
} from "../../../../../packages/contracts/question";
export type QuestionFilters = {
  type: TaskType | "";
  mode: AnswerMode | "";
  topic: string;
  difficulty: string;
};
export const defaultQuestionFilters: QuestionFilters = {
  type: "",
  mode: "",
  topic: "",
  difficulty: "",
};
