import fs from "node:fs";
import assert from "node:assert/strict";
for (const file of [
  "out/index.html",
  "out/admin/index.html",
  "out/sw.js",
  "apps/api/dist/worker.mjs",
])
  assert(fs.existsSync(file), file);
for (const f of fs
  .readdirSync("out", { recursive: true })
  .filter((f) => f.endsWith(".js"))) {
  const js = fs.readFileSync("out/" + f, "utf8");
  assert(
    !js.includes("Two requests overlap. What counts should we see") &&
      !js.includes("BY2-"),
    f,
  );
}

const build = JSON.parse(fs.readFileSync("out/version.json", "utf8"));
assert.equal(
  build.version,
  JSON.parse(fs.readFileSync("package.json", "utf8")).version,
);
assert.match(build.buildId, /^[a-f0-9]{16}$/);
assert(
  fs
    .readFileSync("out/index.html", "utf8")
    .includes('name="bytey-build" content="' + build.buildId + '"'),
);
assert(fs.readFileSync("out/sw.js", "utf8").includes(build.buildId));
