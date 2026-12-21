import { getCardText } from "./cardSearch";
import { normalizeEnglishText } from "./text";
import type { Card, WrittenQuizResult, WrittenQuizSession } from "./types";

export function createWrittenQuiz(deckId: string, cards: readonly Card[]): WrittenQuizSession | null {
  const cardIds = cards
    .filter((card) => card.deckId === deckId)
    .sort((first, second) => {
      const byCreation = first.createdAt - second.createdAt;
      if (byCreation !== 0) return byCreation;
      if (first.id < second.id) return -1;
      if (first.id > second.id) return 1;
      return 0;
    })
    .map((card) => card.id);

  if (cardIds.length === 0) return null;

  return {
    deckId,
    cardIds,
    currentIndex: 0,
    correctCount: 0,
    mistakes: [],
    view: { status: "answering" },
  };
}

export function isCorrectWrittenAnswer(userAnswer: string, correctAnswer: string): boolean {
  return normalizeEnglishText(userAnswer) === normalizeEnglishText(correctAnswer);
}

export function submitWrittenAnswer(session: WrittenQuizSession, card: Card, userAnswer: string): WrittenQuizSession {
  if (session.view.status !== "answering" || card.deckId !== session.deckId ||
    session.cardIds[session.currentIndex] !== card.id) return session;

  const { question, answer: correctAnswer } = getCardText(card);
  const isCorrect = isCorrectWrittenAnswer(userAnswer, correctAnswer);

  return {
    ...session,
    correctCount: session.correctCount + (isCorrect ? 1 : 0),
    mistakes: isCorrect ? session.mistakes : [...session.mistakes, { cardId: card.id, question, userAnswer, correctAnswer }],
    view: { status: "feedback", userAnswer, correctAnswer, isCorrect },
  };
}

export function buildWrittenQuizResult(session: WrittenQuizSession): WrittenQuizResult {
  return {
    totalCount: session.correctCount + session.mistakes.length,
    correctCount: session.correctCount,
    wrongCount: session.mistakes.length,
    mistakes: [...session.mistakes],
  };
}

export function advanceWrittenQuiz(session: WrittenQuizSession, cardId: string): WrittenQuizSession {
  if (session.view.status !== "feedback" || session.cardIds[session.currentIndex] !== cardId) return session;

  const currentIndex = session.currentIndex + 1;
  if (currentIndex === session.cardIds.length) {
    return { ...session, currentIndex, view: { status: "finished", result: buildWrittenQuizResult(session) } };
  }

  return { ...session, currentIndex, view: { status: "answering" } };
}
