import { getClozeQuestion } from "../../domain/cloze";
import { isDue } from "../../domain/leitner";
import type { Card, TimestampMs } from "../../domain/types";
import { formatNumber, formatReviewTime } from "../../utils/format";

interface CardListItemProps {
  card: Card;
  now: TimestampMs;
  onEdit: () => void;
  onDelete: () => void;
}

export function CardListItem({ card, now, onEdit, onDelete }: CardListItemProps) {
  const question = card.type === "basic" ? card.question : getClozeQuestion(card);
  const answer = card.type === "basic" ? card.answer : card.clozeText;
  const due = isDue(card, now);

  return (
    <article className="surface card-list-item">
      <header className="card-item-header">
        <div className="card-item-labels">
          <span className="card-type">{card.type === "basic" ? "معمولی" : "جای خالی"}</span>
          <span className="card-box">جعبه‌ی {formatNumber(card.box)}</span>
        </div>
        <div className="page-actions">
          <button type="button" className="button button-compact" onClick={onEdit} aria-label={`ویرایش کارت ${question}`}>
            {card.type === "cloze" ? "ویرایش گروه" : "ویرایش"}
          </button>
          <button type="button" className="button button-compact button-danger" onClick={onDelete} aria-label={`حذف کارت ${question}`}>حذف</button>
        </div>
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
