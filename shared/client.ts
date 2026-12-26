import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { ContractRouterClient } from "@orpc/contract";
import type { contract, Identity, Entry } from "./contracts";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { QueryClient } from "@tanstack/react-query";
export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 15000 } },
});
export const rpc: ContractRouterClient<typeof contract> = createORPCClient(
  new RPCLink({
    url: () => location.origin + "/api/rpc",
    headers: () => ({ "x-bytey": "2" }),
    fetch: (r, i) => fetch(r, { ...i, signal: AbortSignal.timeout(20000) }),
  }),
);
export const api = createTanstackQueryUtils(rpc);
export async function request<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch("/api/" + path, {
    method: body ? "POST" : "GET",
    cache: "no-store",
    credentials: "same-origin",
    signal: AbortSignal.timeout(18000),
    headers: { "content-type": "application/json", "x-bytey": "2" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.headers.get("content-type")?.includes("application/json"))
    throw Error("服务暂不可用，请稍后再试");
  const data = await res.json();
  if (!res.ok) throw Error(data.error || "请求失败");
  return data;
}
export const identity = () => request<Identity | null>("session");
export type Library = { revision: number; items: Entry[] };
