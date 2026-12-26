import type { Entry } from "../contracts/contracts";
import { studyQuestionBatchSize } from "../contracts/study-read";
import { rpc, api, publicApi, queryClient } from "./transport";
export const identity = () => rpc.account.session();
export const sessionOptions = api.account.session.queryOptions({
  staleTime: Infinity,
  refetchOnWindowFocus: false,
  networkMode: "always",
});
export const catalogOptions = publicApi.study.catalog.queryOptions({
  staleTime: 0,
  networkMode: "always",
});
export const manifestOptions = publicApi.study.manifest.queryOptions({
  staleTime: Infinity,
  networkMode: "always",
});
export const studyIndexOptions = (release: number) =>
  publicApi.study.index.queryOptions({
    input: { release },
    staleTime: Infinity,
    networkMode: "always",
  });
export const detailBatchOptions = (release: number, ids: string[]) =>
  publicApi.study.questions.queryOptions({
    input: { release, ids },
    staleTime: Infinity,
    networkMode: "always",
  });
// Orchestrate a bounded group of typed RPC queries; the group key is canonical
// but transport-level queries can also be independently reused.
export function questionOptions(release: number, rawIds: string[]) {
  const ids = [...new Set(rawIds)].sort();
  return {
    queryKey: ["study-questions", release, ids],
    queryFn: async () => {
      const groups = Array.from(
        { length: Math.ceil(ids.length / studyQuestionBatchSize) },
        (_, i) =>
          ids.slice(
            i * studyQuestionBatchSize,
            (i + 1) * studyQuestionBatchSize,
          ),
      );
      const items: Entry[] = [];
      for (let i = 0; i < groups.length; i += 3) {
        const results = await Promise.all(
          groups.slice(i, i + 3).map(async (group) => {
            const result = await queryClient.fetchQuery(
              detailBatchOptions(release, group),
            );
            if (
              result.revision !== release ||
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
