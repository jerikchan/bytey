import type { D1Database } from "@cloudflare/workers-types";
import type { TokenInput } from "../../../../packages/contracts/token-contract";
const hex = (a: Uint8Array) =>
  Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
export const digest = async (s: string) =>
  hex(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    ),
  );
export async function issueToken(
  db: D1Database,
  owner: string,
  { label, scopes, hours }: TokenInput,
) {
  const token = "byt_" + hex(crypto.getRandomValues(new Uint8Array(32)));
  const id = crypto.randomUUID(),
    expires = Date.now() + hours * 3600000;
  await db
    .prepare(
      "INSERT INTO bank_tokens(id,owner,label,digest,scopes,expires) VALUES(?,?,?,?,?,?)",
    )
    .bind(
      id,
      owner,
      label,
      await digest(token),
      JSON.stringify(scopes),
      expires,
    )
    .run();
  return { id, token, expires, scopes };
}
export async function listTokens(db: D1Database, owner: string) {
  return (
    await db
      .prepare(
        "SELECT id,label,scopes,expires,revoked FROM bank_tokens WHERE owner=?",
      )
      .bind(owner)
      .all<{
        id: string;
        label: string;
        scopes: string;
        expires: number;
        revoked: number | null;
      }>()
  ).results;
}
export async function revokeToken(db: D1Database, owner: string, id: string) {
  const r = await db
    .prepare(
      "UPDATE bank_tokens SET revoked=? WHERE id=? AND owner=? AND revoked IS NULL",
    )
    .bind(Date.now(), id, owner)
    .run();
  return { revoked: !!r.meta.changes };
}
