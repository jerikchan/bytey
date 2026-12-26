import { build } from "esbuild";
const {
  outputFiles: [file],
} = await build({
  entryPoints: ["app/course.ts"],
  bundle: true,
  write: false,
  format: "esm",
});
const { units, cards } = await import(
  "data:text/javascript;base64," + Buffer.from(file.contents).toString("base64")
);
const data = units.flatMap((u, i) =>
  u.lessons.flatMap((l, j) =>
    l.ids.map((id) => ({ q: cards[id], slot: i * 5 + j })),
  ),
);
if (data.length !== 178 || new Set(data.map((x) => x.q.id)).size !== 178)
  throw Error("Invalid baseline");
if (process.argv.includes("--json")) console.log(JSON.stringify(data));
else
  for (let i = 0; i < data.length; i += 10)
    console.log(
      "INSERT OR IGNORE INTO questions(id,version,slot,payload,editor,created) SELECT json_extract(value,'$.q.id'),1,json_extract(value,'$.slot'),json_extract(value,'$.q'),'seed',0 FROM json_each('" +
        JSON.stringify(data.slice(i, i + 10)).replaceAll("'", "''") +
        "');",
    );
