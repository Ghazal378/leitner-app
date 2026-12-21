import { getClozeQuestion } from "../../domain/cloze";
import type { Card, StudyViewState } from "../../domain/types";

interface StudyPromptProps {
  card: Card;
  view: Extract<StudyViewState, { status: "question" | "answer" }>;
}

export function StudyPrompt({ card, view }: StudyPromptProps) {
  const question = card.type === "basic" ? card.question : getClozeQuestion(card);
  const answer = card.type === "basic" ? card.answer : card.clozeText;

  return (
    <article className="surface study-card">
      <div className="study-question">
        <h2>سوال</h2>
        <p className="study-card-text" dir="auto">{question}</p>
      </div>
      <div aria-live="polite">
        {view.status === "answer" && (
          <div className="study-answer">
            <h2>پاسخ</h2>
            <p className="study-card-text" dir="auto">{answer}</p>
          </div>
        )}
      </div>
    </article>
  );
}
