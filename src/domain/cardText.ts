import { getClozeQuestion } from "./cloze";
import type { Card } from "./types";

export function getCardText(card: Card): { question: string; answer: string } {
  return card.type === "basic"
    ? { question: card.question, answer: card.answer }
    : { question: getClozeQuestion(card), answer: card.clozeText };
}
