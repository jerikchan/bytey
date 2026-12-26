import { Upload, Save } from "lucide-react";
import type { WorkspaceModel } from "./use-workspace";
const fields = {
  en: "英文题目",
  zh: "中文题意",
  code: "示例代码",
  answer: "中文解析",
  say: "英文口语参考",
  trap: "常见陷阱",
  follow: "追问",
  extra: "变体与补充",
};
export function QuestionEditor({
  q,
  item,
  change,
  changeSlot,
  lessonNames,
  reset,
  setReset,
  raw,
  write,
  importJson,
  msg,
  dirty,
  busy,
  publish,
}: Pick<
  WorkspaceModel,
  | "q"
  | "item"
  | "change"
  | "changeSlot"
  | "lessonNames"
  | "reset"
  | "setReset"
  | "raw"
  | "write"
  | "importJson"
  | "msg"
  | "dirty"
  | "busy"
  | "publish"
>) {
  if (!item || !q) return <article>{msg || "读取中…"}</article>;
  return (
    <article>
      <div className="line">
        <h2>{item.version ? "编辑题目" : "新增题目"}</h2>
        <b>{item.version ? "v" + item.version : "未发布"}</b>
      </div>
      <label>
        标题
        <input
          value={q.title}
          onChange={(e) => change({ title: e.target.value })}
        />
      </label>
      <div className="grid">
        <label>
          编号
          <input
            disabled={!!item.version}
            value={q.id}
            onChange={(e) => change({ id: e.target.value })}
          />
        </label>
        <label>
          优先级
          <select
            value={q.p}
            onChange={(e) => change({ p: e.target.value as any })}
          >
            {["P0", "P1", "P2", "P3"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          来源
          <select
            value={q.kind}
            onChange={(e) => change({ kind: e.target.value as any })}
          >
            {["A", "B", "C", "D"].map((v, i) => (
              <option key={v} value={v}>
                {v} {["回忆", "题库", "改编", "模拟"][i]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label>
        所在关卡
        <select value={item.slot} onChange={(e) => changeSlot(+e.target.value)}>
          {lessonNames.map((v, i) => (
            <option key={v} value={i}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label>
        <input
          type="checkbox"
          checked={reset}
          onChange={(e) => setReset(e.target.checked)}
        />
        考点或答案改变，要求重练（代码或正确选项改变时自动重练）
      </label>
      {Object.entries(fields).map(([k, label]) => (
        <label key={k}>
          {label}
          <textarea
            rows={k === "answer" ? 4 : 2}
            value={q[k as keyof typeof fields]}
            onChange={(e) => change({ [k]: e.target.value })}
          />
        </label>
      ))}
      <label>
        单选项 · 每行一项，第一项为正确答案，留空用口述自评
        <textarea
          rows={4}
          value={q.options?.join("\n") || ""}
          onChange={(e) =>
            change({
              options: e.target.value ? e.target.value.split("\n") : undefined,
            })
          }
        />
      </label>
      <label>
        参考链接 · 每行一个 HTTPS 地址
        <textarea
          value={q.refs.join("\n")}
          onChange={(e) =>
            change({
              refs: e.target.value ? e.target.value.split("\n") : [],
            })
          }
        />
      </label>
      <label>
        参考代码 · 多段用单独一行 --- 分隔
        <textarea
          value={q.solutions.join("\n---\n")}
          onChange={(e) =>
            change({
              solutions: e.target.value ? e.target.value.split("\n---\n") : [],
            })
          }
        />
      </label>
      <details>
        <summary>导入单题 JSON</summary>
        <textarea
          rows={5}
          value={raw}
          onChange={(e) => write(e.target.value)}
          placeholder="粘贴与 bank.json 同结构的单个题目对象"
        />
        <button onClick={importJson}>
          <Upload />
          填入表单并保留编号
        </button>
      </details>
      <footer>
        <span role="status">
          {msg || (dirty ? "有未发布的修改" : "保存后保留历史版本")}
        </span>
        <button disabled={busy || !dirty} onClick={publish}>
          <Save />
          {busy ? "保存中" : "发布"}
        </button>
      </footer>
    </article>
  );
}
