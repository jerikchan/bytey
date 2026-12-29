import { useEffect, useRef, useState } from "react";
import { ORPCError } from "@orpc/client";
import { rpc } from "../../../../../../packages/query/transport";
import type { ReviewInput } from "../../../../../../packages/contracts/coach";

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
  return "生成未完成，请检查网络或稍后重试。";
}

export function useReply() {
  const active = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [partial, setPartial] = useState("");
  const [issue, setIssue] = useState("");
  useEffect(() => () => active.current?.abort(), []);

  function stop() {
    active.current?.abort();
    active.current = null;
    setBusy(false);
    setIssue("已停止 · 本次请求仍计入额度");
  }

  async function generate(input: ReviewInput, commit: (reply: string) => void) {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    const { signal } = controller;
    setBusy(true);
    setPartial("");
    setIssue("");
    try {
      const stream = await rpc.reviewAnswer(input, { signal });
      let complete = false,
        answer = "";
      for await (const chunk of stream) {
        if (signal.aborted) return;
        if (chunk === null) complete = true;
        else {
          answer += chunk;
          setPartial(answer);
        }
      }
      if (!complete || !answer.trim()) throw Error("Incomplete review");
      if (!signal.aborted) {
        commit(answer);
        setPartial("");
      }
    } catch (error) {
      if (!signal.aborted) setIssue(failure(error));
    } finally {
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  }
  return { busy, issue, partial, stop, generate };
}
