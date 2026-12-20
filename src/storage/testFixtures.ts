import type { AppState, BasicCard, ClozeCard, Deck } from "../domain/types";

export const deck: Deck = { id: "deck-1", name: "English", createdAt: 0 };

export function basic(id = "a", fields: Partial<BasicCard> = {}): BasicCard {
  return {
    id, deckId: deck.id, type: "basic", question: "سوال", answer: "پاسخ",
    box: 1, createdAt: 0, nextReview: 10, ...fields,
  };
}

export function cloze(id: string, text: string, fields: Partial<ClozeCard> = {}): ClozeCard {
  return {
    id, deckId: deck.id, type: "cloze", clozeGroupId: "group-1",
    templateText: "[[الف]] و [[ب]]", clozeText: text,
    box: 1, createdAt: 0, nextReview: 10, ...fields,
  };
}

export function stateWithSession(): AppState {
  return {
    decks: [deck], cards: [basic("a", { box: 2, nextReview: 1000 }), basic("b")],
    settings: { testModeMinutes: true },
    session: {
      deckId: deck.id, cardIds: ["a", "b"], currentIndex: 1, startedAt: 10, timed: true,
      answers: [{ cardId: "a", initialBox: 1, finalBox: 2, outcome: "correct", answeredAt: 20 }],
    },
  };
}
