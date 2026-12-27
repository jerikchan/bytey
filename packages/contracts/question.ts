import { z } from "zod";
import type { SpeakingQuestion } from "./speaking-question";
export const questionTypeSchema = z.enum([
  "choice",
  "code-reading",
  "technical-qa",
  "speaking",
  "coding",
  "debug",
  "system-design",
]);
export const codeLanguageSchema = z.enum([
  "html",
  "css",
  "javascript",
  "typescript",
  "jsx",
  "tsx",
  "json",
  "text",
]);
export const difficultySchema = z.enum(["easy", "medium", "hard"]);
export const verificationSchema = z.enum(["html", "javascript"]);
export const feedbackSchema = z.strictObject({
  summary: z.string().trim().min(1).max(1000).optional(),
  steps: z.array(z.string().trim().min(1).max(1000)).max(12).optional(),
  distractors: z
    .array(
      z.strictObject({
        option: z.string().trim().min(1).max(500),
        reason: z.string().trim().min(1).max(1000),
      }),
    )
    .max(4)
    .optional(),
});
export type QuestionType = z.infer<typeof questionTypeSchema>;
export type CodeLanguage = z.infer<typeof codeLanguageSchema>;
export const questionTypeLabels: Record<QuestionType, string> = {
  choice: "选择题",
  "code-reading": "代码阅读",
  "technical-qa": "技术问答",
  speaking: "英语口语",
  coding: "编程题",
  debug: "Debug 排错",
  "system-design": "场景设计",
};
// v3.2: what is assessed and how the learner responds are orthogonal.
export const taskTypeSchema = z.enum([
  "knowledge",
  "code-reading",
  "coding",
  "debug",
  "system-design",
]);
export const answerModeSchema = z.enum([
  "single",
  "multiple",
  "text",
  "code",
  "voice",
]);
export type TaskType = z.infer<typeof taskTypeSchema>;
export type AnswerMode = z.infer<typeof answerModeSchema>;
export const taskTypeLabels: Record<TaskType, string> = {
  knowledge: "知识理解",
  "code-reading": "代码阅读",
  coding: "编程实现",
  debug: "Debug 排错",
  "system-design": "系统设计",
};
export const answerModeLabels: Record<AnswerMode, string> = {
  single: "单选",
  multiple: "多选",
  text: "文本回答",
  code: "代码作答",
  voice: "英语口述",
};
export function taskFromLegacy(type: QuestionType): TaskType {
  return type === "choice" || type === "technical-qa" || type === "speaking"
    ? "knowledge"
    : type;
}
export function modeFromLegacy(
  type: QuestionType,
  options: boolean,
): AnswerMode {
  return type === "speaking"
    ? "voice"
    : options
      ? "single"
      : type === "coding" || type === "debug"
        ? "code"
        : "text";
}
export function taskType(q: CardShape): TaskType {
  return q.taskType ?? taskFromLegacy(questionType(q));
}
export function answerMode(q: CardShape): AnswerMode {
  return q.answerMode ?? modeFromLegacy(questionType(q), !!q.options?.length);
}
export function correctIndexes(q: CardShape): number[] {
  return answerMode(q) === "multiple"
    ? (q.correctIndices ?? [])
    : q.options?.length
      ? [0]
      : [];
}
export function sameSelection(a: number[], b: number[]): boolean {
  return (
    a.length === b.length &&
    new Set(a).size === a.length &&
    a.every((i) => b.includes(i))
  );
}
type CardShape = {
  id: string;
  code?: string;
  options?: string[];
  questionType?: QuestionType;
  taskType?: TaskType;
  answerMode?: AnswerMode;
  correctIndices?: number[];
  codeLanguage?: CodeLanguage;
  verification?: z.infer<typeof verificationSchema>;
  feedback?: z.infer<typeof feedbackSchema>;
  speaking?: SpeakingQuestion;
};
export function questionType(q: CardShape): QuestionType {
  return (
    q.questionType ??
    (q.options?.length
      ? q.code
        ? "code-reading"
        : "choice"
      : /^E\d|^Q13(?:-|$)/.test(q.id)
        ? "speaking"
        : q.code
          ? "code-reading"
          : "technical-qa")
  );
}
export function language(code: string): CodeLanguage {
  if (/^\s*(?:<!doctype|<[a-z][\w-]*(?:\s|>))/i.test(code)) return "html";
  if (/^\s*[.#][\w-]+\s*\{/.test(code)) return "css";
  if (/^\s*[{[]\s*"/.test(code)) return "json";
  if (
    /\b(?:const|let|var|function|console\.|Promise|async|setTimeout|class)\b/.test(
      code,
    )
  )
    return "javascript";
  return "text";
}
// Cross-field validation is separate from the Zod object so that partial patch
// schemas remain composable. Validate the merged final card before publishing.
export function questionIssues(q: CardShape) {
  const issues: string[] = [];
  if (Boolean(q.taskType) !== Boolean(q.answerMode))
    issues.push("taskType and answerMode must be set together");
  if (q.answerMode) {
    const objective = q.answerMode === "single" || q.answerMode === "multiple";
    if (objective !== Boolean(q.options?.length))
      issues.push(
        "objective modes require options; other modes forbid options",
      );
    if (q.answerMode === "multiple") {
      const indices = q.correctIndices ?? [];
      if (
        indices.length < 2 ||
        indices.length >= (q.options?.length ?? 0) ||
        new Set(indices).size !== indices.length ||
        indices.some(
          (i) => !Number.isInteger(i) || i < 0 || i >= (q.options?.length ?? 0),
        )
      )
        issues.push(
          "multiple requires at least two correct and one incorrect option, unique valid indices",
        );
    } else if (q.correctIndices)
      issues.push("correctIndices only for multiple");
  } else if (q.correctIndices)
    issues.push("correctIndices requires multiple mode");
  if (q.speaking) {
    if (q.answerMode !== "voice")
      issues.push("speaking rubric requires explicit voice mode");
    if (
      new Set(q.speaking.keyPoints.map((x) => x.toLowerCase())).size !==
      q.speaking.keyPoints.length
    )
      issues.push("duplicate speaking criteria");
    if (
      new Set(q.speaking.vocabulary.map((x) => x.toLowerCase())).size !==
      q.speaking.vocabulary.length
    )
      issues.push("duplicate speaking vocabulary");
    if (
      q.speaking.vocabularyDetails &&
      (q.speaking.vocabularyDetails.length !== q.speaking.vocabulary.length ||
        q.speaking.vocabularyDetails.some(
          (d, i) => d.term !== q.speaking!.vocabulary[i],
        ))
    )
      issues.push("vocabularyDetails must match vocabulary terms in order");
    if (q.speaking.repeat.split(/\s+/).length > 32)
      issues.push("shadowing sentence must be at most 32 words");
  }
  if (!q.answerMode && q.questionType === "choice" && !q.options?.length)
    issues.push("choice requires options");
  if (
    !q.answerMode &&
    q.questionType &&
    !["choice", "code-reading"].includes(q.questionType) &&
    q.options?.length
  )
    issues.push("options require choice or code-reading");
  if (
    q.verification &&
    (taskType(q) !== "code-reading" ||
      !q.code ||
      (q.verification === "html"
        ? q.codeLanguage !== "html"
        : q.codeLanguage !== "javascript"))
  )
    issues.push(
      "verification requires matching code-reading language and snippet",
    );
  if (
    q.feedback?.distractors?.some(
      (x) =>
        !q.options?.some(
          (o, i) => o === x.option && !correctIndexes(q).includes(i),
        ),
    )
  )
    issues.push("distractor must match an incorrect option");
  if (
    q.feedback?.distractors &&
    new Set(q.feedback.distractors.map((x) => x.option)).size !==
      q.feedback.distractors.length
  )
    issues.push("duplicate distractor");
  return issues;
}
