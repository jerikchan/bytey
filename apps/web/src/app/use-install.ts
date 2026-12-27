import { useEffect, useState } from "react";
import { useAppUpdate } from "./use-app-update";
type InstallEvent = Event & { prompt: () => Promise<void> };
export function useInstall(safeAuto: boolean, canReload: () => boolean) {
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [standalone, setStandalone] = useState(false);
  const update = useAppUpdate(safeAuto, canReload);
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
    return () => {
      window.removeEventListener("beforeinstallprompt", prompt);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);

  return { install, setInstall, standalone, ...update };
}
