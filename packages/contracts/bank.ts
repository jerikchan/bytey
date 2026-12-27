import { z } from "zod";
import { cardSchema, type Entry } from "./schemas";
import { questionIssues, answerMode } from "./question";
const key = cardSchema.shape.id;
const nonempty = z.string().trim().min(1);
export const courseSchema = z.strictObject({
  units: z
    .array(
      z.strictObject({
        name: nonempty,
        lessons: z
          .array(z.strictObject({ title: nonempty, ids: z.array(key).min(1) }))
          .min(1),
      }),
    )
    .min(1)
    .max(1000),
  priority: z.array(key),
  phrases: z.array(key).min(1),
  archived: z.array(key).optional(),
});
export type Course = z.infer<typeof courseSchema>;
export type Library = Course & { revision: number; items: Entry[] };
export const patchSchema = z.strictObject({
  base: z.int().nonnegative(),
  reason: nonempty.max(300),
  changes: z.array(
    z.strictObject({
      id: key,
      version: z.int().nonnegative(),
      impact: z.enum(["minor", "major"]),
      set: cardSchema.omit({ id: true }).partial().strict().extend({
        options: cardSchema.shape.options.nullable(),
        verification: cardSchema.shape.verification.nullable(),
        feedback: cardSchema.shape.feedback.nullable(),
        speaking: cardSchema.shape.speaking.nullable(),
        questionType: cardSchema.shape.questionType.nullable(),
        taskType: cardSchema.shape.taskType.nullable(),
        answerMode: cardSchema.shape.answerMode.nullable(),
        correctIndices: cardSchema.shape.correctIndices.nullable(),
        codeLanguage: cardSchema.shape.codeLanguage.nullable(),
        difficulty: cardSchema.shape.difficulty.nullable(),
        topics: cardSchema.shape.topics.nullable(),
        karat: cardSchema.shape.karat.nullable(),
        related: cardSchema.shape.related.nullable(),
        followUps: cardSchema.shape.followUps.nullable(),
        extension: cardSchema.shape.extension.nullable(),
      }),
    }),
  ),
  course: courseSchema.optional(),
});
export type Patch = z.infer<typeof patchSchema>;
export type Draft = {
  id: string;
  slot: number;
  version: number;
  epoch: number;
  q?: Entry["q"];
};
export function references(q: Entry["q"]) {
  const text = [
    q.en,
    q.zh,
    q.code,
    q.answer,
    q.say,
    q.trap,
    q.follow,
    q.extra,
    q.extension,
    ...(q.related ?? []).flatMap((r) => [r.id, r.note]),
    ...(q.followUps ?? []).flatMap((f) => [f.question, f.answer]),
    ...q.solutions,
    q.feedback?.summary,
    ...(q.feedback?.steps ?? []),
    ...(q.feedback?.distractors?.map((x) => x.reason) ?? []),
    q.speaking?.repeat,
    ...(q.speaking?.keyPoints ?? []),
    ...(q.speaking?.alternatives ?? []),
    ...(q.speaking?.vocabulary ?? []),
    ...(q.speaking?.vocabularyDetails ?? []).flatMap((d) => [
      d.ipa,
      d.meaning,
      d.example,
      d.exampleZh,
      d.speech,
    ]),
  ].join(" ");
  return [...new Set(text.match(/\b[NQETX]\d{2,}(?:-V\d+)?\b/g) || [])].filter(
    (x) => x !== q.id,
  );
}
export function plan(before: Library, raw: unknown) {
  const patch = patchSchema.parse(raw);
  if (patch.base !== before.revision) throw Error("stale release");
  const course = courseSchema.parse(
    patch.course ?? {
      units: before.units,
      phrases: before.phrases,
      priority: before.priority,
      archived: before.archived,
    },
  );
  const entries = new Map(before.items.map((e) => [e.q.id, e]));
  const slots = new Map<string, number>();
  course.units
    .flatMap((u) => u.lessons)
    .forEach((l, slot) =>
      l.ids.forEach((id) => {
        if (slots.has(id)) throw Error("Duplicate placement " + id);
        slots.set(id, slot);
      }),
    );
  // Archived questions stay in the immutable snapshot/export and can be restored
  // by changing course membership. They occupy one non-learning slot.
  const archived = new Set(course.archived ?? []);
  const archivedSlot = course.units.flatMap((u) => u.lessons).length;
  for (const id of course.archived ?? []) {
    if (slots.has(id)) throw Error("Duplicate placement " + id);
    slots.set(id, archivedSlot);
  }
  for (const id of [...course.priority, ...course.phrases]) {
    if (archived.has(id))
      throw Error("Unassigned active priority/phrase " + id);
  }
  const revision = before.revision + 1,
    changed = new Set<string>(),
    diff: any[] = [];
  for (const c of patch.changes) {
    if (changed.has(c.id)) throw Error("Duplicate change " + c.id);
    changed.add(c.id);
    const old = entries.get(c.id);
    if ((old?.version ?? 0) !== c.version) throw Error("stale version " + c.id);
    const merged = { ...old?.q, ...c.set, id: c.id };
    for (const key of [
      "options",
      "verification",
      "feedback",
      "speaking",
      "questionType",
      "taskType",
      "answerMode",
      "correctIndices",
      "codeLanguage",
      "difficulty",
      "topics",
      "karat",
      "related",
      "followUps",
      "extension",
    ] as const)
      if (merged[key] === null) delete merged[key];
    const q = cardSchema.strict().parse(merged);
    const issues = questionIssues(q);
    if (
      q.related?.some((r) => r.id === q.id) ||
      new Set(q.related?.map((r) => r.id)).size !== (q.related?.length ?? 0)
    )
      issues.push("duplicate or self-related question");
    if (issues.length)
      throw Error("Question shape " + q.id + ": " + issues.join("; "));
    if (["A", "B"].includes(q.kind) && !q.refs.length)
      throw Error("Source required " + q.id);
    const fields = Object.keys({ ...old?.q, ...q }).filter(
      (k) => JSON.stringify(old?.q[k]) !== JSON.stringify(q[k]),
    );
    if (!fields.length) throw Error("Empty change " + c.id);
    const reset =
      !old ||
      c.impact === "major" ||
      fields.includes("code") ||
      JSON.stringify(old.q.speaking?.keyPoints) !==
        JSON.stringify(q.speaking?.keyPoints) ||
      JSON.stringify(old.q.speaking?.alternatives) !==
        JSON.stringify(q.speaking?.alternatives) ||
      old.q.speaking?.category !== q.speaking?.category ||
      Boolean(old.q.options?.length) !== Boolean(q.options?.length) ||
      old.q.options?.[0] !== q.options?.[0] ||
      ((old.q.answerMode || q.answerMode) &&
        answerMode(old.q) !== answerMode(q)) ||
      JSON.stringify(old.q.correctIndices) !==
        JSON.stringify(q.correctIndices) ||
      (answerMode(q) === "multiple" &&
        JSON.stringify(old.q.options) !== JSON.stringify(q.options));
    const epoch = reset ? revision : old!.epoch!;
    entries.set(c.id, { q, version: revision, slot: slots.get(q.id)!, epoch });
    diff.push({
      id: c.id,
      from: c.version,
      to: revision,
      reset,
      fields: fields.map((k) => ({ key: k, before: old?.q[k], after: q[k] })),
    });
  }
  if (
    !changed.size &&
    JSON.stringify(course) ===
      JSON.stringify(
        courseSchema.parse({
          units: before.units,
          priority: before.priority,
          phrases: before.phrases,
          archived: before.archived,
        }),
      )
  )
    throw Error("No changes");
  for (const id of [...slots.keys(), ...course.priority, ...course.phrases])
    if (!entries.has(id)) throw Error("Missing question " + id);
  const rows: Draft[] = [],
    affected: Record<string, string[]> = {};
  for (const [id, e] of entries) {
    const slot = slots.get(id);
    if (slot === undefined) throw Error("Unassigned question " + id);
    for (const ref of references(e.q)) {
      if (!entries.has(ref))
        throw Error("Broken reference " + id + " -> " + ref);
      if (changed.has(ref)) (affected[ref] ??= []).push(id);
    }
    rows.push({
      id,
      version: e.version,
      slot,
      epoch: e.epoch!,
      ...(changed.has(id) ? { q: e.q } : {}),
    });
  }
  return {
    base: patch.base,
    reason: patch.reason,
    course,
    rows,
    diff,
    affected,
    rollback: null as number | null,
  };
}
export type Plan = ReturnType<typeof plan>;
export function statements(
  p: Plan,
  editor: string,
  batch: string = crypto.randomUUID(),
) {
  const statements: { sql: string; params: (string | number | null)[] }[] = [];
  for (let i = 0; i < p.rows.length; i += 20)
    statements.push({
      sql: "INSERT INTO drafts(batch,seq,body) VALUES(?,?,?)",
      params: [batch, i, JSON.stringify(p.rows.slice(i, i + 20))],
    });
  statements.push({
    sql: "INSERT INTO releases(id,base,batch,editor,reason,course,total,rollback) VALUES(?,?,?,?,?,?,?,?)",
    params: [
      p.base + 1,
      p.base,
      batch,
      editor,
      p.reason,
      JSON.stringify(p.course),
      p.rows.length,
      p.rollback,
    ],
  });
  return statements;
}
