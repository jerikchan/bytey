import { useState } from "react";
import { History } from "lucide-react";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  api,
  queryClient,
  studyIndexOptions,
} from "../../../../../packages/query/client";
import type { Change } from "../../../../../packages/contracts/study";
import type { Cloud } from "../progress/use-study";
export function Insights({
  cloud: c,
  launch,
  revision,
}: {
  revision: number;
  cloud: Cloud;
  launch: (ids: string[], title: string) => void;
}) {
  const [history, show] = useState<Change[]>([]),
    [hint, setHint] = useState("");
  const { data } = useSuspenseQuery(studyIndexOptions(revision));
  const cards = Object.fromEntries(data.items.map((q) => [q.id, q]));
  const list = Object.entries(c.p.review || {}).filter(([id]) => cards[id]);
  const due = list
    .filter(([, r]) => r.due <= Date.now())
    .sort((a, b) => a[1].due - b[1].due)
    .map(([id]) => id);
  const total = list.reduce((s, [, r]) => s + r.tries, 0),
    ok = list.reduce((s, [, r]) => s + r.hits, 0);
  return (
    <section className="panel insights">
      <div className="row">
        <h2>间隔复习</h2>
        <span>{due.length} 题到期</span>
      </div>
      <p>
        {total
          ? "近况 · " + total + " 次作答，答对或自评掌握 " + ok + " 次。"
          : "完成练习后，这里会为你安排复习。"}{" "}
        答错 10 分钟后复习，答对后间隔逐步延长到 30 天。
      </p>
      {due.length > 0 && (
        <button
          className="cta"
          onClick={() => launch(due.slice(0, 10), "到期复习")}
        >
          复习 {Math.min(10, due.length)} 题
        </button>
      )}
      {c.user && (
        <button
          className="link"
          onClick={async () => {
            if (history.length) return show([]);
            try {
              await c.sync();
              const rows = await queryClient.fetchQuery({
                ...api.history.queryOptions({ input: { member: c.user!.id } }),
                staleTime: 0,
              });
              show(rows);
              setHint(rows.length ? "" : "还没有云端作答记录");
            } catch {
              setHint("请联网登录后查看");
            }
          }}
        >
          <History size={18} />
          {history.length ? "收起记录" : "最近 30 次云端作答"}
        </button>
      )}
      {hint && <small>{hint}</small>}
      {history.map(
        (e) =>
          e.kind === "answer" && (
            <div className="history-line" key={e.key}>
              <span>
                {e.ok ? "✓" : "×"} {cards[e.id]?.title || e.id}
              </span>
              <small>
                {e.day} · {e.oral ? "自评" : Math.round(e.ms / 1000) + " 秒"}
              </small>
            </div>
          ),
      )}
    </section>
  );
}
