import { useRef, useState } from "react";
import { Copy, Check, Maximize2, X, WrapText } from "lucide-react";
import type { CodeLanguage } from "../../../../../../packages/contracts/question";
const tokenPattern =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b(?:const|let|var|function|return|async|await|if|else|for|while|try|catch|finally|class|new|throw|import|export|typeof|undefined|null|true|false|important)\b|\b\d+(?:\.\d+)?\b|<\/?[a-z][\w-]*|#[a-zA-Z][\w-]*|\.[a-zA-Z][\w-]*)/gi;
function highlight(line: string, lang: CodeLanguage) {
  if (lang === "text") return line;
  const pieces = line.split(tokenPattern);
  return pieces.map((p, i) => {
    if (i % 2 === 0) return p;
    let kind =
      p.startsWith("//") || p.startsWith("/*") || p.startsWith("<!--")
        ? "comment"
        : /^["'`]/.test(p)
          ? "string"
          : /^\d/.test(p)
            ? "number"
            : /^[<.#]/.test(p)
              ? "tag"
              : "keyword";
    return (
      <span key={i} className={"syntax-" + kind}>
        {p}
      </span>
    );
  });
}
export function CodeBlock({
  code,
  lang = "text",
  label = "示例代码",
}: {
  code: string;
  lang?: CodeLanguage;
  label?: string;
}) {
  const [wrap, setWrap] = useState(false),
    [copied, setCopied] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const renderCode = () => (
    <div
      className={"code-scroll " + (wrap ? "wrap" : "")}
      tabIndex={0}
      aria-label={label + "，可滚动"}
    >
      <pre>
        <code>
          {code.split("\n").map((line, i) => (
            <span className="code-line" key={i}>
              <span className="line-no" aria-hidden="true">
                {i + 1}
              </span>
              <span className="line-code">{highlight(line, lang)}</span>
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }
  return (
    <section className="code-block">
      <div className="code-toolbar">
        <span>{lang === "text" ? label : lang.toUpperCase()}</span>
        <div>
          <button
            aria-label={wrap ? "关闭自动换行" : "自动换行"}
            aria-pressed={wrap}
            onClick={() => setWrap((v) => !v)}
            title="自动换行"
          >
            <WrapText size={18} />
          </button>
          <button aria-label="复制代码" onClick={copy} title="复制代码">
            {copied ? <Check size={18} /> : <Copy size={18} />}
          </button>
          <button
            aria-label="全屏查看代码"
            onClick={() => dialog.current?.showModal()}
            title="全屏查看代码"
          >
            <Maximize2 size={18} />
          </button>
        </div>
      </div>
      {renderCode()}
      <dialog ref={dialog} className="code-dialog" aria-label="全屏代码">
        <div className="code-toolbar">
          <b>{label}</b>
          <button
            aria-label="关闭全屏代码"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        {renderCode()}
      </dialog>
    </section>
  );
}
