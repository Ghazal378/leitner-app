import type { StudySession } from "../../domain/types";
import { formatNumber } from "../../utils/format";

export function StudyProgress({ session }: { session: StudySession }) {
  const correctCount = session.answers.filter((answer) => answer.outcome === "correct").length;
  const wrongCount = session.answers.length - correctCount;
  const total = session.cardIds.length;
  const current = Math.min(session.currentIndex + 1, total);

  return (
    <div className="study-progress">
      <div className="study-progress-labels" aria-live="polite">
        <strong>{formatNumber(current)} از {formatNumber(total)}</strong>
        <dl className="study-live-stats">
          <div className="study-correct"><dt>درست</dt><dd>{formatNumber(correctCount)}</dd></div>
          <div className="study-incorrect"><dt>غلط</dt><dd>{formatNumber(wrongCount)}</dd></div>
        </dl>
      </div>
      <progress aria-label="پیشرفت جلسه" value={session.currentIndex} max={total || 1} />
    </div>
  );
}
