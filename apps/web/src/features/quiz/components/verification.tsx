import { useEffect, useRef, useState } from "react";
import { Play, RotateCcw, ShieldCheck } from "lucide-react";
// No same-origin, no scripts for HTML. A strict CSP also denies all network
// resources; remove navigation and resource attributes as defense in depth.
export function htmlPreview(code: string) {
  const template = document.createElement("template");
  template.innerHTML = code;
  const doc = template.content;
  for (const el of doc.querySelectorAll(
    "script,iframe,frame,object,embed,link,meta,base,portal",
  ))
    el.remove();
  for (const el of doc.querySelectorAll("*"))
    for (const attr of [...el.attributes]) {
      if (
        /^on/i.test(attr.name) ||
        /^(?:href|src|srcset|action|formaction|poster|ping|xlink:href|background)$/i.test(
          attr.name,
        )
      )
        el.removeAttribute(attr.name);
    }
  return (
    "<!doctype html><html><head><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'; object-src 'none'\">" +
    "</head><body>" +
    template.innerHTML +
    "</body></html>"
  );
}
// Source is constant, user code is posted as data, not interpolated into srcdoc.
// The opaque sandbox frame owns the Blob Worker; CSP blocks external network,
// nested remote scripts and storage access. Parent validates frame source and
// nonce, and removing the frame cancels its workers.
const workerSource = `
const send=self.postMessage.bind(self),later=setTimeout.bind(self);
let limit=0;
const stringify=x=>{try{if(typeof x==="string")return x;if(x===undefined)return "undefined";if(typeof x==="bigint")return String(x)+"n";if(typeof x==="function")return String(x);if(x instanceof Error)return x.name+": "+x.message;return JSON.stringify(x)??String(x)}catch{return String(x)}};
const log=(kind,args)=>{if(limit++>=60)return;send({kind:"log",level:kind,text:args.map(stringify).join(" ").slice(0,1500)})};
for(const k of ["log","info","warn","error","debug"])console[k]=(...a)=>log(k,a);
self.addEventListener("unhandledrejection",e=>{log("error",[e.reason]);e.preventDefault()});
self.addEventListener("error",e=>{log("error",[e.message]);e.preventDefault()});
self.onmessage=e=>{try{new Function(e.data)()}catch(err){log("error",[err])}later(()=>send({kind:"done"}),650)};
`;
const frameScript = `
const channel="bytey-runner";
let started=false;
addEventListener("message",e=>{
 if(started||e.source!==parent||e.data?.channel!==channel||e.data?.kind!=="run"||typeof e.data.code!=="string"||e.data.code.length>4000)return;
 started=true;const token=e.data.token;
 const reply=x=>parent.postMessage({channel,token,...x},"*");
 let worker;let finished=false;let url;let timer;let count=0;
 const finish=kind=>{if(finished)return;finished=true;clearTimeout(timer);worker?.terminate();if(url)URL.revokeObjectURL(url);reply({kind})};
 try{url=URL.createObjectURL(new Blob([${JSON.stringify(workerSource)}],{type:"text/javascript"}));worker=new Worker(url);
 worker.onmessage=e=>{if(e.data?.kind==="done")finish("done");else if(e.data?.kind==="log"&&typeof e.data.text==="string"&&count++<60)reply({kind:"log",level:typeof e.data.level==="string"?e.data.level.slice(0,20):"log",text:e.data.text.slice(0,1500)})};
 worker.onerror=()=>finish("error");timer=setTimeout(()=>finish("timeout"),1800);worker.postMessage(e.data.code);
 }catch(e){finish("error")}
});
parent.postMessage({channel,kind:"ready"},"*");
`;
const runnerDoc =
  "<!doctype html><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:; connect-src 'none'; form-action 'none'; base-uri 'none'\"><script>" +
  frameScript.replace(/<\/script/gi, "<\\/script") +
  "<\/script>";
type Log = { level: string; text: string };
export default function Verification({
  code,
  kind,
}: {
  code: string;
  kind: "html" | "javascript";
}) {
  const [open, setOpen] = useState(false),
    [run, setRun] = useState(0),
    [status, setStatus] = useState(""),
    [logs, setLogs] = useState<Log[]>([]);
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    if (!run || kind !== "javascript") return;
    const token = crypto.randomUUID();
    let sent = false,
      finished = false;
    const stop = (s: string) => {
      if (finished) return;
      finished = true;
      setStatus(s);
      setOpen(false);
    };
    const listener = (e: MessageEvent) => {
      if (
        e.source !== frame.current?.contentWindow ||
        e.data?.channel !== "bytey-runner"
      )
        return;
      if (e.data.kind === "ready" && !sent) {
        sent = true;
        frame.current?.contentWindow?.postMessage(
          { channel: "bytey-runner", kind: "run", token, code },
          "*",
        );
        return;
      }
      if (e.data.token !== token || finished) return;
      if (e.data.kind === "log" && typeof e.data.text === "string")
        setLogs((p) =>
          p.length >= 60
            ? p
            : [
                ...p,
                {
                  level: String(e.data.level),
                  text: e.data.text.slice(0, 1500),
                },
              ],
        );
      else if (e.data.kind === "done") stop("验证完成");
      else if (e.data.kind === "timeout") stop("运行超时，已终止");
      else if (e.data.kind === "error") stop("无法启动隔离运行环境");
    };
    window.addEventListener("message", listener);
    const watchdog = setTimeout(() => stop("运行超时，已终止"), 3000);
    // Load only after listeners have been attached.
    setOpen(true);
    return () => {
      window.removeEventListener("message", listener);
      clearTimeout(watchdog);
    };
  }, [run, code, kind]);
  function start() {
    setLogs([]);
    setStatus("运行中…");
    setOpen(false);
    setRun((x) => x + 1);
  }
  return (
    <section className="verification">
      <div className="verification-head">
        <ShieldCheck size={18} />
        <b>{kind === "html" ? "隔离 HTML/CSS 预览" : "隔离 JavaScript 验证"}</b>
        <button
          className="link"
          onClick={() => (kind === "html" ? setOpen((v) => !v) : start())}
          disabled={kind === "javascript" && status === "运行中…"}
        >
          {kind === "html" ? (
            open ? (
              "收起预览"
            ) : (
              "查看渲染"
            )
          ) : status ? (
            <>
              <RotateCcw size={16} /> 再次运行
            </>
          ) : (
            <>
              <Play size={16} /> 运行代码
            </>
          )}
        </button>
      </div>
      {kind === "html" ? (
        <>
          {open && (
            <iframe
              sandbox=""
              title="HTML/CSS 隔离渲染"
              srcDoc={htmlPreview(code)}
              className="html-preview"
            />
          )}
          <small>仅渲染静态 HTML 与 CSS，禁用脚本、网络和页面外访问。</small>
        </>
      ) : (
        <>
          {open && (
            <iframe
              ref={frame}
              key={run}
              sandbox="allow-scripts"
              title="JS 隔离执行器"
              srcDoc={runnerDoc}
              hidden
            />
          )}
          {status && (
            <div className="run-result" role="status">
              <b>{status}</b>
              {logs.length
                ? logs.map((l, i) => (
                    <pre
                      className={l.level === "error" ? "log-error" : ""}
                      key={i}
                    >
                      {l.text}
                    </pre>
                  ))
                : status !== "运行中…" && <p>未捕获控制台输出。</p>}
            </div>
          )}
          <small>
            仅验证题目中标记为可运行的独立 JavaScript；捕获约 650ms
            内的输出，最长约 3 秒。没有 DOM、网络或自动判题。
          </small>
        </>
      )}
    </section>
  );
}
