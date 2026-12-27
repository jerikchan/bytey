import { Volume2 } from "lucide-react";
import {
  align,
  stats,
  type Attempt,
} from "../../../../../packages/contracts/speaking";
import { speakingWeights } from "../../../../../packages/contracts/speaking-question";
import type { Listen } from "./types";
const labels = {
  technical: "技术与任务",
  clarity: "清晰度",
  grammar: "语法",
  structure: "结构",
  fluency: "节奏估计",
};
import { grade } from "./voice-utils";
export function Result({
  item,
  previous,
  reference,
  listen,
}: {
  item: Attempt;
  previous?: Attempt;
  reference: string;
  listen: Listen;
}) {
  const r = item.report,
    compare = item.mode === "repeat" ? align(reference, item.original) : null;
  const value = compare?.score ?? r?.overall;
  const last = previous && grade(previous, reference);
  const metrics = stats(item.original, item.ms);
  return (
    <div className="voice-result">
      {value !== undefined && (
        <div className="voice-score">
          <b>
            {value}
            <small> / 100</small>
          </b>
          <span>{compare ? "跟读匹配度" : "面试练习分"}</span>
          {last !== undefined && (
            <em>
              较上次 {value > last ? "+" : ""}
              {value - last}
            </em>
          )}
        </div>
      )}
      <div className="voice-metrics">
        <b>{metrics.count} 词</b>
        <b>{metrics.wpm} 词/分</b>
        <b>{item.pauses} 次长停顿</b>
        <b>{metrics.fillers} 个填充词</b>
      </div>
      {compare && (
        <>
          <h3>逐词对照</h3>
          <div className="word-grid">
            {compare.pairs.map((p, i) => (
              <button
                key={i}
                className={"word-" + p.kind}
                onClick={() => listen(p.expected || p.heard, 0.75)}
              >
                {p.kind === "extra" ? "+" : ""}
                {p.expected || p.heard}
                {p.kind === "change" && <small>听成 {p.heard}</small>}
              </button>
            ))}
          </div>
          <p className="voice-note">
            绿色匹配 · 橙色有差异 · 红色漏词 ·
            ＋多读。点词慢听。匹配度按转写词差计算，不能判断音素发音。
          </p>
        </>
      )}
      {r && (
        <>
          {r.rubric && (
            <section className="rubric-result">
              <h3>回答要点覆盖</h3>
              <ul>
                {r.rubric.points.map((p, i) => (
                  <li key={i}>
                    <span className={"rubric-status " + p.status}>
                      {p.status === "met"
                        ? "已覆盖"
                        : p.status === "partial"
                          ? "部分"
                          : "缺失"}
                    </span>
                    <span>{p.criterion}</span>
                  </li>
                ))}
              </ul>
              <p className="voice-note">
                AI 根据转写语义评估，正确的不同表达同样有效。内容覆盖占总分{" "}
                {speakingWeights[r.rubric.category].technical}%。
              </p>
            </section>
          )}
          <div className="score-lines">
            {(Object.keys(labels) as (keyof typeof labels)[]).map((k) => (
              <div key={k}>
                <span>
                  {k === "technical" && r.rubric ? "内容覆盖" : labels[k]}
                  {r.rubric
                    ? " · " + speakingWeights[r.rubric.category][k] + "%"
                    : ""}
                </span>
                <i>
                  <i style={{ width: r.scores[k] + "%" }} />
                </i>
                <b>{r.scores[k]}</b>
              </div>
            ))}
          </div>
          <p className="coach-focus">{r.strength}</p>
          {!!r.missing.length && (
            <>
              <h3>下一次补充</h3>
              {r.missing.map((x, i) => (
                <p key={i}>· {x}</p>
              ))}
            </>
          )}
          {!!r.corrections.length && (
            <>
              <h3>表达纠正</h3>
              {r.corrections.map((x, i) => (
                <div className="coach-edit" key={i}>
                  <del>{x.original}</del>
                  <button onClick={() => listen(x.improved)}>
                    <Volume2 size={16} />
                    {x.improved}
                  </button>
                  <small>{x.reason}</small>
                </div>
              ))}
            </>
          )}
          <h3>更自然的回答</h3>
          <button className="coach-say" onClick={() => listen(r.better)}>
            <Volume2 size={18} />
            {r.better}
          </button>
          <h3>面试官追问</h3>
          <button className="coach-say" onClick={() => listen(r.follow)}>
            <Volume2 size={18} />
            {r.follow}
          </button>
          {r.vocabulary.length > 0 && (
            <div className="word-grid">
              {r.vocabulary.map((w, i) => (
                <button key={i} onClick={() => listen(w, 0.75)}>
                  {w}
                </button>
              ))}
            </div>
          )}
          <details>
            <summary>练习分怎么算？</summary>技术与任务 35%、清晰度
            20%、语法、结构、节奏各
            15%。节奏由语速、长停顿和转写中的填充词估算，短回答波动较大。AI
            反馈供练习参考，不判断口音。
          </details>
        </>
      )}
      <details>
        <summary>查看原始转写</summary>
        {item.original}
        {item.transcript && item.transcript !== item.original && (
          <p>校对后 · {item.transcript}</p>
        )}
      </details>
    </div>
  );
}
