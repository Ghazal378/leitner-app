import { Link } from "react-router-dom";
import type { WrittenQuizResult } from "../../domain/types";
import { formatNumber } from "../../utils/format";
import { QuizAnswerDetails } from "./QuizAnswerDetails";

interface QuizResultProps {
  result: WrittenQuizResult;
  deckName: string;
  deckPath: string;
  onRestart: () => void;
}

export function QuizResult({ result, deckName, deckPath, onRestart }: QuizResultProps) {
  return (
    <section className="page quiz-page">
      <header>
        <h1>نتیجه‌ی آزمون نوشتاری</h1>
        <p className="secondary-text" dir="auto">{deckName}</p>
      </header>

      <div className="surface quiz-result-panel">
        <dl className="quiz-result-stats">
          <div><dt>پاسخ درست</dt><dd className="quiz-correct-text">{formatNumber(result.correctCount)}</dd></div>
          <div><dt>پاسخ غلط</dt><dd className="quiz-wrong-text">{formatNumber(result.wrongCount)}</dd></div>
        </dl>
        <div className="page-actions">
          <button type="button" className="button button-primary" onClick={onRestart}>آزمون دوباره</button>
          <Link className="button" to={deckPath}>بازگشت به مجموعه</Link>
        </div>
      </div>

      {result.mistakes.length === 0 ? (
        <p role="status" className="surface quiz-feedback-correct quiz-perfect">همه‌ی پاسخ‌ها درست بودند.</p>
      ) : (
        <section className="page" aria-label="پاسخ‌های اشتباه">
          <h2>مرور اشتباه‌ها</h2>
          <ul className="quiz-mistakes">
            {result.mistakes.map((mistake) => (
              <li key={mistake.cardId} className="surface quiz-mistake">
                <h3>سوال</h3>
                <p className="quiz-mistake-question" dir="auto">{mistake.question}</p>
                <QuizAnswerDetails userAnswer={mistake.userAnswer} correctAnswer={mistake.correctAnswer} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  );
}
