import { useCallback, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { Card, SessionAnswerOutcome, StudySession, StudyViewState, TimestampMs, UndoRedoState } from "../../domain/types";
import type { UndoRedoAction } from "../../domain/undoRedo";
import { useStudyCountdown } from "../../hooks/useStudyCountdown";
import { useAppState } from "../../state/AppStateContext";
import { StudyProgress } from "./StudyProgress";
import { StudyPrompt } from "./StudyPrompt";
import { StudyCountdown } from "./StudyCountdown";
import { StudyHistoryControls } from "./StudyHistoryControls";

interface ActiveStudyProps {
  session: StudySession;
  card: Card | undefined;
  deckName?: string;
  history: UndoRedoState;
  updateHistory: (action: UndoRedoAction) => void;
}

type ActiveView = Extract<StudyViewState, { status: "question" | "answer" }>;

export function ActiveStudy({ session, card, deckName, history, updateHistory }: ActiveStudyProps) {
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
    } else if (!session.timed && result.historyEntry) {
      updateHistory({ type: "record", entry: result.historyEntry });
    }
  }, [card, dispatch, session.timed, view.deadline, updateHistory]);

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

  function changeHistory(direction: "undo" | "redo") {
    if (session.timed || locked.current) return;
    const stack = direction === "undo" ? history.undoStack : history.redoStack;
    const entry = stack.at(-1);
    if (!entry) return;

    locked.current = true;
    setError(null);
    const result = dispatch({ type: direction === "undo" ? "session/undo" : "session/redo", entry });
    if (result.ok) {
      updateHistory({ type: direction });
    } else {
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
      {session.timed && card && <StudyCountdown remainingMs={remainingMs} />}
      {!session.timed && (
        <StudyHistoryControls
          canUndo={history.undoStack.length > 0}
          canRedo={history.redoStack.length > 0}
          onUndo={() => changeHistory("undo")}
          onRedo={() => changeHistory("redo")}
        />
      )}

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
