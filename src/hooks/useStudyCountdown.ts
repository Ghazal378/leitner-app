import { useEffect, useState } from "react";
import type { TimestampMs } from "../domain/types";
import { STUDY_TIME_MS, watchStudyCountdown } from "./studyCountdown";

export function useStudyCountdown(
  enabled: boolean,
  deadline: TimestampMs | null,
  onStart: (deadline: TimestampMs) => void,
  onTimeout: (now: TimestampMs) => void,
): number {
  const [remainingMs, setRemainingMs] = useState(STUDY_TIME_MS);

  useEffect(() => {
    if (!enabled) return;
    return watchStudyCountdown(deadline, onStart, setRemainingMs, onTimeout);
  }, [enabled, deadline, onStart, onTimeout]);

  return remainingMs;
}
