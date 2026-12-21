import { compareCreatedAtAndId } from "./cardOrder";
import { isDue, reviewCard } from "./leitner";
import type {
  Card,
  SessionAnswer,
  SessionAnswerOutcome,
  SessionSummary,
  Settings,
  StudySession,
  TimestampMs,
} from "./types";

export function getDueCards(
  cards: readonly Card[],
  deckId: string,
  now: TimestampMs,
): Card[] {
  return cards
    .filter((card) => card.deckId === deckId && isDue(card, now))
    .sort((first, second) => {
      const byReview = first.nextReview - second.nextReview;
      if (byReview !== 0) return byReview;

      return compareCreatedAtAndId(first, second);
    });
}

export function createSession(
  deckId: string,
  cards: readonly Card[],
  now: TimestampMs,
  timed: boolean,
): StudySession | null {
  const cardIds = getDueCards(cards, deckId, now).map((card) => card.id);
  if (cardIds.length === 0) return null;

  return {
    deckId,
    cardIds,
    currentIndex: 0,
    answers: [],
    startedAt: now,
    timed,
  };
}

export function isSessionFinished(session: StudySession): boolean {
  return session.currentIndex >= session.cardIds.length;
}

export function recordAnswer(
  session: StudySession,
  card: Card,
  outcome: SessionAnswerOutcome,
  now: TimestampMs,
  settings: Settings,
): { session: StudySession; card: Card } | null {
  if (
    isSessionFinished(session) ||
    card.deckId !== session.deckId ||
    session.cardIds[session.currentIndex] !== card.id ||
    session.answers.some((answer) => answer.cardId === card.id) ||
    (outcome === "timeout" && !session.timed)
  ) {
    return null;
  }

  const updatedCard = reviewCard(card, outcome, now, settings);
  const answer: SessionAnswer = {
    cardId: card.id,
    initialBox: card.box,
    finalBox: updatedCard.box,
    outcome,
    answeredAt: now,
  };

  return {
    card: updatedCard,
    session: {
      ...session,
      currentIndex: session.currentIndex + 1,
      answers: [...session.answers, answer],
    },
  };
}

export function removeCardFromSession(
  session: StudySession,
  cardId: string,
): StudySession {
  // Keep the answered prefix of the queue for progress and summary counts.
  const index = session.cardIds.indexOf(cardId, session.currentIndex);
  if (index === -1) return session;

  return {
    ...session,
    cardIds: session.cardIds.filter((_, cardIndex) => cardIndex !== index),
  };
}

export function getSessionAnswerCounts(session: StudySession) {
  const totalAnswered = session.answers.length;
  const correctCount = session.answers.filter((answer) => answer.outcome === "correct").length;
  return { totalAnswered, correctCount, wrongCount: totalAnswered - correctCount };
}

export function summarizeSession(session: StudySession, now: TimestampMs): SessionSummary {
  const { totalAnswered, correctCount, wrongCount } = getSessionAnswerCounts(session);
  const summary = {
    totalAnswered,
    correctCount,
    wrongCount,
    successRate: totalAnswered === 0 ? null : (correctCount / totalAnswered) * 100,
    durationMs: Math.max(0, now - session.startedAt),
    boxChangedCount: session.answers.filter((answer) => answer.initialBox !== answer.finalBox).length,
  };

  if (session.timed) {
    return {
      ...summary,
      timed: true,
      timedOutCount: session.answers.filter((answer) => answer.outcome === "timeout").length,
    };
  }

  return { ...summary, timed: false };
}
