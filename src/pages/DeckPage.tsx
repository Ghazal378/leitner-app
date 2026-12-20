import { Link, useParams } from "react-router-dom";
import { PagePlaceholder } from "../components/PagePlaceholder";
import { useAppState } from "../state/AppStateContext";

export function DeckPage() {
  const { deckId } = useParams();
  const { state } = useAppState();
  const deck = state.decks.find((item) => item.id === deckId);

  if (!deck) {
    return (
      <PagePlaceholder title="مجموعه پیدا نشد">
        <Link className="button" to="/">بازگشت به مجموعه‌ها</Link>
      </PagePlaceholder>
    );
  }

  return (
    <PagePlaceholder title={deck.name}>
      <p className="secondary-text">مدیریت کارت‌های این مجموعه در مرحله‌ی بعد تکمیل خواهد شد.</p>
      <div className="page-actions">
        <Link className="button" to="/">بازگشت به مجموعه‌ها</Link>
        <Link className="button button-primary" to={`/quiz/${encodeURIComponent(deck.id)}`}>آزمون نوشتاری</Link>
      </div>
    </PagePlaceholder>
  );
}
