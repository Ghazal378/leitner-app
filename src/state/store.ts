import type { AppState, SessionSummary, TimestampMs } from "../domain/types";
import { loadState, saveState } from "../storage/localStorage";
import type { LoadResult, SaveResult } from "../storage/localStorage";
import type { ActionResult, AppAction, Transition } from "./actions";
import { reduceAppState } from "./reducer";

export interface AppSnapshot {
  state: AppState;
  warnings: string[];
  storageError: string | null;
  summary: SessionSummary | null;
}

interface StoreOptions {
  load?: () => LoadResult;
  save?: (state: AppState) => SaveResult;
  now?: () => TimestampMs;
  createId?: () => string;
}

function uniqueIdGenerator(state: AppState, createId: () => string): () => string {
  const reserved = new Set([
    ...state.decks.map((deck) => deck.id),
    ...state.cards.map((card) => card.id),
    ...state.cards.flatMap((card) => card.type === "cloze" ? [card.clozeGroupId] : []),
    ...(state.session?.cardIds ?? []),
  ]);

  return () => {
    const id = createId();
    if (!id.trim() || reserved.has(id)) throw new Error("تولید شناسهٔ یکتا ممکن نیست.");
    reserved.add(id);
    return id;
  };
}

export function createAppStore(options: StoreOptions = {}) {
  const load = options.load ?? loadState;
  const save = options.save ?? saveState;
  const now = options.now ?? Date.now;
  const createId = options.createId ?? (() => globalThis.crypto.randomUUID());
  const loaded = load();
  let snapshot: AppSnapshot = {
    state: loaded.state,
    warnings: loaded.ok ? loaded.warnings : [],
    storageError: loaded.ok ? null : loaded.error,
    summary: null,
  };
  const listeners = new Set<() => void>();

  function publish(next: AppSnapshot) {
    snapshot = next;
    listeners.forEach((listener) => listener());
  }

  function dispatch(action: AppAction): ActionResult {
    let transition: Transition;
    try {
      transition = reduceAppState(snapshot.state, action, now(), uniqueIdGenerator(snapshot.state, createId));
    } catch (error: unknown) {
      return { ok: false, error: error instanceof Error ? error.message : "انجام تغییر ممکن نیست." };
    }
    if (!transition.ok) return transition;

    // Saving is synchronous. The next action always sees the latest committed state,
    // even if React has not rendered it yet.
    const saved = save(transition.state);
    if (!saved.ok) {
      publish({ ...snapshot, storageError: saved.error });
      return saved;
    }

    const { state, clearSummary, ...result } = transition;
    publish({
      ...snapshot,
      state,
      storageError: null,
      summary: result.summary ?? (clearSummary ? null : snapshot.summary),
    });
    return result;
  }

  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    dispatch,
    dismissWarnings: () => publish({ ...snapshot, warnings: [] }),
    dismissStorageError: () => publish({ ...snapshot, storageError: null }),
    dismissSummary: () => publish({ ...snapshot, summary: null }),
  };
}

export type AppStore = ReturnType<typeof createAppStore>;
