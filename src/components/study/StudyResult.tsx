import { Link } from "react-router-dom";
import type { StudyViewState } from "../../domain/types";
import { formatNumber } from "../../utils/format";

interface StudyResultProps {
  view: Extract<StudyViewState, { status: "finished" }>;
  onClose: () => void;
}

const percentageFormat = new Intl.NumberFormat("fa-IR", { style: "percent", maximumFractionDigits: 1 });

function formatDuration(durationMs: number): string {
  const seconds = Math.floor(durationMs / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const parts: string[] = [];
  if (hours > 0) parts.push(`${formatNumber(hours)} ساعت`);
  if (minutes > 0) parts.push(`${formatNumber(minutes)} دقیقه`);
  parts.push(`${formatNumber(seconds % 60)} ثانیه`);
  return parts.join(" و ");
}

export function StudyResult({ view, onClose }: StudyResultProps) {
  const { summary } = view;
  const successRate = summary.successRate === null ? "—" : percentageFormat.format(summary.successRate / 100);

  return (
    <section className="page study-page study-result">
      <h1>نتیجه‌ی جلسه</h1>
      <div className="surface study-result-panel">
        <div className="study-success-rate">
          <p>درصد موفقیت</p>
          <strong>{successRate}</strong>
        </div>
        <dl className="study-result-stats">
          <div><dt>پاسخ درست</dt><dd className="study-correct">{formatNumber(summary.correctCount)}</dd></div>
          <div><dt>پاسخ غلط</dt><dd className="study-incorrect">{formatNumber(summary.wrongCount)}</dd></div>
          <div><dt>مدت جلسه</dt><dd>{formatDuration(summary.durationMs)}</dd></div>
          <div><dt>کارت‌های با تغییر جعبه</dt><dd>{formatNumber(summary.boxChangedCount)}</dd></div>
          {summary.timed && <div><dt>اتمام زمان</dt><dd>{formatNumber(summary.timedOutCount)}</dd></div>}
        </dl>
        <Link className="button button-primary" to="/" onClick={onClose}>بازگشت به مجموعه‌ها</Link>
      </div>
    </section>
  );
}
