import { Flame, Zap, Bookmark } from "lucide-react";
import { StatsSkeleton } from "../../components/home-skeleton";
import { streak } from "../../lib/course";
import type { StudyView } from "../../app/use-study-page";
export function Stats({
  ready,
  p,
  xp,
  goto,
  manifest,
}: Pick<StudyView, "ready" | "p" | "xp" | "goto" | "manifest">) {
  return !ready ? (
    <StatsSkeleton />
  ) : (
    <div className="stats">
      <button onClick={() => goto(4)} aria-label="连续学习">
        <Flame fill="#ff922a" color="#ff781f" />
        {ready ? streak(p) : 0} 天
      </button>
      <button onClick={() => goto(4)} aria-label="总经验">
        <Zap fill="#ffce28" color="#ffb013" />
        {xp} XP
      </button>
      <button onClick={() => goto(1, "收藏")} aria-label="我的收藏">
        <Bookmark fill="#ff657c" color="#fa5072" />
        {p.saved.filter((id) => !manifest?.archived?.includes(id)).length}
      </button>
    </div>
  );
}
