import assert from "node:assert/strict";
import { build } from "esbuild";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
const bundle = async (contents) =>
  (
    await build({
      stdin: { contents, resolveDir: process.cwd() },
      bundle: true,
      write: false,
      format: "esm",
      target: "es2022",
    })
  ).outputFiles[0];
const shared = await bundle("export * from './shared/speaking'");
const { align, stats } = await import(
  "data:text/javascript;base64," +
    Buffer.from(shared.contents).toString("base64")
);
assert.equal(align("It has three states.", "it has states").score, 75);
assert.deepEqual(
  align("A B C", "A D C E").pairs.map((x) => x.kind),
  ["hit", "change", "hit", "extra"],
);
assert.equal(stats("Um, we should test", 3000).wpm, 80);
const answer = {
  technical: 80,
  grammar: 70,
  structure: 75,
  clarity: 80,
  strength: "明确了问题",
  missing: ["补充一个例子"],
  better: "Should I predict the final result?",
  follow: "How would you verify it?",
  corrections: [
    {
      original: "the styles",
      improved: "the computed styles",
      reason: "更具体",
    },
  ],
  vocabulary: ["layout"],
};
const script = (
  await bundle(`import worker from "./server/index";
const AI={async run(model,x){
 if(model.includes("whisper")) {
  if(!x.audio.startsWith("UklG")||x.language!=="en")throw Error("bad wav");
  return {text:"Should I predict the styles or the output after layout?"};
 }
 return {choices:[{message:{content:JSON.stringify(${JSON.stringify(answer)})}}]};
}};
export default {fetch:(r,env,ctx)=>worker.fetch(r,{...env,AI},ctx)}`)
).text;
const useBrowser = process.env.VOICE_BROWSER === "1";
const mf = new Miniflare(
  convertV4MiniflareOptions({
    modules: true,
    script,
    compatibilityDate: "2026-06-19",
    d1Databases: ["DB"],
    ...(useBrowser
      ? {
          assets: {
            directory: "out",
            run_worker_first: ["/api/*"],
            routerConfig: { has_user_worker: true },
          },
        }
      : {}),
  }),
);
const db = await mf.getD1Database("DB"),
  base = (await mf.ready).origin;
const p = {
  unit: 0,
  done: [],
  saved: [],
  claimed: [],
  wrong: [],
  days: {},
  goal: 50,
};
const key = () =>
  "BY2-" +
  crypto.randomUUID().replaceAll("-", "") +
  crypto.randomUUID().replaceAll("-", "").slice(0, 16);
const post = async (path, data, cookie = "") =>
  fetch(base + "/api/" + path, {
    method: "POST",
    headers: {
      "x-bytey": "2",
      "content-type": Buffer.isBuffer(data) ? "audio/wav" : "application/json",
      cookie,
    },
    body: Buffer.isBuffer(data) ? data : JSON.stringify(data),
  });
async function account() {
  const k = key();
  const r = await post("auth/login", {
    key: k,
    create: { name: "Voice test", p },
  });
  assert.equal(r.status, 200);
  return {
    cookie: r.headers.get("set-cookie").split(";")[0],
    member: (await r.json()).id,
    key: k,
  };
}
function sample(seconds) {
  const b = Buffer.alloc(44 + seconds * 32000);
  b.write("RIFF");
  b.writeUInt32LE(b.length - 8, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(16000, 24);
  b.writeUInt32LE(32000, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(b.length - 44, 40);
  for (let i = 44; i < b.length; i += 2)
    b.writeInt16LE(Math.sin(i * 0.1) * 4600, i);
  return b;
}
try {
  for (const f of ["0001_initial", "0002_oauth", "0003_speaking"]) {
    const sql = readFileSync("migrations/" + f + ".sql", "utf8")
      .split(";")
      .filter((x) => x.trim());
    await db.batch(sql.map((x) => db.prepare(x)));
  }
  const q = JSON.parse(readFileSync("app/bank.json", "utf8")).find(
    (q) => q.id === "E01",
  );
  await db
    .prepare("INSERT INTO questions VALUES(?,1,0,?,'seed',0)")
    .bind(q.id, JSON.stringify(q))
    .run();
  const a = await account(),
    b = await account();
  const query = "member=" + a.member + "&qid=E01&version=1&mode=interview";
  const upload = (id, wav = sample(3), cookie = a.cookie) =>
    post(
      "speaking/transcribe?" + query + "&take=" + id + "&pauses=1",
      wav,
      cookie,
    );
  const id = crypto.randomUUID();
  assert.equal((await upload(id, sample(2), "")).status, 401);
  assert.equal((await upload(id, sample(2), b.cookie)).status, 400);
  assert.equal((await upload(id, Buffer.alloc(32044))).status, 400);
  const dual = await Promise.all([
    upload(id, sample(120)),
    upload(id, sample(120)),
  ]);
  assert(dual.some((r) => r.ok));
  assert(dual.every((r) => r.ok || r.status === 429));
  assert.equal((await (await upload(id)).json()).ms, 120000);
  const input = {
    member: a.member,
    take: id,
    transcript: "Should I describe the styles and layout?",
  };
  assert.equal((await post("speaking/evaluate", input, b.cookie)).status, 400);
  const r = await post("speaking/evaluate", input, a.cookie);
  assert.equal(r.status, 200);
  const result = await r.json();
  assert.equal(result.report.scores.technical, 80);
  assert.notEqual(result.transcript, result.original);
  assert.deepEqual(
    await (await post("speaking/evaluate", input, a.cookie)).json(),
    result,
  );
  const history = async () =>
    (
      await fetch(base + "/api/speaking/history?" + query, {
        headers: { cookie: a.cookie },
      })
    ).json();
  assert.equal((await history()).left, 4);
  assert.equal((await post("speaking/delete", input, b.cookie)).status, 403);
  assert((await post("speaking/delete", input, a.cookie)).ok);
  assert.equal((await history()).items.length, 0);
  const rest = await Promise.all(
    Array.from({ length: 6 }, () => upload(crypto.randomUUID())),
  );
  assert.equal(rest.filter((x) => x.ok).length, 4);
  assert.equal(rest.filter((x) => x.status === 429).length, 2);
  console.log(
    "Voice API passed: alignment, max duration, identity isolation, concurrent quotas, deduplication, transcript edits and deletion",
  );
  if (useBrowser) {
    const user = await account();
    const browser = await chromium.launch({
      executablePath: process.env.CHROME_BIN,
      args: [
        "--no-sandbox",
        "--use-fake-device-for-media-stream",
        "--use-fake-ui-for-media-stream",
        ...(process.env.TEST_WAV
          ? ["--use-file-for-fake-audio-capture=" + process.env.TEST_WAV]
          : []),
      ],
    });
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    page.setDefaultTimeout(25000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("dialog", (d) => d.accept());
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).first().click();
    const record = async (name) => {
      await click(name);
      await page.getByText("录音中", { exact: true }).waitFor();
      await page.waitForTimeout(2800);
      await click("停止录音");
      await page.locator("audio").waitFor();
      await page.locator(".mic-pad:enabled").waitFor();
    };
    const enter = async () => {
      await click("英语口语");
      await page.locator(".item button").first().click();
    };
    try {
      await page.goto(base);
      await page.waitForFunction(() => !!navigator.serviceWorker.controller);
      await enter();
      await page.context().setOffline(true);
      await record("开始录音");
      await page.reload();
      await enter();
      await page.locator("audio").waitFor();
      assert.equal(await page.locator(".coach-submit").count(), 0);
      await page.context().setOffline(false);
      await click("退出练习");
      await click("学习路径");
      await page.locator(".sync-strip").click();
      await click("已有密钥");
      await page.locator("input[type=password]").fill(user.key);
      await click("登录");
      await page.locator(".sync-box").getByText("已同步").waitFor();
      await click("完成");
      await enter();
      await record("开始录音");
      await click("提交转写");
      await page.getByLabel("校对转写").fill(input.transcript);
      await click("确认并评测");
      await page.getByText("面试练习分").waitFor();
      await page.screenshot({ path: "/tmp/voice-result.png", fullPage: true });
      await record("重新录音");
      await click("提交转写");
      await click("确认并评测");
      await page.getByText(/较上次/).waitFor();
      await click("听句跟读");
      await page.screenshot({ path: "/tmp/voice-record.png" });
      await record("开始录音");
      await click("提交转写");
      await page.getByText("跟读匹配度").waitFor();
      await page.screenshot({ path: "/tmp/voice-repeat.png", fullPage: true });
      for (const width of [320, 375, 430, 1024]) {
        await page.setViewportSize({ width, height: 840 });
        assert(
          await page.evaluate(() => document.body.scrollWidth <= innerWidth),
        );
      }
      await click("删除本次云端记录");
      await page.getByText("云端记录已删除。").waitFor();
      await click("删除本机录音");
      await page.locator("audio").waitFor({ state: "detached" });
      assert.deepEqual(errors, []);
      console.log(
        "Voice browser passed: offline recording, persistence, review, correction, retry, repeat and removal",
      );
    } catch (e) {
      console.log((await page.locator("body").innerText()).slice(-390), errors);
      throw e;
    } finally {
      await browser.close();
    }
  }
} finally {
  await mf.dispose();
}
