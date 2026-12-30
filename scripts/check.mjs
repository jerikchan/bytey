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

// Version-pinned Hypor assets: build integrity and PWA compatibility checks.
const { createHash } = await import("node:crypto");
const brand = "out/brand/bytey/v1/";
const lock = JSON.parse(fs.readFileSync(brand + "source.json", "utf8"));
assert.equal(lock.slug, "bytey");
assert.equal(lock.version, "v1");
assert.equal(lock.primary, "pearl");
for (const file of lock.files) {
  assert.match(file.path, /^(svg|web)\/[a-z0-9-]+\.(svg|png|ico)$/);
  const bytes = fs.readFileSync(brand + file.path);
  assert.equal(bytes.length, file.size);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), file.sha256);
  assert(
    fs
      .readFileSync("out/sw.js", "utf8")
      .includes("/brand/bytey/v1/" + file.path),
  );
}
const manifest = JSON.parse(
  fs.readFileSync("out/manifest.webmanifest", "utf8"),
);
assert.equal(manifest.id, "/");
assert.equal(manifest.start_url, "/");
assert.equal(manifest.scope, "/");
for (const icon of manifest.icons) {
  assert(icon.src.startsWith("/brand/bytey/v1/web/"));
  const bytes = fs.readFileSync("out" + icon.src);
  const size = Number(icon.sizes.split("x")[0]);
  assert.equal(bytes.readUInt32BE(16), size);
  assert.equal(bytes.readUInt32BE(20), size);
  assert.equal(bytes[25], 2, "installation icons must be opaque RGB");
}
for (const page of ["out/index.html", "out/admin/index.html"]) {
  const html = fs.readFileSync(page, "utf8");
  for (const f of ["favicon.svg", "favicon.ico"])
    assert(html.includes("/brand/bytey/v1/web/" + f));
}
assert(
  fs
    .readFileSync("out/index.html", "utf8")
    .includes("/brand/bytey/v1/web/apple-touch-icon.png"),
);
for (const [legacy, canonical] of Object.entries({
  "apple.png": "apple-touch-icon.png",
  "icon-192.png": "icon-192.png",
  "icon-512.png": "icon-512.png",
  "mask.png": "icon-512.png",
})) {
  assert(
    fs
      .readFileSync("out/" + legacy)
      .equals(fs.readFileSync(brand + "web/" + canonical)),
  );
}
