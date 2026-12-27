import type { ReactNode } from "react";
import { Region } from "../../components/region";
import {
  ProgressSkeleton,
  PhraseSkeleton,
} from "../../components/home-skeleton";
import { bar } from "../../components/progress-bar";
import { streak } from "../../lib/course";
import { Insights } from "./insights";
import type { StudyView } from "../../app/use-study-page";
export default function Achievements({
  manifest,
  model,
  ready,
  p,
  all,
  xp,
  cloud,
  launch,
  children,
}: Pick<
  StudyView,
  "manifest" | "model" | "ready" | "p" | "all" | "xp" | "cloud" | "launch"
> & { children: ReactNode }) {
  if (!manifest || !model) return null;
  const completed = all.filter((id) => p.done.includes(id)).length;
  return (
    <>
      {" "}
      <h1>学习成就</h1>
      {ready ? (
        <section className="panel my-6">
          <h2>
            已掌握 {completed} / {all.length} 题
          </h2>
          {bar(completed, all.length)}
          <div className="row mt-4">
            <b>{xp} XP</b>
            <span>连续学习 {ready ? streak(p) : 0} 天</span>
          </div>
        </section>
      ) : (
        <ProgressSkeleton />
      )}
      {ready ? (
        <Region fallback={<PhraseSkeleton />}>
          <Insights
            index={model.index}
            key={cloud.user?.id ?? "guest"}
            cloud={cloud}
            launch={launch}
          />
        </Region>
      ) : null}
      {children}
    </>
  );
}
