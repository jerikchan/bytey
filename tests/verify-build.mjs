import assert from "node:assert/strict";
import fs from "node:fs";
import { build } from "esbuild";
const {
  outputFiles: [compiled],
} = await build({
  entryPoints: ["shared/contracts.ts"],
  bundle: true,
  write: false,
  format: "esm",
});
const { cardSchema } = await import(
  "data:text/javascript;base64," +
    Buffer.from(compiled.contents).toString("base64")
);
const read = (file) => fs.readFileSync(file, "utf8");
const bank = JSON.parse(read("app/bank.json"));
assert(bank.length > 0);
assert.equal(
  new Set(bank.map((q) => q.id)).size,
  bank.length,
  "Duplicate question IDs",
);
for (const q of bank) {
  const checked = cardSchema.safeParse(q);
  assert(
    checked.success,
    q.id + " cannot be edited in admin: " + checked.error?.message,
  );
  for (const key of ["id", "en", "answer", "say"])
    assert(q[key]?.trim(), q.id + " missing " + key);
  if (q.options) {
    assert(
      q.options.length >= 2 && q.options.every((o) => o.trim()),
      "Invalid choices for " + q.id,
    );
    assert.equal(
      new Set(q.options).size,
      q.options.length,
      "Duplicate options for " + q.id,
    );
  }
}
const html = read("out/index.html");
assert(html.includes("manifest.webmanifest") && html.includes("Bytey"));
const manifest = JSON.parse(read("out/manifest.webmanifest"));
assert.equal(manifest.short_name, "Bytey");
assert(
  html.includes("小字节") && html.includes("A little smarter, byte by byte."),
);
const sw = read("out/sw.js");
const paths = JSON.parse(sw.match(/^const urls=(\[.+\]);$/m)[1]);
for (const file of [
  "/",
  "/manifest.webmanifest",
  "/panda.webp",
  ...JSON.parse(read("out/manifest.webmanifest")).icons.map((i) => i.src),
])
  assert(paths.includes(file), "Missing from PWA: " + file);
for (const url of paths)
  assert(
    fs.statSync(url === "/" ? "out/index.html" : "out" + url).size > 0,
    "Missing asset " + url,
  );
console.log(
  "Verified " + bank.length + " questions and " + paths.length + " PWA assets.",
);
const admin = read("out/admin/index.html");
assert(admin.includes("题库管理"));
const assets = [...admin.matchAll(/(?:src|href)="(\/admin\/assets\/[^"]+)"/g)];
assert(assets.length >= 2);
for (const [, path] of assets) assert(fs.statSync("out" + path).size > 0);
assert(paths.every((p) => !/^\/(api|admin)(\/|$)/.test(p)));
