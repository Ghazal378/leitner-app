import { parseCloze } from "../domain/cloze";
import type { Box, Card, Deck, Settings, TimestampMs } from "../domain/types";

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isArray(value: unknown): value is unknown[] {
  return Array.isArray(value);
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function isTimestamp(value: unknown): value is TimestampMs {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

export function isBox(value: unknown): value is Box {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5;
}

export function hasCatalog(value: unknown): value is { decks: unknown[]; cards: unknown[] } & Record<string, unknown> {
  return isRecord(value) && isArray(value.decks) && isArray(value.cards);
}

export function readDeck(value: unknown): Deck | null {
  if (!isRecord(value) || !isNonEmptyString(value.id) ||
    !isNonEmptyString(value.name) || !isTimestamp(value.createdAt)) {
    return null;
  }

  return { id: value.id, name: value.name, createdAt: value.createdAt };
}

export function readCard(value: unknown): Card | null {
  if (!isRecord(value) || !isNonEmptyString(value.id) ||
    !isNonEmptyString(value.deckId) || !isBox(value.box) ||
    !isTimestamp(value.createdAt) || !isTimestamp(value.nextReview)) {
    return null;
  }

  const base = {
    id: value.id, deckId: value.deckId, box: value.box,
    createdAt: value.createdAt, nextReview: value.nextReview,
  };

  if (value.type === "basic" && isNonEmptyString(value.question) && isNonEmptyString(value.answer)) {
    return { ...base, type: "basic", question: value.question, answer: value.answer };
  }

  if (value.type === "cloze" && isNonEmptyString(value.clozeGroupId) &&
    isNonEmptyString(value.templateText) && isNonEmptyString(value.clozeText)) {
    const parsed = parseCloze(value.templateText);
    if (parsed.ok && parsed.blanks.some((blank) => blank.text === value.clozeText)) {
      return {
        ...base, type: "cloze", clozeGroupId: value.clozeGroupId,
        templateText: value.templateText, clozeText: value.clozeText,
      };
    }
  }

  return null;
}

export function readSettings(value: unknown): Settings | null {
  if (!isRecord(value) || typeof value.testModeMinutes !== "boolean") return null;
  return { testModeMinutes: value.testModeMinutes };
}
