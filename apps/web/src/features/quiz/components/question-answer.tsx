import { useRef, useId } from "react";
import { Mic, Square } from "lucide-react";
import {
  useDictation,
  type DictationLanguage,
} from "../../speaking/use-dictation";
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
  onBusy,
}: {
  type: TaskType;
  mode: AnswerMode;
  draft: string;
  setDraft: (x: string) => void;
  checked: boolean;
  onBusy: (busy: boolean) => void;
}) {
  const coding = mode === "code";
  const editor = useRef<HTMLTextAreaElement>(null);
  const hint = useId();
  const cursor = useRef(0);
  const value = useRef(draft);
  value.current = draft;
  const voice = useDictation({
    onBusy,
    onText: (text) => {
      const at = Math.min(cursor.current, value.current.length);
      const before = value.current.slice(0, at);
      const after = value.current.slice(at);
      // Insert at the caret without replacing existing text, including selections.
      const space = (left: string, right: string) =>
        left && right && /[a-z0-9]$/i.test(left) && /^[a-z0-9]/i.test(right)
          ? " "
          : "";
      const available = 8000 - value.current.length;
      const prefix = space(before, text);
      const suffix = space(text, after);
      const chunk = (prefix + text + suffix).slice(0, Math.max(0, available));
      if (!chunk) return false;
      const next = before + chunk + after;
      cursor.current = at + chunk.length;
      value.current = next;
      setDraft(next);
      return next.length < 8000;
    },
  });
  function toggle() {
    if (voice.busy) {
      voice.stop();
      return;
    }
    cursor.current = editor.current?.selectionEnd ?? draft.length;
    value.current = draft;
    voice.start();
  }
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
        ref={editor}
        className={coding ? "code-draft" : ""}
        rows={coding ? 7 : 4}
        value={draft}
        maxLength={8000}
        readOnly={checked || voice.busy}
        onChange={(e) => {
          value.current = e.target.value;
          setDraft(e.target.value);
        }}
        placeholder={
          coding
            ? "在这里写代码或描述修复步骤…"
            : type === "code-reading"
              ? "先预测输出，再解释为什么…"
              : "先组织结论，再解释原因或举例…"
        }
      />
      {!checked &&
        (voice.supported ? (
          <div className="dictation">
            <div className="dictation-toolbar">
              <select
                aria-label="听写语言"
                value={voice.language}
                disabled={voice.busy}
                onChange={(e) =>
                  voice.chooseLanguage(e.target.value as DictationLanguage)
                }
              >
                <option value="en-US">English</option>
                <option value="zh-CN">中文</option>
              </select>
              <button
                type="button"
                className={"dictation-button" + (voice.busy ? " active" : "")}
                aria-describedby={hint}
                aria-pressed={voice.busy}
                title="使用浏览器语音识别，可能由系统服务联网处理"
                disabled={
                  voice.phase === "stopping" ||
                  (!voice.busy && draft.length >= 8000)
                }
                onClick={toggle}
              >
                {voice.busy ? (
                  <Square size={17} aria-hidden="true" />
                ) : (
                  <Mic size={18} aria-hidden="true" />
                )}
                {voice.busy ? "停止听写" : "语音输入"}
              </button>
            </div>
            <span id={hint} className="sr-only">
              浏览器语音识别，可能联网处理。无需 Bytey 转写额度。
            </span>
            {voice.message && (
              <small role="status" className="dictation-status">
                {voice.message}
              </small>
            )}
            {voice.preview && (
              <p className="dictation-preview" aria-hidden="true">
                {voice.preview}
              </p>
            )}
          </div>
        ) : (
          <small>可使用系统键盘听写。</small>
        ))}
      <small>
        {coding
          ? "本阶段不执行作答代码或自动判题；对照参考实现自评。"
          : "先独立思考，也可以在心里回答后查看解析。"}{" "}
        {draft.length > 0 && draft.length + "/8000"}
      </small>
    </section>
  );
}
