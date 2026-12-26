import type { Env } from "../../../../packages/auth";
import type { Identity } from "../../../../packages/contracts/contracts";
export async function claimOwner(db: Env["DB"], user: Identity, code: string) {
  // The code is consumed only on a match, in the same D1 batch as promotion.
  const [r] = await db.batch([
    db
      .prepare(
        "UPDATE members SET role='admin' WHERE id=? AND EXISTS(SELECT 1 FROM owner_setup WHERE code=?)",
      )
      .bind(user.id, code),
    db
      .prepare(
        "UPDATE owner_setup SET code=NULL WHERE code=? AND EXISTS(SELECT 1 FROM members WHERE id=?)",
      )
      .bind(code, user.id),
  ]);
  return !!r.meta.changes;
}
