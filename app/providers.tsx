"use client";
import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Link2 } from "lucide-react";
import {
  names,
  providers,
  type Provider,
  type ProviderStatus,
} from "../shared/oauth";
import { request } from "../shared/client";

export function Providers({
  id,
  disabled,
  begin,
}: {
  id?: string;
  disabled: boolean;
  begin: (p: Provider, resume: boolean) => Promise<void>;
}) {
  const [status, update] = useState<ProviderStatus>(),
    [error, note] = useState(""),
    [loading, wait] = useState<Provider>(),
    [retry, reload] = useState(0);
  useEffect(() => {
    let live = true;
    note("");
    update(undefined);
    request<ProviderStatus>("providers")
      .then((s) => {
        if (live) update(s);
      })
      .catch(() => {
        if (live) note("联网后可使用第三方登录");
      });
    return () => {
      live = false;
    };
  }, [id, retry]);
  if (!status)
    return error ? (
      <button className="link" onClick={() => reload(retry + 1)}>
        {error} · 重试
      </button>
    ) : null;
  const resume = !!id && !status.member;
  const linking = !!id && !resume;
  const unavailable = status.enabled.length === 0;
  if (status.member && status.member !== id)
    return (
      <a className="link" href="/?oauth=signed-in">
        恢复当前登录档案
      </a>
    );
  async function open(p: Provider) {
    if (
      linking &&
      !confirm(
        "将接下来选择的 " +
          names[p] +
          " 账号绑定到此学习档案？绑定后该账号可登录此档案。",
      )
    )
      return;
    wait(p);
    note("");
    try {
      await begin(p, resume);
    } catch (e) {
      note((e as Error).message);
      wait(undefined);
    }
  }
  return (
    <div className="social">
      <div className="social-title">
        {linking ? "关联账号" : resume ? "重新登录" : "第三方登录"}
      </div>
      {providers.map((p) => {
        const linked = status.linked.includes(p),
          available = status.enabled.includes(p);
        const label = linked
          ? "已绑定"
          : !available
            ? "暂未开放"
            : loading === p
              ? "跳转中…"
              : linking
                ? "绑定"
                : "登录";
        return (
          <button
            type="button"
            className={"provider " + p}
            key={p}
            disabled={disabled || !!loading || linked || !available}
            onClick={() => void open(p)}
          >
            <span aria-hidden="true">{p === "google" ? "G" : "GH"}</span>
            <b>{names[p]}</b>
            <em>{label}</em>
            {linked ? (
              <CheckCircle2 size={18} />
            ) : available ? (
              linking ? (
                <Link2 size={16} />
              ) : (
                <ArrowRight size={16} />
              )
            ) : null}
          </button>
        );
      })}
      {!unavailable && (
        <small>
          {linking
            ? "绑定后，使用任一已关联账号都能继续学习。"
            : resume
              ? "请使用此档案已绑定的账号。"
              : "首次登录会导入本机游客进度。已有密钥请先用密钥登录，再绑定账号。"}
        </small>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
