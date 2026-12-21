import { describe, expect, it } from "vitest";
import type { UndoHistoryEntry } from "./types";
import { createUndoRedoState, reduceUndoRedo } from "./undoRedo";

function entry(cardId: string, previousIndex: number): UndoHistoryEntry {
  return {
    previousIndex,
    previousNextReview: 100 + previousIndex,
    nextNextReview: 200 + previousIndex,
    answer: { cardId, initialBox: 1, finalBox: 2, outcome: "correct", answeredAt: 150 + previousIndex },
  };
}

const first = entry("a", 0);
const second = entry("b", 1);
const replacement = entry("a", 0);

describe("undo and redo stacks", () => {
  it("initializes empty, independent stacks for each page instance", () => {
    const previous = createUndoRedoState();
    const next = createUndoRedoState();
    expect(next).toEqual({ undoStack: [], redoStack: [] });
    expect(next.undoStack).not.toBe(previous.undoStack);
    expect(next.redoStack).not.toBe(previous.redoStack);
  });

  it("records answered cards in order, preserving every field of the entry", () => {
    const initial = createUndoRedoState();
    const one = reduceUndoRedo(initial, { type: "record", entry: first });
    const two = reduceUndoRedo(one, { type: "record", entry: second });
    expect(two).toEqual({ undoStack: [first, second], redoStack: [] });
    expect(two.undoStack[0]).toBe(first);
    expect(initial.undoStack).toEqual([]);
    expect(one.undoStack).toEqual([first]);
  });

  it("undoes and redoes entries in last-in first-out order without changing schedule values", () => {
    const initial = { undoStack: [first, second], redoStack: [] };
    const undoneOnce = reduceUndoRedo(initial, { type: "undo" });
    const undoneTwice = reduceUndoRedo(undoneOnce, { type: "undo" });
    expect(undoneOnce).toEqual({ undoStack: [first], redoStack: [second] });
    expect(undoneTwice).toEqual({ undoStack: [], redoStack: [second, first] });

    const redoneOnce = reduceUndoRedo(undoneTwice, { type: "redo" });
    const redoneTwice = reduceUndoRedo(redoneOnce, { type: "redo" });
    expect(redoneOnce).toEqual({ undoStack: [first], redoStack: [second] });
    expect(redoneTwice).toEqual(initial);
    expect(redoneTwice.undoStack[1]).toBe(second);
    expect(initial.undoStack).toEqual([first, second]);
  });

  it("clears the entire redo stack when a new answer is recorded after undo", () => {
    const previous = { undoStack: [], redoStack: [second, first] };
    const next = reduceUndoRedo(previous, { type: "record", entry: replacement });
    expect(next).toEqual({ undoStack: [replacement], redoStack: [] });
    expect(previous.redoStack).toEqual([second, first]);
  });

  it("does nothing when the requested stack is empty", () => {
    const empty = createUndoRedoState();
    expect(reduceUndoRedo(empty, { type: "undo" })).toBe(empty);
    expect(reduceUndoRedo(empty, { type: "redo" })).toBe(empty);
  });
});
