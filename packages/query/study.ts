import { studyReadRetry } from "./study-retry";
import { rpc, api, publicApi } from "./transport";
export const identity = () => rpc.account.session();
export const sessionOptions = api.account.session.queryOptions({
  staleTime: Infinity,
  refetchOnWindowFocus: false,
  networkMode: "always",
});
export const catalogOptions = publicApi.study.catalog.queryOptions({
  staleTime: 0,
  networkMode: "always",
  ...studyReadRetry,
});
