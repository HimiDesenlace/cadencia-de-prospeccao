import { addDays } from "./lib/dates.ts";
import { DEFAULT_CADENCES, DEFAULT_SETTINGS, findCadence, registerTouch, type FullEnrollment, type Outcome } from "./lib/cadenceFull.ts";
import type { FullState } from "./lib/fullStorage.ts";

/** Leads FICTÍCIOS do modo completo, com datas relativas a hoje. */
export function demoFullState(today: string): FullState {
  const d = (n: number) => addDays(today, n);
  const make = (id: string, letter: string, company: string, interest: string, cadenceId: string, start: number, touches: [number, Outcome][]): FullEnrollment => {
    const cadence = findCadence(DEFAULT_CADENCES, cadenceId)!;
    let e: FullEnrollment = { id, leadName: `Lead Exemplo ${letter}`, company, interest, cadenceId, startDate: d(start), touches: [], status: "ativa", wrongContact: false };
    for (const [day, outcome] of touches) e = registerTouch(e, cadence, d(day), outcome);
    return e;
  };
  return {
    cadences: DEFAULT_CADENCES,
    settings: DEFAULT_SETTINGS,
    enrollments: [
      make("f-a", "A", "Comercial Exemplo Ltda.", "Consultoria de importação", "inbound", -6, [[-6, "sem_resposta"], [-6, "sem_resposta"], [-4, "sem_resposta"]]),
      make("f-b", "B", "Loja Fictícia ME", "Imersão Canton Fair", "inbound", 0, []),
      make("f-c", "C", "Distribuidora Exemplo", "Consultoria de importação", "outbound", -9, [[-9, "sem_resposta"], [-7, "sem_resposta"], [-5, "numero_errado"]]),
      make("f-d", "D", "Empresa Exemplo D", "Imersão Canton Fair", "pos_no_show", -1, [[-1, "sem_resposta"]]),
      make("f-e", "E", "Importadora Fictícia", "Consultoria de importação", "reativacao", -2, [[-2, "sem_resposta"]]),
      make("f-f", "F", "Atacado Exemplo", "Consultoria de importação", "inbound", -12, [[-12, "sem_resposta"], [-12, "sem_resposta"], [-10, "respondeu"]]),
      make("f-g", "G", "Papelaria Exemplo", "Imersão Canton Fair", "inbound", -8, [[-8, "sem_resposta"], [-8, "agendou"]]),
      make("f-h", "H", "Ferragens Exemplo", "Consultoria de importação", "outbound", -14, [[-14, "sem_resposta"], [-12, "sem_resposta"], [-10, "agendou"]]),
      make("f-i", "I", "Utilidades Exemplo", "Consultoria de importação", "outbound", -4, [[-4, "sem_resposta"]]),
      make("f-j", "J", "Brinquedos Exemplo", "Imersão Canton Fair", "inbound", -20, [[-20, "sem_resposta"], [-20, "numero_errado"], [-18, "sem_resposta"], [-16, "sem_resposta"], [-13, "sem_resposta"], [-9, "sem_resposta"]]),
    ],
  };
}
