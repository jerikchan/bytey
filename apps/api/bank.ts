import { Hono } from "hono";
import { z } from "zod";
import type { App } from "../../packages/auth";
import {
  plan,
  statements,
  patchSchema,
  references,
  type Plan,
} from "../../packages/contracts/bank";
import { library, latest } from "./library";
const scope = z.enum(["read", "preview", "publish", "rollback"]);
const tokenInput = z.strictObject({
  label: z.string().trim().min(1).max(80),
  scopes: z.array(scope).min(1).max(4),
  hours: z.int().min(1).max(720),
});
const rollbackInput = z.strictObject({
  base: z.int().positive(),
  target: z.int().positive(),
  reason: z.string().trim().min(1).max(300),
});
const approval = z.strictObject({
  base: z.int().positive(),
  previewId: z.uuid(),
});
const hex = (a: Uint8Array) =>
  Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
const digest = async (s: string) =>
  hex(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    ),
  );
const staging = "https://bytey-staging.jerikchan.workers.dev";
type BankApp = {
  Bindings: App["Bindings"];
  Variables: App["Variables"] & { agent: string };
};
export const bank = new Hono<BankApp>();
bank.onError((e, c) => {
  if (e instanceof z.ZodError)
    return c.json({ error: "validation", issues: e.issues }, 422);
  if (e instanceof SyntaxError) return c.json({ error: "invalid_json" }, 400);
  if (/stale|UNIQUE constraint failed: releases/.test(e.message))
    return c.json({ error: "revision_conflict" }, 409);
  if (
    /^(Broken reference|Duplicate|Missing question|No changes|Unassigned|Empty change|Source required)/.test(
      e.message,
    )
  )
    return c.json({ error: e.message }, 422);
  console.error("bank", e.name);
  return c.json({ error: "bank_request_failed" }, 500);
});
bank.use("/tokens/*", async (c, next) => {
  if (c.get("user")?.role !== "admin" || c.req.header("authorization"))
    return c.json({ error: "admin_session_required" }, 403);
  await next();
});
bank.post("/tokens", async (c) => {
  const { label, scopes, hours } = tokenInput.parse(await c.req.json());
  const token = "byt_" + hex(crypto.getRandomValues(new Uint8Array(32)));
  const id = crypto.randomUUID(),
    expires = Date.now() + hours * 3600000;
  await c.env.DB.prepare(
    "INSERT INTO bank_tokens(id,owner,label,digest,scopes,expires) VALUES(?,?,?,?,?,?)",
  )
    .bind(
      id,
      c.get("user")!.id,
      label,
      await digest(token),
      JSON.stringify(scopes),
      expires,
    )
    .run();
  return c.json({ id, token, expires, scopes }, 201);
});
bank.get("/tokens", async (c) =>
  c.json(
    (
      await c.env.DB.prepare(
        "SELECT id,label,scopes,expires,revoked FROM bank_tokens WHERE owner=?",
      )
        .bind(c.get("user")!.id)
        .all()
    ).results,
  ),
);
bank.delete("/tokens/:id", async (c) => {
  const r = await c.env.DB.prepare(
    "UPDATE bank_tokens SET revoked=? WHERE id=? AND owner=? AND revoked IS NULL",
  )
    .bind(Date.now(), c.req.param("id"), c.get("user")!.id)
    .run();
  return c.json({ revoked: !!r.meta.changes });
});
bank.use("/v1/*", async (c, next) => {
  const key = c.req
    .header("Authorization")
    ?.match(/^Bearer (byt_[a-f0-9]{64})$/)?.[1];
  if (!key) return c.json({ error: "token_required" }, 401);
  const token = await c.env.DB.prepare(
    "SELECT t.id,t.scopes FROM bank_tokens t JOIN members m ON m.id=t.owner WHERE digest=? AND revoked IS NULL AND expires>? AND m.role='admin'",
  )
    .bind(await digest(key), Date.now())
    .first<{ id: string; scopes: string }>();
  if (!token) return c.json({ error: "expired_or_revoked" }, 401);
  const op = c.req.path.split("/").pop()!;
  const need = c.req.method === "GET" ? "read" : op;
  if (!JSON.parse(token.scopes).includes(need))
    return c.json({ error: "insufficient_scope", need }, 403);
  const local = /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(
    c.env.BETTER_AUTH_URL,
  );
  if (
    (op === "publish" || op === "rollback") &&
    !(local || c.env.BETTER_AUTH_URL === staging)
  )
    return c.json({ error: "manual_approval_required" }, 403);
  c.set("agent", token.id);
  await next();
});
bank.get("/v1/export", async (c) => {
  const db = c.env.DB,
    rev = await latest(db);
  const lib = await library(db, rev);
  const id = c.req.query("id");
  if (!id) return c.json(lib);
  const item = lib.items.find((i) => i.q.id === id);
  if (!item) return c.json({ error: "unknown_question" }, 404);
  return c.json({
    base: rev,
    ...item,
    referencedBy: lib.items
      .filter((i) => references(i.q).includes(id))
      .map((i) => i.q.id),
  });
});
bank.get("/v1/releases", async (c) =>
  c.json(
    (
      await c.env.DB.prepare(
        "SELECT id,base,editor,reason,created,total,rollback FROM releases ORDER BY id DESC LIMIT 100",
      ).all()
    ).results,
  ),
);
bank.post("/v1/preview", async (c) => {
  const input = await c.req.json();
  const db = c.env.DB,
    rev = await latest(db);
  const current = await library(db, rev);
  let p: Plan;
  if (input && "target" in Object(input)) {
    const { base, target, reason } = rollbackInput.parse(input);
    if (base !== rev || target >= base)
      return c.json({ error: "invalid_rollback_or_stale_base" }, 409);
    const { units, phrases, priority, items } = await library(db, target);
    const rows = items.map((e) => ({
      id: e.q.id,
      version: e.version,
      slot: e.slot,
      epoch: e.epoch!,
    }));
    const previous = new Map(current.items.map((e) => [e.q.id, e]));
    const diff = rows
      .filter((x) => previous.get(x.id)?.version !== x.version)
      .map((x) => ({
        id: x.id,
        from: previous.get(x.id)?.version,
        to: x.version,
        reset: previous.get(x.id)?.epoch !== x.epoch,
      }));
    for (const x of current.items)
      if (!rows.some((y) => y.id === x.q.id))
        diff.push({ id: x.q.id, from: x.version, to: 0, reset: true });
    p = {
      base,
      course: { units, phrases, priority },
      rows,
      diff,
      affected: {},
      rollback: target,
      reason,
    };
  } else p = plan(current, patchSchema.parse(input));
  const previewId = crypto.randomUUID(),
    expires = Date.now() + 900000;
  const operation = p.rollback ? "rollback" : "publish";
  const { diff, affected, ...payload } = p;
  const body = JSON.stringify(payload);
  if (new TextEncoder().encode(body).length > 1500000)
    return c.json({ error: "split_batch" }, 413);
  await db
    .prepare("INSERT INTO bank_previews VALUES(?,?,?,?,?,?)")
    .bind(previewId, p.base, operation, c.get("agent"), body, expires)
    .run();
  return c.json({
    previewId,
    expires,
    operation,
    base: p.base,
    target: p.rollback,
    diff,
    affected,
    course:
      (input as { course?: unknown }).course || p.rollback
        ? p.course
        : undefined,
  });
});
for (const operation of ["publish", "rollback"]) {
  bank.post("/v1/" + operation, async (c) => {
    const { base, previewId } = approval.parse(await c.req.json());
    const db = c.env.DB;
    const preview = await db
      .prepare(
        "SELECT body FROM bank_previews WHERE id=? AND operation=? AND base=? AND expires>?",
      )
      .bind(previewId, operation, base, Date.now())
      .first<{ body: string }>();
    if (!preview || (await latest(db)) !== base)
      return c.json({ error: "preview_expired_or_stale" }, 409);
    const p = JSON.parse(preview.body) as Plan;
    await db.batch([
      ...statements(p, "agent:" + c.get("agent"), previewId).map((s) =>
        db.prepare(s.sql).bind(...s.params),
      ),
      db.prepare("DELETE FROM bank_previews WHERE id=?").bind(previewId),
    ]);
    return c.json({
      revision: base + 1,
      total: p.rows.length,
      rollback: p.rollback,
    });
  });
}
