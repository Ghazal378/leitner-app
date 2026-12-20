import { describe, expect, it } from "vitest";
import { getNextBox, isDue, reviewCard } from "./leitner";
import type { BasicCard, Box, ClozeCard, SessionAnswerOutcome } from "./types";

const NOW = 1_800_000_000_000;
const DAY_MS = 86_400_000;
const MINUTE_MS = 60_000;

function makeCard(box: Box): BasicCard {
  return {
    id: "card-1",
    deckId: "deck-1",
    type: "basic",
    question: "Question",
    answer: "Answer",
    box,
    nextReview: NOW - DAY_MS,
    createdAt: NOW - 2 * DAY_MS,
  };
}

const transitions: {
  initialBox: Box;
  outcome: SessionAnswerOutcome;
  finalBox: Box;
  interval: number;
}[] = [
  { initialBox: 1, outcome: "correct", finalBox: 2, interval: 2 },
  { initialBox: 1, outcome: "wrong", finalBox: 1, interval: 1 },
  { initialBox: 2, outcome: "correct", finalBox: 3, interval: 4 },
  { initialBox: 2, outcome: "wrong", finalBox: 1, interval: 1 },
  { initialBox: 3, outcome: "correct", finalBox: 4, interval: 8 },
  { initialBox: 3, outcome: "wrong", finalBox: 1, interval: 1 },
  { initialBox: 4, outcome: "correct", finalBox: 5, interval: 16 },
  { initialBox: 4, outcome: "wrong", finalBox: 1, interval: 1 },
  { initialBox: 5, outcome: "correct", finalBox: 5, interval: 16 },
  { initialBox: 5, outcome: "wrong", finalBox: 1, interval: 1 },
];

describe("reviewCard", () => {
  it.each(transitions)(
    "box $initialBox / $outcome schedules box $finalBox in days",
    ({ initialBox, outcome, finalBox, interval }) => {
      const card = makeCard(initialBox);
      const reviewed = reviewCard(card, outcome, NOW, { testModeMinutes: false });

      expect(reviewed).toEqual({
        ...card,
        box: finalBox,
        nextReview: NOW + interval * DAY_MS,
      });
    },
  );

  it.each(transitions)(
    "box $initialBox / $outcome schedules box $finalBox in minutes",
    ({ initialBox, outcome, finalBox, interval }) => {
      const card = makeCard(initialBox);
      const reviewed = reviewCard(card, outcome, NOW, { testModeMinutes: true });

      expect(reviewed).toEqual({
        ...card,
        box: finalBox,
        nextReview: NOW + interval * MINUTE_MS,
      });
    },
  );

  const boxes: Box[] = [1, 2, 3, 4, 5];

  it.each(boxes)("treats a timeout in box %i as a wrong answer", (box) => {
    const card = makeCard(box);

    expect(reviewCard(card, "timeout", NOW, { testModeMinutes: false })).toEqual(
      reviewCard(card, "wrong", NOW, { testModeMinutes: false }),
    );
    expect(reviewCard(card, "timeout", NOW, { testModeMinutes: true })).toEqual(
      reviewCard(card, "wrong", NOW, { testModeMinutes: true }),
    );
  });

  it("keeps box 5 after repeated correct answers", () => {
    const card = makeCard(5);
    const reviewed = reviewCard(card, "correct", NOW, { testModeMinutes: false });
    const reviewedAgain = reviewCard(reviewed, "correct", reviewed.nextReview, {
      testModeMinutes: false,
    });

    expect(reviewedAgain.box).toBe(5);
    expect(reviewedAgain.nextReview).toBe(NOW + 32 * DAY_MS);
  });

  it("preserves the original card and cloze fields", () => {
    const card: ClozeCard = {
      id: "cloze-1",
      deckId: "deck-1",
      type: "cloze",
      clozeGroupId: "group-1",
      templateText: "The sky is [[blue]].",
      clozeText: "blue",
      box: 2,
      nextReview: NOW - DAY_MS,
      createdAt: NOW - 2 * DAY_MS,
    };
    const original = { ...card };
    Object.freeze(card);

    expect(reviewCard(card, "correct", NOW, { testModeMinutes: true })).toEqual({
      ...original,
      box: 3,
      nextReview: NOW + 4 * MINUTE_MS,
    });
    expect(card).toEqual(original);
  });
});

describe("getNextBox", () => {
  it.each(transitions)(
    "moves box $initialBox to $finalBox on $outcome",
    ({ initialBox, outcome, finalBox }) => {
      expect(getNextBox(initialBox, outcome)).toBe(finalBox);
    },
  );
});

describe("isDue", () => {
  it("returns true before and exactly at the current time, including new cards", () => {
    const card = makeCard(1);
    expect(isDue(card, NOW)).toBe(true);
    expect(isDue({ ...card, createdAt: NOW, nextReview: NOW }, NOW)).toBe(true);
  });

  it("returns false one millisecond before the review time", () => {
    const card = { ...makeCard(1), nextReview: NOW + 1 };
    expect(isDue(card, NOW)).toBe(false);
    expect(isDue(card, NOW + 1)).toBe(true);
  });
});
