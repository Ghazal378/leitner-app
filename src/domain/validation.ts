import type { Deck } from "./types";

function normalizeDeckName(name: string): string {
  return name.trim().replace(/[A-Z]/g, (letter) => letter.toLowerCase());
}

export function validateDeckName(
  name: string,
  decks: readonly Deck[],
  editingDeckId?: string,
): string | null {
  const normalizedName = normalizeDeckName(name);

  if (!normalizedName) {
    return "نام مجموعه نمی‌تواند خالی باشد.";
  }

  if (decks.some((deck) =>
    deck.id !== editingDeckId && normalizeDeckName(deck.name) === normalizedName,
  )) {
    return "این نام مجموعه قبلاً استفاده شده است.";
  }

  return null;
}

export function validateBasicCard(question: string, answer: string) {
  return {
    question: question.trim() ? null : "سوال نمی‌تواند خالی باشد.",
    answer: answer.trim() ? null : "پاسخ نمی‌تواند خالی باشد.",
  };
}
