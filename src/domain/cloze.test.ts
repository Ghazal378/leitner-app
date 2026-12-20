import { describe, expect, it, vi } from "vitest";
import { createClozeCards, editClozeGroup, getClozeQuestion, parseCloze } from "./cloze";

const NOW = 1_800_000_000_000;

function makeIdGenerator() {
  let index = 0;
  return vi.fn(() => `id-${++index}`);
}

function createGroup(templateText: string) {
  const result = createClozeCards("deck-1", templateText, NOW, makeIdGenerator());
  if (!result.ok) throw new Error(result.error);
  return result.cards;
}

const invalidTemplates = [
  "",
  "متن بدون جای خالی",
  "[[الف",
  "الف]]",
  "[[الف]] و [[ب",
  "[[الف]] و ]]",
  "]] و [[الف]]",
  "[[]]",
  "[[   ]]",
  "[[\t\n]]",
  "[[الف [[ب]]]]",
  "[[[[الف]]]]",
  "[[الف]] و [[الف]]",
];

describe("parseCloze", () => {
  it.each(invalidTemplates)("rejects invalid template %j", (templateText) => {
    expect(parseCloze(templateText)).toMatchObject({ ok: false, error: expect.any(String) });
  });

  it("parses multiple blanks in order with their exact positions", () => {
    expect(parseCloze("[[الف]] و [[ب]]")).toEqual({
      ok: true,
      blanks: [
        { text: "الف", start: 0, end: 7 },
        { text: "ب", start: 10, end: 15 },
      ],
    });
  });

  it("accepts adjacent blanks, line breaks and ordinary single brackets", () => {
    const result = parseCloze("[متن] [[الف]][[ب\nج]]");
    if (!result.ok) throw new Error(result.error);
    expect(result.blanks.map((blank) => blank.text)).toEqual(["الف", "ب\nج"]);
  });
});

describe("getClozeQuestion", () => {
  it("hides only the selected blank while leaving other blanks visible without delimiters", () => {
    const cards = createGroup("[[تهران]] پایتخت [[ایران]] است.");
    expect(getClozeQuestion(cards[0])).toBe("_____ پایتخت ایران است.");
    expect(getClozeQuestion(cards[1])).toBe("تهران پایتخت _____ است.");
  });

  it("does not hide matching text outside the selected blank or inside other blanks", () => {
    const [card] = createGroup("الف، [[الف]]، [[الف ب]] و الف");
    expect(getClozeQuestion(card)).toBe("الف، _____، الف ب و الف");
  });

  it("preserves text formatting and inserts a custom placeholder literally", () => {
    const [, card] = createGroup("[[الف]]\n[[ب]] و [ج]");
    expect(getClozeQuestion(card, "$&")).toBe("الف\n$& و [ج]");
  });
});

describe("createClozeCards", () => {
  it("creates one fresh card per blank with common group ID and the supplied time", () => {
    const templateText = "[[الف]] و [[ب]]";
    const createId = makeIdGenerator();
    const result = createClozeCards("deck-1", templateText, NOW, createId);
    const common = {
      deckId: "deck-1", type: "cloze", clozeGroupId: "id-1", templateText,
      box: 1, nextReview: NOW, createdAt: NOW,
    };

    expect(result).toEqual({
      ok: true,
      cards: [
        { ...common, id: "id-2", clozeText: "الف" },
        { ...common, id: "id-3", clozeText: "ب" },
      ],
    });
    expect(createId).toHaveBeenCalledTimes(3);
  });

  it("creates distinct groups even for identical templates", () => {
    const createId = makeIdGenerator();
    const first = createClozeCards("deck-1", "[[الف]]", NOW, createId);
    const second = createClozeCards("deck-1", "[[الف]]", NOW, createId);
    if (!first.ok || !second.ok) throw new Error("Expected valid groups");

    expect(first.cards[0].clozeGroupId).not.toBe(second.cards[0].clozeGroupId);
    expect(first.cards[0].id).not.toBe(second.cards[0].id);
  });

  it.each(invalidTemplates)("rejects %j without generating IDs", (templateText) => {
    const createId = makeIdGenerator();
    expect(createClozeCards("deck-1", templateText, NOW, createId).ok).toBe(false);
    expect(createId).not.toHaveBeenCalled();
  });
});

describe("editClozeGroup", () => {
  it("matches by text even when reordered, preserves schedules, removes old blanks and creates only new ones", () => {
    const [a, b, c] = createGroup("[[الف]] و [[ب]] و [[ج]]");
    a.box = 5;
    a.nextReview = NOW + 100_000;
    c.box = 3;
    c.nextReview = NOW + 50_000;
    const original = [a, b, c];
    original.forEach(Object.freeze);
    Object.freeze(original);
    const templateText = "[[ج]]، [[د]] و سپس [[الف]]";
    const createId = vi.fn(() => "new-card");
    const result = editClozeGroup(original, templateText, NOW + 1000, createId);

    expect(result).toEqual({
      ok: true,
      cards: [
        { ...c, templateText },
        {
          id: "new-card", deckId: a.deckId, type: "cloze", clozeGroupId: a.clozeGroupId,
          templateText, clozeText: "د", box: 1, nextReview: NOW + 1000, createdAt: NOW + 1000,
        },
        { ...a, templateText },
      ],
    });
    expect(createId).toHaveBeenCalledTimes(1);
    expect(original.map((card) => card.templateText)).toEqual(Array(3).fill("[[الف]] و [[ب]] و [[ج]]"));
  });

  it("does not allocate new IDs for an edit that leaves all blanks unchanged", () => {
    const cards = createGroup("[[الف]] و [[ب]]");
    const templateText = "پیشوند [[ب]] سپس [[الف]]";
    const createId = makeIdGenerator();

    expect(editClozeGroup(cards, templateText, NOW + 1, createId)).toEqual({
      ok: true, cards: [{ ...cards[1], templateText }, { ...cards[0], templateText }],
    });
    expect(createId).not.toHaveBeenCalled();
  });

  it("does not recreate an individually deleted card after editing its shared template", () => {
    const [a] = createGroup("[[الف]] و [[ب]]");
    const createId = makeIdGenerator();
    const templateText = "متن جدید [[الف]] و [[ب]]";

    expect(editClozeGroup([a], templateText, NOW + 1, createId)).toEqual({
      ok: true, cards: [{ ...a, templateText }],
    });
    expect(createId).not.toHaveBeenCalled();
  });

  it.each(invalidTemplates)("rejects invalid edit %j without changing the existing group", (templateText) => {
    const cards = createGroup("[[الف]] و [[ب]]");
    const original = cards.map((card) => ({ ...card }));
    const createId = makeIdGenerator();

    expect(editClozeGroup(cards, templateText, NOW + 1, createId).ok).toBe(false);
    expect(cards).toEqual(original);
    expect(createId).not.toHaveBeenCalled();
  });

  it("rejects mixed groups and an empty group", () => {
    const [card] = createGroup("[[الف]]");
    const createId = makeIdGenerator();

    expect(editClozeGroup([], "[[جدید]]", NOW, createId).ok).toBe(false);
    expect(editClozeGroup([card, { ...card, clozeGroupId: "other" }], "[[جدید]]", NOW, createId).ok).toBe(false);
    expect(createId).not.toHaveBeenCalled();
  });
});
