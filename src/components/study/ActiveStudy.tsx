import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { Card, SessionAnswerOutcome, StudySession, StudyViewState } from "../../domain/types";
import { useAppState } from "../../state/AppStateContext";
import { StudyProgress } from "./StudyProgress";
import { StudyPrompt } from "./StudyPrompt";

interface ActiveStudyProps {
  session: StudySession;
  card: Card | undefined;
  deckName?: string;
}

type ActiveView = Extract<StudyViewState, { status: "question" | "answer" }>;

export function ActiveStudy({ session, card, deckName }: ActiveStudyProps) {
  const { dispatch } = useAppState();
  const [view, setView] = useState<ActiveView>({ status: "question", deadline: null });
  const [error, setError] = useState<string | null>(null);
  const locked = useRef(false);

  function showAnswer() {
    if (locked.current || view.status !== "question") return;
    setView({ status: "answer", deadline: view.deadline });
  }

  function answer(outcome: Extract<SessionAnswerOutcome, "correct" | "wrong">) {
    if (locked.current || !card || session.timed || view.status !== "answer") return;
    locked.current = true;
    setError(null);
    const result = dispatch({ type: "session/answer", cardId: card.id, outcome });
    if (!result.ok) {
      locked.current = false;
      setError(result.error);
    }
  }

  function finish() {
    if (locked.current) return;
    locked.current = true;
    setError(null);
    const result = dispatch({ type: "session/finish" });
    if (!result.ok) {
      locked.current = false;
      setError(result.error);
    }
  }

  return (
    <section className="page study-page">
      <header className="study-heading">
        <div>
          <h1>جلسه‌ی مطالعه</h1>
          {deckName && <p className="secondary-text" dir="auto">{deckName}</p>}
        </div>
        <button type="button" className="button" onClick={finish}>پایان زودهنگام</button>
      </header>

      {error && <p className="message message-error" role="alert">{error}</p>}
      <StudyProgress session={session} />

      {!card ? (
        <div className="surface study-notice" role="alert">
          <p>کارت فعلی پیدا نشد.</p>
          <Link className="button" to="/">بازگشت به مجموعه‌ها</Link>
        </div>
      ) : session.timed ? (
        <div className="surface study-notice">
          <p>رابط جلسه‌ی زمان‌دار در مرحله‌ی بعد تکمیل خواهد شد.</p>
          <Link className="button" to="/">بازگشت به مجموعه‌ها</Link>
        </div>
      ) : (
        <>
          <StudyPrompt card={card} view={view} />
          {view.status === "question" ? (
            <button type="button" className="button button-primary study-reveal" onClick={showAnswer}>نمایش پاسخ</button>
          ) : (
            <div className="study-answer-actions">
              <button type="button" className="button button-primary" onClick={() => answer("correct")}>بلد بودم</button>
              <button type="button" className="button study-wrong" onClick={() => answer("wrong")}>بلد نبودم</button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
