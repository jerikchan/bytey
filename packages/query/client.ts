import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { ContractRouterClient } from "@orpc/contract";
import type { contract, Identity, Entry } from "../contracts/contracts";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { QueryClient } from "@tanstack/react-query";
import {
  studyQuestionBatchSize,
  type StudyManifest,
  type StudyIndex,
} from "../contracts/study-read";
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

export const sessionOptions = {
  queryKey: ["session"],
  queryFn: identity,
  staleTime: Infinity,
  refetchOnWindowFocus: false,
  networkMode: "always" as const,
};
async function publicStudy<T>(path: string): Promise<T> {
  const res = await fetch("/api/study/" + path, {
    credentials: "omit",
    cache: path === "manifest" ? "no-cache" : "default",
    signal: AbortSignal.timeout(18000),
  });
  if (!res.ok) throw Error("题库暂时无法加载");
  return res.json();
}
// Pin manifest for the lifetime of the page. The lightweight catalog check
// updates it only outside practice, preserving the question/epoch snapshot.
export const manifestOptions = {
  queryKey: ["study-manifest"],
  queryFn: () => publicStudy<StudyManifest>("manifest"),
  staleTime: Infinity,
  networkMode: "always" as const,
};
export const studyIndexOptions = (revision: number) => ({
  queryKey: ["study-index", revision],
  queryFn: () => publicStudy<StudyIndex>("index?release=" + revision),
  staleTime: Infinity,
  networkMode: "always" as const,
});
export function questionOptions(revision: number, rawIds: string[]) {
  const ids = [...new Set(rawIds)].sort();
  return {
    queryKey: ["study-questions", revision, ids],
    queryFn: async () => {
      const groups = Array.from(
        { length: Math.ceil(ids.length / studyQuestionBatchSize) },
        (_, i) =>
          ids.slice(
            i * studyQuestionBatchSize,
            (i + 1) * studyQuestionBatchSize,
          ),
      );
      // Bound concurrency even for an unusually large lesson.
      const items: Entry[] = [];
      for (let i = 0; i < groups.length; i += 3) {
        const results = await Promise.all(
          groups.slice(i, i + 3).map(async (group) => {
            const result = await publicStudy<{
              revision: number;
              items: Entry[];
            }>(
              "questions?" +
                new URLSearchParams({
                  release: String(revision),
                  ids: group.join(","),
                }),
            );
            if (
              result.revision !== revision ||
              group.some((id) => !result.items.some((e) => e.q.id === id))
            )
              throw Error("题库版本不一致，请重试");
            return result.items;
          }),
        );
        items.push(...results.flat());
      }
      return Object.fromEntries(items.map((e) => [e.q.id, e]));
    },
    staleTime: Infinity,
    networkMode: "always" as const,
  };
}
