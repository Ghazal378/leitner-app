import type { TimestampMs } from "../domain/types";

export const STUDY_TIME_MS = 15_000;
export const STUDY_WARNING_MS = 5_000;

/** Observes one visible card, using its absolute deadline until cleaned up. */
export function watchStudyCountdown(
  deadline: TimestampMs | null,
  onStart: (deadline: TimestampMs) => void,
  onTick: (remainingMs: number) => void,
  onTimeout: (now: TimestampMs) => void,
): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;

  function refresh() {
    if (timer !== undefined) clearTimeout(timer);
    if (stopped || document.hidden) return;

    const now = Date.now();
    if (deadline === null) {
      stopped = true;
      onStart(now + STUDY_TIME_MS);
      return;
    }

    onTick(Math.max(0, deadline - now));

    // At the exact deadline a manual answer is still valid.
    if (now > deadline) {
      stopped = true;
      onTimeout(now);
      return;
    }

    timer = setTimeout(refresh, Math.min(100, deadline - now + 1));
  }

  document.addEventListener("visibilitychange", refresh);
  refresh();

  return () => {
    stopped = true;
    if (timer !== undefined) clearTimeout(timer);
    document.removeEventListener("visibilitychange", refresh);
  };
}
