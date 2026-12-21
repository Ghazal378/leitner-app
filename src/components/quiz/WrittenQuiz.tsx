import { useState } from "react";
import { Link } from "react-router-dom";
import type { Card, Deck, WrittenQuizSession } from "../../domain/types";
import { advanceWrittenQuiz, submitWrittenAnswer } from "../../domain/writtenQuiz";
import { formatNumber } from "../../utils/format";
import { QuizQuestion } from "./QuizQuestion";
import { QuizResult } from "./QuizResult";

interface WrittenQuizProps {
  deck: Deck;
  cards: readonly Card[];
  initialSession: WrittenQuizSession;
}

export function WrittenQuiz({ deck, cards, initialSession }: WrittenQuizProps) {
  const [quiz, setQuiz] = useState(initialSession);
  const restart = () => setQuiz(initialSession);
  const deckPath = `/decks/${encodeURIComponent(deck.id)}`;

  if (quiz.view.status === "finished") {
    return <QuizResult result={quiz.view.result} deckName={deck.name} deckPath={deckPath} onRestart={restart} />;
  }

  const currentId = quiz.cardIds[quiz.currentIndex];
  const card = cards.find((item) => item.id === currentId && item.deckId === quiz.deckId);
  const answeredCount = quiz.correctCount + quiz.mistakes.length;

  return (
    <section className="page quiz-page">
      <header className="quiz-heading">
        <div>
          <h1>آزمون نوشتاری</h1>
          <p className="secondary-text" dir="auto">{deck.name}</p>
        </div>
        <Link className="back-link" to={deckPath}>بازگشت به مجموعه</Link>
      </header>

      <div className="quiz-progress">
        <p role="status">سوال {formatNumber(quiz.currentIndex + 1)} از {formatNumber(quiz.cardIds.length)}</p>
        <progress aria-label="پیشرفت آزمون" value={answeredCount} max={quiz.cardIds.length} />
      </div>

      {card ? (
        <QuizQuestion
          key={`${quiz.currentIndex}-${card.id}`}
          card={card}
          view={quiz.view}
          isLast={quiz.currentIndex === quiz.cardIds.length - 1}
          onSubmit={(userAnswer) => setQuiz((current) => submitWrittenAnswer(current, card, userAnswer))}
          onNext={() => setQuiz((current) => advanceWrittenQuiz(current, card.id))}
        />
      ) : (
        <div className="surface quiz-notice">
          <p role="alert">کارت فعلی پیدا نشد.</p>
          <button type="button" className="button button-primary" onClick={restart}>آزمون دوباره</button>
        </div>
      )}
    </section>
  );
}
