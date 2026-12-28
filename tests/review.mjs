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
        const { question, reference, learnerAnswer } = JSON.parse(input.messages[1].content);
        if (!question || !reference || !learnerAnswer || !input.stream || !options.signal)
          throw Error("bad prompt");
        return new ReadableStream({
          async start(c) {
            const encode = (s) => new TextEncoder().encode(s);
            const frame = (delta) => encode("data: " + JSON.stringify({choices:[{delta}]}) + "\\r\\n\\r\\n");
            c.enqueue(frame({reasoning_content:"private"}));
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
  await page
    .context()
    .addCookies([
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
  await click("重新生成");
  await page.getByText("中文点评", { exact: true }).waitFor();
  await click("继续");
  await page.locator(".answer-review").waitFor({ state: "detached" });
  assert.equal(requests, 3);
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
  console.log(
    "Mobile opt-in, partial output, cancel, retry, next question and quota OK",
  );
} finally {
  await browser?.close();
  await mf.dispose();
}
