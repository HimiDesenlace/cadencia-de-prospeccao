import { useEffect, useState } from "react";
import { modeStorageKey, parseMode, type ViewMode } from "../lib/mode.ts";

/** Modo salvo no localStorage, para a escolha valer na próxima visita. */
export function useMode(app: string): [ViewMode, (m: ViewMode) => void] {
  const key = modeStorageKey(app);
  const [mode, setMode] = useState<ViewMode>(() => parseMode(localStorage.getItem(key)));
  useEffect(() => localStorage.setItem(key, mode), [key, mode]);
  return [mode, setMode];
}
