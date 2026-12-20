import { useEffect, useState } from "react";
import type { AppState } from "../domain/types";

export function useReviewNow(state: AppState): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const refresh = () => setNow(Date.now());
    refresh();
    window.addEventListener("focus", refresh);
    const interval = state.settings.testModeMinutes ? window.setInterval(refresh, 15_000) : undefined;

    return () => {
      window.removeEventListener("focus", refresh);
      if (interval !== undefined) window.clearInterval(interval);
    };
  }, [state]);

  return now;
}
