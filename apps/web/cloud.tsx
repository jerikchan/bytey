import { useState, useRef, useEffect } from "react";
import { useMutation, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Cloud, KeyRound, RefreshCw, ArrowRight, History } from "lucide-react";
import { init, date } from "./course";
import type { StudyManifest } from "../../packages/contracts/study-read";
import {
  api,
  rpc,
  queryClient,
  sessionOptions,
  request,
  catalogOptions,
  studyIndexOptions,
} from "../../packages/query/client";
import {
  apply,
  reconcile,
  type Study,
  type Change,
  type Action,
} from "../../packages/contracts/study";
const guestKey = "bytey-3-guest";
function guest(manifest: StudyManifest): Study {
  try {
    return reconcile(
      { ...init, ...JSON.parse(localStorage.getItem(guestKey) || "{}") },
      manifest.epochs,
      manifest.units.length,
    );
  } catch {
    return init;
  }
}
export function useStudy(manifest: StudyManifest | undefined, inQuiz: boolean) {
  const session = useQuery(sessionOptions);
  const user = session.data;
  const revision = manifest?.revision;
  const study = useQuery({
    queryKey: ["study", user?.id ?? "guest", revision],
    queryFn: async () =>
      user
        ? (await rpc.sync({ member: user.id, events: [] })).p
        : guest(manifest!),
    enabled: session.isSuccess && !!manifest,
    networkMode: "always",
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
  const ready = session.isSuccess && study.isSuccess;
  const [local, set] = useState<Study>(),
    [warn, warning] = useState(false),
    [notice, inform] = useState(""),
    [busy, working] = useState(false);
  const p: Study = local ?? study.data ?? init;
  const progressError = session.isError || study.isError;
  const retryProgress = () =>
    session.isError ? session.refetch() : study.refetch();
  const pending = useRef<Change[]>([]),
    lock = useRef(false);
  const { mutateAsync } = useMutation(api.sync.mutationOptions({ retry: 1 }));
  async function sync() {
    if (!ready || !user || lock.current) return;
    lock.current = true;
    working(true);
    try {
      do {
        const events = pending.current.slice(0, 40);
        const res = await mutateAsync({ member: user.id, events });
        pending.current.splice(0, events.length);
        if (!pending.current.length) set(res.p);
      } while (pending.current.length);
      inform("");
    } catch {
      inform("尚有数据未同步，请检查登录或网络后点击立即同步。");
    } finally {
      working(false);
      lock.current = false;
    }
  }
  const wasInQuiz = useRef(false);
  const currentGame = useRef(inQuiz);
  currentGame.current = inQuiz;
  useEffect(() => {
    let cancelled = false;
    const refresh = async () => {
      if (!revision || document.hidden || inQuiz || pending.current.length)
        return;
      try {
        const rev = await queryClient.fetchQuery(catalogOptions);
        if (rev !== revision) {
          if (
            !cancelled &&
            !pending.current.length &&
            document.visibilityState === "visible" &&
            !currentGame.current
          )
            location.reload();
        }
      } catch {
        /* Keep the currently displayed release. */
      }
    };
    const leave = (e: BeforeUnloadEvent) => {
      if (pending.current.length) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    const timer = setInterval(refresh, 60000);
    // No duplicate catalog request on initial mount. Poll/visibility/quiz exit.
    if (wasInQuiz.current && !inQuiz) void refresh();
    wasInQuiz.current = inQuiz;
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("beforeunload", leave);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("beforeunload", leave);
    };
  }, [inQuiz, revision]);
  function record(action: Action) {
    if (!ready || !manifest) return;
    const event: Change = {
      ...action,
      at: Date.now(),
      key: crypto.randomUUID(),
      day: date(),
    };
    const local = apply(
      p,
      event,
      action.kind === "answer" ? manifest.epochs[action.id] : 1,
    );
    set(local);
    if (!user) {
      try {
        localStorage.setItem(guestKey, JSON.stringify(local));
      } catch {
        warning(true);
      }
      return;
    }
    pending.current.push(event);
    void sync();
  }
  async function logout() {
    if (pending.current.length) throw Error("请先同步未保存的作答");
    await request("auth/sign-out", {});
    if (user)
      await import("./recorder")
        .then((m) => m.eraseUserClips(user.id))
        .catch(() => {});
    queryClient.clear();
    location.replace("/");
  }
  return {
    p,
    record,
    warn,
    user,
    busy,
    notice,
    ready,
    progressError,
    retryProgress,
    status: busy ? "同步中…" : notice ? "待同步" : "已同步",
    sync,
    logout,
    dismiss: () => inform(""),
  };
}
export type Cloud = ReturnType<typeof useStudy>;
export function Account({ cloud: c }: { cloud: Cloud }) {
  const [mode, view] = useState(""),
    [msg, note] = useState(""),
    [busy, wait] = useState(false);
  async function submit(fn: () => Promise<void>) {
    wait(true);
    note("");
    try {
      await fn();
    } catch (e) {
      note((e as Error).message);
    } finally {
      wait(false);
    }
  }
  if (!c.ready)
    return (
      <div className="sync-box" role="status">
        {c.progressError ? (
          <>
            <p>暂时无法读取学习进度。</p>
            <button className="link" onClick={c.retryProgress}>
              重试
            </button>
          </>
        ) : (
          "正在读取账号与学习进度…"
        )}
      </div>
    );
  return (
    <div className="sync-box">
      <div className="cloud-head">
        <span className="cloud-icon">{c.user ? <Cloud /> : <KeyRound />}</span>
        <div>
          <b>{c.user?.name || "云端学习档案"}</b>
          <small>{c.user ? c.status : "游客记录仅保存在当前浏览器。"}</small>
        </div>
      </div>
      {c.notice && <p role="status">{c.notice}</p>}
      {c.user ? (
        <>
          <div className="cloud-actions">
            <button disabled={busy || c.busy} onClick={() => c.sync()}>
              <RefreshCw size={16} />
              立即同步
            </button>
            <button disabled={busy || c.busy} onClick={() => submit(c.logout)}>
              退出登录
            </button>
          </div>
          <a href="/admin/" className="link">
            题库管理 <ArrowRight size={16} />
          </a>
        </>
      ) : mode ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const fields = Object.fromEntries(new FormData(e.currentTarget));
            void submit(async () => {
              await request("auth/" + mode + "/email", fields);
              location.replace("/");
            });
          }}
        >
          {mode === "sign-up" && (
            <label>
              学习昵称
              <input name="name" required maxLength={24} />
            </label>
          )}
          <label>
            邮箱
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label>
            密码
            <input
              name="password"
              type="password"
              autoComplete={
                mode === "sign-up" ? "new-password" : "current-password"
              }
              minLength={10}
              required
              placeholder="至少 10 位"
            />
          </label>
          <div className="cloud-actions">
            <button type="button" onClick={() => view("")}>
              取消
            </button>
            <button className="cloud-primary" disabled={busy}>
              {mode === "sign-up" ? "创建账号" : "登录"}
            </button>
          </div>
        </form>
      ) : (
        <div className="cloud-actions">
          <button className="cloud-primary" onClick={() => view("sign-up")}>
            邮箱注册
          </button>
          <button onClick={() => view("sign-in")}>邮箱登录</button>
        </div>
      )}
      {msg && <p role="alert">{msg}</p>}
    </div>
  );
}
export function Insights({
  cloud: c,
  launch,
  revision,
}: {
  revision: number;
  cloud: Cloud;
  launch: (ids: string[], title: string) => void;
}) {
  const [history, show] = useState<Change[]>([]),
    [hint, setHint] = useState("");
  const { data } = useSuspenseQuery(studyIndexOptions(revision));
  const cards = Object.fromEntries(data.items.map((q) => [q.id, q]));
  const list = Object.entries(c.p.review || {}).filter(([id]) => cards[id]);
  const due = list
    .filter(([, r]) => r.due <= Date.now())
    .sort((a, b) => a[1].due - b[1].due)
    .map(([id]) => id);
  const total = list.reduce((s, [, r]) => s + r.tries, 0),
    ok = list.reduce((s, [, r]) => s + r.hits, 0);
  return (
    <section className="panel insights">
      <div className="row">
        <h2>间隔复习</h2>
        <span>{due.length} 题到期</span>
      </div>
      <p>
        {total
          ? "近况 · " + total + " 次作答，答对或自评掌握 " + ok + " 次。"
          : "完成练习后，这里会为你安排复习。"}{" "}
        答错 10 分钟后复习，答对后间隔逐步延长到 30 天。
      </p>
      {due.length > 0 && (
        <button
          className="cta"
          onClick={() => launch(due.slice(0, 10), "到期复习")}
        >
          复习 {Math.min(10, due.length)} 题
        </button>
      )}
      {c.user && (
        <button
          className="link"
          onClick={async () => {
            if (history.length) return show([]);
            try {
              await c.sync();
              const rows = await queryClient.fetchQuery({
                ...api.history.queryOptions({ input: { member: c.user!.id } }),
                staleTime: 0,
              });
              show(rows);
              setHint(rows.length ? "" : "还没有云端作答记录");
            } catch {
              setHint("请联网登录后查看");
            }
          }}
        >
          <History size={18} />
          {history.length ? "收起记录" : "最近 30 次云端作答"}
        </button>
      )}
      {hint && <small>{hint}</small>}
      {history.map(
        (e) =>
          e.kind === "answer" && (
            <div className="history-line" key={e.key}>
              <span>
                {e.ok ? "✓" : "×"} {cards[e.id]?.title || e.id}
              </span>
              <small>
                {e.day} · {e.oral ? "自评" : Math.round(e.ms / 1000) + " 秒"}
              </small>
            </div>
          ),
      )}
    </section>
  );
}
