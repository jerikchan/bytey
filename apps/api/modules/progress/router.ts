import type { D1Database } from "@cloudflare/workers-types";
import { ORPCError } from "@orpc/server";
import {
  apply,
  reconcile,
  type Change,
  type Study,
} from "../../../../packages/contracts/study";
import { sameSelection } from "../../../../packages/contracts/question";
import { latest } from "../study/repository";
import { os, requireUser, deny, bad } from "../../context";
export const progressRouter = {
  sync: os.sync.handler(async ({ input, context }) => {
    const { db } = context,
      user = requireUser(context);
    if (input.member !== user.id) deny();
    const events = input.events as Change[];
    // Optimistic concurrency. A second writer advancing the same revision fails
    // the unique insert and the entire D1 batch is rolled back.
    const snapshot = db
      .prepare("SELECT progress,rev FROM members WHERE id=?")
      .bind(user.id);
    const duplicates = db
      .prepare(
        "SELECT event FROM journal WHERE member=? AND event IN (SELECT value FROM json_each(?))",
      )
      .bind(user.id, JSON.stringify(events.map((e) => e.key)));
    // Keep the progress snapshot and replay check on the same D1 transaction.
    const [progress, known] = await db.batch(
      events.length ? [snapshot, duplicates] : [snapshot],
    );
    const current = progress.results[0] as
      { progress: string; rev: number } | undefined;
    if (!current) return deny();
    const revision = await latest(db);
    const course = JSON.parse(
      (await db
        .prepare("SELECT course FROM releases WHERE id=?")
        .bind(revision)
        .first<string>("course"))!,
    );
    const epochs = Object.fromEntries(
      (
        await db
          .prepare(
            "SELECT i.qid,q.epoch FROM release_items i JOIN questions q ON q.id=i.qid AND q.version=i.version WHERE i.release=?",
          )
          .bind(revision)
          .all<{ qid: string; epoch: number }>()
      ).results.map((x) => [x.qid, x.epoch]),
    );
    let p: Study = reconcile(
      JSON.parse(current.progress),
      epochs,
      course.units.length,
    );
    if (!events.length) return { p, rev: current.rev };
    const seen = new Set(
      (known.results as { event: string }[]).map((x) => x.event),
    );
    const pending = events.filter((e) => {
      if (seen.has(e.key)) return false;
      seen.add(e.key);
      return true;
    });
    if (!pending.length) return { p, rev: current.rev };
    const answers = pending.filter(
      (e) => e.kind === "answer" || e.kind === "voice-practice",
    );
    const lookup = answers.length
      ? await db
          .prepare(
            "SELECT q.id,q.version,q.epoch,json_extract(q.payload,'$.options') opts,json_extract(q.payload,'$.answerMode') answerMode,json_extract(q.payload,'$.questionType') questionType,json_extract(q.payload,'$.correctIndices') correctIndices FROM questions q JOIN json_each(?) j ON q.id=json_extract(j.value,'$.id') AND q.version=json_extract(j.value,'$.version')",
          )
          .bind(JSON.stringify(answers))
          .all<{
            id: string;
            version: number;
            epoch: number;
            opts: string | null;
            answerMode: string | null;
            correctIndices: string | null;
            questionType: string | null;
          }>()
      : null;
    const inserts: ReturnType<D1Database["prepare"]>[] = [];
    for (let e of pending) {
      e.at = Math.min(Date.now(), e.at);
      let epoch = 1;
      if (e.kind === "voice-practice") {
        const { id, version } = e;
        if (
          !lookup?.results.some((x) => x.id === id && x.version === version) ||
          !epochs[id]
        )
          return bad();
      }
      if (e.kind === "answer") {
        const { id, version } = e;
        const row = lookup?.results.find(
          (x) => x.id === id && x.version === version,
        );
        if (!row) return bad();
        epoch = row.epoch;
        const method = e.method ?? (e.oral ? "voice" : "choice");
        if (method !== "multiple" && e.choices !== undefined) return bad();
        if (method === "multiple") {
          if (
            e.oral ||
            e.choice !== -1 ||
            row.answerMode !== "multiple" ||
            !row.opts ||
            !row.correctIndices ||
            !e.choices
          )
            return bad();
          const options = JSON.parse(row.opts) as string[];
          if (
            new Set(e.choices).size !== e.choices.length ||
            e.choices.some((i) => i < 0 || i >= options.length)
          )
            return bad();
          e.ok = sameSelection(e.choices, JSON.parse(row.correctIndices));
        } else if (method === "voice") {
          if (!e.oral || e.choice !== -1) return bad();
          const primary = row.answerMode
            ? row.answerMode === "voice"
            : row.questionType
              ? row.questionType === "speaking"
              : /^E\d|^Q13(?:-|$)/.test(e.id);
          if (!primary)
            e = {
              kind: "voice-practice",
              id: e.id,
              version: e.version,
              mode: "interview",
              ms: e.ms,
              key: e.key,
              at: e.at,
              day: e.day,
            };
        } else if (method === "self") {
          if (e.oral || e.choice !== -1 || row.opts) return bad();
        } else {
          if (e.oral || row.answerMode === "multiple") return bad();
          if (
            !row.opts ||
            e.choice < 0 ||
            e.choice >= JSON.parse(row.opts).length
          )
            return bad();
          e.ok = e.choice === 0;
        }
      }
      if (e.kind === "bonus") {
        const required = course.units[e.value]?.lessons
          .slice(0, 3)
          .flatMap((l) => l.ids);
        if (!required?.length || !required.every((id) => p.done.includes(id)))
          return bad();
      }
      if (e.kind === "unit" && !course.units[e.value]) return bad();
      if (e.kind === "save" && !epochs[e.id]) return bad();
      if (e.kind !== "answer" || epoch === epochs[e.id]) p = apply(p, e, epoch);
      inserts.push(
        db
          .prepare(
            "INSERT INTO journal(member,event,stamp,kind,qid,data) VALUES(?,?,?,?,?,?)",
          )
          .bind(
            user.id,
            e.key,
            e.at,
            e.kind,
            "id" in e ? e.id : null,
            JSON.stringify(e),
          ),
      );
    }
    const rev = current.rev + 1;
    try {
      await db.batch([
        db
          .prepare("INSERT INTO revisions(member,rev) VALUES (?,?)")
          .bind(user.id, rev),
        ...inserts,
        db
          .prepare("UPDATE members SET progress=?,rev=? WHERE id=?")
          .bind(JSON.stringify(p), rev, user.id),
      ]);
    } catch (err) {
      if (String(err).includes("UNIQUE")) throw new ORPCError("CONFLICT");
      throw err;
    }
    return { p, rev };
  }),
  history: os.history.handler(async ({ input, context }) => {
    const { db } = context,
      user = requireUser(context);
    if (input.member !== user.id) deny();
    const r = await db
      .prepare(
        "SELECT data FROM journal WHERE member=? AND kind='answer' ORDER BY stamp DESC LIMIT 30",
      )
      .bind(user.id)
      .all<{ data: string }>();
    return r.results.map((x) => JSON.parse(x.data) as Change);
  }),
};
