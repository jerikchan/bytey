import { Zap, Target, Mic, Flame, Check } from "lucide-react";
import { ProgressSkeleton } from "../../components/home-skeleton";
import { bar } from "../../components/progress-bar";
import { date } from "../../lib/course";
import type { StudyView } from "../../app/use-study-page";
export function ProgressWidgets({
  p,
  d,
  ready,
  cloud,
  pop,
  goto,
  begin,
  first,
}: Pick<
  StudyView,
  "p" | "d" | "ready" | "cloud" | "pop" | "goto" | "begin" | "first"
>) {
  const quests = [
    { icon: Zap, label: "获得 " + p.goal + " XP", v: d.xp, m: p.goal },
    { icon: Target, label: "完成 5 道练习", v: d.n, m: 5 },
    { icon: Mic, label: "练习 2 次英文口述", v: d.voice, m: 2 },
  ];
  return ready ? (
    <>
      <section className="panel">
        <div className="row">
          <h2>每日任务</h2>
          <button className="link" onClick={() => pop("学习设置")}>
            调整目标
          </button>
        </div>
        {quests.map(({ icon: I, label, v, m }, i) => (
          <button
            className={"quest q" + i}
            key={i}
            onClick={() => (i === 2 ? goto(3) : begin(Math.max(0, first)))}
          >
            <I size={32} strokeWidth={2.6} />
            <div className="grow">
              <div className="row">
                <b>{label}</b>
                <small>{v >= m ? "✓" : v + " / " + m}</small>
              </div>
              {bar(v, m)}
            </div>
          </button>
        ))}
      </section>
      <section className="panel week">
        <div className="row">
          <h2>本周打卡</h2>
          <Flame color="#ff821e" fill="#ffad36" />
        </div>
        <div className="row">
          {"一二三四五六日".split("").map((a, i) => {
            let n = ready ? i - ((new Date().getDay() + 6) % 7) : 9;
            return (
              <div className={n === 0 ? "today" : ""} key={i}>
                {a}
                <span className={ready && p.days[date(n)] ? "checked" : ""}>
                  {ready && p.days[date(n)] ? (
                    <Check size={16} strokeWidth={4} />
                  ) : null}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </>
  ) : cloud.progressError ? (
    <section className="panel">
      <p>学习进度暂时无法加载。</p>
      <button className="link" onClick={cloud.retryProgress}>
        重试
      </button>
    </section>
  ) : (
    <ProgressSkeleton />
  );
}
