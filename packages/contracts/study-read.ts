import { z } from "zod";
import { courseSchema } from "./bank";
import { entrySchema } from "./schemas";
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
  | "karat"
> & {
  single: boolean;
  speakingCategory?: SpeakingCategory;
  speakingSeconds?: number;
  speakingRepeat?: string;
};
export type StudyIndex = { revision: number; items: StudyQuestionSummary[] };
export const studyQuestionBatchSize = 40;

// One immutable release, including archived rows for history/epoch compatibility.
export const studySnapshotSchema = courseSchema
  .extend({
    revision: z.int().positive(),
    items: z.array(entrySchema.extend({ epoch: z.int().positive() })).min(1),
  })
  .superRefine((s, ctx) => {
    const ids = new Set(s.items.map((e) => e.q.id));
    const courseIds = [
      ...s.units.flatMap((u) => u.lessons.flatMap((l) => l.ids)),
      ...s.priority,
      ...s.phrases,
      ...(s.archived ?? []),
    ];
    if (
      ids.size !== s.items.length ||
      courseIds.some((id) => !ids.has(id)) ||
      s.items.some(
        (e) =>
          e.version < 1 ||
          e.version > s.revision ||
          e.epoch > e.version ||
          e.voiceVersions?.some((v) => v >= e.version),
      )
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Incomplete or inconsistent study release",
      });
    }
  });
export type StudySnapshot = z.infer<typeof studySnapshotSchema>;
export type StudyModel = {
  manifest: StudyManifest;
  entries: Record<string, Entry>;
  index: StudyIndex;
};
export function studyModel(snapshot: StudySnapshot): StudyModel {
  const { items, ...course } = snapshot;
  const archived = new Set(course.archived ?? []);
  return {
    manifest: {
      ...course,
      epochs: Object.fromEntries(items.map((e) => [e.q.id, e.epoch])),
    },
    entries: Object.fromEntries(items.map((e) => [e.q.id, e])),
    index: {
      revision: course.revision,
      items: items
        .filter((e) => !archived.has(e.q.id))
        .map(({ q }) => ({
          id: q.id,
          title: q.title,
          en: q.en,
          zh: q.zh,
          p: q.p,
          ...(q.karat ? { karat: q.karat } : {}),
          single: !!q.options?.length && q.answerMode !== "multiple",
          ...(q.questionType ? { questionType: q.questionType } : {}),
          ...(q.taskType ? { taskType: q.taskType } : {}),
          ...(q.answerMode ? { answerMode: q.answerMode } : {}),
          ...(q.difficulty ? { difficulty: q.difficulty } : {}),
          ...(q.topics ? { topics: q.topics } : {}),
          ...(q.speaking
            ? {
                speakingCategory: q.speaking.category,
                speakingSeconds: q.speaking.seconds,
                speakingRepeat: q.speaking.repeat,
              }
            : q.questionType === "speaking" || /^E\d|^Q13(?:-|$)/.test(q.id)
              ? { speakingRepeat: q.say }
              : {}),
        })),
    },
  };
}
