import type { D1Database } from "@cloudflare/workers-types";
import { compatibleVoiceVersion } from "./voice-versions";
import type { Library } from "../../../../packages/contracts/bank";
export const latest = async (db: D1Database) =>
  (await db.prepare("SELECT max(id) n FROM releases").first<number>("n")) || 0;
export async function library(
  db: D1Database,
  revision: number,
): Promise<Library> {
  const [release, rows] = await db.batch<Record<string, unknown>>([
    db.prepare("SELECT course FROM releases WHERE id=?").bind(revision),
    db
      .prepare(
        "SELECT i.slot,i.version,q.epoch,q.payload FROM release_items i JOIN questions q ON q.id=i.qid AND q.version=i.version WHERE i.release=? ORDER BY i.slot,i.qid",
      )
      .bind(revision),
  ]);
  if (!release.results.length) throw Error("Missing release");
  return {
    ...JSON.parse(String(release.results[0].course)),
    revision,
    items: rows.results.map((r: any) => ({
      slot: r.slot,
      version: r.version,
      epoch: r.epoch,
      q: JSON.parse(r.payload),
    })),
  };
}

// Only the course structure and grading epochs are required to render progress.
// Read the immutable release, not the mutable head, for every dependent request.
export async function studyManifest(db: D1Database, revision: number) {
  const [release, rows] = await db.batch<Record<string, unknown>>([
    db.prepare("SELECT course FROM releases WHERE id=?").bind(revision),
    db
      .prepare(
        "SELECT i.qid, q.epoch FROM release_items i JOIN questions q ON q.id=i.qid AND q.version=i.version WHERE i.release=? ORDER BY i.qid",
      )
      .bind(revision),
  ]);
  if (!release.results.length) return null;
  return {
    ...JSON.parse(String(release.results[0].course)),
    revision,
    epochs: Object.fromEntries(
      rows.results.map((r) => [String(r.qid), Number(r.epoch)]),
    ),
  } as import("../../../../packages/contracts/study-read").StudyManifest;
}
export async function studyIndex(db: D1Database, revision: number) {
  const rows = await db
    .prepare(
      "SELECT i.qid id, json_extract(q.payload,'$.title') title, json_extract(q.payload,'$.en') en, json_extract(q.payload,'$.zh') zh, json_extract(q.payload,'$.p') p, json_extract(q.payload,'$.karat') karat, json_extract(q.payload,'$.speaking.repeat') speakingRepeat, json_type(q.payload,'$.options')='array' single, json_extract(q.payload,'$.questionType') questionType, json_extract(q.payload,'$.taskType') taskType, json_extract(q.payload,'$.answerMode') answerMode, json_extract(q.payload,'$.difficulty') difficulty, json_extract(q.payload,'$.topics') topics, json_extract(q.payload,'$.speaking.category') speakingCategory, json_extract(q.payload,'$.speaking.seconds') speakingSeconds FROM release_items i JOIN questions q ON q.id=i.qid AND q.version=i.version WHERE i.release=? AND i.qid NOT IN (SELECT value FROM releases r,json_each(r.course,'$.archived') WHERE r.id=i.release) ORDER BY i.slot,i.qid",
    )
    .bind(revision)
    .all<
      import("../../../../packages/contracts/study-read").StudyQuestionSummary
    >();
  return {
    revision,
    items: rows.results.map(
      ({
        questionType,
        taskType,
        answerMode,
        difficulty,
        topics,
        speakingCategory,
        speakingSeconds,
        speakingRepeat,
        karat,
        ...r
      }) => ({
        ...r,
        single: Boolean(r.single) && answerMode !== "multiple",
        ...(questionType ? { questionType } : {}),
        ...(taskType ? { taskType } : {}),
        ...(answerMode ? { answerMode } : {}),
        ...(difficulty ? { difficulty } : {}),
        ...(speakingCategory ? { speakingCategory } : {}),
        ...(karat
          ? { karat: typeof karat === "string" ? JSON.parse(karat) : karat }
          : {}),
        ...(speakingRepeat ? { speakingRepeat } : {}),
        ...(speakingSeconds ? { speakingSeconds } : {}),
        ...(topics
          ? { topics: typeof topics === "string" ? JSON.parse(topics) : topics }
          : {}),
      }),
    ),
  };
}
type DetailRow = {
  slot: number;
  version: number;
  epoch: number;
  payload: string;
  voiceVersions: string;
};
const detailSelect = `SELECT i.slot,i.version,current.epoch,current.payload,
  CASE WHEN json_type(current.payload,'$.speaking.vocabularyDetails')='array'
  THEN (SELECT json_group_array(prior.version) FROM questions prior WHERE ${compatibleVoiceVersion})
  ELSE '[]' END AS voiceVersions
  FROM release_items i JOIN questions current ON current.id=i.qid AND current.version=i.version
  WHERE i.release=?`;
const detailEntry = (r: DetailRow) => ({
  slot: r.slot,
  version: r.version,
  epoch: r.epoch,
  q: JSON.parse(r.payload),
  ...(r.voiceVersions !== "[]"
    ? { voiceVersions: JSON.parse(r.voiceVersions) }
    : {}),
});
export async function studyQuestions(
  db: D1Database,
  revision: number,
  ids: string[],
) {
  const rows = await db
    .prepare(
      detailSelect +
        " AND i.qid IN (SELECT value FROM json_each(?)) ORDER BY i.qid",
    )
    .bind(revision, JSON.stringify(ids))
    .all<DetailRow>();
  return { revision, items: rows.results.map(detailEntry) } as {
    revision: number;
    items: import("../../../../packages/contracts/contracts").Entry[];
  };
}
export async function studySnapshot(db: D1Database, revision: number) {
  const [release, rows] = await db.batch<Record<string, unknown>>([
    db.prepare("SELECT course FROM releases WHERE id=?").bind(revision),
    db.prepare(detailSelect + " ORDER BY i.slot,i.qid").bind(revision),
  ]);
  if (!release.results.length) return null;
  return {
    ...JSON.parse(String(release.results[0].course)),
    revision,
    items: (rows.results as DetailRow[]).map(detailEntry),
  } as import("../../../../packages/contracts/study-read").StudySnapshot;
}
