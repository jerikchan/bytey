import { createRoot } from "react-dom/client";
import { useQuery, QueryClientProvider } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { queryClient, sessionOptions } from "../../../../packages/query/client";
import { Gate } from "../features/account/gate";
import { Workspace } from "../features/editor/workspace";
import { Tokens } from "../features/tokens/tokens";
import "../../style.css";
function Admin() {
  const { data: u, error } = useQuery(sessionOptions);
  return (
    <div className="studio">
      <header>
        <b>
          <picture className="adminBrandIcon">
            <source
              media="(prefers-color-scheme: dark)"
              srcSet="/brand/bytey/v1/svg/obsidian.svg"
            />
            <img
              src="/brand/bytey/v1/svg/pearl.svg"
              width={34}
              height={34}
              alt=""
            />
          </picture>
          Bytey <span>题库管理</span>
        </b>
        <a href="/">
          <ArrowLeft />
          返回学习
        </a>
      </header>
      {error ? (
        <p>连接失败，请联网后刷新。</p>
      ) : u === undefined ? (
        <p>正在确认权限…</p>
      ) : u?.role === "admin" ? (
        <>
          <Tokens />
          <Workspace />
        </>
      ) : (
        <Gate user={u} />
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={queryClient}>
    <Admin />
  </QueryClientProvider>,
);
