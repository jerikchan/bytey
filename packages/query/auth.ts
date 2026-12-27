// Better Auth owns its cookie and sign-in protocol; never wrap it in an RPC.
export async function authRequest(
  action: "sign-up/email" | "sign-in/email" | "sign-out" | "sign-in/social",
  body: Record<string, unknown> = {},
) {
  const res = await fetch("/api/auth/" + action, {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "content-type": "application/json", "x-bytey": "3" },
    cache: "no-store",
    credentials: "same-origin",
    signal: AbortSignal.timeout(18000),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data)
    throw Error(data?.message || data?.error || "服务暂不可用，请稍后再试");
  return data;
}

export async function socialSignIn(provider: "github" | "google") {
  const data = await authRequest("sign-in/social", { provider });
  if (typeof data.url !== "string") throw Error("无法发起登录，请稍后重试");
  const url = new URL(data.url);
  const host = provider === "github" ? "github.com" : "accounts.google.com";
  if (url.protocol !== "https:" || url.hostname !== host)
    throw Error("登录地址无效");
  location.assign(url.href);
}

export const initialSocialFailure =
  typeof location !== "undefined" &&
  new URLSearchParams(location.search).get("authError") === "1";
