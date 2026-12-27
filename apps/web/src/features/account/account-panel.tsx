import { useState } from "react";
import { Cloud, KeyRound, RefreshCw, ArrowRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import {
  api,
  authRequest,
  socialSignIn,
  initialSocialFailure,
} from "../../../../../packages/query/client";
import type { Cloud as CloudModel } from "../progress/use-study";
export function Account({ cloud: c }: { cloud: CloudModel }) {
  const [mode, view] = useState(""),
    [msg, note] = useState(
      initialSocialFailure ? "第三方登录未完成，请重试或使用邮箱登录。" : "",
    ),
    [busy, wait] = useState(false);
  const providers = useQuery(
    api.account.providers.queryOptions({
      enabled: c.ready && !c.user,
      staleTime: 15000,
      retry: false,
      refetchOnWindowFocus: false,
    }),
  );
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
              await authRequest(
                mode === "sign-up" ? "sign-up/email" : "sign-in/email",
                fields,
              );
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
      {!c.user && (
        <div className="social-options">
          {(["github", "google"] as const).map((provider) => {
            const label = provider === "github" ? "GitHub" : "Google";
            const available =
              providers.data?.[provider] === true && !providers.isError;
            return (
              <button
                key={provider}
                type="button"
                className="social-option"
                disabled={busy || !available}
                onClick={() => submit(() => socialSignIn(provider))}
              >
                <span>{label} 登录</span>
                {!available && (
                  <small>{providers.isPending ? "检查中" : "暂不可用"}</small>
                )}
              </button>
            );
          })}
          {providers.isError && (
            <button className="link" onClick={() => void providers.refetch()}>
              重试登录方式检查
            </button>
          )}
        </div>
      )}
      {msg && <p role="alert">{msg}</p>}
    </div>
  );
}
