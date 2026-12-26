import { ChevronRight, Gift, LockKeyhole } from "lucide-react";
import { ListSkeleton } from "../../components/home-skeleton";
import type { StudyView } from "../../app/use-study-page";
export function LearningDialog({
  modal,
  manifest,
  units,
  unit,
  p,
  ready,
  change,
  cleared,
  launch,
  record,
  pop,
  begin,
  first,
}: Pick<
  StudyView,
  | "modal"
  | "manifest"
  | "units"
  | "unit"
  | "p"
  | "ready"
  | "change"
  | "cleared"
  | "launch"
  | "record"
  | "pop"
  | "begin"
  | "first"
>) {
  return (
    <>
      {" "}
      {modal !== "学习设置" && !manifest ? (
        <ListSkeleton />
      ) : modal === "选择单元" ? (
        units.map((u, i) => (
          <button
            disabled={!ready}
            className="unitRow"
            key={i}
            onClick={() => change(i)}
          >
            <span>
              {i + 1}. {u.name}
            </span>
            <small>
              {ready ? u.lessons.filter((l) => cleared(l.ids)).length : "–"}/
              {u.lessons.length}
            </small>
            <ChevronRight size={18} />
          </button>
        ))
      ) : modal === "单元指南" ? (
        <>
          <p>每关答对全部题目后解锁下一关。也可从题库单独练习。</p>
          {unit.lessons.map((l, i) => (
            <button
              key={i}
              className="unitRow"
              disabled={!ready}
              onClick={() => launch(l.ids, l.title)}
            >
              <span>{l.title}</span>
              {l.ids.length} 题<ChevronRight size={18} />
            </button>
          ))}
        </>
      ) : modal === "奖励宝箱" ? (
        <div className="text-center">
          <Gift className="mx-auto my-4 text-amber-500" size={52} />
          {p.claimed.includes(p.unit) ? (
            "本单元已领取 20 XP"
          ) : unit.lessons.slice(0, 3).every((l) => cleared(l.ids)) ? (
            <button
              className="cta w-full"
              onClick={() => {
                record({ kind: "bonus", value: p.unit });
                pop("");
              }}
            >
              领取 20 XP
            </button>
          ) : (
            "完成前三关即可领取 20 XP"
          )}
        </div>
      ) : (
        <div className="text-center">
          <LockKeyhole className="mx-auto mb-3" size={32} />
          <h2>{unit.lessons[Number(modal.split(" ").pop()) - 1].title}</h2>
          <p className="my-5">先掌握当前关卡，或从单元指南跳转练习。</p>
          <button className="cta w-full" onClick={() => begin(first)}>
            继续当前关卡
          </button>
        </div>
      )}
    </>
  );
}
