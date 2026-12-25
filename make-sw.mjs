import fs from "node:fs";
import { createHash } from "node:crypto";
const files = [
  "/",
  "/manifest.webmanifest",
  "/panda.webp",
  "/apple.png",
  "/icon-192.png",
  "/icon-512.png",
  "/mask.png",
  ...fs
    .readdirSync("out/_next/static", { recursive: true })
    .filter((s) => /\.(js|css|woff2?)$/.test(s))
    .map((s) => "/_next/static/" + s.replaceAll("\\", "/")),
];
const hash = createHash("sha256");
for (const url of files)
  hash
    .update(url)
    .update(fs.readFileSync("out" + (url === "/" ? "/index.html" : url)));
const version = hash.digest("hex").slice(0, 16);
fs.writeFileSync(
  "out/sw.js",
  'const nameKey="bytey-v-' +
    version +
    '";\nconst urls=' +
    JSON.stringify(files) +
    ";\n" +
    fs.readFileSync("worker.js", "utf8"),
);
