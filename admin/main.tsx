import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowLeft,
  BookOpen,
  ShieldCheck,
  Search,
  Plus,
  Upload,
  Save,
  Check,
} from "lucide-react";
import { identity, request, rpc, type Library } from "../shared/client";
import { cardSchema, type Identity, type Entry } from "../shared/contracts";
import { units } from "../app/course";
import "./style.css";
import { providers, names, type ProviderStatus } from "../shared/oauth";
const lessonNames = units.flatMap((u) =>
  u.lessons.map((l) => u.name + " / " + l.title),
);
function blank(): Entry {
  return {
    slot: 0,
    version: 0,
    q: {
      id: "X" + crypto.randomUUID().slice(0, 8).toUpperCase(),
      title: "",
      en: "",
      zh: "",
      options: undefined,
      answer: "",
      say: "",
      p: "P1",
      kind: "D",
      code: "",
      extra: "",
      solutions: [],
      trap: "",
      follow: "",
      refs: [],
    },
  };
}
function Gate({ user }: { user: Identity | null }) {
  const [code, set] = useState(""),
    [error, note] = useState("");
  return (
    <section className="gate">
      <ShieldCheck size={48} color="#009974" />
      <h2>题库管理员</h2>
      {!user ? (
        <>
          <p>先在 Bytey 学习设置中创建或登录云端档案，再回到此页。</p>
          <a href="/">前往 Bytey</a>
        </>
      ) : (
        <>
          <p>
            当前档案为 {user.name}。仅项目所有者可使用 Cloudflare D1
            中的一次性授权码开通后台。
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await request("auth/owner", { code: code.trim() });
                location.reload();
              } catch (e) {
                note((e as Error).message);
              }
            }}
          >
            <input
              type="password"
              required
              aria-label="授权码"
              placeholder="一次性授权码"
              autoComplete="off"
              value={code}
              onChange={(e) => set(e.target.value)}
            />
            <button>验证身份</button>
          </form>
          <p role="alert">{error}</p>
        </>
      )}
    </section>
  );
}
function Workspace() {
  const [items, load] = useState<Entry[]>([]),
    [item, edit] = useState<Entry | null>(null),
    [search, find] = useState(""),
    [msg, note] = useState(""),
    [busy, wait] = useState(false),
    [stats, show] = useState({ users: 0, events: 0, versions: 0 }),
    [raw, write] = useState(""),
    [dirty, touch] = useState(false);
  async function refresh(id?: string) {
    const [data, totals] = await Promise.all([
      request<Library>("library?full=1"),
      rpc.admin.overview(),
    ]);
    load(data.items);
    show(totals);
    select(data.items.find((x) => x.q.id === id) || data.items[0]);
  }
  useEffect(() => {
    void refresh().catch(() => note("读取失败，请刷新页面检查登录状态"));
  }, []);
  useEffect(() => {
    function warn(e: BeforeUnloadEvent) {
      if (dirty) e.preventDefault();
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function select(x: Entry) {
    edit(x);
    write("");
    note("");
    touch(false);
  }
  function choose(x: Entry) {
    if (!dirty || confirm("放弃尚未发布的修改？")) select(x);
  }
  const filtered = items.filter((x) =>
    [x.q.id, x.q.title, x.q.en, x.q.zh]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const q = item?.q;
  function change(delta: Partial<Entry["q"]>) {
    if (item) {
      touch(true);
      note("");
      edit({ ...item, q: { ...item.q, ...delta } });
    }
  }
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
  async function publish() {
    if (!item || busy) return;
    const checked = cardSchema.safeParse(item.q);
    if (!checked.success)
      return note(
        "检查字段 " +
          checked.error.issues[0].path.join(".") +
          " · " +
          checked.error.issues[0].message,
      );
    if (!item.version && !/^X[A-Z0-9-]+$/.test(item.q.id))
      return note("新题号需以 X 开头");
    if (!confirm("确认发布到公开题库？请检查隐私、来源与答案。")) return;
    wait(true);
    try {
      const { version } = await rpc.admin.publish(item);
      await refresh(item.q.id);
      touch(false);
      note("已发布 v" + version + "，学习端刷新后生效。");
    } catch (e) {
      note(
        (e as any).code === "CONFLICT"
          ? "题号或版本冲突，请刷新后重试。"
          : "发布失败，请检查字段、来源链接和权限。",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <section className="numbers">
        {[
          [items.length, "公开题目"],
          [stats.users, "云端档案"],
          [stats.events, "学习事件"],
          [stats.versions, "题目版本"],
        ].map(([n, t]) => (
          <div key={t}>
            <b>{n}</b> {t}
          </div>
        ))}
      </section>
      <main>
        <aside>
          <div className="line">
            <h2>全部题目</h2>
            <button onClick={() => choose(blank())}>
              <Plus />
              新题
            </button>
          </div>
          <label className="search">
            <Search />
            <input
              value={search}
              placeholder="搜索题目或编号"
              onChange={(e) => find(e.target.value)}
            />
          </label>
          <div className="list">
            {filtered.map((i) => (
              <button
                className={q?.id === i.q.id ? "active" : ""}
                key={i.q.id}
                onClick={() => choose(i)}
              >
                <small>
                  {i.q.id}　·　{i.q.p}　·　v{i.version}
                </small>
                {i.q.title}
              </button>
            ))}
          </div>
        </aside>
        {item && q ? (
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
              <select
                disabled={!!item.version}
                value={item.slot}
                onChange={(e) => {
                  touch(true);
                  edit({ ...item, slot: +e.target.value });
                }}
              >
                {lessonNames.map((v, i) => (
                  <option key={v} value={i}>
                    {v}
                  </option>
                ))}
              </select>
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
                    options: e.target.value
                      ? e.target.value.split("\n")
                      : undefined,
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
                    solutions: e.target.value
                      ? e.target.value.split("\n---\n")
                      : [],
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
              <button
                onClick={() => {
                  try {
                    change({
                      options: undefined,
                      ...cardSchema.parse(JSON.parse(raw)),
                      id: q.id,
                    });
                    write("");
                  } catch {
                    note("题目 JSON 格式或字段无效");
                  }
                }}
              >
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
        ) : (
          <article>{msg || "读取中…"}</article>
        )}
      </main>
    </>
  );
}
function Connections() {
  const [status, setStatus] = useState<ProviderStatus>();
  const [msg, setMsg] = useState("");
  const check = () =>
    request<ProviderStatus>("providers")
      .then((s) => {
        setStatus(s);
        setMsg("");
      })
      .catch(() => setMsg("暂时无法检查，请联网后重试。"));
  useEffect(() => {
    void check();
  }, []);
  return (
    <details className="connections">
      <summary>
        第三方登录设置 ·{" "}
        {status ? status.enabled.length + "/2 已配置" : "检查配置"}
      </summary>
      <p>
        在平台创建 Bytey 应用。主页填写 {location.origin}/
        ，回调地址请完整复制。Google 请选择 Web 应用。
      </p>
      {providers.map((p) => {
        const url = location.origin + "/api/auth/oauth/" + p + "/callback";
        const prefix = p.toUpperCase();
        return (
          <div key={p}>
            <a
              href={
                p === "github"
                  ? "https://github.com/settings/applications/new"
                  : "https://console.cloud.google.com/auth/clients"
              }
              target="_blank"
              rel="noreferrer"
            >
              {names[p]} ↗ · {status?.enabled.includes(p) ? "已配置" : "待配置"}
            </a>
            <code>{url}</code>
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  setMsg("已复制 " + names[p] + " 回调地址");
                } catch {
                  setMsg("请手动选择地址复制");
                }
              }}
            >
              复制回调地址
            </button>
            <small>
              Worker Secrets · {prefix}_CLIENT_ID 和 {prefix}_CLIENT_SECRET
            </small>
          </div>
        );
      })}
      <p>
        在 Cloudflare 的 bytey Worker 设置中添加上述同名 Secret
        并部署。请勿把密钥粘贴到题库或提交到代码仓库。配置状态只表示已填写，需用真实账号验证授权。
      </p>
      <button onClick={() => void check()}>重新检查</button>
      <span role="status">{msg}</span>
    </details>
  );
}
function Admin() {
  const [u, set] = useState<Identity | null>(),
    [error, fail] = useState(false);
  useEffect(() => {
    identity()
      .then(set)
      .catch(() => fail(true));
  }, []);
  return (
    <div className="studio">
      <header>
        <b>
          <BookOpen /> Bytey <span>题库管理</span>
        </b>
        <a href="/">
          <ArrowLeft />
          返回学习
        </a>
      </header>
      {error ? (
        <p>连接失败，请联网后刷新。</p>
      ) : u === undefined ? (
        <p>正在确认权限…</p>
      ) : u?.role === "admin" ? (
        <>
          <Connections />
          <Workspace />
        </>
      ) : (
        <Gate user={u} />
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<Admin />);
