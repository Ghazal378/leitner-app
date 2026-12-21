import { getNextBox } from "../domain/leitner";
import { createSession, isSessionFinished, recordAnswer, summarizeSession } from "../domain/session";
import type { AppState, Card, SessionAnswer, StudySession, TimestampMs, UndoHistoryEntry } from "../domain/types";
import type { AppAction, Transition } from "./actions";

type SessionAction = Extract<AppAction, { type: `session/${string}` }>;

function updateProgress(state: AppState, session: StudySession, card: Card, now: TimestampMs): Transition {
  const cards = state.cards.map((existing) => existing.id === card.id ? card : existing);
  if (isSessionFinished(session)) {
    return { ok: true, state: { ...state, cards, session: null }, summary: summarizeSession(session, now) };
  }
  return { ok: true, state: { ...state, cards, session } };
}

function sameAnswer(first: SessionAnswer, second: SessionAnswer): boolean {
  return first.cardId === second.cardId && first.initialBox === second.initialBox &&
    first.finalBox === second.finalBox && first.outcome === second.outcome && first.answeredAt === second.answeredAt;
}

function applyHistory(state: AppState, direction: "undo" | "redo", entry: UndoHistoryEntry, now: TimestampMs): Transition {
  const session = state.session;
  const answer = entry.answer;
  const card = state.cards.find((item) => item.id === answer.cardId);
  const error = { ok: false, error: "تغییر تاریخچه برای این جلسه معتبر نیست." } as const;

  if (!session || session.timed || !card || card.deckId !== session.deckId ||
    session.cardIds[entry.previousIndex] !== card.id || answer.outcome === "timeout" ||
    getNextBox(answer.initialBox, answer.outcome) !== answer.finalBox) return error;

  if (direction === "undo") {
    const last = session.answers.at(-1);
    if (session.currentIndex !== entry.previousIndex + 1 || !last || !sameAnswer(last, answer) ||
      card.box !== answer.finalBox || card.nextReview !== entry.nextNextReview) return error;

    return updateProgress(state, {
      ...session, currentIndex: entry.previousIndex, answers: session.answers.slice(0, -1),
    }, { ...card, box: answer.initialBox, nextReview: entry.previousNextReview }, now);
  }

  if (session.currentIndex !== entry.previousIndex || session.answers.some((item) => item.cardId === card.id) ||
    card.box !== answer.initialBox || card.nextReview !== entry.previousNextReview) return error;

  return updateProgress(state, {
    ...session, currentIndex: entry.previousIndex + 1, answers: [...session.answers, answer],
  }, { ...card, box: answer.finalBox, nextReview: entry.nextNextReview }, now);
}

export function applySessionAction(state: AppState, action: SessionAction, now: TimestampMs): Transition {
  switch (action.type) {
    case "session/start": {
      if (!state.decks.some((deck) => deck.id === action.deckId)) return { ok: false, error: "مجموعه پیدا نشد." };
      if (state.session && !action.replaceExisting) return { ok: false, error: "ابتدا جایگزینی جلسهٔ نیمه‌تمام را تأیید کنید." };
      const session = createSession(action.deckId, state.cards, now, action.timed);
      if (!session) return { ok: false, error: "کارت سررسیدشده‌ای وجود ندارد." };
      return { ok: true, state: { ...state, session }, clearSummary: true };
    }
    case "session/answer": {
      const session = state.session;
      const card = state.cards.find((item) => item.id === action.cardId);
      if (!session || !card) return { ok: false, error: "کارت فعلی یا جلسه پیدا نشد." };

      const answeredAt = action.answeredAt ?? now;
      let outcome = action.outcome;
      if (session.timed && action.deadline !== undefined) {
        if (outcome === "timeout" && answeredAt <= action.deadline) return { ok: false, error: "زمان کارت هنوز تمام نشده است." };
        if (answeredAt > action.deadline) outcome = "timeout";
      }

      const result = recordAnswer(session, card, outcome, answeredAt, state.settings);
      if (!result) return { ok: false, error: "پاسخ این کارت قابل ثبت نیست." };

      const transition = updateProgress(state, result.session, result.card, answeredAt);
      if (!transition.ok || session.timed || isSessionFinished(result.session)) return transition;

      const historyEntry: UndoHistoryEntry = {
        previousIndex: session.currentIndex,
        previousNextReview: card.nextReview,
        nextNextReview: result.card.nextReview,
        answer: result.session.answers[result.session.answers.length - 1],
      };
      return { ...transition, historyEntry };
    }
    case "session/undo":
      return applyHistory(state, "undo", action.entry, now);
    case "session/redo":
      return applyHistory(state, "redo", action.entry, now);
    case "session/finish":
      if (!state.session) return { ok: false, error: "جلسهٔ فعالی وجود ندارد." };
      return { ok: true, state: { ...state, session: null }, summary: summarizeSession(state.session, now) };
    case "session/abandon":
      return { ok: true, state: { ...state, session: null }, clearSummary: true };
  }
}
