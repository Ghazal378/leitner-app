import type { Deck } from "./types";
import { normalizeEnglishText } from "./text";

export function validateDeckName(
  name: string,
  decks: readonly Deck[],
  editingDeckId?: string,
): string | null {
  const normalizedName = normalizeEnglishText(name);

  if (!normalizedName) {
    return "نام مجموعه نمی‌تواند خالی باشد.";
  }

  if (decks.some((deck) =>
    deck.id !== editingDeckId && normalizeEnglishText(deck.name) === normalizedName,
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
