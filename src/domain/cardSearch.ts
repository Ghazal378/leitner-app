import { getClozeQuestion } from "./cloze";
import { isDue } from "./leitner";
import { normalizeEnglishText } from "./text";
import type { Card, CardFilterStatus, TimestampMs } from "./types";

export function getCardText(card: Card): { question: string; answer: string } {
  return card.type === "basic"
    ? { question: card.question, answer: card.answer }
    : { question: getClozeQuestion(card), answer: card.clozeText };
}

export function filterCards(
  cards: readonly Card[],
  search: string,
  status: CardFilterStatus,
  now: TimestampMs,
): Card[] {
  const query = normalizeEnglishText(search);

  return cards.filter((card) => {
    if (status !== "all" && isDue(card, now) !== (status === "due")) return false;
    if (!query) return true;

    const { question, answer } = getCardText(card);
    return normalizeEnglishText(question).includes(query) || normalizeEnglishText(answer).includes(query);
  });
}
