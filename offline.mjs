import { build } from "esbuild";
import fs from "node:fs";
const data = (f, m) =>
  "data:" + m + ";base64," + fs.readFileSync(f).toString("base64");
const css = fs
  .readdirSync("out/_next/static/css")
  .map((f) => fs.readFileSync("out/_next/static/css/" + f, "utf8"))
  .join("\n")
  .replace(
    /url\((\/_next\/static\/media\/[^)]+)\)/g,
    (_, f) => "url(" + data("out" + f, "font/" + f.split(".").pop()) + ")",
  );
const bundle = await build({
  stdin: {
    contents:
      "import {createRoot} from 'react-dom/client';import Home from './app/page'; createRoot(document.getElementById('root')).render(<Home/>);",
    loader: "tsx",
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  jsx: "automatic",
  platform: "browser",
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
});
const js = bundle.outputFiles[0].text
  .replaceAll("/panda.webp", data("public/panda.webp", "image/webp"))
  .replace(/<\/script/gi, "<\\/script");
fs.writeFileSync(
  "Bytey.html",
  '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Bytey 小字节 · 前端面试闯关</title><style>' +
    css +
    '</style><div id="root"></div><script>' +
    js +
    "</script></html>",
);
