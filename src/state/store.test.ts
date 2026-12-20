import { describe, expect, it } from "vitest";
import { createEmptyState, loadState, saveState } from "../storage/localStorage";
import type { AppState } from "../domain/types";
import { createAppStore } from "./store";

function setup(initial = createEmptyState()) {
  let stored = JSON.stringify(initial);
  let failing = false;
  let now = 100;
  let id = 0;
  const storage = {
    getItem: () => stored,
    setItem: (_key: string, value: string) => {
      if (failing) throw new DOMException("Full", "QuotaExceededError");
      stored = value;
    },
  };
  const store = createAppStore({
    load: () => loadState(storage), save: (state) => saveState(state, storage),
    now: () => now, createId: () => `id-${++id}`,
  });
  return {
    store, get state() { return store.getSnapshot().state; },
    persisted: () => loadState(storage).state,
    fail: (value: boolean) => { failing = value; },
    time: (value: number) => { now = value; },
  };
}

function studyFixture(): AppState {
  return {
    ...createEmptyState(),
    decks: [{ id: "deck", name: "English", createdAt: 0 }],
    cards: ["a", "b"].map((id) => ({
      id, deckId: "deck", type: "basic", question: id, answer: "answer", box: 1, createdAt: 0, nextReview: 0,
    })),
  };
}

describe("persistent store", () => {
  it("loads and dismisses warnings and read errors without persisting", () => {
    const store = createAppStore({ load: () => ({ ok: false, state: createEmptyState(), error: "خطا" }) });
    expect(store.getSnapshot().storageError).toBe("خطا");
    store.dismissStorageError();
    expect(store.getSnapshot().storageError).toBeNull();
    const warned = createAppStore({ load: () => ({ ok: true, state: createEmptyState(), warnings: ["هشدار"] }) });
    expect(warned.getSnapshot().warnings).toEqual(["هشدار"]);
    warned.dismissWarnings();
    expect(warned.getSnapshot().warnings).toEqual([]);
  });

  it("saves before publishing and rolls back failed changes, then allows a retry", () => {
    const app = setup();
    const seen: AppState[] = [];
    const unsubscribe = app.store.subscribe(() => seen.push(app.state));
    app.fail(true);
    expect(app.store.dispatch({ type: "deck/create", name: "English" }).ok).toBe(false);
    expect(app.state).toEqual(createEmptyState());
    expect(app.persisted()).toEqual(app.state);
    expect(app.store.getSnapshot().storageError).not.toBeNull();
    app.fail(false);
    expect(app.store.dispatch({ type: "deck/create", name: "English" }).ok).toBe(true);
    expect(app.persisted()).toEqual(app.state);
    expect(seen.at(-1)).toEqual(app.state);
    expect(app.store.getSnapshot().storageError).toBeNull();
    unsubscribe();
  });

  it("validates and edits decks and cards, preserving review data and cascading deletion", () => {
    const app = setup();
    expect(app.store.dispatch({ type: "deck/create", name: " English " }).ok).toBe(true);
    const deckId = app.state.decks[0].id;
    expect(app.store.dispatch({ type: "deck/create", name: "english" }).ok).toBe(false);
    expect(app.store.dispatch({ type: "deck/edit", deckId, name: " ENGLISH " }).ok).toBe(true);
    expect(app.store.dispatch({ type: "basic/create", deckId, question: " ", answer: "a" }).ok).toBe(false);
    expect(app.store.dispatch({ type: "basic/create", deckId, question: " q ", answer: " a " }).ok).toBe(true);
    const card = app.state.cards[0];
    expect(card).toMatchObject({ question: "q", answer: "a", box: 1, createdAt: 100, nextReview: 100 });
    expect(app.store.dispatch({ type: "basic/edit", cardId: card.id, question: "new", answer: "answer" }).ok).toBe(true);
    expect(app.state.cards[0]).toEqual({ ...card, question: "new", answer: "answer" });
    app.store.dispatch({ type: "session/start", deckId, timed: false });
    expect(app.store.dispatch({ type: "deck/delete", deckId }).ok).toBe(true);
    expect(app.state).toEqual(createEmptyState());
    expect(app.persisted()).toEqual(app.state);
  });

  it("updates review and session atomically, rejects duplicate answers and finishes with a summary", () => {
    const app = setup(studyFixture());
    app.store.dispatch({ type: "session/start", deckId: "deck", timed: false });
    const before = app.state;
    app.fail(true);
    expect(app.store.dispatch({ type: "session/answer", cardId: "a", outcome: "correct" }).ok).toBe(false);
    expect(app.state).toBe(before);
    expect(app.persisted()).toEqual(before);
    app.fail(false);
    expect(app.store.dispatch({ type: "session/answer", cardId: "a", outcome: "correct" }).ok).toBe(true);
    expect(app.store.dispatch({ type: "session/answer", cardId: "a", outcome: "wrong" }).ok).toBe(false);
    expect(app.state.session?.answers).toHaveLength(1);
    expect(app.state.cards[0].box).toBe(2);
    expect(app.persisted()).toEqual(app.state);
    const result = app.store.dispatch({ type: "session/answer", cardId: "b", outcome: "wrong" });
    expect(result).toMatchObject({ ok: true, summary: { totalAnswered: 2, correctCount: 1, boxChangedCount: 1 } });
    expect(app.state.session).toBeNull();
    expect(app.store.getSnapshot().summary).toMatchObject({ totalAnswered: 2 });
    expect(app.persisted()).toEqual(app.state);
  });

  it("undoes and redoes exactly the saved schedule, including after changing settings", () => {
    const app = setup(studyFixture());
    app.store.dispatch({ type: "session/start", deckId: "deck", timed: false });
    const result = app.store.dispatch({ type: "session/answer", cardId: "a", outcome: "correct" });
    if (!result.ok || !result.historyEntry) throw new Error("Expected an undo entry");
    const entry = result.historyEntry;
    const reviewed = app.state.cards[0];
    app.fail(true);
    expect(app.store.dispatch({ type: "session/undo", entry }).ok).toBe(false);
    expect(app.state.cards[0]).toEqual(reviewed);
    app.fail(false);
    expect(app.store.dispatch({ type: "session/undo", entry }).ok).toBe(true);
    expect(app.state.cards[0].nextReview).toBe(0);
    expect(app.state.session?.answers).toEqual([]);
    app.store.dispatch({ type: "settings/test-mode", enabled: true });
    app.time(200);
    expect(app.store.dispatch({ type: "session/redo", entry }).ok).toBe(true);
    expect(app.state.cards[0]).toEqual(reviewed);
    expect(app.state.session?.answers).toEqual([entry.answer]);
    expect(app.persisted()).toEqual(app.state);
  });

  it("retains a deleted answered card in statistics and finishes when the last pending card is deleted", () => {
    const app = setup(studyFixture());
    app.store.dispatch({ type: "session/start", deckId: "deck", timed: false });
    app.store.dispatch({ type: "session/answer", cardId: "a", outcome: "correct" });
    expect(app.store.dispatch({ type: "card/delete", cardId: "a" }).ok).toBe(true);
    expect(app.state.session?.cardIds).toEqual(["a", "b"]);
    const result = app.store.dispatch({ type: "card/delete", cardId: "b" });
    expect(result).toMatchObject({ ok: true, summary: { totalAnswered: 1, boxChangedCount: 1 } });
    expect(app.state.session).toBeNull();
    expect(app.persisted()).toEqual(app.state);
  });

  it("applies timed deadlines, rejects premature timeouts and disables history", () => {
    const app = setup(studyFixture());
    app.store.dispatch({ type: "session/start", deckId: "deck", timed: true });
    expect(app.store.dispatch({ type: "session/answer", cardId: "a", outcome: "timeout", deadline: 150 })).toMatchObject({ ok: false });
    app.time(151);
    const result = app.store.dispatch({ type: "session/answer", cardId: "a", outcome: "correct", deadline: 150 });
    expect(result).toEqual({ ok: true });
    expect(app.state.session?.answers[0].outcome).toBe("timeout");
    app.time(200);
    expect(app.store.dispatch({ type: "session/answer", cardId: "b", outcome: "correct", deadline: 200 })).toMatchObject({
      ok: true, summary: { timed: true, timedOutCount: 1, correctCount: 1 },
    });
  });

  it("edits cloze groups in place, retaining schedules and removing deleted blanks from the fixed queue", () => {
    const app = setup({ ...studyFixture(), cards: [] });
    const created = app.store.dispatch({ type: "cloze/create", deckId: "deck", templateText: "[[الف]] و [[ب]]" });
    if (!created.ok || !created.createdId) throw new Error("Expected a cloze group");
    const [a, b] = app.state.cards;
    app.store.dispatch({ type: "session/start", deckId: "deck", timed: false });
    app.store.dispatch({ type: "session/answer", cardId: a.id, outcome: "correct" });
    const reviewed = app.state.cards[0];
    const edited = app.store.dispatch({ type: "cloze/edit", clozeGroupId: created.createdId, templateText: "[[ج]] و [[الف]]" });
    expect(edited).toMatchObject({ ok: true, summary: { totalAnswered: 1 } });
    expect(app.state.cards.find((card) => card.id === b.id)).toBeUndefined();
    expect(app.state.cards.find((card) => card.id === a.id)).toEqual({ ...reviewed, templateText: "[[ج]] و [[الف]]" });
    expect(app.state.session).toBeNull();
    expect(app.persisted()).toEqual(app.state);
  });

  it("requires confirmation to replace a session and preserves settings on import", () => {
    const app = setup(studyFixture());
    app.store.dispatch({ type: "settings/test-mode", enabled: true });
    app.store.dispatch({ type: "session/start", deckId: "deck", timed: false });
    expect(app.store.dispatch({ type: "session/start", deckId: "deck", timed: true }).ok).toBe(false);
    expect(app.store.dispatch({ type: "session/start", deckId: "deck", timed: true, replaceExisting: true }).ok).toBe(true);
    expect(app.store.dispatch({ type: "session/finish" })).toMatchObject({ ok: true, summary: { successRate: null } });
    app.store.dispatch({ type: "session/start", deckId: "deck", timed: false });
    const before = app.state;
    app.fail(true);
    expect(app.store.dispatch({ type: "import/replace", data: { decks: [], cards: [] } }).ok).toBe(false);
    expect(app.state).toBe(before);
    app.fail(false);
    expect(app.store.dispatch({ type: "import/replace", data: { decks: [], cards: [] } }).ok).toBe(true);
    expect(app.state).toEqual({ ...createEmptyState(), settings: { testModeMinutes: true } });
    expect(app.persisted()).toEqual(app.state);
  });
});
