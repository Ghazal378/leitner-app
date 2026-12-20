import { describe, expect, it } from "vitest";
import { applyImport, exportJson, importJson, importJsonFile } from "./json";
import { basic, cloze, deck, stateWithSession } from "./testFixtures";

describe("importJson", () => {
  it.each(["", "{", "null", "[]", "{}", '{"decks":[],"cards":false}'])("rejects bad JSON or roots %j", (text) => {
    expect(importJson(text)).toMatchObject({ ok: false, error: expect.any(String) });
  });

  it.each([
    null, {}, { ...deck, id: " " }, { ...deck, name: "\n" },
    { ...deck, createdAt: "0" }, { ...deck, createdAt: -1 }, { ...deck, createdAt: 0.1 },
  ])("rejects the entire import containing invalid deck %j", (badDeck) => {
    expect(importJson(JSON.stringify({ decks: [deck, badDeck], cards: [basic()] })).ok).toBe(false);
  });

  it.each([
    null, {}, { ...basic(), id: "" }, { ...basic(), deckId: "missing" },
    { ...basic(), box: undefined }, { ...basic(), box: "1" }, { ...basic(), box: 6 },
    { ...basic(), box: 2.5 }, { ...basic(), nextReview: null }, { ...basic(), nextReview: Infinity },
    { ...basic(), nextReview: -1 }, { ...basic(), createdAt: 0.1 },
    { ...basic(), type: "other" }, { ...basic(), question: "\t" }, { ...basic(), answer: 9 },
    { ...cloze("c", "الف"), clozeGroupId: "" }, { ...cloze("c", "ج") },
    cloze("c", "الف", { templateText: "[[الف]] و [[الف]]" }),
    cloze("c", "الف", { templateText: "[[الف" }),
    cloze("c", "الف", { templateText: "[[الف [[ب]]]]" }),
    cloze("c", "الف", { templateText: "[[   ]]" }),
  ])("rejects the entire import containing invalid card %j", (badCard) => {
    expect(importJson(JSON.stringify({ decks: [deck], cards: [basic("valid"), badCard] })).ok).toBe(false);
  });

  it.each([
    { decks: [deck, { ...deck, name: "Other" }], cards: [] },
    { decks: [deck, { ...deck, id: "other", name: "  ENGLISH  " }], cards: [] },
    { decks: [deck], cards: [basic(), basic()] },
    { decks: [deck], cards: [cloze("a", "الف"), cloze("b", "الف")] },
    { decks: [deck], cards: [cloze("a", "الف"), cloze("b", "ج", { templateText: "[[ج]]" })] },
    { decks: [deck, { ...deck, id: "other", name: "Other" }], cards: [cloze("a", "الف"), cloze("b", "ب", { deckId: "other" })] },
  ])("rejects duplicate or inconsistent catalog %j", (data) => {
    expect(importJson(JSON.stringify(data)).ok).toBe(false);
  });

  it("accepts independent ID namespaces, independent groups, deleted blanks, clock changes and empty catalogs", () => {
    const data = {
      decks: [deck],
      cards: [basic(deck.id, { createdAt: 100, nextReview: 0 }), cloze("a", "الف"), cloze("b", "الف", { clozeGroupId: "other" })],
    };
    expect(importJson(JSON.stringify(data))).toEqual({ ok: true, data });
    expect(importJson('{"decks":[],"cards":[]}')).toEqual({ ok: true, data: { decks: [], cards: [] } });
  });

  it("ignores extra fields at root and card and deck levels", () => {
    const card = cloze("a", "الف");
    const data = { decks: [{ ...deck, extra: true }], cards: [{ ...card, question: "extra" }], settings: { testModeMinutes: true }, session: {} };
    expect(importJson(JSON.stringify(data))).toEqual({ ok: true, data: { decks: [deck], cards: [card] } });
  });

  it("reports a file read failure and accepts successfully read valid files", async () => {
    const failed = { text: async () => { throw new Error("Unreadable"); } };
    expect(await importJsonFile(failed)).toMatchObject({ ok: false, error: expect.any(String) });
    const data = { decks: [deck], cards: [basic()] };
    expect(await importJsonFile({ text: async () => JSON.stringify(data) })).toEqual({ ok: true, data });
  });
});

describe("exportJson and applyImport", () => {
  it("exports only the catalog and round-trips the catalog", () => {
    const original = stateWithSession();
    const data = { decks: original.decks, cards: original.cards };
    expect(JSON.parse(exportJson(original))).toEqual(data);
    expect(importJson(exportJson(original))).toEqual({ ok: true, data });
  });

  it("builds a replacement state after validation, preserving settings and clearing the session", () => {
    const original = stateWithSession();
    const data = { decks: [], cards: [] };
    const imported = importJson(JSON.stringify(data));
    if (!imported.ok) throw new Error(imported.error);
    expect(applyImport(original, imported.data)).toEqual({ ...data, settings: original.settings, session: null });
    expect(original).toEqual(stateWithSession());
  });
});
