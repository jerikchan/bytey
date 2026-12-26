import { createRoot } from "react-dom/client";
import { Suspense } from "react";
import {
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { QueryClientProvider, useSuspenseQuery } from "@tanstack/react-query";
import {
  catalogOptions,
  libraryOptions,
  queryClient,
  identity,
} from "../../packages/query/client";
import { install } from "./course";
import Home from "./page";
import "@fontsource/nunito/latin-800.css";
import "@fontsource/nunito/latin-900.css";
import "./style.css";

const pending = () => (
  <main className="finish" role="status">
    正在加载学习路径…
  </main>
);
const root = createRootRoute();
const route = createRoute({
  getParentRoute: () => root,
  path: "/",
  validateSearch: (s: Record<string, unknown>) => ({
    tab: Math.max(
      0,
      Math.min(4, Number.isInteger(Number(s.tab)) ? Number(s.tab) : 0),
    ),
  }),
  loader: async () => {
    const session = queryClient.ensureQueryData({
      queryKey: ["session"],
      queryFn: identity,
      networkMode: "always",
    });
    const [rev] = await Promise.all([
      queryClient.fetchQuery(catalogOptions),
      session,
    ]);
    await queryClient.ensureQueryData(libraryOptions(rev));
    return rev;
  },
  component: StudyPage,
});
function StudyPage() {
  const rev = route.useLoaderData();
  const { data } = useSuspenseQuery(libraryOptions(rev));
  install(data);
  return <Home />;
}
const router = createRouter({
  routeTree: root.addChildren([route]),
  defaultPendingComponent: pending,
  defaultPendingMs: 0,
  defaultErrorComponent: () => (
    <main className="finish">
      <h1>暂时无法连接题库</h1>
      <p>请检查网络后重新加载。</p>
      <button className="cta" onClick={() => location.reload()}>
        重试
      </button>
    </main>
  ),
});
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={queryClient}>
    <Suspense fallback={pending()}>
      <RouterProvider router={router} />
    </Suspense>
  </QueryClientProvider>,
);
