import type { Card, ClozeCard, Deck, ExportData } from "../domain/types";
import { validateDeckName } from "../domain/validation";
import { readCard, readDeck } from "./guards";

/** Valid entries are retained in input order. Rejected entries are reported. */
export function readCatalog(raw: { decks: unknown[]; cards: unknown[] }): {
  data: ExportData;
  warnings: string[];
} {
  const decks: Deck[] = [];
  const cards: Card[] = [];
  const deckIds = new Set<string>();
  const cardIds = new Set<string>();
  const groups = new Map<string, { first: ClozeCard; texts: Set<string> }>();
  const warnings: string[] = [];

  for (const [index, rawDeck] of raw.decks.entries()) {
    const deck = readDeck(rawDeck);
    if (!deck || deckIds.has(deck.id) || validateDeckName(deck.name, decks) !== null) {
      warnings.push(`مجموعهٔ شمارهٔ ${index + 1} نامعتبر یا تکراری است.`);
      continue;
    }

    decks.push(deck);
    deckIds.add(deck.id);
  }

  for (const [index, rawCard] of raw.cards.entries()) {
    const card = readCard(rawCard);
    if (!card || cardIds.has(card.id) || !deckIds.has(card.deckId)) {
      warnings.push(`کارت شمارهٔ ${index + 1} نامعتبر، تکراری یا بدون مجموعه است.`);
      continue;
    }

    if (card.type === "cloze") {
      const group = groups.get(card.clozeGroupId);
      if (group) {
        if (group.first.deckId !== card.deckId || group.first.templateText !== card.templateText ||
          group.texts.has(card.clozeText)) {
          warnings.push(`کارت جای خالی شمارهٔ ${index + 1} با گروه خود ناسازگار است.`);
          continue;
        }
        group.texts.add(card.clozeText);
      } else {
        groups.set(card.clozeGroupId, { first: card, texts: new Set([card.clozeText]) });
      }
    }

    cards.push(card);
    cardIds.add(card.id);
  }

  return { data: { decks, cards }, warnings };
}
