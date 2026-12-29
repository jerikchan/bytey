import { useState } from "react";
import { Sparkles, Square } from "lucide-react";
import { useReply } from "./use-reply";
import { Coach, type CoachProps } from "./coach";
import "./answer-review.css";

export function AnswerReview({
  question,
  ...input
}: Omit<CoachProps, "review" | "disabled">) {
  const { busy, issue, partial, stop, generate } = useReply();
  const [review, setReview] = useState("");
  function start() {
    setReview("");
    void generate(input, setReview);
  }
  return (
    <section className="answer-review" aria-label="AI 复盘">
      <div className="row">
        <h3>
          <Sparkles size={18} aria-hidden="true" />
          {input.answer ? "AI 复盘" : "AI 陪练"}
        </h3>
        {input.answer && (
          <button type="button" onClick={busy ? stop : start}>
            {busy ? (
              <>
                <Square size={13} fill="currentColor" aria-hidden="true" />
                停止生成
              </>
            ) : review || issue ? (
              "重新生成"
            ) : (
              "复盘我的回答"
            )}
          </button>
        )}
      </div>
      <small role="status">
        {issue ||
          (busy
            ? partial
              ? "正在生成…"
              : "正在对照参考答案…"
            : review
              ? "已完成 · AI 建议仅供参考"
              : "生成时会把本题和作答发给云端 AI。请勿提交敏感信息。")}
      </small>
      {(partial || review) && <p aria-busy={busy}>{partial || review}</p>}
      <Coach {...input} question={question} review={review} disabled={busy} />
    </section>
  );
}
