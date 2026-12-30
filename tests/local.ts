import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { readFileSync, readdirSync } from "node:fs";
import { seed } from "../packages/database/fixture";
export async function local(
  script = readFileSync("apps/api/dist/worker.mjs", "utf8"),
  bindings: Record<string, string> = {},
) {
  const port = 4452,
    base = "http://127.0.0.1:" + port;
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      port,
      host: "127.0.0.1",
      modules: true,
      script,
      compatibilityFlags: ["nodejs_compat"],
      compatibilityDate: "2026-06-19",
      d1Databases: ["DB"],
      bindings: {
        BETTER_AUTH_SECRET: crypto.randomUUID() + crypto.randomUUID(),
        BETTER_AUTH_URL: base,
        APP_ALLOWED_ORIGINS: base,
        GITHUB_OAUTH_ALLOWED_ORIGINS: base,
        GOOGLE_OAUTH_ALLOWED_ORIGINS: base,
        ...bindings,
      },
      assets: {
        directory: "out",
        run_worker_first: ["/api/*"],
        routerConfig: { has_user_worker: true },
      },
    }),
  );
  try {
    const db = await mf.getD1Database("DB");
    const dir = "packages/database/migrations";
    for (const f of readdirSync(dir).sort()) {
      // The fixture migrations contain multiline CREATE/INSERT statements and
      // trigger bodies; do not split a single SQL statement on every newline.
      const statements: string[] = [];
      let pending = "";
      let trigger = false;
      for (const line of readFileSync(dir + "/" + f, "utf8").split("\n")) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("--")) continue;
        if (!pending) trigger = /^CREATE TRIGGER\b/i.test(trimmed);
        pending += (pending ? "\n" : "") + trimmed;
        if (
          (trigger &&
            (/^END;$/i.test(trimmed) ||
              (!pending.includes("\n") && /\bEND;$/i.test(trimmed)))) ||
          (!trigger && trimmed.endsWith(";"))
        ) {
          statements.push(pending);
          pending = "";
        }
      }
      if (pending) throw new Error("Incomplete fixture migration: " + f);
      for (const statement of statements) await db.prepare(statement).run();
    }
    await db.batch(seed().map((r) => db.prepare(r.sql).bind(...r.params)));
    return { db, base, mf };
  } catch (e) {
    await mf.dispose();
    throw e;
  }
}
