import { Search, Plus } from "lucide-react";
import type { WorkspaceModel } from "./use-workspace";
export function QuestionSidebar({
  search,
  find,
  filtered,
  q,
  choose,
  newQuestion,
}: Pick<
  WorkspaceModel,
  "search" | "find" | "filtered" | "q" | "choose" | "newQuestion"
>) {
  return (
    <aside>
      <div className="line">
        <h2>全部题目</h2>
        <button onClick={() => newQuestion()}>
          <Plus />
          新题
        </button>
      </div>
      <label className="search">
        <Search />
        <input
          value={search}
          placeholder="搜索题目或编号"
          onChange={(e) => find(e.target.value)}
        />
      </label>
      <div className="list">
        {filtered.map((i) => (
          <button
            className={q?.id === i.q.id ? "active" : ""}
            key={i.q.id}
            onClick={() => choose(i)}
          >
            <small>
              {i.q.id}　·　{i.q.p}　·　v{i.version}
            </small>
            {i.q.title}
          </button>
        ))}
      </div>
    </aside>
  );
}
