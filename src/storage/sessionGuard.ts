import { getNextBox } from "../domain/leitner";
import { getDueCards } from "../domain/session";
import type { Card, Deck, SessionAnswer, StudySession } from "../domain/types";
import { isArray, isBox, isNonEmptyString, isRecord, isTimestamp } from "./guards";

function readAnswer(value: unknown): SessionAnswer | null {
  if (!isRecord(value) || !isNonEmptyString(value.cardId) ||
    !isBox(value.initialBox) || !isBox(value.finalBox) || !isTimestamp(value.answeredAt) ||
    (value.outcome !== "correct" && value.outcome !== "wrong" && value.outcome !== "timeout")) {
    return null;
  }

  if (getNextBox(value.initialBox, value.outcome) !== value.finalBox) return null;

  return {
    cardId: value.cardId, initialBox: value.initialBox, finalBox: value.finalBox,
    outcome: value.outcome, answeredAt: value.answeredAt,
  };
}

export function readSession(value: unknown, decks: readonly Deck[], cards: readonly Card[]): StudySession | null {
  if (!isRecord(value) || !isNonEmptyString(value.deckId) ||
    !decks.some((deck) => deck.id === value.deckId) || !isArray(value.cardIds) ||
    !value.cardIds.every(isNonEmptyString) || !isTimestamp(value.currentIndex) ||
    value.currentIndex >= value.cardIds.length || !isArray(value.answers) ||
    value.answers.length !== value.currentIndex || !isTimestamp(value.startedAt) ||
    typeof value.timed !== "boolean") {
    return null;
  }

  const cardIds = value.cardIds;
  if (new Set(cardIds).size !== cardIds.length) return null;

  const cardsById = new Map(cards.map((card) => [card.id, card]));
  const answers: SessionAnswer[] = [];

  for (const [index, rawAnswer] of value.answers.entries()) {
    const answer = readAnswer(rawAnswer);
    if (!answer || answer.cardId !== cardIds[index] ||
      (!value.timed && answer.outcome === "timeout")) return null;

    // Answered cards may have been deleted. Their historical records remain valid.
    const card = cardsById.get(answer.cardId);
    if (card && (card.deckId !== value.deckId || card.box !== answer.finalBox)) return null;
    answers.push(answer);
  }

  const pendingIds = cardIds.slice(value.currentIndex);
  const pendingCards: Card[] = [];
  for (const id of pendingIds) {
    const card = cardsById.get(id);
    if (!card || card.deckId !== value.deckId) return null;
    pendingCards.push(card);
  }

  const sortedPending = getDueCards(pendingCards, value.deckId, value.startedAt);
  if (sortedPending.length !== pendingIds.length ||
    sortedPending.some((card, index) => card.id !== pendingIds[index])) return null;

  return {
    deckId: value.deckId, cardIds: [...cardIds], currentIndex: value.currentIndex,
    answers, startedAt: value.startedAt, timed: value.timed,
  };
}
