import { useWorkspace } from "./use-workspace";
import { QuestionSidebar } from "./question-sidebar";
import { QuestionEditor } from "./question-editor";
export function Workspace() {
  const model = useWorkspace();
  const { items, stats } = model;
  return (
    <>
      <section className="numbers">
        {[
          [items.length, "公开题目"],
          [stats.users, "云端档案"],
          [stats.events, "学习事件"],
          [stats.versions, "题目版本"],
        ].map(([n, t]) => (
          <div key={t}>
            <b>{n}</b> {t}
          </div>
        ))}
      </section>
      <main>
        <QuestionSidebar {...model} />
        <QuestionEditor {...model} />
      </main>
    </>
  );
}
