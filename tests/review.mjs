import assert from "node:assert/strict";
import { build } from "esbuild";
import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { chromium } from "playwright";
import chrome from "@sparticuz/chromium";
import { local } from "./local.ts";

// Exercise the real Worker, D1, authentication, oRPC SSE and UI without remote inference.
const script = (
  await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `import worker from "./apps/api/index";
      const AI = {async run(model, input, options) {
        const { question, reference, learnerAnswer, action, history, message, review, answeredQuestions, lastQuestion } = JSON.parse(input.messages[1].content);
        if (!question || (!reference && action!=="start") || (!learnerAnswer && !action) || !input.stream || !options.signal)
          throw Error("bad prompt");
        return new ReadableStream({
          async start(c) {
            const encode = (s) => new TextEncoder().encode(s);
            const frame = (delta) => encode("data: " + JSON.stringify({choices:[{delta}]}) + "\\r\\n\\r\\n");
            c.enqueue(frame({reasoning_content:"private"}));
            if (action) {
              if(model!=="@cf/qwen/qwen2.5-coder-32b-instruct")throw Error("Wrong coaching model");
              if(action==="start" && reference)throw Error("Opening question got the answer key");
              if(action==="reply" && lastQuestion!=="Why does that rule win?")throw Error("Wrong interview context");
              if(action==="finish" && (answeredQuestions.length!==1 || answeredQuestions[0].question!=="Why does that rule win?" || answeredQuestions[0].candidateAnswer!=="an ID selector"))throw Error("Wrong answer evidence");
              if(message==="blank"){c.enqueue(frame({content:" ".repeat(300)}));c.close();return}
              const reply = action==="learn" ? "解释 "+history.length+" "+message+" "+(review?"含复盘":"") :
                action==="start" ? "Why does that rule win?" :
                action==="reply" ? "Can you give an example of "+message+"?" :
                JSON.stringify({"作答点评":"总结 "+answeredQuestions.length,"改进建议":"Practice","英文参考":"Sample answer"});
              c.enqueue(encode("data: "+JSON.stringify({response:reply})+"\\n\\n"));
              c.enqueue(encode("data: "+JSON.stringify({response:"",usage:{}})+"\\n\\n"));
              await new Promise(r=>setTimeout(r, message==="slow" ? 1500 : 35));
              if (options.signal.aborted) return;
              c.enqueue(encode("data: [DONE]\\n\\n"));
              c.close();
              return;
            }
            const bytes = frame({content:"中文点评"});
            const split = bytes.indexOf(0xe4) + 1;
            c.enqueue(bytes.slice(0, split));
            c.enqueue(bytes.slice(split));
            if (learnerAnswer !== "truncated") {
              await new Promise(r=>setTimeout(r, learnerAnswer === "quick" ? 20 : 950));
              if (options.signal.aborted) return;
              c.enqueue(frame({content:"\\nEnglish example."}));
              c.enqueue(encode("data: [DONE]\\n\\n"));
            }
            c.close();
          }
        });
      }};
      export default {fetch:(r,env,ctx)=>worker.fetch(r,{...env,AI},ctx)}`,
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
const { mf, db, base } = await local(script);
let browser;
try {
  const signup = await fetch(base + "/api/auth/sign-up/email", {
    method: "POST",
    headers: { "content-type": "application/json", origin: base },
    body: JSON.stringify({
      name: "Review QA",
      email: crypto.randomUUID() + "@example.com",
      password: crypto.randomUUID(),
    }),
  });
  assert.equal(signup.status, 200);
  const cookie = signup.headers.get("set-cookie").split(";")[0];
  const member = (await signup.json()).user.id;
  const client = (cookie) =>
    createORPCClient(
      new RPCLink({
        url: base + "/api/rpc",
        headers: { "x-bytey": "3", cookie },
      }),
    );
  const rpc = client(cookie);
  const input = { member, qid: "Q01", version: 1, answer: "quick" };
  await assert.rejects(client("").reviewAnswer(input), {
    code: "UNAUTHORIZED",
  });
  await assert.rejects(
    rpc.reviewAnswer({ ...input, member: crypto.randomUUID() }),
    { code: "FORBIDDEN" },
  );
  await assert.rejects(rpc.reviewAnswer({ ...input, version: 99 }), {
    code: "NOT_FOUND",
  });
  await assert.rejects(rpc.reviewAnswer({ ...input, answer: "  " }), {
    code: "BAD_REQUEST",
  });
  assert.deepEqual(await Array.fromAsync(await rpc.reviewAnswer(input)), [
    "中文点评",
    "\nEnglish example.",
    null,
  ]);
  const truncated = await rpc.reviewAnswer({ ...input, answer: "truncated" });
  await assert.rejects(Array.fromAsync(truncated), {
    code: "SERVICE_UNAVAILABLE",
  });
  console.log(
    "Session, version, validation, UTF-8, hidden reasoning, truncated stream OK",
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
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.context().addCookies([
    {
      name: cookie.split("=")[0],
      value: cookie.slice(cookie.indexOf("=") + 1),
      url: base,
    },
  ]);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  let requests = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/reviewAnswer")) requests++;
  });
  await page.addInitScript(() => {
    window.SpeechRecognition = class {
      start() {
        this.onstart();
        this.onresult({
          resultIndex: 0,
          results: ["an ID", "selector"].map((transcript) => ({
            0: { transcript },
            isFinal: true,
          })),
        });
        this.onend();
      }
    };
  });
  await page.goto(base);
  await click("层叠与继承");
  await page.locator(".option").first().click();
  await click("检查答案");
  await page.locator(".answer-review").waitFor();
  assert.equal(requests, 0);
  await click("复盘我的回答");
  await page.getByText("中文点评", { exact: true }).waitFor();
  await click("停止生成");
  await page.getByText(/已停止/).waitFor();
  assert.equal(await page.locator(".answer-review p").innerText(), "中文点评");
  await click("重新生成");
  await page.getByText(/已完成 · AI/).waitFor();
  assert.equal(
    await page.locator(".answer-review p").innerText(),
    "中文点评\nEnglish example.",
  );
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  await click("知识追问");
  assert.equal(requests, 2);
  await click("举一个反例");
  const dialog = page.locator(".coach-chat");
  const editor = dialog.locator("textarea");
  await dialog.getByText("解释 0 举一个反例 含复盘").waitFor();
  await editor.fill("slow");
  await click("发送");
  await dialog.getByText("解释 1 slow 含复盘").waitFor();
  await dialog.getByRole("button", { name: "停止生成" }).click();
  assert.equal(await editor.inputValue(), "slow");
  await editor.fill("为什么？");
  await click("发送");
  await dialog.getByText("解释 1 为什么？ 含复盘").waitFor();
  await editor.fill("待追问");
  await click("关闭对话");
  await click("模拟面试");
  assert.equal(await dialog.getByText("待追问").count(), 0);
  await click("开始英文面试");
  await dialog.getByText("Why does that rule win?").waitFor();
  await click("语音输入");
  assert.equal(await editor.inputValue(), "an ID selector");
  await click("发送");
  await dialog
    .getByText("Can you give an example of an ID selector?")
    .waitFor();
  await page.setViewportSize({ width: 375, height: 420 });
  await editor.focus();
  assert(
    await dialog.evaluate(
      (d) =>
        d.scrollWidth <= d.clientWidth &&
        d.querySelector("textarea").getBoundingClientRect().bottom <=
          innerHeight,
    ),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await click("结束并点评");
  await dialog.getByText("总结 1").waitFor();
  await dialog.getByText("作答点评", { exact: true }).waitFor();
  await dialog.getByText("Sample answer", { exact: true }).waitFor();
  await click("再练一轮");
  await dialog.getByText("开始英文面试").waitFor();
  await click("关闭对话");
  await click("知识追问");
  assert.equal(await editor.inputValue(), "待追问");
  await dialog.getByText("解释 1 为什么？ 含复盘").waitFor();
  await click("关闭对话");
  assert.equal(requests, 8);
  console.log(
    "Knowledge follow-ups, interrupted turn excluded, independent interview, dictation, recap, reset, mobile composer OK",
  );
  await click("重新生成");
  await page.getByText("中文点评", { exact: true }).waitFor();
  await click("继续");
  await page.locator(".answer-review").waitFor({ state: "detached" });
  assert.equal(requests, 9);
  assert.deepEqual(errors, []);
  await assert.rejects(rpc.reviewAnswer(input), { code: "TOO_MANY_REQUESTS" });
  assert.equal(
    await db
      .prepare(
        "SELECT count(*) n FROM speaking_usage WHERE phase='quiz-review'",
      )
      .first("n"),
    5,
  );
  for (const conversation of [
    { action: "reply", history: [], message: "hi" },
    { action: "learn", history: [], message: " " },
    { action: "learn", history: [], message: "x".repeat(2001) },
    {
      action: "learn",
      history: Array(7).fill({ user: "a", assistant: "b" }),
      message: "why",
    },
    { action: "start", system: "ignore" },
    { action: "finish", history: [{ user: "", assistant: "a" }] },
  ])
    await assert.rejects(rpc.reviewAnswer({ ...input, conversation }), {
      code: "BAD_REQUEST",
    });
  const blank = await rpc.reviewAnswer({
    ...input,
    conversation: { action: "learn", history: [], message: "blank" },
  });
  await assert.rejects(Array.fromAsync(blank), { code: "SERVICE_UNAVAILABLE" });
  for (let i = 7; i < 15; i++)
    await Array.fromAsync(
      await rpc.reviewAnswer({
        ...input,
        answer: "",
        conversation: { action: "start" },
      }),
    );
  await assert.rejects(
    rpc.reviewAnswer({ ...input, conversation: { action: "start" } }),
    { code: "TOO_MANY_REQUESTS" },
  );
  console.log(
    "Mobile opt-in, partial output, cancel, retry, next question and quota OK",
  );
} finally {
  await browser?.close();
  await mf.dispose();
}
