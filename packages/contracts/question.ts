import { z } from "zod";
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
type CardShape = {
  id: string;
  code?: string;
  options?: string[];
  questionType?: QuestionType;
  codeLanguage?: CodeLanguage;
  verification?: z.infer<typeof verificationSchema>;
  feedback?: z.infer<typeof feedbackSchema>;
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
  if (q.questionType === "choice" && !q.options?.length)
    issues.push("choice requires options");
  if (
    q.questionType &&
    !["choice", "code-reading"].includes(q.questionType) &&
    q.options?.length
  )
    issues.push("options require choice or code-reading");
  if (
    q.verification &&
    (questionType(q) !== "code-reading" ||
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
      (x) => !q.options?.slice(1).includes(x.option),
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
