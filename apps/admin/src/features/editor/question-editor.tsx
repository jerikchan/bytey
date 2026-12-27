import { SpeakingFields } from "./speaking-fields";
import { Upload, Save } from "lucide-react";
import type { WorkspaceModel } from "./use-workspace";
import {
  taskTypeSchema,
  taskTypeLabels,
  answerModeSchema,
  answerModeLabels,
  taskType,
  answerMode,
  correctIndexes,
  type TaskType,
  type AnswerMode,
  codeLanguageSchema,
  difficultySchema,
  type CodeLanguage,
} from "../../../../../packages/contracts/question";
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
      <div className="grid">
        <label>
          考察方式
          <select
            value={taskType(q)}
            onChange={(e) =>
              change({
                taskType: e.target.value as TaskType,
                answerMode: answerMode(q),
              })
            }
          >
            {taskTypeSchema.options.map((t) => (
              <option value={t} key={t}>
                {taskTypeLabels[t]}
              </option>
            ))}
          </select>
        </label>
        <label>
          作答方式
          <select
            value={answerMode(q)}
            onChange={(e) => {
              const mode = e.target.value as AnswerMode;
              change({
                taskType: taskType(q),
                answerMode: mode,
                ...(mode !== "voice" ? { speaking: undefined } : {}),
                correctIndices:
                  mode === "multiple" ? q.correctIndices : undefined,
                ...(!["single", "multiple"].includes(mode)
                  ? { options: undefined, feedback: undefined }
                  : {}),
              });
            }}
          >
            {answerModeSchema.options.map((m) => (
              <option value={m} key={m}>
                {answerModeLabels[m]}
              </option>
            ))}
          </select>
        </label>
        <label>
          代码语言
          <select
            value={q.codeLanguage ?? ""}
            onChange={(e) =>
              change({
                codeLanguage: (e.target.value || undefined) as
                  CodeLanguage | undefined,
              })
            }
          >
            <option value="">自动识别</option>
            {codeLanguageSchema.options.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
        <label>
          难度
          <select
            value={q.difficulty ?? ""}
            onChange={(e) =>
              change({
                difficulty: (e.target.value || undefined) as
                  "easy" | "medium" | "hard" | undefined,
              })
            }
          >
            <option value="">未审核</option>
            {difficultySchema.options.map((d) => (
              <option key={d} value={d}>
                {{ easy: "简单", medium: "中等", hard: "困难" }[d]}
              </option>
            ))}
          </select>
        </label>
        <label>
          验证方式
          <select
            value={q.verification ?? ""}
            onChange={(e) =>
              change({
                verification: (e.target.value || undefined) as
                  "html" | "javascript" | undefined,
              })
            }
          >
            <option value="">不执行</option>
            <option value="html">静态 HTML/CSS</option>
            <option value="javascript">独立 JS（无 DOM/网络）</option>
          </select>
        </label>
      </div>
      <label>
        知识点（每行一个）
        <textarea
          value={q.topics?.join("\n") ?? ""}
          onChange={(e) =>
            change({
              topics: e.target.value ? e.target.value.split("\n") : undefined,
            })
          }
        />
      </label>
      {answerMode(q) === "voice" && (
        <SpeakingFields
          value={q.speaking}
          onChange={(speaking) =>
            change({ speaking, taskType: taskType(q), answerMode: "voice" })
          }
        />
      )}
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
        选项 · 每行一项（单选第一项正确，多选在下方勾选）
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
      {answerMode(q) === "multiple" && (
        <fieldset>
          <legend>多选正确项</legend>
          {(q.options ?? []).map((o, i) => (
            <label key={i}>
              <input
                type="checkbox"
                checked={q.correctIndices?.includes(i) ?? false}
                onChange={(e) =>
                  change({
                    correctIndices: e.target.checked
                      ? [...(q.correctIndices ?? []), i].sort((a, b) => a - b)
                      : (q.correctIndices ?? []).filter((x) => x !== i),
                  })
                }
              />
              {o}
            </label>
          ))}
        </fieldset>
      )}
      <details>
        <summary>结构化解析（可选）</summary>
        <label>
          核心结论
          <textarea
            value={q.feedback?.summary ?? ""}
            onChange={(e) =>
              change({
                feedback: {
                  ...q.feedback,
                  summary: e.target.value || undefined,
                },
              })
            }
          />
        </label>
        <label>
          推导步骤 · 每行一步
          <textarea
            value={q.feedback?.steps?.join("\n") ?? ""}
            onChange={(e) =>
              change({
                feedback: {
                  ...q.feedback,
                  steps: e.target.value
                    ? e.target.value.split("\n")
                    : undefined,
                },
              })
            }
          />
        </label>
        {q.options
          ?.filter((_, i) => !correctIndexes(q).includes(i))
          .map((option) => (
            <label key={option}>
              错误选项：{option}
              <textarea
                value={
                  q.feedback?.distractors?.find((x) => x.option === option)
                    ?.reason ?? ""
                }
                onChange={(e) =>
                  change({
                    feedback: {
                      ...q.feedback,
                      distractors: [
                        ...(q.feedback?.distractors ?? []).filter(
                          (x) => x.option !== option,
                        ),
                        ...(e.target.value
                          ? [{ option, reason: e.target.value }]
                          : []),
                      ],
                    },
                  })
                }
              />
            </label>
          ))}
        <button onClick={() => change({ feedback: undefined })}>
          清除结构化解析
        </button>
      </details>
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
