import { z } from "zod";
import {
  speakingCategorySchema,
  speakingPointSchema,
} from "./speaking-question";
import { idSchema } from "./schemas";
import { maxSeconds } from "./speaking";
export const maxAudio = maxSeconds * 32000 + 44;
export const voiceFilter = z.object({
  member: z.uuid(),
  qid: idSchema,
  version: z.coerce.number().int().positive(),
  mode: z.enum(["repeat", "interview"]),
});
export const voiceUploadMeta = voiceFilter.extend({
  take: z.uuid(),
  pauses: z.coerce.number().int().min(0).max(120),
});
export const voiceUpload = voiceUploadMeta.extend({
  audio: z.file().min(32044).max(maxAudio),
});
export const voiceReview = z.object({
  member: z.uuid(),
  take: z.uuid(),
  transcript: z.string().trim().min(2).max(3200),
});
export const voiceDelete = z.object({ member: z.uuid(), take: z.uuid() });
const score = z.number().min(0).max(100);
export const reportSchema = z.object({
  scores: z.object({
    technical: score,
    clarity: score,
    grammar: score,
    structure: score,
    fluency: score,
  }),
  overall: score,
  rubric: z
    .object({
      category: speakingCategorySchema,
      points: z.array(speakingPointSchema).min(2).max(5),
    })
    .optional(),
  strength: z.string(),
  missing: z.array(z.string()),
  better: z.string(),
  follow: z.string(),
  corrections: z.array(
    z.object({
      original: z.string(),
      improved: z.string(),
      reason: z.string(),
    }),
  ),
  vocabulary: z.array(z.string()),
});
export const attemptSchema = z.object({
  take: z.uuid(),
  qid: idSchema,
  version: z.int().positive(),
  mode: z.enum(["repeat", "interview"]),
  created: z.number(),
  ms: z.number(),
  pauses: z.number(),
  original: z.string(),
  transcript: z.string().nullable(),
  report: reportSchema.nullable(),
});
export const historySchema = z.object({
  items: z.array(attemptSchema),
  left: z.number(),
  max: z.number(),
  available: z.boolean(),
});
export type VoiceFilter = z.infer<typeof voiceFilter>;
export type VoiceUploadMeta = z.infer<typeof voiceUploadMeta>;
export type VoiceReview = z.infer<typeof voiceReview>;
export type VoiceDelete = z.infer<typeof voiceDelete>;
