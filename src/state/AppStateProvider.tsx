import { useState } from "react";
import type { ReactNode } from "react";
import { AppStateContext } from "./AppStateContext";
import { createAppStore } from "./store";

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => createAppStore());
  return <AppStateContext.Provider value={store}>{children}</AppStateContext.Provider>;
}
