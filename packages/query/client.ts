import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { ContractRouterClient } from "@orpc/contract";
import type { contract, Identity, Entry } from "../contracts/contracts";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { QueryClient } from "@tanstack/react-query";
export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 15000 } },
});
export const rpc: ContractRouterClient<typeof contract> = createORPCClient(
  new RPCLink({
    url: () => location.origin + "/api/rpc",
    headers: () => ({ "x-bytey": "3" }),
    fetch: (r, i) => fetch(r, { ...i, signal: AbortSignal.timeout(20000) }),
  }),
);
export const api = createTanstackQueryUtils(rpc);
export async function request<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch("/api/" + path, {
    method: body ? "POST" : "GET",
    cache: path.startsWith("library?release=") ? "default" : "no-store",
    credentials: "same-origin",
    signal: AbortSignal.timeout(18000),
    headers: { "content-type": "application/json", "x-bytey": "3" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.headers.get("content-type")?.includes("application/json"))
    throw Error("服务暂不可用，请稍后再试");
  const data = await res.json();
  if (!res.ok) throw Error(data.message || data.error || "请求失败");
  return data;
}
export const identity = () => request<Identity | null>("session");
export type { Library } from "../contracts/bank";
import type { Library } from "../contracts/bank";
export const catalogOptions = {
  queryKey: ["catalog"],
  queryFn: async () => {
    const r = await fetch("/api/catalog", {
      cache: "no-cache",
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) throw Error("题库暂时无法加载");
    return ((await r.json()) as { revision: number }).revision;
  },
  staleTime: 0,
  networkMode: "always" as const,
};
export const libraryOptions = (revision: number) => ({
  queryKey: ["library", revision],
  queryFn: () => request<Library>("library?release=" + revision),
  staleTime: Infinity,
  networkMode: "always" as const,
});
