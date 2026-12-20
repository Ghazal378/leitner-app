import type { Box, Card, SessionAnswerOutcome, Settings, TimestampMs } from "./types";

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;

const REVIEW_INTERVALS: Record<Box, number> = {
  1: 1,
  2: 2,
  3: 4,
  4: 8,
  5: 16,
};

const CORRECT_ANSWER_BOXES: Record<Box, Box> = {
  1: 2,
  2: 3,
  3: 4,
  4: 5,
  5: 5,
};

export function getNextBox(box: Box, outcome: SessionAnswerOutcome): Box {
  return outcome === "correct" ? CORRECT_ANSWER_BOXES[box] : 1;
}

export function reviewCard(
  card: Card,
  outcome: SessionAnswerOutcome,
  now: TimestampMs,
  settings: Settings,
): Card {
  const box = getNextBox(card.box, outcome);
  const unitMs = settings.testModeMinutes ? MINUTE_MS : DAY_MS;

  return {
    ...card,
    box,
    nextReview: now + REVIEW_INTERVALS[box] * unitMs,
  };
}

export function isDue(card: Card, now: TimestampMs): boolean {
  return card.nextReview <= now;
}
