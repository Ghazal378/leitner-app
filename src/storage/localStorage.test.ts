import { describe, expect, it, vi } from "vitest";
import { createEmptyState, loadState, saveState, STORAGE_KEY } from "./localStorage";
import { basic, cloze, deck, stateWithSession } from "./testFixtures";

function load(value: unknown) {
  return loadState({ getItem: () => JSON.stringify(value) });
}

describe("loadState", () => {
  it("loads an empty state without warning when the key is absent", () => {
    const getItem = vi.fn(() => null);
    expect(loadState({ getItem })).toEqual({ ok: true, state: createEmptyState(), warnings: [] });
    expect(getItem).toHaveBeenCalledWith("leitner:v1");
  });

  it.each(["", "{", "null", "[]", "1", "{}", '{"decks":[],"cards":null}'])(
    "recovers from invalid stored JSON %j",
    (raw) => {
      const result = loadState({ getItem: () => raw });
      expect(result.state).toEqual(createEmptyState());
      expect(result).toMatchObject({ ok: true, warnings: [expect.any(String)] });
    },
  );

  it("returns a typed error when access is denied", () => {
    const result = loadState({ getItem: () => { throw new DOMException("Denied", "SecurityError"); } });
    expect(result).toMatchObject({ ok: false, state: createEmptyState(), error: expect.any(String) });
  });

  it("preserves the first valid IDs and names and drops orphaned or malformed cards", () => {
    const second = { ...deck, id: "deck-2", name: "فارسی" };
    const initial = basic(deck.id);
    const result = load({
      decks: [null, { ...deck, createdAt: -1 }, deck, { ...deck, name: "Other" },
        { ...deck, id: "duplicate-name", name: "  ENGLISH  " }, second],
      cards: [null, { ...initial, box: 0 }, initial, { ...initial, box: 5 },
        basic("orphan", { deckId: "duplicate-name" }), basic("second", { deckId: second.id })],
      settings: { testModeMinutes: true }, session: null,
    });

    expect(result.state.decks).toEqual([deck, second]);
    expect(result.state.cards).toEqual([initial, basic("second", { deckId: second.id })]);
    expect(result.state.settings).toEqual({ testModeMinutes: true });
    expect(result).toMatchObject({ ok: true, warnings: expect.any(Array) });
  });

  it("keeps the first valid group member and drops incompatible or duplicate blanks", () => {
    const secondDeck = { ...deck, id: "deck-2", name: "Other" };
    const a = cloze("a", "الف");
    const b = cloze("b", "ب", { box: 4, nextReview: 20 });
    const separate = cloze("separate", "الف", { clozeGroupId: "group-2" });
    const result = load({
      decks: [deck, secondDeck],
      cards: [cloze("invalid", "ج"), a, cloze("duplicate", "الف"),
        cloze("other-deck", "ب", { deckId: secondDeck.id }),
        cloze("other-template", "ج", { templateText: "[[ج]]" }), b, separate],
      settings: { testModeMinutes: false }, session: null,
    });
    expect(result.state.cards).toEqual([a, b, separate]);
  });

  it.each([undefined, null, {}, { testModeMinutes: "false" }])(
    "recovers missing or invalid settings %j and preserves the catalog",
    (settings) => {
      const result = load({ decks: [deck], cards: [basic()], settings });
      expect(result.state).toEqual({ decks: [deck], cards: [basic()], session: null, settings: { testModeMinutes: false } });
    },
  );

  it("strips unknown fields at every persisted level", () => {
    const state = stateWithSession();
    const session = state.session;
    if (!session) throw new Error("Expected a session");
    const result = load({
      ...state, extra: true,
      decks: [{ ...deck, extra: true }],
      cards: state.cards.map((card) => ({ ...card, extra: true })),
      settings: { ...state.settings, extra: true },
      session: { ...session, extra: true, answers: session.answers.map((answer) => ({ ...answer, extra: true })) },
    });
    expect(result).toEqual({ ok: true, state, warnings: [] });
  });
});

describe("saveState", () => {
  it("writes a complete state using the versioned key and can load it again", () => {
    let stored: string | null = null;
    const setItem = vi.fn((_key: string, value: string) => { stored = value; });
    const state = stateWithSession();

    expect(saveState(state, { setItem })).toEqual({ ok: true });
    expect(setItem).toHaveBeenCalledWith(STORAGE_KEY, JSON.stringify(state));
    expect(loadState({ getItem: () => stored })).toEqual({ ok: true, state, warnings: [] });
  });

  it.each(["QuotaExceededError", "SecurityError"])("reports %s without modifying the candidate state", (name) => {
    const state = stateWithSession();
    const setItem = vi.fn(() => { throw new DOMException("Denied", name); });
    expect(saveState(state, { setItem })).toMatchObject({ ok: false, error: expect.any(String) });
    expect(state).toEqual(stateWithSession());
  });
});
