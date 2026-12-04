import { addDays, daysBetween } from "./dates.ts";

/**
 * Cadência de prospecção: uma sequência PLANEJADA de toques, cada um num canal e num dia.
 *
 * Regra de agenda (decisão do projeto):
 * - O primeiro toque vence no dia em que o lead entra na cadência (dia 1).
 * - Cada toque seguinte vence `intervalo` dias depois do toque ANTERIOR ter sido feito,
 *   onde intervalo = (dia do toque − dia do toque anterior).
 *   Ex.: dia 2 → dia 4 = 2 dias depois. Se o toque do dia 2 atrasou e foi feito no dia 3,
 *   o próximo vence no dia 5. Assim o espaçamento entre contatos é mantido e o lead
 *   não recebe dois toques colados para "compensar" o atraso.
 * - "Lead respondeu" tira o lead da cadência (a conversa segue fora dela).
 */

export type Channel = "whatsapp" | "ligacao" | "email" | "linkedin";

export interface CadenceStep {
  day: number;
  channel: Channel;
  title: string;
  hint: string;
}

export const CHANNEL_LABEL: Record<Channel, string> = {
  whatsapp: "WhatsApp",
  ligacao: "Ligação",
  email: "E-mail",
  linkedin: "LinkedIn",
};

export const DEFAULT_CADENCE: CadenceStep[] = [
  { day: 1, channel: "whatsapp", title: "Apresentação", hint: "Mensagem curta: quem sou, por que estou falando e uma pergunta sobre o produto que quer importar." },
  { day: 2, channel: "ligacao", title: "Ligação de qualificação", hint: "Entender se já importa, se tem CNPJ, prazo e interesse (consultoria ou Canton Fair)." },
  { day: 4, channel: "email", title: "E-mail com material", hint: "Enviar um conteúdo útil (ex.: como estimar o custo de importação) e propor um horário." },
  { day: 7, channel: "whatsapp", title: "Follow-up", hint: "Retomar o assunto do material e perguntar se faz sentido uma conversa com o consultor." },
  { day: 10, channel: "ligacao", title: "Nova tentativa de ligação", hint: "Tentar em outro horário do dia. Se não atender, deixar recado curto." },
  { day: 14, channel: "email", title: "E-mail de encerramento", hint: "Avisar que vou pausar os contatos e deixar a porta aberta para quando for o momento." },
];

export type EnrollmentStatus = "ativa" | "concluida" | "respondeu";

export interface Touch {
  stepIndex: number;
  doneOn: string; // YYYY-MM-DD
}

export interface Enrollment {
  id: string;
  leadName: string;
  company: string;
  interest: string;
  startDate: string; // YYYY-MM-DD, dia 1 da cadência
  touches: Touch[];
  status: EnrollmentStatus;
}

export type DueState = "atrasado" | "hoje" | "proximo";

export interface NextTouch {
  stepIndex: number;
  step: CadenceStep;
  dueDate: string;
  state: DueState;
  /** Dias de atraso (0 se não está atrasado). */
  daysLate: number;
}

export function validateCadence(cadence: CadenceStep[]): string[] {
  const errors: string[] = [];
  if (cadence.length === 0) errors.push("A cadência precisa de pelo menos um toque.");
  if (cadence[0] && cadence[0].day !== 1) errors.push("O primeiro toque deve ser no dia 1.");
  for (let i = 1; i < cadence.length; i++) {
    if (cadence[i]!.day <= cadence[i - 1]!.day) errors.push(`O toque ${i + 1} precisa vir depois do toque ${i}.`);
  }
  return errors;
}

/** Índice do próximo toque pendente, ou null se não há mais toques (ou o lead saiu da cadência). */
export function nextStepIndex(e: Enrollment, cadence: CadenceStep[]): number | null {
  if (e.status !== "ativa") return null;
  const idx = e.touches.length;
  return idx < cadence.length ? idx : null;
}

/** Data em que o toque `index` vence, seguindo a regra descrita no topo do arquivo. */
export function dueDateFor(e: Enrollment, cadence: CadenceStep[], index: number): string {
  if (index === 0) return e.startDate;
  const prevTouch = e.touches[index - 1];
  const step = cadence[index]!;
  const prevStep = cadence[index - 1]!;
  const gap = step.day - prevStep.day;
  if (prevTouch) return addDays(prevTouch.doneOn, gap);
  // Toque anterior ainda não feito: projeta pelo plano original.
  return addDays(dueDateFor(e, cadence, index - 1), gap);
}

export function classify(dueDate: string, today: string): DueState {
  if (dueDate < today) return "atrasado";
  if (dueDate === today) return "hoje";
  return "proximo";
}

export function nextTouch(e: Enrollment, cadence: CadenceStep[], today: string): NextTouch | null {
  const index = nextStepIndex(e, cadence);
  if (index === null) return null;
  const dueDate = dueDateFor(e, cadence, index);
  const state = classify(dueDate, today);
  return {
    stepIndex: index,
    step: cadence[index]!,
    dueDate,
    state,
    daysLate: state === "atrasado" ? daysBetween(dueDate, today) : 0,
  };
}

/** Registra o toque pendente como feito em `today`. Se era o último, a cadência fica concluída. */
export function markDone(e: Enrollment, cadence: CadenceStep[], today: string): Enrollment {
  const index = nextStepIndex(e, cadence);
  if (index === null) return e;
  const touches = [...e.touches, { stepIndex: index, doneOn: today }];
  return { ...e, touches, status: touches.length >= cadence.length ? "concluida" : "ativa" };
}

/** Desfaz o último toque registrado (para corrigir clique errado). */
export function undoLast(e: Enrollment): Enrollment {
  if (e.touches.length === 0 || e.status === "respondeu") return e;
  return { ...e, touches: e.touches.slice(0, -1), status: "ativa" };
}

export function markReplied(e: Enrollment): Enrollment {
  return e.status === "ativa" ? { ...e, status: "respondeu" } : e;
}

export function progress(e: Enrollment, cadence: CadenceStep[]): { done: number; total: number; percent: number } {
  const total = cadence.length;
  const done = Math.min(e.touches.length, total);
  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}

export interface AgendaItem {
  enrollment: Enrollment;
  next: NextTouch;
}

export interface Agenda {
  atrasado: AgendaItem[];
  hoje: AgendaItem[];
  proximo: AgendaItem[];
  encerradas: Enrollment[];
}

/** Separa os leads em atrasados (mais atrasado primeiro), de hoje, próximos (mais cedo primeiro) e encerrados. */
export function buildAgenda(list: Enrollment[], cadence: CadenceStep[], today: string): Agenda {
  const agenda: Agenda = { atrasado: [], hoje: [], proximo: [], encerradas: [] };
  for (const enrollment of list) {
    const next = nextTouch(enrollment, cadence, today);
    if (!next) agenda.encerradas.push(enrollment);
    else agenda[next.state].push({ enrollment, next });
  }
  const byDue = (a: AgendaItem, b: AgendaItem) => a.next.dueDate.localeCompare(b.next.dueDate) || a.enrollment.leadName.localeCompare(b.enrollment.leadName);
  agenda.atrasado.sort(byDue);
  agenda.hoje.sort(byDue);
  agenda.proximo.sort(byDue);
  return agenda;
}
