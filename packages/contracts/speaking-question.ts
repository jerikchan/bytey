import { z } from "zod";

export const speakingCategorySchema = z.enum([
  "communication",
  "technical",
  "scenario",
  "experience",
]);
export type SpeakingCategory = z.infer<typeof speakingCategorySchema>;
export const speakingCategoryLabels: Record<SpeakingCategory, string> = {
  communication: "面试沟通",
  technical: "技术表达",
  scenario: "场景与排错",
  experience: "项目经历",
};
const line = z.string().trim().min(1).max(300);
export const vocabularyDetailSchema = z.strictObject({
  term: z.string().trim().min(1).max(80),
  ipa: z
    .string()
    .trim()
    .max(180)
    .regex(/^\/[^/]+\/$/),
  meaning: line,
  example: z.string().trim().min(1).max(400),
  exampleZh: z.string().trim().min(1).max(400),
  speech: z.string().trim().min(1).max(120).optional(),
});
export type VocabularyDetail = z.infer<typeof vocabularyDetailSchema>;
export const speakingQuestionSchema = z.strictObject({
  category: speakingCategorySchema,
  seconds: z.int().min(15).max(120),
  // One short, natural chunk for shadowing, NOT the full interview answer.
  repeat: z.string().trim().min(1).max(300),
  keyPoints: z.array(line).min(2).max(5),
  alternatives: z.array(line).min(1).max(4),
  vocabulary: z.array(z.string().trim().min(1).max(80)).min(2).max(6),
  vocabularyDetails: z.array(vocabularyDetailSchema).min(2).max(6).optional(),
});
export type SpeakingQuestion = z.infer<typeof speakingQuestionSchema>;
export type SpeakingPoint = {
  criterion: string;
  status: "met" | "partial" | "missing";
};
export const speakingPointSchema = z.object({
  criterion: line,
  status: z.enum(["met", "partial", "missing"]),
});
export function repeatReference(q: {
  say: string;
  speaking?: SpeakingQuestion;
}) {
  return q.speaking?.repeat ?? q.say;
}
export const speakingWeights = {
  communication: {
    technical: 40,
    clarity: 30,
    grammar: 15,
    structure: 10,
    fluency: 5,
  },
  technical: {
    technical: 50,
    clarity: 20,
    grammar: 10,
    structure: 15,
    fluency: 5,
  },
  scenario: {
    technical: 45,
    clarity: 15,
    grammar: 10,
    structure: 25,
    fluency: 5,
  },
  experience: {
    technical: 35,
    clarity: 20,
    grammar: 10,
    structure: 30,
    fluency: 5,
  },
} as const;
export const legacyWeights = {
  technical: 35,
  clarity: 20,
  grammar: 15,
  structure: 15,
  fluency: 15,
} as const;
export function pointScore(points: SpeakingPoint[]) {
  return Math.round(
    (100 *
      points.reduce(
        (n, p) =>
          n + (p.status === "met" ? 1 : p.status === "partial" ? 0.5 : 0),
        0,
      )) /
      Math.max(1, points.length),
  );
}
