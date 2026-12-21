import { describe, expect, it } from "vitest";
import type { AppState } from "../domain/types";
import { createAppStore } from "./store";

function setup() {
  const initial: AppState = {
    decks: [{ id: "deck", name: "English", createdAt: 0 }],
    cards: ["a", "b"].map((id) => ({
      id, deckId: "deck", type: "basic", question: id, answer: "answer", box: 1, createdAt: 0, nextReview: 0,
    })),
    settings: { testModeMinutes: true }, session: null,
  };
  let now = 100;
  let saved: AppState = initial;
  const store = createAppStore({
    load: () => ({ ok: true, state: initial, warnings: [] }),
    save: (state) => { saved = state; return { ok: true }; },
    now: () => now,
  });
  store.dispatch({ type: "session/start", deckId: "deck", timed: true });
  return { store, time: (value: number) => { now = value; }, saved: () => saved };
}

describe("timed session answer arbitration", () => {
  it("uses the captured click time at the exact deadline even if persistence begins later", () => {
    const { store, time, saved } = setup();
    const deadline = 15_100;
    time(deadline + 2);

    expect(store.dispatch({ type: "session/answer", cardId: "a", outcome: "correct", deadline, answeredAt: deadline })).toEqual({ ok: true });
    expect(store.dispatch({ type: "session/answer", cardId: "a", outcome: "timeout", deadline, answeredAt: deadline + 1 }).ok).toBe(false);
    expect(saved().session?.answers).toEqual([{ cardId: "a", initialBox: 1, finalBox: 2, outcome: "correct", answeredAt: deadline }]);
    expect(saved().cards[0].nextReview).toBe(deadline + 120_000);
    expect(saved().session).not.toHaveProperty("deadline");
  });

  it("rejects a timeout at the inclusive boundary and treats a later click as a timeout", () => {
    const { store, time, saved } = setup();
    const deadline = 15_100;
    time(deadline);
    expect(store.dispatch({ type: "session/answer", cardId: "a", outcome: "timeout", deadline }).ok).toBe(false);
    time(deadline + 1);
    expect(store.dispatch({ type: "session/answer", cardId: "a", outcome: "correct", deadline }).ok).toBe(true);
    expect(saved().session?.answers[0].outcome).toBe("timeout");
    expect(saved().cards[0].box).toBe(1);
    expect(store.dispatch({ type: "session/answer", cardId: "a", outcome: "timeout", deadline }).ok).toBe(false);
  });
});
