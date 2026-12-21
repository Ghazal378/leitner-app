import { describe, expect, it } from "vitest";
import { filterCards, getCardText } from "./cardSearch";
import type { Card } from "./types";

const NOW = 100;
const cards: Card[] = [
  { id: "a", deckId: "deck-1", type: "basic", question: "Capital of France?", answer: "Paris", box: 1, createdAt: 0, nextReview: NOW },
  { id: "b", deckId: "deck-2", type: "basic", question: "Largest planet?", answer: "Jupiter", box: 2, createdAt: 0, nextReview: NOW + 1 },
  { id: "c", deckId: "deck-1", type: "cloze", clozeGroupId: "group-1", templateText: "[[تهران]] is the capital of [[ایران]].", clozeText: "تهران", box: 3, createdAt: 0, nextReview: NOW - 1 },
];

describe("filterCards", () => {
  it("searches trimmed English text case-insensitively in both questions and answers", () => {
    expect(filterCards(cards, "  CAPITAL  ", "all", NOW)).toEqual([cards[0], cards[2]]);
    expect(filterCards(cards, "  PARIS ", "all", NOW)).toEqual([cards[0]]);
    expect(filterCards(cards, "jUpItEr", "all", NOW)).toEqual([cards[1]]);
  });

  it("uses the displayed cloze question and its hidden answer", () => {
    expect(getCardText(cards[2])).toEqual({ question: "_____ is the capital of ایران.", answer: "تهران" });
    expect(filterCards(cards, "_____", "all", NOW)).toEqual([cards[2]]);
    expect(filterCards(cards, "ایران", "all", NOW)).toEqual([cards[2]]);
    expect(filterCards(cards, "تهران", "all", NOW)).toEqual([cards[2]]);
    expect(filterCards(cards, "[[", "all", NOW)).toEqual([]);
  });

  it("combines the due filter with text and treats equality as due", () => {
    expect(filterCards(cards, "capital", "due", NOW)).toEqual([cards[0], cards[2]]);
    expect(filterCards(cards, "capital", "not-due", NOW)).toEqual([]);
    expect(filterCards(cards, "Jupiter", "not-due", NOW)).toEqual([cards[1]]);
    expect(filterCards(cards, "Jupiter", "due", NOW + 1)).toEqual([cards[1]]);
  });

  it("treats a blank query as no text filter and leaves the original cards untouched", () => {
    const original = [...cards];
    expect(filterCards(cards, " \t ", "all", NOW)).toEqual(cards);
    expect(filterCards(cards, "", "due", NOW)).toEqual([cards[0], cards[2]]);
    expect(filterCards(cards, "", "not-due", NOW)).toEqual([cards[1]]);
    expect(filterCards([], "", "all", NOW)).toEqual([]);
    expect(cards).toEqual(original);
  });
});
