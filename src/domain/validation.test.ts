import { describe, expect, it } from "vitest";
import type { Deck } from "./types";
import { validateBasicCard, validateDeckName } from "./validation";

const decks: Deck[] = [
  { id: "deck-1", name: "English", createdAt: 0 },
  { id: "deck-2", name: "  فارسی  ", createdAt: 0 },
];

describe("validateDeckName", () => {
  it.each(["", " ", "\t\n"])("rejects blank name %j", (name) => {
    expect(validateDeckName(name, decks)).not.toBeNull();
  });

  it.each(["English", "english", "  ENGLISH  ", "فارسی"])(
    "rejects duplicate name %j",
    (name) => {
      expect(validateDeckName(name, decks)).not.toBeNull();
    },
  );

  it("accepts a unique name after trimming", () => {
    expect(validateDeckName("  ریاضی  ", decks)).toBeNull();
  });

  it("ignores the deck being edited", () => {
    expect(validateDeckName("  ENGLISH  ", decks, "deck-1")).toBeNull();
  });

  it("still rejects other decks' names and blank names during editing", () => {
    expect(validateDeckName("فارسی", decks, "deck-1")).not.toBeNull();
    expect(validateDeckName("  ", decks, "deck-1")).not.toBeNull();
  });
});

describe("validateBasicCard", () => {
  it("accepts nonempty question and answer after trimming", () => {
    expect(validateBasicCard("  سوال  ", "  پاسخ  ")).toEqual({
      question: null,
      answer: null,
    });
  });

  it.each(["", "  ", "\t\n"])("rejects blank question %j", (question) => {
    const errors = validateBasicCard(question, "پاسخ");
    expect(errors.question).not.toBeNull();
    expect(errors.answer).toBeNull();
  });

  it.each(["", "  ", "\t\n"])("rejects blank answer %j", (answer) => {
    const errors = validateBasicCard("سوال", answer);
    expect(errors.question).toBeNull();
    expect(errors.answer).not.toBeNull();
  });

  it("reports both field errors when both fields are blank", () => {
    const errors = validateBasicCard(" ", "\n");
    expect(errors.question).not.toBeNull();
    expect(errors.answer).not.toBeNull();
  });
});
