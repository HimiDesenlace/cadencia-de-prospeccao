import type { Cadence, FullEnrollment, Settings } from "./cadenceFull.ts";

export const FULL_KEY = "cadencia-de-prospeccao:completo:v1";

export interface FullState {
  cadences: Cadence[];
  enrollments: FullEnrollment[];
  settings: Settings;
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const OUTCOMES = ["sem_resposta", "respondeu", "agendou", "numero_errado"];

function isCadence(v: unknown): v is Cadence {
  const c = v as Cadence;
  return !!c && typeof c.id === "string" && typeof c.name === "string" && Array.isArray(c.steps) && c.steps.every((s) => typeof s.day === "number" && typeof s.channel === "string" && typeof s.template === "string");
}

function isEnrollment(v: unknown): v is FullEnrollment {
  const e = v as FullEnrollment;
  return (
    !!e && typeof e.id === "string" && typeof e.leadName === "string" && typeof e.cadenceId === "string" &&
    typeof e.startDate === "string" && ISO.test(e.startDate) && Array.isArray(e.touches) &&
    e.touches.every((t) => typeof t.stepIndex === "number" && ISO.test(t.doneOn) && OUTCOMES.includes(t.outcome)) &&
    ["ativa", "concluida", "respondeu", "agendou"].includes(e.status)
  );
}

/** null = nada salvo (carrega o exemplo). Partes inválidas são descartadas sem quebrar a tela. */
export function parseFullState(raw: string | null, fallback: FullState): FullState | null {
  if (raw === null) return null;
  try {
    const d = JSON.parse(raw) as Partial<FullState>;
    const cadences = Array.isArray(d.cadences) ? d.cadences.filter(isCadence) : [];
    return {
      cadences: cadences.length ? cadences : fallback.cadences,
      enrollments: Array.isArray(d.enrollments) ? d.enrollments.filter(isEnrollment).map((e) => ({ ...e, company: e.company ?? "", interest: e.interest ?? "", wrongContact: !!e.wrongContact })) : [],
      settings: { ...fallback.settings, ...(typeof d.settings === "object" && d.settings ? d.settings : {}) },
    };
  } catch {
    return { ...fallback, enrollments: [] };
  }
}
