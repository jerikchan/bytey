import { Account } from "./account-panel";
import type { StudyView } from "../../app/use-study-page";
const panda = "/panda.webp";
export function SettingsPanel({
  installState,
  cloud,
  ready,
  p,
  record,
  closeSettings,
}: Pick<
  StudyView,
  "installState" | "cloud" | "ready" | "p" | "record" | "closeSettings"
>) {
  const { install, setInstall, standalone, offline } = installState;
  return (
    <>
      {" "}
      <div className="aboutBytey">
        <img src={panda} alt="Bytey，一只喜欢编程的小熊猫" />
        <div>
          <h2>Bytey 小字节 · 3.0</h2>
          <div lang="en">A little smarter, byte by byte.</div>
        </div>
      </div>
      <Account cloud={cloud} />
      {offline && (
        <section className="installPanel">
          <h3>{standalone ? "已在独立窗口运行" : "添加到主屏幕"}</h3>
          <p role="status">{offline}</p>
          {!standalone &&
            (install ? (
              <button
                className="link"
                onClick={async () => {
                  try {
                    await install.prompt();
                  } finally {
                    setInstall(null);
                  }
                }}
              >
                安装 Bytey
              </button>
            ) : (
              <p>
                iPhone 请用 Safari
                打开，轻点「分享」→「添加到主屏幕」。安卓可在浏览器菜单中选择安装。
              </p>
            ))}
        </section>
      )}
      <h3>每日经验目标</h3>
      <div className="filters my-4">
        {[30, 50, 100, 150].map((goal) => (
          <button
            key={goal}
            disabled={!ready}
            className={goal === p.goal ? "on" : ""}
            onClick={() => record({ kind: "goal", value: goal })}
          >
            {goal} XP
          </button>
        ))}
      </div>
      <p>
        每答对或自评掌握一题得 10
        XP。游客进度仅保存在本机，启用同步后可跨设备练习。打卡按设备本地日期记录。
      </p>
      <button className="cta w-full mt-6" onClick={closeSettings}>
        完成
      </button>
    </>
  );
}
