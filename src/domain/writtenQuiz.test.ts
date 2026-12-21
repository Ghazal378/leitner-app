import { describe, expect, it } from "vitest";
import type { BasicCard, ClozeCard, WrittenQuizSession } from "./types";
import { advanceWrittenQuiz, buildWrittenQuizResult, createWrittenQuiz, isCorrectWrittenAnswer, submitWrittenAnswer } from "./writtenQuiz";

function basic(id: string, fields: Partial<BasicCard> = {}): BasicCard {
  return {
    id, deckId: "deck-1", type: "basic", question: "Capital of France?", answer: "Paris",
    box: 1, createdAt: 10, nextReview: 20, ...fields,
  };
}

const cloze: ClozeCard = {
  id: "cloze", deckId: "deck-1", type: "cloze", clozeGroupId: "group",
  templateText: "[[تهران]] پایتخت [[ایران]] است.", clozeText: "تهران",
  box: 4, createdAt: 12, nextReview: 999_999,
};

function start(cards: readonly (BasicCard | ClozeCard)[]): WrittenQuizSession {
  const session = createWrittenQuiz("deck-1", cards);
  if (!session) throw new Error("Expected a nonempty quiz");
  return session;
}

describe("createWrittenQuiz", () => {
  it("includes every card in the deck, sorting by createdAt then ID, regardless of review date", () => {
    const cards = [basic("b", { nextReview: 0 }), cloze, basic("a", { nextReview: 999 }), basic("first", { createdAt: 1 }), basic("other", { deckId: "deck-2" })];
    Object.freeze(cards);

    expect(createWrittenQuiz("deck-1", cards)).toEqual({
      deckId: "deck-1", cardIds: ["first", "a", "b", "cloze"], currentIndex: 0,
      correctCount: 0, mistakes: [], view: { status: "answering" },
    });
    expect(cards.map((card) => card.id)).toEqual(["b", "cloze", "a", "first", "other"]);
  });

  it("returns null for a deck without cards", () => {
    expect(createWrittenQuiz("deck-1", [])).toBeNull();
    expect(createWrittenQuiz("deck-1", [basic("other", { deckId: "deck-2" })])).toBeNull();
  });
});

describe("isCorrectWrittenAnswer", () => {
  it.each([
    ["  PARIS\n", "Paris", true],
    ["Paris", "  paris  ", true],
    [" تهران ", "تهران", true],
    ["", "Paris", false],
    ["   ", "Paris", false],
    ["New  York", "New York", false],
    ["كارت", "کارت", false],
    ["ياد", "یاد", false],
    ["Paris!", "Paris", false],
  ])("compares %j with %j", (answer, expected, correct) => {
    expect(isCorrectWrittenAnswer(answer, expected)).toBe(correct);
  });
});

describe("written quiz progress and results", () => {
  it("records feedback immediately, preserves typed mistakes and finishes only after advancing the last card", () => {
    const first = Object.freeze(basic("a", { box: 3 }));
    const second = Object.freeze({ ...cloze });
    const original = start([first, second]);
    Object.freeze(original);
    Object.freeze(original.mistakes);

    const correct = submitWrittenAnswer(original, first, "  PARIS ");
    expect(correct).toMatchObject({
      currentIndex: 0, correctCount: 1, mistakes: [],
      view: { status: "feedback", userAnswer: "  PARIS ", correctAnswer: "Paris", isCorrect: true },
    });
    const next = advanceWrittenQuiz(correct, first.id);
    expect(next).toMatchObject({ currentIndex: 1, view: { status: "answering" } });
    const wrong = submitWrittenAnswer(next, second, "");
    const mistake = { cardId: second.id, question: "_____ پایتخت ایران است.", userAnswer: "", correctAnswer: "تهران" };
    expect(wrong).toMatchObject({
      correctCount: 1, currentIndex: 1, mistakes: [mistake],
      view: { status: "feedback", userAnswer: "", correctAnswer: "تهران", isCorrect: false },
    });
    const result = { totalCount: 2, correctCount: 1, wrongCount: 1, mistakes: [mistake] };
    expect(buildWrittenQuizResult(wrong)).toEqual(result);
    const finished = advanceWrittenQuiz(wrong, second.id);
    expect(finished).toMatchObject({ currentIndex: 2, view: { status: "finished", result } });
    expect(original).toMatchObject({ currentIndex: 0, correctCount: 0, mistakes: [], view: { status: "answering" } });
    expect(first).toEqual(basic("a", { box: 3 }));
    expect(second).toEqual(cloze);
  });

  it("accepts a correct cloze answer, retaining a perfect result", () => {
    const initial = start([cloze]);
    const answered = submitWrittenAnswer(initial, cloze, " تهران ");
    expect(advanceWrittenQuiz(answered, cloze.id).view).toEqual({
      status: "finished", result: { totalCount: 1, correctCount: 1, wrongCount: 0, mistakes: [] },
    });
  });

  it("guards against duplicate answers, out-of-order cards and repeated next actions", () => {
    const first = basic("a");
    const second = basic("b");
    const initial = start([first, second]);
    expect(submitWrittenAnswer(initial, second, "Paris")).toBe(initial);
    expect(submitWrittenAnswer(initial, { ...first, deckId: "other" }, "Paris")).toBe(initial);
    expect(advanceWrittenQuiz(initial, first.id)).toBe(initial);

    const answered = submitWrittenAnswer(initial, first, "wrong");
    expect(submitWrittenAnswer(answered, first, "Paris")).toBe(answered);
    const next = advanceWrittenQuiz(answered, first.id);
    expect(advanceWrittenQuiz(next, first.id)).toBe(next);
    const last = submitWrittenAnswer(next, second, "Paris");
    expect(advanceWrittenQuiz(last, first.id)).toBe(last);
    const finished = advanceWrittenQuiz(last, second.id);
    expect(submitWrittenAnswer(finished, second, "Paris")).toBe(finished);
    expect(advanceWrittenQuiz(finished, second.id)).toBe(finished);
  });

  it("starts a new quiz with empty progress after finishing a previous one", () => {
    const card = basic("a");
    const initial = start([card]);
    const answered = submitWrittenAnswer(initial, card, "wrong");
    const finished = advanceWrittenQuiz(answered, card.id);
    expect(finished.view.status).toBe("finished");
    expect(start([card])).toEqual(initial);
  });
});
