import { useEffect, useRef, useState } from "react";
import { Sparkles, Square } from "lucide-react";
import { ORPCError } from "@orpc/client";
import { rpc } from "../../../../../../packages/query/transport";
import "./answer-review.css";

function failure(error: unknown) {
  if (error instanceof ORPCError) {
    switch (error.code) {
      case "UNAUTHORIZED":
      case "FORBIDDEN":
        return "请重新登录后再试。";
      case "TOO_MANY_REQUESTS":
        return "今日 AI 额度已用完，请明天再试。";
      case "NOT_FOUND":
        return "题目版本已变更，请刷新题库。";
    }
  }
  return "复盘未完成，请检查网络或稍后重试。";
}

export function AnswerReview(input: {
  member: string;
  qid: string;
  version: number;
  answer: string;
}) {
  const active = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState("");
  const [status, setStatus] = useState("");
  useEffect(() => () => active.current?.abort(), []);

  function stop() {
    active.current?.abort();
    active.current = null;
    setBusy(false);
    setStatus("已停止 · 本次已发起的复盘仍计入额度");
  }

  async function start() {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    const { signal } = controller;
    setBusy(true);
    setText("");
    setStatus("正在对照参考答案…");
    try {
      const stream = await rpc.reviewAnswer(input, { signal });
      let complete = false;
      for await (const chunk of stream) {
        if (signal.aborted) return;
        if (chunk === null) {
          complete = true;
        } else {
          setStatus("正在生成…");
          setText((prev) => prev + chunk);
        }
      }
      if (!complete) throw Error("Incomplete review");
      if (!signal.aborted) setStatus("已完成 · AI 建议仅供参考");
    } catch (error) {
      if (!signal.aborted) setStatus(failure(error));
    } finally {
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  }
  return (
    <section className="answer-review" aria-label="AI 复盘">
      <div className="row">
        <h3>
          <Sparkles size={18} aria-hidden="true" />
          AI 复盘
        </h3>
        <button type="button" onClick={busy ? stop : start}>
          {busy ? (
            <>
              <Square size={13} fill="currentColor" aria-hidden="true" />
              停止生成
            </>
          ) : status ? (
            "重新生成"
          ) : (
            "复盘我的回答"
          )}
        </button>
      </div>
      <small role="status">
        {status ||
          "点击后将本题和回答发给云端 AI，生成中文点评和英文示范。请勿提交敏感信息。"}
      </small>
      {text && <p aria-busy={busy}>{text}</p>}
    </section>
  );
}
