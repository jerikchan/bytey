import fs from "node:fs";
import { createHash } from "node:crypto";
fs.rmSync("out", { recursive: true, force: true });
fs.cpSync("apps/web/dist", "out", { recursive: true });
const urls = [
  "/",
  ...fs
    .readdirSync("out", { recursive: true })
    .filter((f) => /\.(js|css|woff2?|png|webp|webmanifest)$/.test(f))
    .map((f) => "/" + f),
];
// Pre-cache the small complete static asset graph in the background. Render
// startup does not await install, and API responses remain outside this cache.
const precache = urls;
const hash = createHash("sha256");
for (const url of urls)
  hash
    .update(url)
    .update(fs.readFileSync("out" + (url === "/" ? "/index.html" : url)));
const worker = fs.readFileSync("worker.js", "utf8");
const key = "bytey-v-" + hash.update(worker).digest("hex").slice(0, 16);
fs.writeFileSync(
  "out/sw.js",
  "const nameKey=" +
    JSON.stringify(key) +
    ",urls=" +
    JSON.stringify(urls) +
    ",precache=" +
    JSON.stringify(precache) +
    ";\n" +
    worker,
);
fs.cpSync("apps/admin/dist", "out/admin", { recursive: true });
