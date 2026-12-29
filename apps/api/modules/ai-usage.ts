import type { D1Database } from "@cloudflare/workers-types";
import type { Identity } from "../../../packages/contracts/contracts";

export const budget = 8000;
export const day = () => new Date().toISOString().slice(0, 10);
export const cap = (u: Identity) => (u.role === "admin" ? 30 : 5);
// Reserve before inference, atomically, even when devices race. Deleting history cannot reset usage.
export async function reserve(
  db: D1Database,
  user: Identity,
  take: string,
  phase: string,
  units: number,
) {
  const d = day();
  const r = await db
    .prepare(
      `INSERT OR IGNORE INTO speaking_usage(member,take,phase,started,day,units,status)
 SELECT ?,?,?,?,?,?,'pending'
 WHERE (SELECT count(*) FROM speaking_usage WHERE day=? AND member=? AND phase=?) < ?
 AND coalesce((SELECT sum(units) FROM speaking_usage WHERE day=?),0)+?<=?`,
    )
    .bind(
      user.id,
      take,
      phase,
      Date.now(),
      d,
      units,
      d,
      user.id,
      phase,
      phase === "quiz-chat" && user.role !== "admin" ? 15 : cap(user),
      d,
      units,
      budget,
    )
    .run();
  return !!r.meta.changes;
}
export const finish = (
  db: D1Database,
  member: string,
  take: string,
  phase: string,
  status = "done",
) =>
  db
    .prepare(
      "UPDATE speaking_usage SET status=? WHERE member=? AND take=? AND phase=?",
    )
    .bind(status, member, take, phase);
