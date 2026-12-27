import { useEffect, useState } from "react";
type InstallEvent = Event & { prompt: () => Promise<void> };
export function useInstall() {
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [standalone, setStandalone] = useState(false);
  const [offline, setOffline] = useState("");
  useEffect(() => {
    if (location.protocol === "file:" || !import.meta.env.PROD) return;
    setStandalone(
      window.matchMedia("(display-mode: standalone)").matches ||
        !!(navigator as Navigator & { standalone?: boolean }).standalone,
    );
    const prompt = (e: Event) => {
      e.preventDefault();
      setInstall(e as InstallEvent);
    };
    const installed = () => {
      setInstall(null);
      setStandalone(true);
    };
    window.addEventListener("beforeinstallprompt", prompt);
    window.addEventListener("appinstalled", installed);
    if ("serviceWorker" in navigator) {
      setOffline("正在缓存应用资源…");
      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .then((reg) => {
          if (reg.installing)
            reg.installing.addEventListener("statechange", (e) => {
              if (
                (e.target as ServiceWorker).state === "redundant" &&
                !reg.active
              )
                setOffline("离线缓存未完成，联网后请刷新。");
            });
          return navigator.serviceWorker.ready;
        })
        .then(() =>
          setOffline(
            "应用资源已缓存；公开题库可从本地快照读取，账号验证、同步和评测需要联网。",
          ),
        )
        .catch(() => setOffline("离线缓存不可用，请联网使用。"));
    } else setOffline("当前浏览器不支持离线缓存。");
    return () => {
      window.removeEventListener("beforeinstallprompt", prompt);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);

  return { install, setInstall, standalone, offline };
}
