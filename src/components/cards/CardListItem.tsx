import { Link } from "react-router-dom";
import { getCardText } from "../../domain/cardSearch";
import { isDue } from "../../domain/leitner";
import type { Card, Deck, TimestampMs } from "../../domain/types";
import { formatNumber, formatReviewTime } from "../../utils/format";

interface CardListItemProps {
  card: Card;
  now: TimestampMs;
  deck?: Deck;
  onEdit?: () => void;
  onDelete?: () => void;
}

export function CardListItem({ card, now, deck, onEdit, onDelete }: CardListItemProps) {
  const { question, answer } = getCardText(card);
  const due = isDue(card, now);

  return (
    <article className="surface card-list-item">
      {deck && (
        <Link className="card-deck-link" to={`/decks/${encodeURIComponent(deck.id)}`} dir="auto">{deck.name}</Link>
      )}
      <header className="card-item-header">
        <div className="card-item-labels">
          <span className="card-type">{card.type === "basic" ? "معمولی" : "جای خالی"}</span>
          <span className="card-box">جعبه‌ی {formatNumber(card.box)}</span>
        </div>
        {(onEdit || onDelete) && (
          <div className="page-actions">
            {onEdit && <button type="button" className="button button-compact" onClick={onEdit} aria-label={`ویرایش کارت ${question}`}>
              {card.type === "cloze" ? "ویرایش گروه" : "ویرایش"}
            </button>}
            {onDelete && <button type="button" className="button button-compact button-danger" onClick={onDelete} aria-label={`حذف کارت ${question}`}>حذف</button>}
          </div>
        )}
      </header>
      <dl className="card-content">
        <div><dt>سوال</dt><dd dir="auto">{question}</dd></div>
        <div><dt>پاسخ</dt><dd dir="auto">{answer}</dd></div>
      </dl>
      <footer className="card-review">
        <span className={due ? "card-due" : "secondary-text"}>{due ? "سررسیدشده" : "سررسیدنشده"}</span>
        <span className="secondary-text">مرور بعدی: {formatReviewTime(card.nextReview)}</span>
      </footer>
    </article>
  );
}
