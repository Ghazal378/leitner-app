import { Link, useParams } from "react-router-dom";
import { PagePlaceholder } from "../components/PagePlaceholder";
import { useAppState } from "../state/AppStateContext";

export function QuizPage() {
  const { deckId } = useParams();
  const { state } = useAppState();
  const deck = state.decks.find((item) => item.id === deckId);

  return (
    <PagePlaceholder title="آزمون نوشتاری">
      {deck ? (
        <>
          <p>{deck.name}</p>
          <p className="secondary-text">رابط آزمون در مرحله‌ی بعد تکمیل خواهد شد.</p>
          <Link className="button" to={`/decks/${encodeURIComponent(deck.id)}`}>بازگشت به مجموعه</Link>
        </>
      ) : (
        <>
          <p>مجموعه پیدا نشد.</p>
          <Link className="button" to="/">بازگشت به مجموعه‌ها</Link>
        </>
      )}
    </PagePlaceholder>
  );
}
