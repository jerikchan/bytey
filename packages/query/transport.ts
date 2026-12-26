import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { ContractRouterClient } from "@orpc/contract";
import type { contract } from "../contracts/contracts";
import type { publicContract } from "../contracts/public-contract";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { QueryClient } from "@tanstack/react-query";
export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 15000 } },
});
function signal(request: Request, ms: number) {
  return AbortSignal.any([request.signal, AbortSignal.timeout(ms)]);
}
export const rpc: ContractRouterClient<typeof contract> = createORPCClient(
  new RPCLink({
    url: () => location.origin + "/api/rpc",
    headers: () => ({ "x-bytey": "3" }),
    fetch: (r, i) =>
      fetch(r, {
        ...i,
        credentials: "same-origin",
        cache: "no-store",
        signal: signal(
          r,
          /\/speaking\/(evaluate|transcribe)$/.test(new URL(r.url).pathname)
            ? 70000
            : 20000,
        ),
      }),
  }),
);
export const api = createTanstackQueryUtils(rpc);
export const publicRpc: ContractRouterClient<typeof publicContract> =
  createORPCClient(
    new RPCLink({
      url: () => location.origin + "/api/public-rpc",
      method: "GET",
      maxUrlLength: 4096,
      fetch: (r, i) =>
        fetch(r, {
          ...i,
          credentials: "omit",
          cache: /\/(catalog|manifest)$/.test(new URL(r.url).pathname)
            ? "no-cache"
            : "default",
          signal: signal(r, 18000),
        }),
    }),
  );
export const publicApi = createTanstackQueryUtils(publicRpc);
