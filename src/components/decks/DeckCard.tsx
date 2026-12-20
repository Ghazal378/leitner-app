import { Link } from "react-router-dom";
import { isDue } from "../../domain/leitner";
import type { Card, Deck, TimestampMs } from "../../domain/types";

interface DeckCardProps {
  deck: Deck;
  cards: readonly Card[];
  now: TimestampMs;
  onEdit: () => void;
  onDelete: () => void;
  onStartStudy: (timed: boolean) => void;
}

const numberFormat = new Intl.NumberFormat("fa-IR");
const reviewFormat = new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" });

function formatReviewTime(timestamp: TimestampMs): string {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? "زمان نامشخص" : reviewFormat.format(date);
}

export function DeckCard({ deck, cards, now, onEdit, onDelete, onStartStudy }: DeckCardProps) {
  const dueCount = cards.filter((card) => isDue(card, now)).length;
  const nextReview = cards.reduce((earliest, card) => Math.min(earliest, card.nextReview), Infinity);
  const canStudy = dueCount > 0;
  const encodedId = encodeURIComponent(deck.id);

  return (
    <article className="surface deck-card">
      <header className="deck-card-heading">
        <h2>{deck.name}</h2>
        <div className="page-actions">
          <button type="button" className="button button-compact" onClick={onEdit} aria-label={`ویرایش ${deck.name}`}>ویرایش</button>
          <button type="button" className="button button-compact button-danger" onClick={onDelete} aria-label={`حذف ${deck.name}`}>حذف</button>
        </div>
      </header>

      <dl className="deck-counts">
        <div><dt>کل کارت‌ها</dt><dd>{numberFormat.format(cards.length)}</dd></div>
        <div className={canStudy ? "due-count" : undefined}><dt>سررسیدشده</dt><dd>{numberFormat.format(dueCount)}</dd></div>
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
      <div className="page-actions deck-links-row">
        <Link className="button" to={`/decks/${encodedId}`}>{cards.length === 0 ? "افزودن کارت" : "کارت‌های مجموعه"}</Link>
        <Link className="button" to={`/quiz/${encodedId}`}>آزمون نوشتاری</Link>
      </div>
    </article>
  );
}
