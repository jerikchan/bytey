import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { rpc } from "../../../../../packages/query/client";
import type { Identity } from "../../../../../packages/contracts/contracts";
export function Gate({ user }: { user: Identity | null }) {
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
                await rpc.account.claimOwner({ code: code.trim() });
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
