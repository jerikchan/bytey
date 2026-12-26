import { useState } from "react";
import { rpc, api, queryClient } from "../../../../../packages/query/client";
type Key = {
  id: string;
  label: string;
  scopes: string;
  expires: number;
  revoked: number | null;
};
export function Tokens() {
  const [keys, set] = useState<Key[]>([]),
    [secret, reveal] = useState(""),
    [message, note] = useState(""),
    [busy, wait] = useState(false);
  async function refresh() {
    set(
      await queryClient.fetchQuery(
        api.admin.tokens.list.queryOptions({ staleTime: 0 }),
      ),
    );
  }
  async function run(fn: () => Promise<void>) {
    wait(true);
    note("");
    try {
      await fn();
      await refresh();
    } catch (e) {
      note((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <details
      className="connections"
      onToggle={(e) => {
        if (e.currentTarget.open) void run(async () => {});
        else reveal("");
      }}
    >
      <summary>AI 题库访问令牌</summary>
      <p>
        <a href="/bank-guide.md" target="_blank" rel="noreferrer">
          操作指南
        </a>{" "}
        ·{" "}
        <a href="/openapi.json" target="_blank" rel="noreferrer">
          OpenAPI
        </a>
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          void run(async () => {
            const res = await rpc.admin.tokens.issue({
              label: String(data.get("label")),
              hours: Number(data.get("hours")),
              scopes: data.getAll("scope").map(String) as (
                "read" | "preview" | "publish" | "rollback"
              )[],
            });
            reveal(res.token);
          });
        }}
      >
        <label>
          用途{" "}
          <input
            required
            name="label"
            placeholder="例如 CSS 审校"
            maxLength={80}
          />
        </label>
        <label>
          有效小时数{" "}
          <input
            type="number"
            name="hours"
            min="1"
            max="720"
            defaultValue={8}
            required
          />
        </label>
        {Object.entries({
          read: "读取",
          preview: "预览",
          publish: "发布",
          rollback: "回滚",
        }).map(([k, v]) => (
          <label key={k}>
            <input
              name="scope"
              type="checkbox"
              value={k}
              defaultChecked={k === "read" || k === "preview"}
            />
            {v}
          </label>
        ))}
        <button disabled={busy}>签发令牌</button>
      </form>
      {secret && (
        <>
          <p>仅显示一次，请存入 Agent 的密钥管理器。收起面板后隐藏。</p>
          <code>{secret}</code>
          <button onClick={() => reveal("")}>隐藏</button>
        </>
      )}
      {keys.map((k) => (
        <p key={k.id}>
          {k.label} · {JSON.parse(k.scopes).join(" / ")} ·{" "}
          {new Date(k.expires).toLocaleString()}{" "}
          {k.revoked ? (
            "已撤销"
          ) : k.expires < Date.now() ? (
            "已过期"
          ) : (
            <button
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  const r = await rpc.admin.tokens.revoke({ id: k.id });
                  if (!r.revoked) throw Error("撤销失败");
                  reveal("");
                })
              }
            >
              撤销
            </button>
          )}
        </p>
      ))}
      {message && <p role="alert">{message}</p>}
    </details>
  );
}
