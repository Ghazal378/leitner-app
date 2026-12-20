import { describe, expect, it } from "vitest";
import { loadState } from "./localStorage";
import { readSession } from "./sessionGuard";
import { basic, deck, stateWithSession } from "./testFixtures";

const state = stateWithSession();
const session = state.session;
if (!session) throw new Error("Expected a session");

describe("readSession", () => {
  it("restores a valid incomplete session, including history for an individually deleted answered card", () => {
    expect(readSession(session, state.decks, state.cards)).toEqual(session);
    expect(readSession(session, state.decks, [basic("b")])).toEqual(session);
  });

  it("allows backwards clock changes in stored timestamps", () => {
    const changed = { ...session, answers: [{ ...session.answers[0], answeredAt: 0 }] };
    expect(readSession(changed, state.decks, state.cards)).toEqual(changed);
  });

  it.each([
    null, undefined, [], {},
    { ...session, deckId: "missing" },
    { ...session, cardIds: [] },
    { ...session, cardIds: ["a", "a"] },
    { ...session, cardIds: ["a", 2] },
    { ...session, cardIds: ["a", "missing"] },
    { ...session, currentIndex: -1 },
    { ...session, currentIndex: 0.5 },
    { ...session, currentIndex: 0 },
    { ...session, currentIndex: 2 },
    { ...session, startedAt: Infinity },
    { ...session, timed: "true" },
    { ...session, answers: null },
    { ...session, answers: [{ ...session.answers[0], cardId: "b" }] },
    { ...session, answers: [{ ...session.answers[0], initialBox: 6 }] },
    { ...session, answers: [{ ...session.answers[0], finalBox: 3 }] },
    { ...session, answers: [{ ...session.answers[0], outcome: "unknown" }] },
    { ...session, answers: [{ ...session.answers[0], answeredAt: -1 }] },
    { ...session, timed: false, answers: [{ ...session.answers[0], outcome: "timeout", finalBox: 1 }] },
  ])("rejects invalid session %j", (value) => {
    expect(readSession(value, state.decks, state.cards)).toBeNull();
  });

  it("rejects cards in another deck, incompatible final boxes and invalid pending order", () => {
    const otherDeck = { ...deck, id: "other", name: "Other" };
    expect(readSession(session, [deck, otherDeck], [state.cards[0], basic("b", { deckId: otherDeck.id })])).toBeNull();
    expect(readSession(session, [deck], [basic("a"), basic("b")])).toBeNull();
    expect(readSession(session, [deck], [state.cards[0], basic("b", { nextReview: 11 })])).toBeNull();
    expect(readSession({ ...session, cardIds: ["a", "c", "b"] }, [deck], [...state.cards, basic("c")])).toBeNull();
  });

  it("clears the whole session after a pending card is rejected during catalog recovery", () => {
    const result = loadState({ getItem: () => JSON.stringify({
      ...state, cards: [state.cards[0], { ...state.cards[1], box: 9 }],
    }) });
    expect(result.state.session).toBeNull();
    expect(result.state.cards).toEqual([state.cards[0]]);
    expect(result.state.settings).toEqual(state.settings);
  });
});
