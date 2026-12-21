import { useReducer } from "react";
import type { Card, StudySession } from "../../domain/types";
import { createUndoRedoState, reduceUndoRedo } from "../../domain/undoRedo";
import { ActiveStudy } from "./ActiveStudy";

interface StudySessionContentProps {
  session: StudySession;
  card: Card | undefined;
  deckName?: string;
}

export function StudySessionContent({ session, card, deckName }: StudySessionContentProps) {
  // This component survives card changes and unmounts when the session ends or the page is left.
  const [history, updateHistory] = useReducer(reduceUndoRedo, undefined, createUndoRedoState);

  return (
    <ActiveStudy
      key={`${session.currentIndex}-${session.cardIds[session.currentIndex]}`}
      session={session}
      card={card}
      deckName={deckName}
      history={history}
      updateHistory={updateHistory}
    />
  );
}
