import { STUDY_TIME_MS, STUDY_WARNING_MS } from "../../hooks/studyCountdown";
import { formatNumber } from "../../utils/format";

export function StudyCountdown({ remainingMs }: { remainingMs: number }) {
  const seconds = Math.ceil(remainingMs / 1000);
  const warning = remainingMs <= STUDY_WARNING_MS;

  return (
    <div className={`study-countdown${warning ? " study-countdown-warning" : ""}`}>
      <div className="countdown-label">
        <span>{warning ? "زمان رو به پایان است" : "زمان باقی‌مانده"}</span>
        <strong role="timer" aria-label={`${formatNumber(seconds)} ثانیه باقی‌مانده`}>
          {formatNumber(seconds)} ثانیه
        </strong>
      </div>
      <progress aria-label="زمان باقی‌مانده‌ی کارت" value={Math.min(remainingMs, STUDY_TIME_MS)} max={STUDY_TIME_MS} />
    </div>
  );
}
