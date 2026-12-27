import { useRef } from "react";
import type {
  TaskType,
  AnswerMode,
} from "../../../../../../packages/contracts/question";
export function ChoiceAnswer({
  options,
  chosen,
  multiple,
  checked,
  correct,
  choose,
}: {
  options: string[];
  chosen: string[];
  multiple: boolean;
  checked: boolean;
  correct: string[];
  choose: (x: string) => void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  return (
    <div
      className="choice-list"
      role={multiple ? "group" : "radiogroup"}
      aria-label={multiple ? "选择所有正确答案" : "选择答案"}
    >
      {multiple && <p className="sub">可选择多个答案</p>}
      {options.map((o, i) => (
        <button
          ref={(el) => {
            refs.current[i] = el;
          }}
          disabled={checked}
          role={multiple ? "checkbox" : "radio"}
          aria-checked={chosen.includes(o)}
          tabIndex={
            checked
              ? -1
              : multiple || chosen.includes(o) || (!chosen.length && i === 0)
                ? 0
                : -1
          }
          key={o}
          className={
            "option " +
            (checked && correct.includes(o)
              ? "yes"
              : chosen.includes(o)
                ? checked
                  ? "no"
                  : "picked"
                : "")
          }
          onClick={() => choose(o)}
          onKeyDown={(e) => {
            if (multiple) return;
            if (
              !["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(
                e.key,
              )
            )
              return;
            e.preventDefault();
            const n =
              (i +
                (e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1) +
                options.length) %
              options.length;
            choose(options[n]);
            refs.current[n]?.focus();
          }}
        >
          <b>{"ABCD"[i]}</b>
          <span>{o}</span>
          {checked && correct.includes(o) && (
            <span className="option-state">正确</span>
          )}
          {checked && chosen.includes(o) && !correct.includes(o) && (
            <span className="option-state">你的答案</span>
          )}
        </button>
      ))}
    </div>
  );
}
export function WrittenAnswer({
  type,
  mode,
  draft,
  setDraft,
  checked,
}: {
  type: TaskType;
  mode: AnswerMode;
  draft: string;
  setDraft: (x: string) => void;
  checked: boolean;
}) {
  const coding = mode === "code";
  return (
    <section className="written-answer">
      <label htmlFor="question-draft">
        {coding
          ? "你的代码 / 排错思路"
          : type === "code-reading"
            ? "预测结果与理由"
            : "你的回答（可选）"}
      </label>
      <textarea
        id="question-draft"
        className={coding ? "code-draft" : ""}
        rows={coding ? 7 : 4}
        value={draft}
        maxLength={8000}
        readOnly={checked}
        onChange={(e) => setDraft(e.target.value)}
        placeholder={
          coding
            ? "在这里写代码或描述修复步骤…"
            : type === "code-reading"
              ? "先预测输出，再解释为什么…"
              : "先组织结论，再解释原因或举例…"
        }
      />
      <small>
        {coding
          ? "本阶段不执行作答代码或自动判题；对照参考实现自评。"
          : "先独立思考，也可以在心里回答后查看解析。"}{" "}
        {draft.length > 0 && draft.length + "/8000"}
      </small>
    </section>
  );
}
