import assert from "node:assert/strict";
import { local } from "./local.ts";
import { library } from "../apps/api/modules/study/repository.ts";
import { plan, statements } from "../packages/contracts/bank.ts";
import { uxDraft } from "../packages/database/ux-draft.ts";
import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { chromium } from "playwright";
import chrome from "@sparticuz/chromium";
const app = await local();
let browser;
try {
  const { db, base } = app;
  const before = await library(db, 1);
  const patch = uxDraft(before);
  assert.equal(patch.changes.length, 178);
  const change = plan(before, patch);
  assert.equal(change.diff.length, 178);
  assert.equal(change.diff.filter((x) => x.reset).length, 1);
  const publish = async (p) =>
    db.batch(
      statements(p, "ux-test").map((s) => db.prepare(s.sql).bind(...s.params)),
    );
  await publish(change);
  const current = await library(db, 2);
  assert.equal(current.items.length, 178);
  assert(current.items.every((e) => e.q.questionType && e.q.topics?.length));
  assert.equal(
    (await library(db, 1)).items.find((e) => e.q.id === "Q01-V1").q.code,
    "",
  );
  assert.equal(
    current.items.find((e) => e.q.id === "Q01-V1").q.questionType,
    "code-reading",
  );
  assert.equal(
    current.items.find((e) => e.q.id === "E01").q.questionType,
    "speaking",
  );
  assert.equal(
    current.items.find((e) => e.q.id === "N74").q.questionType,
    "coding",
  );
  assert.equal(
    current.items.find((e) => e.q.id === "N60").q.questionType,
    "debug",
  );
  const bad = (set, id = "Q01-V1") =>
    plan(current, {
      base: 2,
      reason: "invalid",
      changes: [{ id, version: 2, impact: "minor", set }],
    });
  assert.throws(() => bad({ questionType: "choice" }), /Question shape/);
  assert.throws(() => bad({ verification: "javascript" }), /Question shape/);
  assert.throws(
    () =>
      bad(
        { feedback: { distractors: [{ option: "Purple", reason: "wrong" }] } },
        "N01",
      ),
    /Question shape/,
  );
  const publicRpc = createORPCClient(
    new RPCLink({ url: base + "/api/public-rpc", method: "GET" }),
  );
  const idx = await publicRpc.study.index({ release: 2 });
  assert.equal(
    idx.items.find((x) => x.id === "Q01-V1").questionType,
    "code-reading",
  );
  assert(
    idx.items.every(
      (x) => !Object.hasOwn(x, "answer") && !Object.hasOwn(x, "options"),
    ),
  );
  const auth = await fetch(base + "/api/auth/sign-up/email", {
    method: "POST",
    headers: { "content-type": "application/json", origin: base },
    body: JSON.stringify({
      name: "UX Test",
      email: crypto.randomUUID() + "@example.com",
      password: crypto.randomUUID(),
    }),
  });
  assert.equal(auth.status, 200);
  const cookie = auth.headers.get("set-cookie").split(";")[0],
    member = (await auth.json()).user.id;
  const rpc = createORPCClient(
    new RPCLink({
      url: base + "/api/rpc",
      headers: () => ({ "x-bytey": "3", cookie }),
    }),
  );
  const e = {
    kind: "answer",
    id: "Q01-V1",
    version: 2,
    method: "self",
    oral: false,
    choice: -1,
    ok: true,
    ms: 1000,
    at: Date.now(),
    day: "2026-12-27",
    key: crypto.randomUUID(),
  };
  const progress = await rpc.sync({ member, events: [e] });
  assert.equal(progress.p.days[e.day].voice, 0);
  assert(progress.p.done.includes(e.id));
  await assert.rejects(
    rpc.sync({
      member,
      events: [{ ...e, id: "N01", key: crypto.randomUUID() }],
    }),
    { code: "BAD_REQUEST" },
  );
  assert.equal((await rpc.history({ member }))[0].method, "self");
  console.log(
    "178 classified, immutable history, schema guard, typed index, non-voice self-rating OK",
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
  // A deterministic browser-managed recognizer: no mic, remote recognition
  // provider or Bytey speech endpoint is contacted by this test.
  await page.addInitScript(() => {
    const mock = (window.__dictation = {
      starts: 0,
      aborts: 0,
      stops: 0,
      last: null,
    });
    class Recognition {
      start() {
        mock.starts++;
        mock.last = this;
        this.onstart?.();
      }
      stop() {
        mock.stops++;
        this.onend?.();
      }
      abort() {
        mock.aborts++;
        this.onend?.();
      }
    }
    Object.defineProperty(window, "SpeechRecognition", {
      value: undefined,
      configurable: true,
    });
    Object.defineProperty(window, "webkitSpeechRecognition", {
      value: Recognition,
      configurable: true,
    });
  });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = async (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  const launch = async (id) => {
    await click("全部题库");
    await page.locator('input[placeholder="搜索题号、关键词…"]').fill(id);
    await page.locator(".item button").first().click();
    await page.locator(".quiz h1").waitFor();
  };
  await page.goto(base);
  await page.getByRole("button", { name: "层叠与继承" }).waitFor();
  await page.getByRole("button", { name: "层叠与继承" }).click();
  await page.locator(".option").first().waitFor();
  await click("全屏查看代码");
  assert(await page.locator("dialog[open]").count());
  await click("关闭全屏代码");
  await page
    .locator(".option")
    .filter({ hasText: "Green / Orange / Red" })
    .click();
  await click("检查答案");
  await click("查看渲染");
  const html = page.locator('iframe[title="HTML/CSS 隔离渲染"]');
  assert.equal(await html.getAttribute("sandbox"), "");
  const frame = page.frameLocator('iframe[title="HTML/CSS 隔离渲染"]');
  assert.equal(
    await frame.locator("h2").evaluate((e) => getComputedStyle(e).color),
    "rgb(0, 128, 0)",
  );
  assert.equal(
    await frame.locator("span").evaluate((e) => getComputedStyle(e).color),
    "rgb(255, 0, 0)",
  );
  assert(await page.getByText("推导过程", { exact: true }).count());
  assert(
    await page
      .locator(".quiz-actions")
      .evaluate((e) => e.getBoundingClientRect().bottom <= innerHeight),
  );
  await page.screenshot({ path: "/tmp/bytey31-preview.png" });
  await click("退出练习");
  await launch("Q01-V1");
  assert(await page.locator("#question-draft").isVisible());
  assert.equal(await page.locator(".mic-pad").count(), 0);
  const assertNoFocusZoomTrigger = async () => {
    const editor = page.locator("#question-draft");
    await editor.focus();
    const metrics = await editor.evaluate((el) => ({
      font: parseFloat(getComputedStyle(el).fontSize),
      focused: document.activeElement === el,
      overflow: document.documentElement.scrollWidth > innerWidth,
      viewport: document.querySelector('meta[name="viewport"]').content,
    }));
    assert(metrics.font >= 16, "iOS focus zoom threshold");
    assert(metrics.focused);
    assert(!metrics.overflow);
    assert(
      !/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(?:\.0+)?(?:,|$)/i.test(
        metrics.viewport,
      ),
      "Preserve pinch zoom",
    );
  };
  await assertNoFocusZoomTrigger();
  const draftInput = page.locator("#question-draft");
  await draftInput.fill("log 0, commit 42");
  await draftInput.evaluate((el) =>
    el.setSelectionRange(el.value.length, el.value.length),
  );
  const transcriptions = [];
  page.on("request", (r) => {
    if (r.url().includes("/speaking/transcribe")) transcriptions.push(r.url());
  });
  assert.equal(await page.getByLabel("听写语言").inputValue(), "en-US");
  await click("语音输入");
  assert.equal(
    await page.evaluate(() => window.__dictation.last.lang),
    "en-US",
  );
  assert.equal(await draftInput.getAttribute("readonly"), "");
  assert(await page.getByRole("button", { name: "查看参考答案" }).isDisabled());
  await page.evaluate(() => {
    window.__dictation.last.onresult({
      resultIndex: 0,
      results: [{ isFinal: false, 0: { transcript: "then" } }],
    });
  });
  assert.equal(await draftInput.inputValue(), "log 0, commit 42");
  assert.equal(await page.locator(".dictation-preview").innerText(), "then");
  await page.evaluate(() => {
    const result = { isFinal: true, 0: { transcript: "then two" } };
    window.__dictation.last.onresult({ resultIndex: 0, results: [result] });
    window.__dictation.last.onresult({ resultIndex: 0, results: [result] }); // duplicate callback
  });
  assert.equal(await draftInput.inputValue(), "log 0, commit 42 then two");
  await click("停止听写");
  assert(await page.getByRole("button", { name: "查看参考答案" }).isEnabled());
  assert.equal(await draftInput.getAttribute("readonly"), null);
  await page.getByLabel("听写语言").selectOption("zh-CN");
  await draftInput.evaluate((el) => el.setSelectionRange(0, 0));
  await click("语音输入");
  assert.equal(
    await page.evaluate(() => window.__dictation.last.lang),
    "zh-CN",
  );
  await page.evaluate(() => {
    window.__dictation.last.onresult({
      resultIndex: 0,
      results: [{ isFinal: true, 0: { transcript: "输出" } }],
    });
    window.__dictation.last.onerror({ error: "network" });
  });
  await page
    .getByText("浏览器语音识别暂时无法联网。可使用系统键盘听写。")
    .waitFor();
  assert.equal(await draftInput.inputValue(), "输出log 0, commit 42 then two");
  assert.equal(await draftInput.getAttribute("readonly"), null);
  assert.deepEqual(transcriptions, []);
  await click("查看参考答案");
  assert.equal(await page.getByRole("button", { name: "语音输入" }).count(), 0);
  await click("已掌握 +10 XP");
  await click("完成并返回");
  await launch("Q11");
  assert.equal(await page.getByLabel("听写语言").inputValue(), "zh-CN");
  await page.locator("#question-draft").fill("A C F B D E");
  await click("查看参考答案");
  await click("运行代码");
  await page.getByText("验证完成", { exact: true }).waitFor();
  assert.deepEqual(await page.locator(".run-result pre").allTextContents(), [
    "A",
    "C",
    "F",
    "B",
    "D",
    "E",
  ]);
  await page.screenshot({ path: "/tmp/bytey31-js.png" });
  await click("退出练习");
  await launch("N74");
  assert(await page.locator(".code-draft").isVisible());
  for (const width of [320, 390, 768, 1024]) {
    await page.setViewportSize({ width, height: 844 });
    await assertNoFocusZoomTrigger();
  }
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.locator(".mic-pad").count(), 0);
  await click("语音输入");
  const abortBefore = await page.evaluate(() => window.__dictation.aborts);
  await page.evaluate(() => {
    window.__staleRecognition = window.__dictation.last.onresult;
  });
  await click("退出练习");
  assert.equal(
    await page.evaluate(() => window.__dictation.aborts),
    abortBefore + 1,
  );
  await launch("N74");
  await page.evaluate(() =>
    window.__staleRecognition({
      resultIndex: 0,
      results: [{ isFinal: true, 0: { transcript: "must not leak" } }],
    }),
  );
  assert.equal(await page.locator("#question-draft").inputValue(), "");
  await click("退出练习");
  await launch("E01");
  await page.locator(".mic-pad").waitFor();
  const noSpeech = await browser.newPage({
    viewport: { width: 320, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await noSpeech.addInitScript(() => {
    Object.defineProperty(window, "SpeechRecognition", {
      value: undefined,
      configurable: true,
    });
    Object.defineProperty(window, "webkitSpeechRecognition", {
      value: undefined,
      configurable: true,
    });
  });
  await noSpeech.goto(base);
  await noSpeech.getByRole("button", { name: "全部题库", exact: true }).click();
  await noSpeech.getByLabel("搜索题目").fill("N74");
  await noSpeech.locator(".item button").first().click();
  await noSpeech.getByText("可使用系统键盘听写。").waitFor();
  assert.equal(
    await noSpeech.getByRole("button", { name: "语音输入" }).count(),
    0,
  );
  await noSpeech.locator("#question-draft").fill("typing still works");
  assert.equal(
    await noSpeech.locator("#question-draft").inputValue(),
    "typing still works",
  );
  await noSpeech.close();
  console.log(
    "Dictation: interim/final, duplicate protection, language persistence, error/unsupported fallback, cleanup and no Bytey transcribe requests OK",
  );
  console.log(
    "Mobile choice, full screen code, static preview, written answer, JS logs, coding and voice renderers OK",
  );
  // Security regression: modify only the isolated temporary release.
  const malicious = plan(current, {
    base: 2,
    reason: "sandbox regression",
    changes: [
      {
        id: "Q11",
        version: 2,
        impact: "major",
        set: {
          code: 'fetch("https://example.invalid/bytey-probe").then(()=>console.log("network allowed"),()=>console.log("network blocked")); console.log(typeof document,typeof localStorage);',
          verification: "javascript",
        },
      },
      {
        id: "Q11-V1",
        version: 2,
        impact: "major",
        set: { code: "while (true) {}", verification: "javascript" },
      },
      {
        id: "N01",
        version: 2,
        impact: "major",
        set: {
          code: '<img src="https://example.invalid/bytey-image"><script>parent.postMessage("bad","*")</script><p onclick="alert(1)">Static</p>',
          verification: "html",
          feedback: null,
        },
      },
    ],
  });
  await publish(malicious);
  let requests = 0;
  await page.route("https://example.invalid/**", (route) => {
    requests++;
    return route.abort();
  });
  await page.goto(base);
  await page.getByRole("button", { name: "层叠与继承" }).waitFor();
  await launch("Q11");
  await click("查看参考答案");
  await click("运行代码");
  await page.getByText("验证完成", { exact: true }).waitFor();
  const logs = await page.locator(".run-result pre").allTextContents();
  assert(logs.includes("undefined undefined"));
  assert(logs.includes("network blocked"));
  assert.equal(requests, 0);
  await click("退出练习");
  await launch("Q11-V1");
  await click("查看参考答案");
  await click("运行代码");
  await page.getByText("运行超时，已终止", { exact: true }).waitFor();
  await click("退出练习");
  await launch("N01");
  await page.locator(".option").first().click();
  await click("检查答案");
  await click("查看渲染");
  const safe = page.frameLocator('iframe[title="HTML/CSS 隔离渲染"]');
  assert.equal(await safe.locator("script").count(), 0);
  assert.equal(await safe.locator("img").getAttribute("src"), null);
  assert.equal(await safe.locator("p").getAttribute("onclick"), null);
  assert.equal(requests, 0);
  assert.equal(errors.length, 0, errors.join("\n"));
  console.log(
    "Security: sandbox network/storage denial, timeout termination, inert HTML, no unhandled page errors OK",
  );
} finally {
  await browser?.close();
  await app.mf.dispose();
}
