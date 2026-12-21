import { Link, useParams } from "react-router-dom";
import { PagePlaceholder } from "../components/PagePlaceholder";
import { DeckNotFound } from "../components/DeckNotFound";
import { WrittenQuiz } from "../components/quiz/WrittenQuiz";
import { createWrittenQuiz } from "../domain/writtenQuiz";
import { useAppState } from "../state/AppStateContext";
import "../styles/cards.css";
import "../styles/quiz.css";

export function QuizPage() {
  const { deckId } = useParams();
  const { state } = useAppState();
  const deck = state.decks.find((item) => item.id === deckId);

  if (!deck) return <DeckNotFound />;

  const initialSession = createWrittenQuiz(deck.id, state.cards);
  if (!initialSession) {
    return (
      <PagePlaceholder title="آزمون نوشتاری">
        <p>این مجموعه هنوز کارتی ندارد.</p>
        <Link className="button button-primary" to={`/decks/${encodeURIComponent(deck.id)}`}>بازگشت به مجموعه</Link>
      </PagePlaceholder>
    );
  }

  return <WrittenQuiz key={deck.id} deck={deck} cards={state.cards} initialSession={initialSession} />;
}
