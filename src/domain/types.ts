export type TimestampMs = number;

export type Box = 1 | 2 | 3 | 4 | 5;

export interface Deck {
  id: string;
  name: string;
  createdAt: TimestampMs;
}

export interface BaseCard {
  id: string;
  deckId: string;
  box: Box;
  nextReview: TimestampMs;
  createdAt: TimestampMs;
}

export interface BasicCard extends BaseCard {
  type: "basic";
  question: string;
  answer: string;
}

export interface ClozeCard extends BaseCard {
  type: "cloze";
  clozeGroupId: string;
  templateText: string;
  clozeText: string;
}

export type Card = BasicCard | ClozeCard;

export interface Settings {
  testModeMinutes: boolean;
}

export type SessionAnswerOutcome = "correct" | "wrong" | "timeout";

export interface SessionAnswer {
  cardId: string;
  initialBox: Box;
  finalBox: Box;
  outcome: SessionAnswerOutcome;
  answeredAt: TimestampMs;
}

export interface StudySession {
  deckId: string;
  cardIds: string[];
  currentIndex: number;
  answers: SessionAnswer[];
  startedAt: TimestampMs;
  timed: boolean;
}

interface BaseSessionSummary {
  totalAnswered: number;
  correctCount: number;
  wrongCount: number;
  /** null when totalAnswered is 0 (rendered as "—") */
  successRate: number | null;
  durationMs: number;
  boxChangedCount: number;
}

export type SessionSummary =
  | (BaseSessionSummary & { timed: false })
  | (BaseSessionSummary & { timed: true; timedOutCount: number });

export type StudyViewState =
  | { status: "question"; deadline: TimestampMs | null }
  | { status: "answer"; deadline: TimestampMs | null }
  | { status: "finished"; summary: SessionSummary };

export interface UndoHistoryEntry {
  previousIndex: number;
  previousNextReview: TimestampMs;
  nextNextReview: TimestampMs;
  answer: SessionAnswer;
}

export interface UndoRedoState {
  undoStack: UndoHistoryEntry[];
  redoStack: UndoHistoryEntry[];
}

export type CardFilterStatus = "all" | "due" | "not-due";

export interface WrittenQuizMistake {
  cardId: string;
  question: string;
  userAnswer: string;
  correctAnswer: string;
}

export interface WrittenQuizResult {
  totalCount: number;
  correctCount: number;
  wrongCount: number;
  mistakes: WrittenQuizMistake[];
}

export type WrittenQuizViewState =
  | { status: "answering" }
  | {
      status: "feedback";
      userAnswer: string;
      correctAnswer: string;
      isCorrect: boolean;
    }
  | { status: "finished"; result: WrittenQuizResult };

export interface WrittenQuizSession {
  deckId: string;
  cardIds: string[];
  currentIndex: number;
  correctCount: number;
  mistakes: WrittenQuizMistake[];
  view: WrittenQuizViewState;
}

export interface ExportData {
  decks: Deck[];
  cards: Card[];
}

export interface AppState {
  decks: Deck[];
  cards: Card[];
  session: StudySession | null;
  settings: Settings;
}
