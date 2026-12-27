import { useEffect, useRef, useState } from "react";

export type DictationLanguage = "en-US" | "zh-CN";
type SpeechResult = {
  isFinal: boolean;
  0?: { transcript: string };
};
type SpeechEvent = {
  resultIndex: number;
  results: ArrayLike<SpeechResult>;
};
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: SpeechEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};
type Session = {
  recognition: Recognition;
  finals: Set<number>;
  received: boolean;
  stopping: boolean;
  idle?: ReturnType<typeof setTimeout>;
  total?: ReturnType<typeof setTimeout>;
  stop?: ReturnType<typeof setTimeout>;
};
type Phase = "idle" | "starting" | "listening" | "stopping";
const key = "bytey-dictation-language";
const fallback = "可使用系统键盘听写。";
function constructor() {
  const w = window as SpeechWindow;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}
function initialLanguage(): DictationLanguage {
  try {
    return localStorage.getItem(key) === "zh-CN" ? "zh-CN" : "en-US";
  } catch {
    return "en-US";
  }
}
function reason(error: string) {
  switch (error) {
    case "not-allowed":
    case "service-not-allowed":
      return "未获得听写权限，或系统听写未启用。";
    case "audio-capture":
      return "麦克风不可用。";
    case "network":
      return "浏览器语音识别暂时无法联网。";
    case "language-not-supported":
      return "当前语言暂不可识别。";
    case "no-speech":
      return "没有识别到语音。";
    default:
      return "语音输入暂不可用。";
  }
}
function release(session: Session, abort: boolean) {
  clearTimeout(session.idle);
  clearTimeout(session.total);
  clearTimeout(session.stop);
  const r = session.recognition;
  r.onstart = r.onresult = r.onerror = r.onend = null;
  if (abort) {
    try {
      r.abort();
    } catch {
      // The browser might already have ended the session.
    }
  }
}

/** Browser-managed speech recognition only; no app API or recording persistence. */
export function useDictation({
  onText,
  onBusy,
}: {
  onText: (text: string) => boolean;
  onBusy: (busy: boolean) => void;
}) {
  const [supported] = useState(() => Boolean(constructor()));
  const [language, setLanguage] = useState(initialLanguage);
  const [phase, setPhase] = useState<Phase>("idle");
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState("");
  const current = useRef<Session | null>(null);
  const latest = useRef({ onText, onBusy });
  latest.current = { onText, onBusy };
  const busy = phase !== "idle";

  function chooseLanguage(lang: DictationLanguage) {
    if (current.current) return;
    setLanguage(lang);
    setMessage("");
    try {
      localStorage.setItem(key, lang);
    } catch {
      // Restricted storage does not prevent dictation.
    }
  }
  function finish(session: Session, note = "", abort = false) {
    if (current.current !== session) return;
    current.current = null;
    release(session, abort);
    setPhase("idle");
    setPreview("");
    setMessage(note);
    latest.current.onBusy(false);
  }
  function stop() {
    const s = current.current;
    if (!s || s.stopping) return;
    s.stopping = true;
    clearTimeout(s.idle);
    clearTimeout(s.total);
    setPhase("stopping");
    setMessage("正在结束…");
    // Some implementations don't emit end after stop.
    s.stop = setTimeout(
      () => finish(s, s.received ? "" : "没有识别到语音。" + fallback, true),
      2500,
    );
    try {
      s.recognition.stop();
    } catch {
      finish(s, s.received ? "" : "语音输入暂不可用。" + fallback, true);
    }
  }
  function armIdle(s: Session) {
    clearTimeout(s.idle);
    s.idle = setTimeout(() => {
      if (current.current !== s) return;
      if (s.received) stop();
      else finish(s, "长时间未收到识别结果。" + fallback, true);
    }, 15000);
  }
  function start() {
    if (current.current) return;
    const SpeechRecognition = constructor();
    if (!SpeechRecognition) {
      setMessage(fallback);
      return;
    }
    let rec: Recognition;
    try {
      rec = new SpeechRecognition();
      rec.lang = language;
      rec.interimResults = true;
      rec.continuous = true;
    } catch {
      setMessage("语音输入暂不可用。" + fallback);
      return;
    }
    const s: Session = {
      recognition: rec,
      finals: new Set(),
      received: false,
      stopping: false,
    };
    current.current = s;
    setPhase("starting");
    setMessage("正在启动听写…");
    setPreview("");
    latest.current.onBusy(true);
    rec.onstart = () => {
      if (current.current !== s || s.stopping) return;
      setPhase("listening");
      setMessage("正在听写（由浏览器处理，可能联网）");
      armIdle(s);
    };
    rec.onresult = (event) => {
      if (current.current !== s) return;
      const interim: string[] = [];
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0]?.transcript.trim();
        if (!text) continue;
        if (!result.isFinal) {
          interim.push(text);
          continue;
        }
        if (s.finals.has(i)) continue;
        s.finals.add(i);
        s.received = true;
        if (!latest.current.onText(text)) {
          finish(s, "已达到输入字数上限。", true);
          return;
        }
      }
      setPreview(interim.join(" "));
      if (!s.stopping) armIdle(s);
    };
    rec.onerror = ({ error }) => {
      finish(s, reason(error) + fallback, true);
    };
    rec.onend = () => {
      finish(s, s.received ? "" : "没有识别到语音。" + fallback);
    };
    // No unbounded recording, and no automatic restarts or permission prompts.
    armIdle(s);
    s.total = setTimeout(stop, 120000);
    try {
      window.speechSynthesis?.cancel();
      rec.start();
    } catch {
      finish(s, "无法启动语音输入。" + fallback, true);
    }
  }
  useEffect(() => {
    function suspend() {
      const s = current.current;
      if (s && document.visibilityState === "hidden")
        finish(s, "听写已停止。", true);
    }
    document.addEventListener("visibilitychange", suspend);
    return () => {
      document.removeEventListener("visibilitychange", suspend);
      const s = current.current;
      if (s) {
        current.current = null;
        release(s, true);
        latest.current.onBusy(false);
      }
    };
  }, []);
  return {
    supported,
    language,
    chooseLanguage,
    phase,
    busy,
    message,
    preview,
    start,
    stop,
  };
}
