import { lazy } from "react";
import { BookOpen, CheckCircle2, CircleX, Volume2 } from "lucide-react";
import type { Entry } from "../../../../../../packages/contracts/contracts";
import { language } from "../../../../../../packages/contracts/question";
import { play, sources } from "../../../lib/course";
import { Region } from "../../../components/region";
import { CodeBlock } from "./code-block";
const Verification = lazy(() => import("./verification"));
export function AnswerFeedback({
  q,
  oral,
  chosen,
  correctOptions,
  correct,
  busy,
}: {
  q: Entry["q"];
  oral: boolean;
  chosen: string[];
  correctOptions: string[];
  correct: boolean;
  busy: boolean;
}) {
  const selected = chosen.length > 0 && !oral;
  const normalize = (s: string) =>
    s
      .trim()
      .replace(/\s+/g, " ")
      .replace(/[。.!?？]$/, "");
  const unique = (s: string) =>
    s.trim() &&
    ![q.answer, q.feedback?.summary ?? "", ...(q.feedback?.steps ?? [])].some(
      (t) => normalize(t) === normalize(s),
    );
  return (
    <>
      <div
        className={"verdict " + (selected && !correct ? "bad" : "")}
        role="status"
      >
        {!selected ? <BookOpen /> : correct ? <CheckCircle2 /> : <CircleX />}
        {selected
          ? correct
            ? "答对了！ +10 XP"
            : "正确答案：" + correctOptions.join("；")
          : "参考答案 · 自评"}
      </div>
      <section className="feedback-section">
        <h2>解析</h2>
        <p className="answer-text">{q.answer}</p>
        {!!q.feedback?.steps?.length && (
          <>
            <h3>推导过程</h3>
            <ol className="feedback-steps">
              {q.feedback.steps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </>
        )}
        {!!q.feedback?.distractors?.length && (
          <div className="distractors">
            <h3>为什么其他选项不对</h3>
            {q.feedback.distractors.map((x) => (
              <div
                key={x.option}
                className={chosen.includes(x.option) ? "my-choice" : ""}
              >
                <b>{x.option}</b>
                <p>{x.reason}</p>
              </div>
            ))}
          </div>
        )}
      </section>
      {q.verification && q.code && (
        <Region fallback={<div className="verification">准备验证组件…</div>}>
          <Verification code={q.code} kind={q.verification} />
        </Region>
      )}
      {oral && q.speaking && (
        <section className="feedback-section speaking-reference">
          <h3>核心词汇</h3>
          <ul className="speaking-vocabulary">
            {q.speaking.vocabulary.map((word) => (
              <li key={word}>
                <button
                  className="link"
                  disabled={busy}
                  onClick={() => play(word)}
                  lang="en"
                >
                  <Volume2 size={14} />
                  {word}
                </button>
              </li>
            ))}
          </ul>
          <details>
            <summary>可接受的其他回答方向</summary>
            <ul>
              {q.speaking.alternatives.map((a, i) => (
                <li key={i}>{a}</li>
              ))}
            </ul>
          </details>
          {q.speaking.category === "experience" && (
            <p className="voice-note">
              英文参考是虚构场景的示范；请使用自己的真实经历和证据。
            </p>
          )}
        </section>
      )}
      {q.say && (
        <details className="spoken" open={oral}>
          <summary>英文参考回答</summary>
          <button className="link" disabled={busy} onClick={() => play(q.say)}>
            <Volume2 size={19} /> 朗读
          </button>
          <p lang="en">{q.say}</p>
        </details>
      )}
      {unique(q.trap) && (
        <section className="feedback-section">
          <h3>常见陷阱</h3>
          <p>{q.trap}</p>
        </section>
      )}
      {q.follow && unique(q.follow) && (
        <details className="feedback-section">
          <summary>面试追问</summary>
          <p lang="en">{q.follow}</p>
        </details>
      )}
      {unique(q.extra) && (
        <details>
          <summary>变体与补充</summary>
          <p>{q.extra}</p>
        </details>
      )}
      {q.solutions.map((s, i) => (
        <details key={i}>
          <summary>参考代码 {i + 1}</summary>
          <CodeBlock
            code={s}
            lang={language(s)}
            label={"参考代码 " + (i + 1)}
          />
        </details>
      ))}
      <details>
        <summary>
          {sources[q.kind]}
          {selected ? " · 选项为自编" : ""}
        </summary>
        {q.refs.length
          ? q.refs.map((r, i) => (
              <a
                className="link"
                href={r}
                target="_blank"
                rel="noreferrer"
                key={r}
              >
                {i + 1}. {new URL(r).hostname}
              </a>
            ))
          : "自主整理的练习"}
      </details>
    </>
  );
}
