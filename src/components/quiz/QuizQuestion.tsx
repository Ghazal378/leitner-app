import { useState } from "react";
import type { FormEvent } from "react";
import { getCardText } from "../../domain/cardSearch";
import type { Card, WrittenQuizViewState } from "../../domain/types";
import { CardTextField } from "../cards/CardTextField";
import { QuizAnswerDetails } from "./QuizAnswerDetails";

interface QuizQuestionProps {
  card: Card;
  view: Extract<WrittenQuizViewState, { status: "answering" | "feedback" }>;
  isLast: boolean;
  onSubmit: (answer: string) => void;
  onNext: () => void;
}

export function QuizQuestion({ card, view, isLast, onSubmit, onNext }: QuizQuestionProps) {
  const [answer, setAnswer] = useState("");
  const { question } = getCardText(card);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (view.status === "answering") onSubmit(answer);
  }

  return (
    <article className="surface quiz-question">
      <div className="quiz-question-text">
        <h2>سوال</h2>
        <p dir="auto">{question}</p>
      </div>
      {view.status === "answering" ? (
        <form className="quiz-answer-form" onSubmit={submit} noValidate>
          <CardTextField label="پاسخ شما" value={answer} onChange={setAnswer} required={false} autoFocus />
          <button type="submit" className="button button-primary">ثبت پاسخ</button>
        </form>
      ) : (
        <div className="quiz-answer-form">
          <p role="status" className={`quiz-feedback ${view.isCorrect ? "quiz-feedback-correct" : "quiz-feedback-wrong"}`}>
            {view.isCorrect ? "پاسخ درست است." : "پاسخ غلط است."}
          </p>
          <QuizAnswerDetails userAnswer={view.userAnswer} correctAnswer={view.correctAnswer} />
          <button type="button" className="button button-primary" onClick={onNext}>
            {isLast ? "مشاهده‌ی نتیجه" : "کارت بعدی"}
          </button>
        </div>
      )}
    </article>
  );
}
