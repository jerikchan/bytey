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
      compatibilityFlags: ["nodejs_compat", "enable_request_signal"],
      compatibilityDate: "2026-06-19",
      d1Databases: ["DB"],
      bindings: {
        BETTER_AUTH_SECRET: crypto.randomUUID() + crypto.randomUUID(),
        BETTER_AUTH_URL: base,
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
      const sql = readFileSync(dir + "/" + f, "utf8").replace(
        /^CREATE TRIGGER [^]*?^END;/gm,
        (t) => t.replace(/\n/g, " "),
      );
      for (const stmt of sql
        // Migrations can contain multiline INSERT ... SELECT as well as tables.
        .replace(/^--.*$/gm, "")
        .split(/(?<=;)[ \t]*\r?\n/)
        .map((s) => s.trim())
        .filter((s) => s && !s.startsWith("--")))
        await db.prepare(stmt).run();
    }
    await db.batch(seed().map((r) => db.prepare(r.sql).bind(...r.params)));
    return { db, base, mf };
  } catch (e) {
    await mf.dispose();
    throw e;
  }
}
