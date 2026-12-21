import type { AppState, ExportData, SessionAnswerOutcome, SessionSummary, TimestampMs, UndoHistoryEntry } from "../domain/types";

export type AppAction =
  | { type: "deck/create"; name: string }
  | { type: "deck/edit"; deckId: string; name: string }
  | { type: "deck/delete"; deckId: string }
  | { type: "basic/create"; deckId: string; question: string; answer: string }
  | { type: "basic/edit"; cardId: string; question: string; answer: string }
  | { type: "card/delete"; cardId: string }
  | { type: "cloze/create"; deckId: string; templateText: string }
  | { type: "cloze/edit"; clozeGroupId: string; templateText: string }
  | { type: "session/start"; deckId: string; timed: boolean; replaceExisting?: boolean }
  | { type: "session/answer"; cardId: string; outcome: SessionAnswerOutcome; deadline?: TimestampMs; answeredAt?: TimestampMs }
  | { type: "session/undo"; entry: UndoHistoryEntry }
  | { type: "session/redo"; entry: UndoHistoryEntry }
  | { type: "session/finish" }
  | { type: "session/abandon" }
  | { type: "settings/test-mode"; enabled: boolean }
  | { type: "import/replace"; data: ExportData };

export type ActionResult =
  | { ok: true; createdId?: string; historyEntry?: UndoHistoryEntry; summary?: SessionSummary }
  | { ok: false; error: string; fieldErrors?: { name?: string; question?: string | null; answer?: string | null; templateText?: string } };

export type Transition = Extract<ActionResult, { ok: true }> & {
  state: AppState;
  clearSummary?: boolean;
} | Extract<ActionResult, { ok: false }>;
