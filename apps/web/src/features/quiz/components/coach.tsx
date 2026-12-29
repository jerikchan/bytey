import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Markdown from "react-markdown";
import {
  ArrowUp,
  MessageCircle,
  Mic,
  Square,
  Volume2,
  X,
  MessagesSquare,
} from "lucide-react";
import type {
  Conversation,
  ReviewInput,
  Turn,
} from "../../../../../../packages/contracts/coach";
import type { Card } from "../../../lib/course";
import { play } from "../../../lib/course";
import {
  useDictation,
  type DictationLanguage,
} from "../../speaking/use-dictation";
import { useReply } from "./use-reply";
import "./coach.css";

export type CoachProps = Omit<ReviewInput, "conversation"> & {
  question: Card;
  review: string;
  disabled: boolean;
};
type Mode = "learn" | "interview";
type Room = { turns: Turn[]; draft: string; recap: string };
const empty = (): Room => ({ turns: [], draft: "", recap: "" });
const suggestions = ["为什么会这样？", "举一个反例", "换个条件考我"];

// Some models return structured feedback despite the prose instructions.
function formatRecap(text: string) {
  const raw = text.trim().replace(/^```(?:json)?\s*|\s*```$/gi, "");
  if (!raw.startsWith("{")) return text;
  try {
    const result = JSON.parse(raw);
    const sections = ["作答点评", "改进建议", "英文参考"].flatMap((label) =>
      typeof result?.[label] === "string"
        ? [`**${label}**\n\n${result[label]}`]
        : [],
    );
    return sections.length === 3 ? sections.join("\n\n") : text;
  } catch {
    return text;
  }
}

export function Coach({ disabled, ...props }: CoachProps) {
  const [mode, open] = useState<Mode | null>(null);
  const [rooms, setRooms] = useState({ learn: empty(), interview: empty() });
  return (
    <>
      <div className="coach-entry">
        <button disabled={disabled} onClick={() => open("learn")}>
          <MessageCircle size={17} />
          知识追问
        </button>
        <button disabled={disabled} onClick={() => open("interview")}>
          <MessagesSquare size={17} />
          模拟面试
        </button>
      </div>
      {mode &&
        createPortal(
          <Chat
            key={mode}
            {...props}
            mode={mode}
            room={rooms[mode]}
            update={(change) =>
              setRooms((prev) => ({
                ...prev,
                [mode]: { ...prev[mode], ...change },
              }))
            }
            close={() => open(null)}
          />,
          document.body,
        )}
    </>
  );
}

function Chat({
  question,
  review,
  mode,
  room,
  update,
  close,
  ...input
}: Omit<CoachProps, "disabled"> & {
  mode: Mode;
  room: Room;
  update: (changes: Partial<Room>) => void;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const { turns, draft, recap } = room;
  const { busy, partial, issue, generate, stop } = useReply();
  const [pending, setPending] = useState("");
  const interview = mode === "interview";
  const transcript = useRef(draft);
  transcript.current = draft;
  const voice = useDictation({
    onBusy: () => {},
    onText: (words) => {
      const next = [transcript.current, words].filter(Boolean).join(" ");
      transcript.current = next.slice(0, 2000);
      update({ draft: transcript.current });
      return next.length < 2000;
    },
  });
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const viewport = window.visualViewport;
    function fit() {
      if (!viewport || viewport.scale !== 1) return;
      el.style.setProperty("--visible-height", viewport.height + "px");
      el.style.setProperty("--visible-top", viewport.offsetTop + "px");
      if (follow.current && log.current)
        log.current.scrollTop = log.current.scrollHeight;
    }
    fit();
    viewport?.addEventListener("resize", fit);
    viewport?.addEventListener("scroll", fit);
    return () => {
      viewport?.removeEventListener("resize", fit);
      viewport?.removeEventListener("scroll", fit);
      window.speechSynthesis?.cancel();
      el.close();
    };
  }, []);
  useEffect(() => {
    if (follow.current && log.current)
      log.current.scrollTop = log.current.scrollHeight;
  }, [turns, partial, busy, issue, recap]);

  function send(action: Conversation["action"], text = draft.trim()) {
    if (busy || voice.busy || recap) return;
    const history = turns
      .slice(-6)
      .map((t) => ({ ...t, assistant: t.assistant.slice(0, 3200) }));
    let conversation: Conversation;
    if (action === "start") conversation = { action };
    else if (action === "finish") conversation = { action, history };
    else if (action === "reply")
      conversation = { action, history, message: text };
    else
      conversation = {
        action,
        history,
        message: text,
        review: review.slice(0, 2400),
      };
    const user = action === "learn" || action === "reply" ? text : "";
    follow.current = true;
    setPending(user);
    if (user) update({ draft: user });
    window.speechSynthesis?.cancel();
    void generate({ ...input, conversation }, (assistant) => {
      if (action === "finish") update({ recap: assistant });
      else update({ turns: [...turns, { user, assistant }], draft: "" });
    });
  }
  const title = interview ? "模拟面试" : "知识追问";
  const opening = interview && !turns.length;
  return (
    <dialog
      ref={dialog}
      className="coach-chat"
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div className="coach-layout">
        <header className="row">
          <div>
            <small>
              {input.qid} · {question.title}
            </small>
            <h2>{title}</h2>
          </div>
          <button aria-label="关闭对话" onClick={close}>
            <X size={22} />
          </button>
        </header>
        <div
          className="coach-log"
          ref={log}
          onScroll={(e) => {
            const el = e.currentTarget;
            follow.current =
              el.scrollHeight - el.scrollTop - el.clientHeight < 64;
          }}
        >
          <details className="coach-source">
            <summary>查看原题{input.answer ? "和我的作答" : ""}</summary>
            <div lang="en">{question.en}</div>
            {question.code && <pre>{question.code}</pre>}
            {input.answer && <div>我的作答 · {input.answer}</div>}
          </details>
          {!interview && review && <Bubble label="本题复盘" text={review} />}
          {!turns.length && !busy && (
            <div className="coach-intro">
              <h3>
                {interview ? "准备好用英语回答了吗？" : "想把哪一点弄明白？"}
              </h3>
              <div>
                {interview
                  ? "我会围绕本题一次问一个英文问题，再根据你的回答追问。答完第一轮后，随时可以结束并查看点评。"
                  : "可以直接问原理、对比两种写法，或让我用新例子考你。"}
              </div>
              {!interview && (
                <div className="coach-chips">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      disabled={voice.busy || !!draft}
                      onClick={() => send("learn", s)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          {turns.map((turn, i) => (
            <div key={i}>
              {turn.user && <Bubble self label="你" text={turn.user} />}
              <Bubble
                label={interview ? "面试官 · 第 " + (i + 1) + " 问" : "Bytey"}
                text={turn.assistant}
                listen={interview && !voice.busy && !busy}
              />
            </div>
          ))}
          {recap && <Bubble label="面试点评" text={formatRecap(recap)} />}
          {busy && pending && <Bubble self label="你" text={pending} />}
          {partial && (
            <Bubble label={busy ? "生成中" : "未完成"} text={partial} />
          )}
          <div role="status" className="coach-note">
            {issue || (busy && !partial ? "正在思考…" : "")}
          </div>
        </div>
        <footer>
          {busy ? (
            <button className="coach-primary" onClick={stop}>
              <Square size={14} fill="currentColor" />
              停止生成
            </button>
          ) : recap ? (
            <button className="coach-primary" onClick={() => update(empty())}>
              再练一轮
            </button>
          ) : opening ? (
            <button className="coach-primary" onClick={() => send("start")}>
              开始英文面试
            </button>
          ) : (
            <>
              <div className="coach-tools">
                {voice.supported && (
                  <>
                    <select
                      aria-label="对话听写语言"
                      value={voice.language}
                      disabled={voice.busy}
                      onChange={(e) =>
                        voice.chooseLanguage(
                          e.target.value as DictationLanguage,
                        )
                      }
                    >
                      <option value="en-US">EN</option>
                      <option value="zh-CN">中文</option>
                    </select>
                    <button
                      disabled={voice.phase === "stopping"}
                      onClick={() => {
                        window.speechSynthesis?.cancel();
                        voice.busy ? voice.stop() : voice.start();
                      }}
                    >
                      <Mic size={16} />
                      {voice.busy ? "停止听写" : "语音输入"}
                    </button>
                  </>
                )}
                {interview && turns.length > 1 && (
                  <button
                    disabled={voice.busy || !!draft.trim()}
                    onClick={() => send("finish")}
                  >
                    结束并点评
                  </button>
                )}
              </div>
              {(voice.preview || voice.message) && (
                <div className="coach-note" role="status">
                  {voice.preview || voice.message}
                </div>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (draft.trim()) send(interview ? "reply" : "learn");
                }}
              >
                <textarea
                  aria-label={interview ? "你的面试回答" : "你的追问"}
                  value={draft}
                  rows={2}
                  readOnly={voice.busy}
                  maxLength={2000}
                  placeholder={
                    interview ? "Answer in English…" : "继续问这个知识点…"
                  }
                  onChange={(e) => update({ draft: e.target.value })}
                  onKeyDown={(e) => {
                    if (
                      (e.ctrlKey || e.metaKey) &&
                      e.key === "Enter" &&
                      !e.nativeEvent.isComposing
                    )
                      e.currentTarget.form?.requestSubmit();
                  }}
                />
                <button
                  aria-label="发送"
                  className="coach-send"
                  disabled={!draft.trim() || voice.busy}
                >
                  <ArrowUp size={22} />
                </button>
              </form>
            </>
          )}
          <small>
            {voice.busy
              ? "浏览器听写可能联网，确认文字后再发送。"
              : "AI 参考 · 每次发送本题与最近 6 轮，切题后清空"}
          </small>
        </footer>
      </div>
    </dialog>
  );
}

function Bubble({
  label,
  text,
  self,
  listen,
}: {
  label: string;
  text: string;
  self?: boolean;
  listen?: boolean;
}) {
  return (
    <div className={"coach-bubble" + (self ? " mine" : "")}>
      <div className="coach-label">
        {label}
        {listen && (
          <button aria-label={"朗读" + label} onClick={() => play(text)}>
            <Volume2 size={17} />
          </button>
        )}
      </div>
      <div
        lang={listen ? "en" : undefined}
        className={self ? undefined : "coach-text"}
      >
        {self || label === "生成中" || label === "未完成" ? (
          text
        ) : (
          <Markdown
            skipHtml
            allowedElements={[
              "p",
              "strong",
              "em",
              "ol",
              "ul",
              "li",
              "pre",
              "code",
              "blockquote",
              "h1",
              "h2",
              "h3",
              "h4",
              "hr",
              "br",
            ]}
            unwrapDisallowed
          >
            {text}
          </Markdown>
        )}
      </div>
    </div>
  );
}
