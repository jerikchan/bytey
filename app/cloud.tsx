"use client";
import { useState, useRef, useEffect } from "react";
import { eraseUserClips } from "./recorder";
import { Providers } from "./providers";
import type { Provider } from "../shared/oauth";
import Dexie, { type Table } from "dexie";
import {
  Cloud,
  CloudOff,
  Copy,
  KeyRound,
  RefreshCw,
  ArrowRight,
  History,
  CheckCircle2,
} from "lucide-react";
import { init, date, installUpdates, cards } from "./course";
import {
  rpc,
  request,
  identity,
  queryClient,
  api,
  type Library,
} from "../shared/client";
import type { Identity } from "../shared/contracts";
import { apply, type Action, type Change, type Study } from "../shared/study";
type Cache = { id: string; p: Study; rev: number; pending: Change[] };
class Storage extends Dexie {
  profiles!: Table<Cache, string>;
  library!: Table<Library, string>;
  constructor() {
    super("bytey-v2");
    this.version(1).stores({ profiles: "id", library: "" });
  }
}
const messages: Record<string, string> = {
  "signed-in": "登录成功，已连接云端档案。",
  linked: "绑定成功，下次可直接使用该账号登录。",
  failed: "授权失败，请重新登录或稍后再试。",
  expired: "授权已过期或登录状态已更改，请重新发起授权。",
  cancelled: "已取消授权，原档案保持不变。",
  conflict: "账号已绑定，无法覆盖其他绑定。请确认选择的账号。",
  mismatch: "该账号未绑定到当前档案，请选择原账号。",
};
const guestKey = "bytey-1",
  who = "bytey-profile-v2";
let storage: Storage;
const db = () => (storage ??= new Storage());
const empty = (id: string): Cache => ({ id, p: init, rev: -1, pending: [] });
const isSite = () => location.protocol !== "file:";
async function content(signal: () => boolean) {
  try {
    const cached = await db().library.get("public");
    if (cached && signal()) installUpdates(cached.items);
    if (!navigator.onLine || !isSite()) return;
    const fresh = await request<Library>(
      "library?rev=" + (cached?.revision ?? 0),
    );
    if (fresh.items) {
      await db().library.put(fresh, "public");
      if (signal()) installUpdates(fresh.items);
    }
  } catch {
    /* The bundled course is the offline baseline. */
  }
}
function guest(): Study {
  const p = {
    ...init,
    ...JSON.parse(
      localStorage.getItem(guestKey) ??
        localStorage.getItem("bytetrail-1") ??
        "{}",
    ),
  };
  if (
    !Array.isArray(p.done) ||
    !Array.isArray(p.saved) ||
    !Array.isArray(p.wrong) ||
    !p.days ||
    !Number.isInteger(p.unit) ||
    p.unit < 0 ||
    p.unit > 7
  )
    throw Error("invalid progress");
  return p;
}
export function useStudy(inQuiz: boolean) {
  const [p, set] = useState<Study>(init),
    [notice, inform] = useState(""),
    [ready, loaded] = useState(false),
    [warn, warning] = useState(false),
    [user, identify] = useState<Identity | null>(null),
    [status, show] = useState("本机练习"),
    [busy, working] = useState(false);
  const current = useRef<Identity | null>(null),
    state = useRef<Study>(init),
    lock = useRef(false),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined),
    active = useRef(inQuiz),
    queued = useRef(false);
  active.current = inQuiz;
  const display = (v: Study) => {
    state.current = v;
    set(v);
  };
  const useUser = (u: Identity | null) => {
    current.current = u;
    identify(u);
  };
  function schedule(wait = 750) {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void sync(), wait);
  }
  async function sync() {
    const u = current.current;
    if (!u) return;
    if (!navigator.onLine) {
      show("离线 · 等待同步");
      return;
    }
    if (lock.current) {
      queued.current = true;
      return;
    }
    lock.current = true;
    working(true);
    show("同步中…");
    try {
      let more = true;
      while (more && current.current?.id === u.id) {
        const cache = (await db().profiles.get(u.id)) ?? empty(u.id);
        const events = cache.pending.slice(0, 40);
        const remote = await rpc.sync({ member: u.id, events });
        if (current.current?.id !== u.id) return;
        await db().transaction("rw", db().profiles, async () => {
          const latest = (await db().profiles.get(u.id)) ?? empty(u.id);
          if (latest.rev > remote.rev) {
            more = !!latest.pending.length;
            display(latest.p);
            return;
          }
          const pending = latest.pending.filter(
            (e) => !events.some((x) => x.key === e.key),
          );
          const merged = pending.reduce(apply, remote.p);
          await db().profiles.put({
            id: u.id,
            p: merged,
            rev: remote.rev,
            pending,
          });
          if (current.current?.id === u.id) display(merged);
          more = !!pending.length;
        });
      }
      show("已同步");
    } catch (err) {
      if (current.current?.id !== u.id) return;
      if ((err as any).code === "CONFLICT") {
        show("正在合并进度");
        schedule(800);
      } else {
        let expired = false;
        try {
          expired = (await identity())?.id !== u.id;
        } catch {}
        show(expired ? "登录已失效，请重新登录" : "待同步 · 点击重试");
        if (!expired && navigator.onLine) schedule(60000);
      }
    } finally {
      lock.current = false;
      working(false);
      if (queued.current) {
        queued.current = false;
        schedule();
      }
    }
  }
  useEffect(() => {
    let live = true;
    async function start() {
      try {
        let u: Identity | null = JSON.parse(
          localStorage.getItem(who) || "null",
        );
        const params = new URL(location.href);
        const result = params.searchParams.get("oauth");
        if (result && Object.hasOwn(messages, result)) {
          if (result === "signed-in" || result === "linked") {
            let account: Identity | null;
            try {
              account = await identity();
            } catch {
              if (live) inform("网络连接失败，请联网后刷新此页完成登录。");
              account = null;
            }
            if (!live) return;
            if (account) {
              u = account;
              localStorage.setItem(who, JSON.stringify(account));
              queryClient.clear();
              inform(messages[result]);
            } else inform("请检查网络与 Cookie 设置，刷新后重试。");
          } else if (live) inform(messages[result]);
        }
        const initial = u
          ? ((await db().profiles.get(u.id))?.p ?? init)
          : guest();
        if (!live) return;
        useUser(u);
        display(initial);
        if (u) {
          show("待同步");
          schedule(0);
        }
      } catch {
        warning(true);
      }
      if (live) loaded(true);
    }
    void start();
    const refresh = () => {
      if (document.hidden) return;
      void content(() => live && !active.current).then(() => {
        if (live && !active.current) display({ ...state.current });
      });
      if (current.current) schedule(50);
    };
    const storageChanged = (e: StorageEvent) => {
      if (e.key === who) location.reload();
    };
    refresh();
    window.addEventListener("storage", storageChanged);
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      live = false;
      clearTimeout(timer.current);
      window.removeEventListener("online", refresh);
      window.removeEventListener("storage", storageChanged);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  function record(action: Action) {
    if (!ready) return;
    const at = Date.now();
    const event: Change = {
      ...action,
      day: date(),
      key: crypto.randomUUID(),
      at,
    };
    const next = apply(state.current, event),
      u = current.current;
    display(next);
    if (!u) {
      try {
        if (!warn) localStorage.setItem(guestKey, JSON.stringify(next));
      } catch {
        warning(true);
      }
      return;
    }
    show("待同步");
    db()
      .transaction("rw", db().profiles, async () => {
        const cache = (await db().profiles.get(u.id)) ?? empty(u.id);
        cache.p = apply(cache.p, event);
        cache.pending.push(event);
        await db().profiles.put(cache);
      })
      .then(() => schedule())
      .catch(() => warning(true));
  }
  async function authorize(provider: Provider, resume: boolean) {
    if (!navigator.onLine) throw Error("请联网后重试");
    await db().open();
    const u = current.current;
    const input = u
      ? { provider, intent: resume ? "resume" : "link", member: u.id }
      : { provider, intent: "login", p: state.current };
    const { url } = await request<{ url: string }>("auth/oauth/start", input);
    const dest = new URL(url);
    if (
      dest.origin !==
      (provider === "github"
        ? "https://github.com"
        : "https://accounts.google.com")
    )
      throw Error("授权地址无效");
    location.assign(dest.href);
  }
  async function login(key: string, name?: string) {
    await db().open();
    if (name !== undefined && !name.trim()) throw Error("请填写昵称");
    const u = await request<Identity>("auth/login", {
      key: key.trim(),
      create: name ? { name, p: state.current } : undefined,
    });
    const saved = await db().profiles.get(u.id);
    queryClient.clear();
    localStorage.setItem(who, JSON.stringify(u));
    useUser(u);
    display(saved?.p ?? (name ? state.current : init));
    show("同步中…");
    await sync();
  }
  async function logout() {
    const u = current.current;
    if (!u) return;
    if ((await db().profiles.get(u.id))?.pending.length)
      throw Error("本机还有待同步记录，请先完成同步或重新登录。");
    await request("auth/logout", {});
    dismiss();
    useUser(null);
    localStorage.removeItem(who);
    queryClient.clear();
    await db().profiles.delete(u.id);
    await eraseUserClips(u.id).catch(() => warning(true));
    display(guest());
    show("本机练习");
  }
  function dismiss() {
    inform("");
    const url = new URL(location.href);
    if (url.searchParams.has("oauth")) {
      url.searchParams.delete("oauth");
      window.history.replaceState(window.history.state, "", url);
    }
  }
  return {
    p,
    ready,
    warn,
    user,
    status,
    busy,
    login,
    logout,
    sync,
    record,
    authorize,
    notice,
    dismiss,
  };
}
type Cloud = ReturnType<typeof useStudy>;
function generate() {
  return (
    "BY2-" +
    Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("")
  );
}
export function Account({ cloud: c }: { cloud: Cloud }) {
  const [mode, setMode] = useState(""),
    [key, setKey] = useState(""),
    [name, setName] = useState(""),
    [msg, note] = useState(""),
    [busy, block] = useState(false),
    [copied, copy] = useState(false),
    [confirmed, check] = useState(false);
  function view(v: string) {
    setMode(v);
    setKey(v === "create" ? generate() : "");
    note("");
    copy(false);
    check(false);
  }
  async function submit(fn: () => Promise<void>) {
    block(true);
    note("");
    try {
      await fn();
      view("");
    } catch (e) {
      note((e as Error).message);
    } finally {
      block(false);
    }
  }
  return (
    <div className="sync-box">
      <div className="cloud-head">
        <span className="cloud-icon">{c.user ? <Cloud /> : <KeyRound />}</span>
        <div>
          <b>{c.user?.name || "云端学习档案"}</b>
          <small>{c.user ? c.status : "在手机和电脑上接着练。"}</small>
        </div>
      </div>
      {c.notice && (
        <p className="auth-note" role="status">
          {c.notice}
        </p>
      )}
      {!mode &&
        (!c.user ? (
          <div className="cloud-actions">
            <button
              className="cloud-primary"
              disabled={!c.ready || c.warn}
              onClick={() => view("create")}
            >
              启用云同步
            </button>
            <button onClick={() => view("login")}>已有密钥</button>
          </div>
        ) : (
          <>
            <div className="cloud-actions">
              <button disabled={busy || c.busy} onClick={() => c.sync()}>
                <RefreshCw size={16} />
                立即同步
              </button>
              <button
                disabled={busy || c.busy}
                onClick={() => submit(c.logout)}
              >
                退出登录
              </button>
            </div>
            {c.status.includes("失效") && (
              <button className="link" onClick={() => view("login")}>
                重新登录
              </button>
            )}
            <small>退出后返回原来的游客进度。</small>

            <a href="/admin/" className="link">
              题库管理 <ArrowRight size={16} />
            </a>
          </>
        ))}
      {!mode && c.ready && isSite() && (
        <Providers
          id={c.user?.id}
          disabled={busy || c.busy || c.warn}
          begin={c.authorize}
        />
      )}
      {mode && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submit(() =>
              c.login(key, mode === "create" ? name.trim() : undefined),
            );
          }}
        >
          {mode === "create" ? (
            <>
              <label>
                学习昵称
                <input
                  placeholder="例如 Eric"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  maxLength={24}
                />
              </label>
              <p>
                将本机已有的学习进度和收藏复制到新档案。密钥只显示这一次，遗失无法找回，持有者可以访问你的档案。
              </p>
              <code>{key}</code>
              <button
                type="button"
                className="link"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(key);
                    copy(true);
                  } catch {
                    note("请长按密钥复制");
                  }
                }}
              >
                <Copy size={16} />
                {copied ? "已复制" : "复制密钥"}
              </button>
              <label className="ack">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(e) => check(e.target.checked)}
                />
                我已将密钥保存在安全的地方
              </label>
            </>
          ) : (
            <>
              <label>
                同步密钥
                <input
                  autoComplete="off"
                  type="password"
                  placeholder="BY2-…"
                  value={key}
                  required
                  onChange={(e) => setKey(e.target.value)}
                />
              </label>
              <small>登录后显示云端档案，本机游客记录单独保留。</small>
            </>
          )}
          <div className="cloud-actions">
            <button type="button" disabled={busy} onClick={() => view("")}>
              取消
            </button>
            <button
              className="cloud-primary"
              disabled={
                busy ||
                !key.trim() ||
                (mode === "create" && (!confirmed || !name.trim()))
              }
              type="submit"
            >
              {busy ? "请稍候…" : mode === "create" ? "创建并同步" : "登录"}
            </button>
          </div>
        </form>
      )}
      {msg && <p role="alert">{msg}</p>}
    </div>
  );
}
export function Insights({
  cloud: c,
  launch,
}: {
  cloud: Cloud;
  launch: (ids: string[], title: string) => void;
}) {
  const [history, show] = useState<Change[]>([]),
    [hint, setHint] = useState("");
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
