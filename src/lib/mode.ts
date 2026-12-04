/** Modo de exibição do app: "simplificado" (enxuto) ou "completo" (mais rico e aprofundado). */
export type ViewMode = "simplificado" | "completo";

export const VIEW_MODES: ViewMode[] = ["simplificado", "completo"];
export const DEFAULT_MODE: ViewMode = "completo";

export const MODE_LABEL: Record<ViewMode, string> = {
  simplificado: "Simplificado",
  completo: "Completo",
};

/** Chave do localStorage onde a escolha fica salva (uma por app). */
export function modeStorageKey(app: string): string {
  return `${app}:modo`;
}

/** Lê o valor salvo. Qualquer coisa inválida (ou nada salvo) volta para o padrão. */
export function parseMode(raw: string | null | undefined, fallback: ViewMode = DEFAULT_MODE): ViewMode {
  return raw === "simplificado" || raw === "completo" ? raw : fallback;
}

export function toggleMode(mode: ViewMode): ViewMode {
  return mode === "completo" ? "simplificado" : "completo";
}
