import { createClozeCards, editClozeGroup } from "../domain/cloze";
import { isSessionFinished, removeCardFromSession, summarizeSession } from "../domain/session";
import type { AppState, BasicCard, Card, ClozeCard, TimestampMs } from "../domain/types";
import { validateBasicCard, validateDeckName } from "../domain/validation";
import type { AppAction, Transition } from "./actions";

type CatalogAction = Extract<AppAction, { type: `deck/${string}` | `basic/${string}` | `cloze/${string}` | "card/delete" }>;

function replaceCards(state: AppState, cards: Card[], removedIds: readonly string[], now: TimestampMs): Transition {
  let session = state.session;
  for (const id of removedIds) {
    if (session) session = removeCardFromSession(session, id);
  }

  if (session && isSessionFinished(session)) {
    return { ok: true, state: { ...state, cards, session: null }, summary: summarizeSession(session, now) };
  }
  return { ok: true, state: { ...state, cards, session } };
}

export function applyCatalogAction(
  state: AppState,
  action: CatalogAction,
  now: TimestampMs,
  createId: () => string,
): Transition {
  switch (action.type) {
    case "deck/create":
    case "deck/edit": {
      const editingId = action.type === "deck/edit" ? action.deckId : undefined;
      if (editingId !== undefined && !state.decks.some((deck) => deck.id === editingId)) {
        return { ok: false, error: "مجموعه پیدا نشد." };
      }
      const error = validateDeckName(action.name, state.decks, editingId);
      if (error) return { ok: false, error, fieldErrors: { name: error } };
      const name = action.name.trim();
      if (editingId !== undefined) {
        const decks = state.decks.map((deck) => deck.id === editingId ? { ...deck, name } : deck);
        return { ok: true, state: { ...state, decks } };
      }
      const id = createId();
      return { ok: true, state: { ...state, decks: [...state.decks, { id, name, createdAt: now }] }, createdId: id };
    }
    case "deck/delete": {
      if (!state.decks.some((deck) => deck.id === action.deckId)) return { ok: false, error: "مجموعه پیدا نشد." };
      return {
        ok: true,
        state: {
          ...state,
          decks: state.decks.filter((deck) => deck.id !== action.deckId),
          cards: state.cards.filter((card) => card.deckId !== action.deckId),
          session: state.session?.deckId === action.deckId ? null : state.session,
        },
        clearSummary: state.session?.deckId === action.deckId,
      };
    }
    case "basic/create":
    case "basic/edit": {
      const errors = validateBasicCard(action.question, action.answer);
      const error = errors.question ?? errors.answer;
      if (error) return { ok: false, error, fieldErrors: errors };
      const question = action.question.trim();
      const answer = action.answer.trim();

      if (action.type === "basic/edit") {
        const existing = state.cards.find((card) => card.id === action.cardId);
        if (!existing || existing.type !== "basic") return { ok: false, error: "کارت معمولی پیدا نشد." };
        const cards = state.cards.map((card) => card.id === existing.id ? { ...existing, question, answer } : card);
        return { ok: true, state: { ...state, cards } };
      }

      if (!state.decks.some((deck) => deck.id === action.deckId)) return { ok: false, error: "مجموعه پیدا نشد." };
      const card: BasicCard = {
        id: createId(), deckId: action.deckId, type: "basic", question, answer,
        box: 1, createdAt: now, nextReview: now,
      };
      return { ok: true, state: { ...state, cards: [...state.cards, card] }, createdId: card.id };
    }
    case "card/delete": {
      if (!state.cards.some((card) => card.id === action.cardId)) return { ok: false, error: "کارت پیدا نشد." };
      return replaceCards(state, state.cards.filter((card) => card.id !== action.cardId), [action.cardId], now);
    }
    case "cloze/create": {
      if (!state.decks.some((deck) => deck.id === action.deckId)) return { ok: false, error: "مجموعه پیدا نشد." };
      const result = createClozeCards(action.deckId, action.templateText, now, createId);
      if (!result.ok) return { ...result, fieldErrors: { templateText: result.error } };
      return { ok: true, state: { ...state, cards: [...state.cards, ...result.cards] }, createdId: result.cards[0].clozeGroupId };
    }
    case "cloze/edit": {
      const group = state.cards.filter((card): card is ClozeCard => card.type === "cloze" && card.clozeGroupId === action.clozeGroupId);
      const result = editClozeGroup(group, action.templateText, now, createId);
      if (!result.ok) return { ...result, fieldErrors: { templateText: result.error } };
      const groupIds = new Set(group.map((card) => card.id));
      const retainedIds = new Set(result.cards.map((card) => card.id));
      const removedIds = group.filter((card) => !retainedIds.has(card.id)).map((card) => card.id);
      const cards = [...state.cards.filter((card) => !groupIds.has(card.id)), ...result.cards];
      return replaceCards(state, cards, removedIds, now);
    }
  }
}
