import type { ClozeCard, TimestampMs } from "./types";

interface ClozeBlank {
  text: string;
  start: number;
  end: number;
}

type ClozeError = { ok: false; error: string };
type ParseResult = { ok: true; blanks: ClozeBlank[] } | ClozeError;
type CardsResult = { ok: true; cards: ClozeCard[] } | ClozeError;

export function parseCloze(templateText: string): ParseResult {
  const blanks: ClozeBlank[] = [];
  const seen = new Set<string>();
  let openIndex: number | null = null;

  for (const delimiter of templateText.matchAll(/\[\[|\]\]/g)) {
    const index = delimiter.index;

    if (delimiter[0] === "[[") {
      if (openIndex !== null) {
        return { ok: false, error: "جای خالی تودرتو مجاز نیست." };
      }
      openIndex = index;
      continue;
    }

    if (openIndex === null) {
      return { ok: false, error: "علامت پایان جای خالی بدون علامت آغاز است." };
    }

    const text = templateText.slice(openIndex + 2, index);
    if (!text.trim()) {
      return { ok: false, error: "متن داخل جای خالی نمی‌تواند خالی باشد." };
    }
    if (seen.has(text)) {
      return { ok: false, error: "متن جای خالی تکراری مجاز نیست." };
    }

    seen.add(text);
    blanks.push({ text, start: openIndex, end: index + 2 });
    openIndex = null;
  }

  if (openIndex !== null) {
    return { ok: false, error: "جای خالی بسته نشده است." };
  }
  if (blanks.length === 0) {
    return { ok: false, error: "متن باید حداقل یک جای خالی داشته باشد." };
  }

  return { ok: true, blanks };
}

export function getClozeQuestion(card: ClozeCard, placeholder = "_____"): string {
  const parsed = parseCloze(card.templateText);
  if (!parsed.ok) throw new Error(parsed.error);
  if (!parsed.blanks.some((blank) => blank.text === card.clozeText)) {
    throw new Error("جای خالی کارت در متن اصلی وجود ندارد.");
  }

  let question = "";
  let cursor = 0;
  for (const blank of parsed.blanks) {
    question += card.templateText.slice(cursor, blank.start);
    question += blank.text === card.clozeText ? placeholder : blank.text;
    cursor = blank.end;
  }

  return question + card.templateText.slice(cursor);
}

function makeClozeCard(
  deckId: string,
  clozeGroupId: string,
  templateText: string,
  clozeText: string,
  now: TimestampMs,
  id: string,
): ClozeCard {
  return {
    id,
    deckId,
    type: "cloze",
    clozeGroupId,
    templateText,
    clozeText,
    box: 1,
    nextReview: now,
    createdAt: now,
  };
}

export function createClozeCards(
  deckId: string,
  templateText: string,
  now: TimestampMs,
  createId: () => string,
): CardsResult {
  const parsed = parseCloze(templateText);
  if (!parsed.ok) return parsed;

  const clozeGroupId = createId();
  const cards = parsed.blanks.map((blank) =>
    makeClozeCard(deckId, clozeGroupId, templateText, blank.text, now, createId()),
  );

  return { ok: true, cards };
}

/** Returns the replacement cards for one existing cloze group. */
export function editClozeGroup(
  groupCards: readonly ClozeCard[],
  templateText: string,
  now: TimestampMs,
  createId: () => string,
): CardsResult {
  const parsed = parseCloze(templateText);
  if (!parsed.ok) return parsed;

  const first = groupCards[0];
  if (!first || groupCards.some((card) =>
    card.clozeGroupId !== first.clozeGroupId ||
    card.deckId !== first.deckId ||
    card.templateText !== first.templateText,
  )) {
    return { ok: false, error: "گروه کارت‌های جای خالی معتبر نیست." };
  }

  const previous = parseCloze(first.templateText);
  if (!previous.ok) return previous;

  const previousTexts = new Set(previous.blanks.map((blank) => blank.text));
  const existing = new Map(groupCards.map((card) => [card.clozeText, card]));
  const cards: ClozeCard[] = [];

  for (const blank of parsed.blanks) {
    const card = existing.get(blank.text);
    if (card) {
      cards.push({ ...card, templateText });
    } else if (!previousTexts.has(blank.text)) {
      // An individually deleted card must not return just because its template is edited.
      cards.push(makeClozeCard(first.deckId, first.clozeGroupId, templateText, blank.text, now, createId()));
    }
  }

  return { ok: true, cards };
}
