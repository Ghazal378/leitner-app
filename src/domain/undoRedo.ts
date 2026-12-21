import type { UndoHistoryEntry, UndoRedoState } from "./types";

export type UndoRedoAction =
  | { type: "record"; entry: UndoHistoryEntry }
  | { type: "undo" }
  | { type: "redo" };

export function createUndoRedoState(): UndoRedoState {
  return { undoStack: [], redoStack: [] };
}

export function reduceUndoRedo(state: UndoRedoState, action: UndoRedoAction): UndoRedoState {
  switch (action.type) {
    case "record":
      return { undoStack: [...state.undoStack, action.entry], redoStack: [] };
    case "undo": {
      const entry = state.undoStack.at(-1);
      if (!entry) return state;
      return { undoStack: state.undoStack.slice(0, -1), redoStack: [...state.redoStack, entry] };
    }
    case "redo": {
      const entry = state.redoStack.at(-1);
      if (!entry) return state;
      return { undoStack: [...state.undoStack, entry], redoStack: state.redoStack.slice(0, -1) };
    }
  }
}
