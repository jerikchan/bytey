import { oc } from "@orpc/contract";
import { z } from "zod";
import { speakingCategorySchema } from "./speaking-question";
import { courseSchema } from "./bank";
import { entrySchema, idSchema, cardSchema } from "./schemas";
import { studyQuestionBatchSize, studySnapshotSchema } from "./study-read";
const revision = z.int().positive();
const release = z.object({ release: revision });
const ids = z
  .array(idSchema)
  .min(1)
  .max(studyQuestionBatchSize)
  .refine((v) => new Set(v).size === v.length);
export const publicContract = {
  study: {
    catalog: oc.route({ method: "GET" }).output(z.object({ revision })),
    // Without a release, return the current immutable snapshot in one cold-start request.
    snapshot: oc
      .route({ method: "GET" })
      .input(z.object({ release: revision.optional() }))
      .output(studySnapshotSchema),
    manifest: oc
      .route({ method: "GET" })
      .output(
        courseSchema.extend({ revision, epochs: z.record(idSchema, revision) }),
      ),
    index: oc
      .route({ method: "GET" })
      .input(release)
      .output(
        z.object({
          revision,
          items: z.array(
            cardSchema
              .pick({
                id: true,
                title: true,
                en: true,
                zh: true,
                p: true,
                questionType: true,
                taskType: true,
                answerMode: true,
                topics: true,
                difficulty: true,
                karat: true,
              })
              .extend({
                single: z.boolean(),
                speakingCategory: speakingCategorySchema.optional(),
                speakingSeconds: z.int().min(15).max(120).optional(),
                speakingRepeat: z.string().optional(),
              }),
          ),
        }),
      ),
    questions: oc
      .route({ method: "GET" })
      .input(release.extend({ ids }))
      .output(z.object({ revision, items: z.array(entrySchema) })),
  },
};
