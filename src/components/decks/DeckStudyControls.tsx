import { isDue } from "../../domain/leitner";
import type { Card, TimestampMs } from "../../domain/types";
import { formatNumber, formatReviewTime } from "../../utils/format";

interface DeckStudyControlsProps {
  cards: readonly Card[];
  now: TimestampMs;
  onStartStudy: (timed: boolean) => void;
}

export function DeckStudyControls({ cards, now, onStartStudy }: DeckStudyControlsProps) {
  const dueCount = cards.filter((card) => isDue(card, now)).length;
  const nextReview = cards.reduce((earliest, card) => Math.min(earliest, card.nextReview), Infinity);
  const canStudy = dueCount > 0;

  return (
    <>
      <dl className="deck-counts">
        <div><dt>کل کارت‌ها</dt><dd>{formatNumber(cards.length)}</dd></div>
        <div className={canStudy ? "due-count" : undefined}><dt>سررسیدشده</dt><dd>{formatNumber(dueCount)}</dd></div>
      </dl>
      <div className="deck-status" role="status">
        {cards.length === 0 ? (
          <p>این مجموعه هنوز کارتی ندارد.</p>
        ) : !canStudy ? (
          <>
            <p>در حال حاضر کارتی سررسید نشده است.</p>
            <p className="secondary-text">نزدیک‌ترین مرور بعدی: {formatReviewTime(nextReview)}</p>
          </>
        ) : (
          <p className="deck-ready">آماده‌ی مطالعه</p>
        )}
      </div>
      <div className="deck-study-actions">
        <button type="button" className="button button-primary" disabled={!canStudy} onClick={() => onStartStudy(false)}>
          مطالعه‌ی عادی
        </button>
        <button type="button" className="button" disabled={!canStudy} onClick={() => onStartStudy(true)}>
          مطالعه‌ی زمان‌دار
        </button>
      </div>
    </>
  );
}
