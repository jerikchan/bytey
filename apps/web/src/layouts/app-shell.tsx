import type { ReactNode } from "react";
import { House, Layers, RotateCcw, Mic, Trophy, Settings } from "lucide-react";
const nav = ["学习路径", "全部题库", "错题复习", "英语口语", "学习成就"];
const icons = [House, Layers, RotateCcw, Mic, Trophy];
function BrandIcon({ size }: { size: number }) {
  const base = "/brand/bytey/v1/svg/";
  return (
    <picture className="byteyBrandIcon">
      <source
        media="(prefers-color-scheme: dark)"
        srcSet={base + "obsidian.svg"}
      />
      <img src={base + "pearl.svg"} width={size} height={size} alt="" />
    </picture>
  );
}
export function AppShell({
  page,
  goto,
  wrongCount,
  settings,
  stats,
  children,
  right,
  dialog,
}: {
  page: number;
  goto: (page: number) => void;
  wrongCount: number;
  settings: () => void;
  stats: ReactNode;
  children: ReactNode;
  right: ReactNode;
  dialog: ReactNode;
}) {
  return (
    <div className="shell">
      <aside>
        <button
          className="brand"
          aria-label="Bytey 小字节 · 首页"
          onClick={() => goto(0)}
        >
          <BrandIcon size={40} />
          Bytey <small>小字节</small>
        </button>
        <nav aria-label="主导航">
          {nav.map((v, i) => {
            const I = icons[i];
            return (
              <button
                key={i}
                aria-label={v}
                aria-current={page === i ? "page" : undefined}
                className={page === i ? "active" : ""}
                onClick={() => goto(i)}
              >
                <I size={26} strokeWidth={2.7} />
                <span className="wideLabel">{v}</span>
                <span className="miniLabel">
                  {["学习", "题库", "错题", "口语", "成就"][i]}
                </span>
                {i === 2 && wrongCount > 0 && <em>{wrongCount}</em>}
              </button>
            );
          })}
        </nav>
        <div className="brandLine" lang="en">
          A little smarter,
          <br /> byte by byte.
        </div>
        <button className="settings" onClick={() => settings()}>
          <Settings /> 学习设置
        </button>
      </aside>
      <div className="mobile">
        <button
          className="mobileHome"
          aria-label="Bytey 小字节 · 首页"
          onClick={() => goto(0)}
        >
          <BrandIcon size={26} />
          Bytey
        </button>
        {stats}
        <button aria-label="学习设置" onClick={() => settings()}>
          <Settings />
        </button>
      </div>
      <main className="center">{children}</main>
      <div className="right">
        {stats}
        {right}
      </div>
      {dialog}
    </div>
  );
}
