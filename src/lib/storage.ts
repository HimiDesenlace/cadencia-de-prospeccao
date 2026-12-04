import type { Enrollment } from "./cadence.ts";

export const STORAGE_KEY = "cadencia-de-prospeccao:v1";

const ISO = /^\d{4}-\d{2}-\d{2}$/;

function isEnrollment(v: unknown): v is Enrollment {
  if (!v || typeof v !== "object") return false;
  const e = v as Record<string, unknown>;
  return (
    typeof e.id === "string" &&
    typeof e.leadName === "string" &&
    typeof e.startDate === "string" &&
    ISO.test(e.startDate) &&
    Array.isArray(e.touches) &&
    e.touches.every((t) => t && typeof t === "object" && typeof t.stepIndex === "number" && typeof t.doneOn === "string" && ISO.test(t.doneOn)) &&
    (e.status === "ativa" || e.status === "concluida" || e.status === "respondeu")
  );
}

/** null = nada salvo ainda (a tela carrega o exemplo). JSON inválido vira lista vazia. */
export function parseEnrollments(raw: string | null): Enrollment[] | null {
  if (raw === null) return null;
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.filter(isEnrollment).map((e) => ({ ...e, company: e.company ?? "", interest: e.interest ?? "" }));
  } catch {
    return [];
  }
}

export function serializeEnrollments(list: Enrollment[]): string {
  return JSON.stringify(list);
}
