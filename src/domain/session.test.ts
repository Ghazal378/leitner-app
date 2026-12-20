import { describe, expect, it } from "vitest";
import {
  createSession,
  getDueCards,
  isSessionFinished,
  recordAnswer,
  removeCardFromSession,
  summarizeSession,
} from "./session";
import type { BasicCard, StudySession } from "./types";

const NOW = 1_800_000_000_000;
const settings = { testModeMinutes: true };

function makeCard(id: string, overrides: Partial<BasicCard> = {}): BasicCard {
  return {
    id, deckId: "deck-1", type: "basic", question: "سوال", answer: "پاسخ",
    box: 1, createdAt: NOW - 100, nextReview: NOW,
    ...overrides,
  };
}

function start(cards: BasicCard[], timed = false): StudySession {
  const session = createSession("deck-1", cards, NOW, timed);
  if (!session) throw new Error("Expected a session with due cards");
  return session;
}

describe("getDueCards and createSession", () => {
  it("filters by deck and due time, then sorts by review, creation and ID without mutation", () => {
    const cards = [
      makeCard("c"), makeCard("b"), makeCard("a"),
      makeCard("older", { createdAt: NOW - 200 }),
      makeCard("earliest", { nextReview: NOW - 1 }),
      makeCard("other-deck", { deckId: "deck-2" }),
      makeCard("future", { nextReview: NOW + 1 }),
    ];
    Object.freeze(cards);

    expect(getDueCards(cards, "deck-1", NOW).map((card) => card.id)).toEqual([
      "earliest", "older", "a", "b", "c",
    ]);
    expect(cards.map((card) => card.id)).toEqual([
      "c", "b", "a", "older", "earliest", "other-deck", "future",
    ]);
  });

  it("creates a fixed queue containing only cards due at the start", () => {
    const cards = [makeCard("b"), makeCard("a"), makeCard("future", { nextReview: NOW + 1 })];
    const session = start(cards, true);
    cards.push(makeCard("new"));

    expect(session).toEqual({
      deckId: "deck-1", cardIds: ["a", "b"], currentIndex: 0,
      answers: [], startedAt: NOW, timed: true,
    });
    expect(isSessionFinished(session)).toBe(false);
  });

  it("does not start a session with an empty deck or no due cards", () => {
    expect(createSession("deck-1", [], NOW, false)).toBeNull();
    expect(createSession("deck-1", [makeCard("future", { nextReview: NOW + 1 })], NOW, false)).toBeNull();
    expect(createSession("deck-1", [makeCard("other", { deckId: "deck-2" })], NOW, false)).toBeNull();
  });
});

describe("recordAnswer", () => {
  it("updates the card and session together without mutating either input", () => {
    const card = Object.freeze(makeCard("a", { box: 2 }));
    const session = start([card, makeCard("b")]);
    Object.freeze(session.answers);
    Object.freeze(session);

    const result = recordAnswer(session, card, "correct", NOW + 1000, settings);
    expect(result).toEqual({
      card: { ...card, box: 3, nextReview: NOW + 1000 + 240_000 },
      session: {
        ...session, currentIndex: 1,
        answers: [{ cardId: "a", initialBox: 2, finalBox: 3, outcome: "correct", answeredAt: NOW + 1000 }],
      },
    });
    expect(session.currentIndex).toBe(0);
    expect(session.answers).toEqual([]);
    expect(card.box).toBe(2);
  });

  it.each(["correct", "wrong", "timeout"] as const)(
    "rejects a second %s response from a previous card",
    (outcome) => {
      const card = makeCard("a", { box: 3 });
      const session = start([card, makeCard("b")], true);
      const first = recordAnswer(session, card, "correct", NOW, settings);
      if (!first) throw new Error("Expected the first answer to be accepted");
      expect(recordAnswer(first.session, card, outcome, NOW + 1, settings)).toBeNull();
    },
  );

  it("rejects out-of-order cards, cards from other decks and ordinary-session timeouts", () => {
    const card = makeCard("a");
    const session = start([card, makeCard("b")]);
    expect(recordAnswer(session, makeCard("b"), "correct", NOW, settings)).toBeNull();
    expect(recordAnswer(session, { ...card, deckId: "deck-2" }, "correct", NOW, settings)).toBeNull();
    expect(recordAnswer(session, card, "timeout", NOW, settings)).toBeNull();
  });

  it("finishes on the last answer and rejects further answers", () => {
    const card = makeCard("a", { box: 5 });
    const result = recordAnswer(start([card], true), card, "timeout", NOW, settings);
    if (!result) throw new Error("Expected a timeout to be accepted");
    expect(result.card).toEqual({ ...card, box: 1, nextReview: NOW + 60_000 });
    expect(isSessionFinished(result.session)).toBe(true);
    expect(recordAnswer(result.session, card, "correct", NOW, settings)).toBeNull();
  });
});

describe("removeCardFromSession and summarizeSession", () => {
  it("preserves answered records, removes pending cards and finishes after removing the last card", () => {
    const card = makeCard("a");
    const initial = start([card, makeCard("b"), makeCard("c"), makeCard("d")]);
    const result = recordAnswer(initial, card, "correct", NOW, settings);
    if (!result) throw new Error("Expected an accepted answer");

    const answeredDeleted = removeCardFromSession(result.session, "a");
    expect(answeredDeleted).toBe(result.session);
    expect(removeCardFromSession(answeredDeleted, "unknown")).toBe(answeredDeleted);
    const futureDeleted = removeCardFromSession(answeredDeleted, "d");
    expect(futureDeleted.cardIds).toEqual(["a", "b", "c"]);
    expect(futureDeleted.currentIndex).toBe(1);
    const currentDeleted = removeCardFromSession(futureDeleted, "b");
    expect(currentDeleted.cardIds[currentDeleted.currentIndex]).toBe("c");
    expect(isSessionFinished(currentDeleted)).toBe(false);
    const finished = removeCardFromSession(currentDeleted, "c");
    expect(finished.cardIds).toEqual(["a"]);
    expect(initial.cardIds).toEqual(["a", "b", "c", "d"]);
    expect(isSessionFinished(finished)).toBe(true);
    expect(summarizeSession(finished, NOW + 5000)).toEqual({
      totalAnswered: 1, correctCount: 1, wrongCount: 0, successRate: 100,
      durationMs: 5000, boxChangedCount: 1, timed: false,
    });
  });

  it("reports no success rate with zero answers, including a timed session", () => {
    const card = makeCard("a");
    const session = start([card]);
    expect(summarizeSession(session, NOW + 1000)).toEqual({
      totalAnswered: 0, correctCount: 0, wrongCount: 0, successRate: null,
      durationMs: 1000, boxChangedCount: 0, timed: false,
    });
    expect(summarizeSession(start([card], true), NOW)).toMatchObject({
      successRate: null, timed: true, timedOutCount: 0,
    });
    expect(isSessionFinished(removeCardFromSession(session, "a"))).toBe(true);
  });

  it("counts timeouts as wrong and only counts actual box changes, even on early finish", () => {
    const cards = [makeCard("a", { box: 5 }), makeCard("b"), makeCard("c", { box: 4 }), makeCard("d")];
    let session = start(cards, true);
    for (const [card, outcome] of [
      [cards[0], "correct"], [cards[1], "wrong"], [cards[2], "timeout"],
    ] as const) {
      const result = recordAnswer(session, card, outcome, NOW + 1000, settings);
      if (!result) throw new Error("Expected an accepted answer");
      session = result.session;
    }
    expect(isSessionFinished(session)).toBe(false);
    expect(summarizeSession(session, NOW + 20_000)).toEqual({
      totalAnswered: 3, correctCount: 1, wrongCount: 2, successRate: (1 / 3) * 100,
      durationMs: 20_000, boxChangedCount: 1, timed: true, timedOutCount: 1,
    });
  });
});
