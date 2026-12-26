import {
  CodeXml,
  ChevronDown,
  Layers,
  Cloud,
  ChevronRight,
} from "lucide-react";
import { Block } from "../../components/home-skeleton";
import type { StudyView } from "../../app/use-study-page";
export function CourseHeader({
  pop,
  cloud,
  ready,
}: Pick<StudyView, "pop" | "cloud" | "ready">) {
  return (
    <>
      {" "}
      <div className="row courseTop">
        <button onClick={() => pop("选择单元")}>
          <span className="courseBadge">
            <CodeXml size={19} strokeWidth={3} />
          </span>
          前端面试训练
          <ChevronDown size={18} />
        </button>
        <button className="link" onClick={() => pop("选择单元")}>
          <Layers size={18} /> 单元目录
        </button>
      </div>
      <button className="sync-strip" onClick={() => pop("学习设置")}>
        <Cloud size={18} />
        <span>
          {!ready ? (
            cloud.progressError ? (
              "进度暂时无法加载"
            ) : (
              <span role="status" aria-label="正在读取学习进度">
                <Block width={125} height={12} />
              </span>
            )
          ) : cloud.user ? (
            cloud.user.name + " · " + cloud.status
          ) : (
            "游客练习 · 进度保存在本机"
          )}
        </span>
        <b>{!ready ? "学习设置" : cloud.user ? "同步设置" : "启用云同步"}</b>
        <ChevronRight size={16} />
      </button>
    </>
  );
}
