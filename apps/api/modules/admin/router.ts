import { ORPCError } from "@orpc/server";
import { plan, statements } from "../../../../packages/contracts/bank";
import { latest, library } from "../study/repository";
import { os, requireAdmin, bad } from "../../context";
import { issueToken, listTokens, revokeToken } from "../bank/tokens";
export const adminRouter = {
  overview: os.admin.overview.handler(async ({ context }) => {
    const user = requireAdmin(context),
      { db } = context;
    return (await db
      .prepare(
        "SELECT (SELECT count(*) FROM members) users,(SELECT count(*) FROM journal) events,(SELECT count(*) FROM questions) versions",
      )
      .first<{ users: number; events: number; versions: number }>())!;
  }),
  publish: os.admin.publish.handler(async ({ input, context }) => {
    const user = requireAdmin(context),
      { db } = context;
    const { q, slot, version, base, reset } = input;
    const current = await library(db, await latest(db));
    if (base !== current.revision) throw new ORPCError("CONFLICT");
    const {
      units,
      priority,
      phrases,
      archived = [],
    } = structuredClone(current);
    const lessons = units.flatMap((u) => u.lessons);
    if (slot > lessons.length || (!version && slot === lessons.length))
      return bad();
    let archive = archived.filter((id) => id !== q.id);
    if (slot === lessons.length) {
      for (const l of lessons) l.ids = l.ids.filter((id) => id !== q.id);
      archive.push(q.id);
      // Do not leave an empty lesson or hide a priority/phrase silently.
      if (priority.includes(q.id) || phrases.includes(q.id)) return bad();
    } else if (!lessons[slot].ids.includes(q.id)) {
      for (const l of lessons) l.ids = l.ids.filter((id) => id !== q.id);
      lessons[slot].ids.push(q.id);
    }
    const { id, ...set } = q;
    const existing = current.items.find((e) => e.q.id === id);
    if ((existing?.version ?? 0) !== version) throw new ORPCError("CONFLICT");
    const previous = existing?.q;
    const edited =
      !previous ||
      [...new Set([...Object.keys(previous), ...Object.keys(q)])].some(
        (key) => JSON.stringify(previous[key]) !== JSON.stringify(q[key]),
      );
    try {
      const p = plan(current, {
        base,
        reason: "Admin " + id,
        course: {
          units,
          priority,
          phrases,
          archived: archive.length ? archive : undefined,
        },
        changes: !edited
          ? []
          : [
              {
                id,
                version,
                impact: reset ? "major" : "minor",
                set: {
                  ...set,
                  options: q.options ?? null,
                  verification: q.verification ?? null,
                  questionType: q.questionType ?? null,
                  taskType: q.taskType ?? null,
                  answerMode: q.answerMode ?? null,
                  correctIndices: q.correctIndices ?? null,
                  codeLanguage: q.codeLanguage ?? null,
                  difficulty: q.difficulty ?? null,
                  topics: q.topics ?? null,
                  feedback: q.feedback ?? null,
                  speaking: q.speaking ?? null,
                },
              },
            ],
      });
      await db.batch(
        statements(p, user.id).map((s) => db.prepare(s.sql).bind(...s.params)),
      );
    } catch (e) {
      if (/UNIQUE|stale/.test(String(e))) throw new ORPCError("CONFLICT");
      return bad();
    }
    return { version: base + 1 };
  }),
  library: os.admin.library.handler(async ({ context }) => {
    requireAdmin(context);
    return library(context.db, await latest(context.db));
  }),
  tokens: {
    list: os.admin.tokens.list.handler(({ context }) =>
      listTokens(context.db, requireAdmin(context).id),
    ),
    issue: os.admin.tokens.issue.handler(({ input, context }) =>
      issueToken(context.db, requireAdmin(context).id, input),
    ),
    revoke: os.admin.tokens.revoke.handler(({ input, context }) =>
      revokeToken(context.db, requireAdmin(context).id, input.id),
    ),
  },
};
