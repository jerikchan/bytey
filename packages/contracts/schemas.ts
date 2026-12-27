import { z } from "zod";
import {
  questionTypeSchema,
  taskTypeSchema,
  answerModeSchema,
  codeLanguageSchema,
  difficultySchema,
  verificationSchema,
  feedbackSchema,
} from "./question";
import { speakingQuestionSchema } from "./speaking-question";
import { karatSchema } from "./karat";
export const idSchema = z.string().regex(/^[A-Z][A-Z0-9-]{1,23}$/);
const day = z.string().regex(/^20\d\d-([1-9]|1[012])-([1-9]|[12]\d|3[01])$/);
const count = z.int().min(0).max(1000000);
const unit = z.int().min(0).max(999);
const goal = z.int().refine((n) => [30, 50, 100, 150].includes(n));
const base = { key: z.uuid(), at: z.int().positive(), day };
export const changeSchema = z.discriminatedUnion("kind", [
  z.object({
    ...base,
    kind: z.literal("answer"),
    id: idSchema,
    version: z.int().positive(),
    choice: z.int().min(-1).max(3),
    ok: z.boolean(),
    oral: z.boolean(),
    method: z.enum(["choice", "multiple", "self", "voice"]).optional(),
    choices: z.array(z.int().min(0).max(3)).min(1).max(4).optional(),
    ms: z.int().min(0).max(86400000),
  }),
  z.object({
    ...base,
    kind: z.literal("voice-practice"),
    id: idSchema,
    version: z.int().positive(),
    mode: z.enum(["repeat", "interview"]),
    ms: z.int().min(0).max(86400000),
  }),
  z.object({ ...base, kind: z.literal("save"), id: idSchema, on: z.boolean() }),
  z.object({ ...base, kind: z.literal("unit"), value: unit }),
  z.object({ ...base, kind: z.literal("goal"), value: goal }),
  z.object({ ...base, kind: z.literal("bonus"), value: unit }),
]);
const text = z.string().max(4000),
  required = z.string().trim().min(1).max(4000);
export const cardSchema = z.object({
  id: idSchema,
  title: required.max(160),
  en: required,
  zh: required,
  code: text,
  answer: required,
  say: required,
  trap: text,
  extra: text,
  follow: text,
  refs: z.array(z.url({ protocol: /^https$/ })).max(10),
  solutions: z.array(z.string().max(16000)).max(6),
  p: z.enum(["P0", "P1", "P2", "P3"]),
  kind: z.enum(["A", "B", "C", "D"]),
  questionType: questionTypeSchema.optional(),
  taskType: taskTypeSchema.optional(),
  answerMode: answerModeSchema.optional(),
  correctIndices: z.array(z.int().min(0).max(3)).min(2).max(3).optional(),
  codeLanguage: codeLanguageSchema.optional(),
  difficulty: difficultySchema.optional(),
  topics: z.array(required.max(80)).max(8).optional(),
  verification: verificationSchema.optional(),
  feedback: feedbackSchema.optional(),
  speaking: speakingQuestionSchema.optional(),
  karat: karatSchema.optional(),
  related: z
    .array(
      z.strictObject({
        id: idSchema,
        relation: z.enum(["variant", "related", "next"]),
        note: z.string().max(300).optional(),
      }),
    )
    .max(12)
    .optional(),
  followUps: z
    .array(z.strictObject({ question: required, answer: text.optional() }))
    .max(6)
    .optional(),
  extension: text.optional(),
  options: z
    .array(required.max(500))
    .min(2)
    .max(4)
    .refine((a) => new Set(a).size === a.length)
    .optional(),
});
export const identitySchema = z.object({
  id: z.uuid(),
  name: z.string(),
  role: z.enum(["learner", "admin"]),
});
export type Identity = z.infer<typeof identitySchema>;
export const entrySchema = z.object({
  version: z.int().nonnegative(),
  epoch: z.int().positive().optional(),
  slot: z.int().nonnegative(),
  voiceVersions: z.array(z.int().positive()).optional(),
  q: cardSchema,
});
export type Entry = z.infer<typeof entrySchema>;
export const studySchema = z.object({
  done: z.array(idSchema),
  wrong: z.array(idSchema),
  saved: z.array(idSchema),
  claimed: z.array(unit),
  unit,
  days: z.record(
    day,
    z.object({ xp: z.number(), n: z.number(), voice: z.number() }),
  ),
  goal,
  review: z
    .record(
      idSchema,
      z.object({
        epoch: z.int().positive().optional(),
        at: z.number(),
        due: z.number(),
        streak: z.number(),
        tries: z.number(),
        hits: z.number(),
      }),
    )
    .optional(),
  voicePractice: z
    .record(
      idSchema,
      z.object({ repeat: count, interview: count, at: z.number() }),
    )
    .optional(),
  clocks: z.record(z.string(), z.number()).optional(),
});
