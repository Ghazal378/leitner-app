import { useCallback, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { Card, SessionAnswerOutcome, StudySession, StudyViewState, TimestampMs } from "../../domain/types";
import { useStudyCountdown } from "../../hooks/useStudyCountdown";
import { useAppState } from "../../state/AppStateContext";
import { StudyProgress } from "./StudyProgress";
import { StudyPrompt } from "./StudyPrompt";
import { StudyCountdown } from "./StudyCountdown";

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

  const beginCountdown = useCallback((deadline: TimestampMs) => {
    setView((current) => current.deadline === null ? { ...current, deadline } : current);
  }, []);

  const submitAnswer = useCallback((outcome: SessionAnswerOutcome, answeredAt: TimestampMs) => {
    if (locked.current || !card || (session.timed && view.deadline === null)) return;
    locked.current = true;
    setError(null);
    const result = dispatch({ type: "session/answer", cardId: card.id, outcome, deadline: view.deadline ?? undefined, answeredAt });
    if (!result.ok) {
      locked.current = false;
      setError(result.error);
    }
  }, [card, dispatch, session.timed, view.deadline]);

  const onTimeout = useCallback((now: TimestampMs) => submitAnswer("timeout", now), [submitAnswer]);
  const remainingMs = useStudyCountdown(session.timed && card !== undefined, view.deadline, beginCountdown, onTimeout);

  function showAnswer() {
    if (locked.current || view.status !== "question" || (session.timed && view.deadline === null)) return;
    setView({ status: "answer", deadline: view.deadline });
  }

  function answer(outcome: Extract<SessionAnswerOutcome, "correct" | "wrong">) {
    const answeredAt = Date.now();
    if (view.status === "answer") submitAnswer(outcome, answeredAt);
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
      {session.timed && card && <StudyCountdown remainingMs={remainingMs} />}

      {!card ? (
        <div className="surface study-notice" role="alert">
          <p>کارت فعلی پیدا نشد.</p>
          <Link className="button" to="/">بازگشت به مجموعه‌ها</Link>
        </div>
      ) : (
        <>
          <StudyPrompt card={card} view={view} />
          {session.timed && remainingMs === 0 && error ? (
            <button type="button" className="button button-primary study-reveal" onClick={() => onTimeout(Date.now())}>تلاش مجدد برای ثبت پایان زمان</button>
          ) : view.status === "question" ? (
            <button type="button" className="button button-primary study-reveal" disabled={session.timed && view.deadline === null} onClick={showAnswer}>نمایش پاسخ</button>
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
