import { createContext, useContext, useSyncExternalStore } from "react";
import type { AppStore } from "./store";

export const AppStateContext = createContext<AppStore | null>(null);

export function useAppState() {
  const store = useContext(AppStateContext);
  if (!store) throw new Error("AppStateProvider is required");
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);

  return {
    ...snapshot,
    dispatch: store.dispatch,
    dismissWarnings: store.dismissWarnings,
    dismissStorageError: store.dismissStorageError,
    dismissSummary: store.dismissSummary,
  };
}
