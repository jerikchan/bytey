// Better Auth owns its cookie and sign-in protocol; never wrap it in an RPC.
export async function authRequest(
  action: "sign-up/email" | "sign-in/email" | "sign-out",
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
