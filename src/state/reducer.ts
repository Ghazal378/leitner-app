import type { AppState, TimestampMs } from "../domain/types";
import { readCatalog } from "../storage/catalog";
import { applyImport } from "../storage/json";
import type { AppAction, Transition } from "./actions";
import { applyCatalogAction } from "./catalogActions";
import { applySessionAction } from "./sessionActions";

export function reduceAppState(state: AppState, action: AppAction, now: TimestampMs, createId: () => string): Transition {
  switch (action.type) {
    case "deck/create":
    case "deck/edit":
    case "deck/delete":
    case "basic/create":
    case "basic/edit":
    case "card/delete":
    case "cloze/create":
    case "cloze/edit":
      return applyCatalogAction(state, action, now, createId);
    case "session/start":
    case "session/answer":
    case "session/undo":
    case "session/redo":
    case "session/finish":
    case "session/abandon":
      return applySessionAction(state, action, now);
    case "settings/test-mode":
      return { ok: true, state: { ...state, settings: { ...state.settings, testModeMinutes: action.enabled } } };
    case "import/replace": {
      const { data, warnings } = readCatalog(action.data);
      if (warnings.length > 0) return { ok: false, error: warnings[0] };
      return { ok: true, state: applyImport(state, data), clearSummary: true };
    }
  }
}
