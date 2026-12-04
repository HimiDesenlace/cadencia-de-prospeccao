import { addDays } from "./lib/dates.ts";
import type { Enrollment } from "./lib/cadence.ts";

/** Leads FICTÍCIOS com datas relativas a hoje, para a agenda nunca abrir vazia na primeira visita. */
export function demoEnrollments(today: string): Enrollment[] {
  const d = (n: number) => addDays(today, n);
  const touches = (...days: number[]) => days.map((n, i) => ({ stepIndex: i, doneOn: d(n) }));
  const base = (id: string, letter: string, company: string, interest: string, start: number, done: number[], status: Enrollment["status"] = "ativa"): Enrollment => ({
    id,
    leadName: `Lead Exemplo ${letter}`,
    company,
    interest,
    startDate: d(start),
    touches: touches(...done),
    status,
  });
  return [
    base("demo-a", "A", "Comercial Exemplo Ltda.", "Consultoria de importação", -5, [-5, -4]),
    base("demo-b", "B", "Loja Fictícia ME", "Imersão Canton Fair", 0, []),
    base("demo-c", "C", "Distribuidora Exemplo", "Consultoria de importação", -6, [-6, -5, -3]),
    base("demo-d", "D", "Empresa Exemplo D", "Imersão Canton Fair", -1, [-1]),
    base("demo-e", "E", "Importadora Fictícia", "Consultoria de importação", -2, [-2, -1]),
    base("demo-f", "F", "Atacado Exemplo", "Consultoria de importação", -10, [-10, -9, -7, -4]),
    base("demo-g", "G", "Papelaria Exemplo", "Imersão Canton Fair", -4, [-4, -3], "respondeu"),
    base("demo-h", "H", "", "Ainda pesquisando", -3, [-3]),
  ];
}
