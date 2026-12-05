import type { LeadParaCadencia } from "kit-ui-portfolio";

export const INTERESTS = ["Consultoria de importação", "Imersão Canton Fair", "Ainda pesquisando"];

/**
 * Cadência sugerida pela temperatura do qualificador: lead quente entra no inbound
 * (resposta rápida), morno no outbound e frio na reativação. Se a cadência sugerida
 * não existir mais (foi apagada), fica a primeira da lista.
 */
export function suggestCadence(temperatura: LeadParaCadencia["temperatura"], ids: string[]): string {
  const wanted = { quente: "inbound", morno: "outbound", frio: "reativacao" }[temperatura];
  return ids.includes(wanted) ? wanted : (ids[0] ?? "");
}

/** Interesse do qualificador → opção da cadência (mesmos rótulos; se não bater, "Ainda pesquisando"). */
export function interestFor(interesse: string): string {
  return INTERESTS.find((i) => i.toLowerCase() === interesse.trim().toLowerCase()) ?? "Ainda pesquisando";
}

export function enrollmentForm(lead: LeadParaCadencia, cadenceIds: string[], today: string) {
  return {
    leadName: lead.nome,
    company: lead.empresa,
    interest: interestFor(lead.interesse),
    cadenceId: suggestCadence(lead.temperatura, cadenceIds),
    startDate: today,
  };
}
