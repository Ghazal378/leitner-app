import { Link } from "react-router-dom";
import { DeckStudyControls } from "./DeckStudyControls";
import type { Card, Deck, TimestampMs } from "../../domain/types";

interface DeckCardProps {
  deck: Deck;
  cards: readonly Card[];
  now: TimestampMs;
  onEdit: () => void;
  onDelete: () => void;
  onStartStudy: (timed: boolean) => void;
}

export function DeckCard({ deck, cards, now, onEdit, onDelete, onStartStudy }: DeckCardProps) {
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

      <DeckStudyControls cards={cards} now={now} onStartStudy={onStartStudy} />
      <div className="page-actions deck-links-row">
        <Link className="button" to={`/decks/${encodedId}`}>{cards.length === 0 ? "افزودن کارت" : "کارت‌های مجموعه"}</Link>
        <Link className="button" to={`/quiz/${encodedId}`}>آزمون نوشتاری</Link>
      </div>
    </article>
  );
}
