import fs from "node:fs";
import { createHash } from "node:crypto";
fs.rmSync("out", { recursive: true, force: true });
fs.cpSync("apps/web/dist", "out", { recursive: true });
const urls = [
  "/",
  ...fs
    .readdirSync("out", { recursive: true })
    .filter(
      (f) =>
        /\.(js|css|woff2?|png|webp|webmanifest|svg|ico)$/.test(f) &&
        !["apple.png", "icon-192.png", "icon-512.png", "mask.png"].includes(f),
    )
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
const version = JSON.parse(fs.readFileSync("package.json", "utf8")).version;
const buildId = hash.update(worker).update(version).digest("hex").slice(0, 16);
const buildInfo = { version, buildId };
const html = fs.readFileSync("out/index.html", "utf8");
if (!html.includes("</head>")) throw Error("Missing HTML head");
fs.writeFileSync(
  "out/index.html",
  html.replace(
    "</head>",
    '<meta name="bytey-version" content="' +
      version +
      '">\n' +
      '<meta name="bytey-build" content="' +
      buildId +
      '">\n</head>',
  ),
);
fs.writeFileSync("out/version.json", JSON.stringify(buildInfo) + "\n");
fs.writeFileSync(
  "out/sw.js",
  "const buildInfo=" +
    JSON.stringify(buildInfo) +
    ",nameKey=" +
    JSON.stringify("bytey-v-" + buildId) +
    ",urls=" +
    JSON.stringify(urls) +
    ",precache=" +
    JSON.stringify(precache) +
    ";\n" +
    worker,
);
fs.cpSync("apps/admin/dist", "out/admin", { recursive: true });
