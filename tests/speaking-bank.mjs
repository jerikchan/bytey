import assert from "node:assert/strict";
import { build } from "esbuild";
import { local } from "./local.ts";
import { library } from "../apps/api/modules/study/repository.ts";
import { vocabularyDraft } from "../packages/database/vocabulary-draft.ts";
import { plan, statements } from "../packages/contracts/bank.ts";
import { uxDraft } from "../packages/database/ux-draft.ts";
import { unslopDraft } from "../packages/database/unslop-draft.ts";
import {
  speakingQuestions,
  speakingDraft,
} from "../packages/database/speaking-draft.ts";
import {
  repeatReference,
  speakingWeights,
  pointScore,
} from "../packages/contracts/speaking-question.ts";
import { align } from "../packages/contracts/speaking.ts";
import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { chromium } from "playwright";
import chrome from "@sparticuz/chromium";

const mock = (
  await build({
    stdin: {
      contents: `import worker from "./apps/api/index";
const AI={async run(model,x){
  if(model.includes("whisper"))return {text:"Should I predict the computed styles or the rendered layout?"};
  const data=JSON.parse(x.messages[1].content);
  const r={technical:99,clarity:80,grammar:70,structure:60,strength:"说明了一个具体要点",missing:["补充验证"],corrections:[],better:"Could you confirm the expected output?",follow:"Which element should we focus on?",vocabulary:["computed styles"]};
  if(data.rubric){
    if(!x.messages[0].content.includes("pointStatuses")||!data.rubric.alternatives.length||!data.rubric.vocabulary.length||!data.rubric.targetSeconds)throw Error("missing rubric");
    r.pointStatuses=data.transcript.includes("force invalid response")?["met","partial"]:data.rubric.keyPoints.map((_,i)=>i===0?"met":i===1?"partial":"missing");
  }
  return {choices:[{message:{content:JSON.stringify(r)}}]};
}};
export default {fetch:(r,env,ctx)=>worker.fetch(r,{...env,AI},ctx)};`,
      resolveDir: process.cwd(),
    },
    bundle: true,
    external: ["node:*"],
    platform: "neutral",
    mainFields: ["module", "main"],
    conditions: ["workerd", "worker", "browser"],
    write: false,
    format: "esm",
    target: "es2022",
  })
).outputFiles[0].text;
const app = await local(mock);
let browser;
try {
  const { db, base } = app;
  const publish = (p) =>
    db.batch(
      statements(p, "speaking-test").map((s) =>
        db.prepare(s.sql).bind(...s.params),
      ),
    );
  await publish(plan(await library(db, 1), uxDraft(await library(db, 1))));
  await publish(plan(await library(db, 2), unslopDraft(await library(db, 2))));
  const prior = await library(db, 3);
  const draft = plan(prior, speakingDraft(prior));
  assert.equal(draft.diff.length, 51);
  assert.equal(draft.diff.filter((x) => x.from === 0).length, 34);
  assert.equal(draft.diff.filter((x) => x.from > 0 && x.reset).length, 17);
  await publish(draft);
  const current = await library(db, 4);
  assert.equal(current.items.length, 232);
  assert.equal(
    current.units.flatMap((u) => u.lessons.flatMap((l) => l.ids)).length,
    227,
  );
  assert.deepEqual(current.archived, prior.archived);
  assert.deepEqual(await library(db, 3), prior);
  const voice = current.items.filter((e) => e.q.answerMode === "voice");
  assert.equal(voice.length, 51);
  assert(
    voice.every(
      (e) =>
        e.q.speaking &&
        e.q.say !== e.q.speaking.repeat &&
        e.q.speaking.repeat.split(/\s+/).length <= 32,
    ),
  );
  assert.deepEqual(
    Object.fromEntries(
      ["communication", "technical", "scenario", "experience"].map((c) => [
        c,
        voice.filter((e) => e.q.speaking.category === c).length,
      ]),
    ),
    { communication: 12, technical: 21, scenario: 10, experience: 8 },
  );
  assert.equal(new Set(voice.map((e) => e.q.en)).size, 51);
  const card = voice.find((e) => e.q.id === "E01"),
    q = card.q;
  assert.equal(align(repeatReference(q), q.speaking.repeat).score, 100);
  const setPlan = (set) =>
    plan(current, {
      base: 4,
      reason: "rubric validation",
      changes: [{ id: q.id, version: 4, impact: "minor", set }],
    });
  assert.throws(() => setPlan({ speaking: { ...q.speaking, seconds: 121 } }));
  assert.throws(() =>
    setPlan({
      speaking: {
        ...q.speaking,
        keyPoints: [q.speaking.keyPoints[0], q.speaking.keyPoints[0]],
      },
    }),
  );
  assert.throws(() => setPlan({ answerMode: "text" }));
  assert.throws(() =>
    setPlan({ speaking: { ...q.speaking, repeat: "word ".repeat(33) } }),
  );
  assert.equal(
    setPlan({
      speaking: {
        ...q.speaking,
        keyPoints: [...q.speaking.keyPoints, "说明如何验证"],
      },
    }).diff[0].reset,
    true,
  );
  assert.equal(
    setPlan({
      speaking: {
        ...q.speaking,
        repeat: "Could you confirm the expected output?",
      },
    }).diff[0].reset,
    false,
  );
  const pub = createORPCClient(
    new RPCLink({ url: base + "/api/public-rpc", method: "GET" }),
  );
  const idx = await pub.study.index({ release: 4 });
  assert.equal(idx.items.length, 227);
  assert.equal(idx.items.filter((x) => x.speakingCategory).length, 51);
  assert.equal(idx.items.find((x) => x.id === q.id).speakingSeconds, 25);
  assert(
    idx.items.every(
      (x) =>
        !Object.hasOwn(x, "speaking") &&
        !Object.hasOwn(x, "answer") &&
        !Object.hasOwn(x, "say"),
    ),
  );
  const legacy = await pub.study.index({ release: 3 });
  assert.equal(legacy.items.length, 193);
  assert(!legacy.items.some((x) => x.speakingCategory));
  console.log(
    "51 dedicated prompts, immutable prior versions, archive retention, strict schema, index isolation OK",
  );

  const signup = await fetch(base + "/api/auth/sign-up/email", {
    method: "POST",
    headers: { "content-type": "application/json", origin: base },
    body: JSON.stringify({
      name: "Speaking QA",
      email: crypto.randomUUID() + "@example.com",
      password: crypto.randomUUID(),
    }),
  });
  assert.equal(signup.status, 200);
  const cookie = signup.headers.get("set-cookie").split(";")[0],
    member = (await signup.json()).user.id;
  const rpc = createORPCClient(
    new RPCLink({
      url: base + "/api/rpc",
      headers: () => ({ "x-bytey": "3", cookie }),
    }),
  );
  const wav = Buffer.alloc(44 + 16000 * 2 * 10);
  wav.write("RIFF");
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(16000, 24);
  wav.writeUInt32LE(32000, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(wav.length - 44, 40);
  for (let i = 44; i < wav.length; i += 2)
    wav.writeInt16LE(Math.sin(i * 0.1) * 4600, i);
  const transcribe = async (qid, version, mode) =>
    rpc.speaking.transcribe({
      member,
      qid,
      version,
      mode,
      take: crypto.randomUUID(),
      pauses: 1,
      audio: new File([wav], "voice.wav", { type: "audio/wav" }),
    });
  const legacyAttempt = await transcribe("E01", 3, "interview");
  const oldReport = await rpc.speaking.evaluate({
    member,
    take: legacyAttempt.take,
    transcript: legacyAttempt.original,
  });
  assert.equal(oldReport.report.scores.technical, 99);
  assert(!oldReport.report.rubric);
  const attempt = await transcribe("E01", 4, "interview");
  const report = (
    await rpc.speaking.evaluate({
      member,
      take: attempt.take,
      transcript: attempt.original,
    })
  ).report;
  assert.equal(report.rubric.category, "communication");
  assert.deepEqual(
    report.rubric.points.map((p) => p.status),
    ["met", "partial", "missing"],
  );
  assert.equal(report.scores.technical, 50);
  assert.equal(report.scores.technical, pointScore(report.rubric.points));
  const weights = speakingWeights.communication;
  assert.equal(
    report.overall,
    Math.round(
      Object.entries(report.scores).reduce(
        (x, [k, v]) => x + v * weights[k],
        0,
      ) / 100,
    ),
  );
  const technical = await transcribe("X212", 4, "interview");
  const techReport = (
    await rpc.speaking.evaluate({
      member,
      take: technical.take,
      transcript: technical.original,
    })
  ).report;
  assert.equal(techReport.rubric.category, "technical");
  assert.equal(
    techReport.overall,
    Math.round(
      Object.entries(techReport.scores).reduce(
        (sum, [k, v]) => sum + v * speakingWeights.technical[k],
        0,
      ) / 100,
    ),
  );
  const invalid = await transcribe("E01", 4, "interview");
  await assert.rejects(
    rpc.speaking.evaluate({
      member,
      take: invalid.take,
      transcript: "force invalid response",
    }),
  );
  const restored = await rpc.speaking.evaluate({
    member,
    take: invalid.take,
    transcript: invalid.original,
  });
  assert(restored.report.rubric);
  const repeat = await transcribe("E01", 4, "repeat");
  await assert.rejects(
    rpc.speaking.evaluate({
      member,
      take: repeat.take,
      transcript: repeat.original,
    }),
  );
  assert.equal(repeat.report, null);
  assert.equal(
    (
      await rpc.speaking.history({
        member,
        qid: "E01",
        version: 3,
        mode: "interview",
      })
    ).items[0].report.scores.technical,
    99,
  );
  assert.equal(
    (
      await rpc.speaking.history({
        member,
        qid: "E01",
        version: 4,
        mode: "interview",
      })
    ).items.length,
    2,
  );
  console.log(
    "mock inference: point coverage overrides model's raw score, category weights, invalid response/retry, old attempts, repeat isolation OK",
  );

  const enrichedPlan = plan(current, vocabularyDraft(current));
  assert.equal(enrichedPlan.diff.length, 51);
  assert.equal(enrichedPlan.diff.filter((x) => x.reset).length, 0);
  await publish(enrichedPlan);
  const enriched = await library(db, 5);
  assert.equal(enriched.items.length, 232);
  const allDetails = enriched.items.flatMap(
    (e) => e.q.speaking?.vocabularyDetails ?? [],
  );
  assert.equal(new Set(allDetails.map((d) => d.term)).size, 186);
  for (const e of enriched.items) {
    const old = current.items.find((x) => x.q.id === e.q.id);
    assert.equal(e.epoch, old.epoch);
    if (!e.q.speaking) {
      assert.deepEqual(e, old);
      continue;
    }
    const { vocabularyDetails, ...rest } = e.q.speaking;
    assert.deepEqual(rest, old.q.speaking);
    assert.deepEqual(
      vocabularyDetails.map((d) => d.term),
      rest.vocabulary,
    );
    assert(
      vocabularyDetails.every(
        (d) =>
          /^\/[^/]+\/$/.test(d.ipa) &&
          /[\u4e00-\u9fff]/.test(d.meaning) &&
          /[\u4e00-\u9fff]/.test(d.exampleZh) &&
          d.example.length > 10,
      ),
    );
  }
  assert.deepEqual(await library(db, 4), current);
  assert.throws(() =>
    plan(current, {
      ...vocabularyDraft(current),
      changes: [
        {
          ...vocabularyDraft(current).changes[0],
          set: {
            speaking: {
              ...q.speaking,
              vocabularyDetails: enriched.items
                .find((e) => e.q.id === "E01")
                .q.speaking.vocabularyDetails.toReversed(),
            },
          },
        },
      ],
    }),
  );
  const newHistory = await rpc.speaking.history({
    member,
    qid: "E01",
    version: 5,
    mode: "interview",
  });
  assert.equal(newHistory.items.length, 2);
  assert(newHistory.items.every((x) => x.version === 4));
  const detail = await pub.study.questions({ release: 5, ids: ["E01"] });
  assert.deepEqual(detail.items[0].voiceVersions, [4]);
  const index = await pub.study.index({ release: 5 });
  assert(index.items.every((e) => !("speaking" in e)));
  console.log(
    "v3.3.1 editorial revision, validation, 186 terms, epoch and old voice history compatibility OK",
  );

  browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || (await chrome.executablePath()),
    args: ["--no-sandbox"],
  });
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await page.addInitScript(() => {
    window.__spoken = [];
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        cancel() {},
        speak(u) {
          window.__spoken.push(u.text);
        },
      },
    });
  });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await page.goto(base);
  await page.getByRole("button", { name: "层叠与继承" }).waitFor();
  await click("英语口语");
  await page.getByText("共 51 题", { exact: true }).waitFor();
  assert.equal(await page.locator(".speaking-item").count(), 51);
  await page.getByLabel("口语分类").selectOption("technical");
  await page.getByText("共 21 题", { exact: true }).waitFor();
  await page.getByLabel("搜索口语题").fill("X212");
  await page.getByText("共 1 题", { exact: true }).waitFor();
  await page.locator(".speaking-item button").first().click();
  await page.getByText("建议回答 45 秒").waitFor();
  await page.locator(".mic-pad").waitFor();
  assert.equal(
    await page
      .getByText("A synchronous script logs A", { exact: false })
      .count(),
    1,
  );
  assert.equal(await page.getByText("核心词汇", { exact: true }).count(), 0);
  await click("退出练习");
  await click("跟读");
  await page.locator(".speaking-item button").first().click();
  const ref = (await library(db, 4)).items.find((e) => e.q.id === "X212").q
    .speaking.repeat;
  assert.equal(await page.locator(".listen-card p").textContent(), ref);
  await click("退出练习");
  await click("面试回答");
  await page.locator(".speaking-item button").first().click();
  await click("查看参考答案");
  await page.getByText("核心词汇", { exact: true }).waitFor();
  const vocab = page.locator(".vocab-entry").first();
  await vocab.waitFor();
  assert.match(await vocab.locator(".vocab-ipa").textContent(), /^\/.+\/$/);
  assert.match(
    await vocab.locator(".vocab-meaning").textContent(),
    /[\u4e00-\u9fff]/,
  );
  assert.match(
    await vocab.locator(".vocab-translation").textContent(),
    /[\u4e00-\u9fff]/,
  );
  await vocab.getByRole("button", { name: /朗读词汇/ }).click();
  await vocab.getByRole("button", { name: /朗读例句/ }).click();
  assert.equal((await page.evaluate(() => window.__spoken)).length, 2);
  assert.equal(
    await page.getByText("自主整理的练习", { exact: true }).count(),
    0,
  );
  assert.equal(await page.getByText("模拟练习", { exact: true }).count(), 0);
  const gap = await page
    .locator(".spoken")
    .evaluate(
      (el) =>
        el.nextElementSibling.getBoundingClientRect().top -
        el.getBoundingClientRect().bottom,
    );
  assert(gap >= 14, "English answer spacing: " + gap);
  assert((await page.locator(".reference-sources a").count()) > 0);
  await page.screenshot({ path: "/tmp/bytey33-voice.png", fullPage: true });
  await click("退出练习");
  await click("全部题库");
  await page.locator('input[placeholder="搜索题号、关键词…"]').fill("N01");
  await click("更多操作 N01");
  await page.getByRole("button", { name: "口述练习 N01", exact: true }).click();
  await page.locator(".mic-pad").waitFor();
  assert.equal(await page.locator(".choice-list").count(), 0);
  await click("退出练习");
  await click("英语口语");
  await page.getByText("共 51 题", { exact: true }).waitFor();
  await page.getByLabel("口语分类").selectOption("experience");
  await page.getByText("共 8 题", { exact: true }).waitFor();
  await page.screenshot({ path: "/tmp/bytey33-catalog.png", fullPage: true });
  assert.equal(errors.length, 0, errors.join("\n"));
  console.log(
    "mobile dedicated catalog, category search, answer-hidden flow, short shadowing, regular-bank voice entry OK",
  );
} finally {
  await browser?.close();
  await app.mf.dispose();
}
