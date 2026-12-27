import { BookOpen, CheckCircle2, CircleX, Volume2 } from "lucide-react";
import type { Entry } from "../../../../../../packages/contracts/contracts";
import {
  language,
  taskType,
  taskTypeLabels,
} from "../../../../../../packages/contracts/question";
import { play } from "../../../lib/course";
import { Region } from "../../../components/region";
import { VocabularyList } from "./vocabulary-list";
import { CodeBlock } from "./code-block";
import Verification from "./verification";
export function AnswerFeedback({
  q,
  oral,
  chosen,
  correctOptions,
  correct,
  busy,
  entries,
  round,
  archived,
  queueRelated,
}: {
  q: Entry["q"];
  oral: boolean;
  chosen: string[];
  correctOptions: string[];
  correct: boolean;
  busy: boolean;
  entries: Record<string, Entry>;
  round: string[];
  archived: string[];
  queueRelated?: (id: string) => void;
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
          <VocabularyList speaking={q.speaking} busy={busy} />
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
      {q.followUps?.length || (q.follow && unique(q.follow)) ? (
        <details className="feedback-section">
          <summary>面试官可能继续问</summary>
          {q.followUps?.length ? (
            q.followUps.map((f, i) => (
              <article key={i} className="follow-up">
                <p lang={/[\u3400-\u9fff]/.test(f.question) ? "zh" : "en"}>
                  {f.question}
                </p>
                {f.answer && (
                  <details>
                    <summary>参考思路</summary>
                    <p>{f.answer}</p>
                  </details>
                )}
              </article>
            ))
          ) : (
            <p>{q.follow}</p>
          )}
        </details>
      ) : null}
      {unique(q.extension ?? q.extra) && (
        <details className="feedback-section">
          <summary>延伸思考</summary>
          <p>{q.extension ?? q.extra}</p>
        </details>
      )}
      {!!q.related?.some((r) => entries[r.id] && !archived.includes(r.id)) && (
        <section className="related-practice feedback-section">
          <h3>关联练习</h3>
          {q.related
            .filter((r) => entries[r.id] && !archived.includes(r.id))
            .map((r) => {
              const linked = entries[r.id].q;
              return (
                <article key={r.id} className="related-item">
                  <small>
                    {r.id} ·{" "}
                    {r.relation === "variant"
                      ? "同考点变式"
                      : r.relation === "next"
                        ? "下一阶段"
                        : "相关考点"}{" "}
                    · {taskTypeLabels[taskType(linked)]}
                    {linked.difficulty
                      ? " · " +
                        { easy: "简单", medium: "中等", hard: "困难" }[
                          linked.difficulty
                        ]
                      : ""}
                  </small>
                  <b>{linked.title}</b>
                  <p lang="en">{linked.en}</p>
                  {r.note && <p>{r.note}</p>}
                  {queueRelated && (
                    <button
                      className="link"
                      disabled={round.includes(r.id)}
                      onClick={() => queueRelated(r.id)}
                    >
                      {round.includes(r.id) ? "已在本轮" : "加入本轮练习"}
                    </button>
                  )}
                </article>
              );
            })}
        </section>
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
      {!!q.refs.length && (
        <details className="reference-sources">
          <summary>参考资料</summary>
          <ul>
            {q.refs.map((r) => {
              const url = new URL(r);
              return (
                <li key={r}>
                  <a className="link" href={r} target="_blank" rel="noreferrer">
                    {url.hostname}
                    {url.pathname === "/" ? "" : url.pathname}
                  </a>
                </li>
              );
            })}
          </ul>
        </details>
      )}
    </>
  );
}
