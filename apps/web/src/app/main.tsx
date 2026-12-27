import { createRoot } from "react-dom/client";
import {
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient, sessionOptions } from "../../../../packages/query/client";
import { snapshotOptions } from "../../../../packages/query/snapshot";
import Home from "../routes/study-page";
import "@fontsource/nunito/latin-800.css";
import "@fontsource/nunito/latin-900.css";
import "../styles/style.css";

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
  component: Home,
});
const router = createRouter({ routeTree: root.addChildren([route]) });
// Start independent requests in parallel, never await either before mounting.
void queryClient.prefetchQuery(snapshotOptions);
void queryClient.prefetchQuery(sessionOptions);
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={queryClient}>
    <RouterProvider router={router} />
  </QueryClientProvider>,
);
