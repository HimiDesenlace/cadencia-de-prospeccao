/**
 * Modo COMPLETO da cadência: várias cadências editáveis, modelos de mensagem com variáveis,
 * resultado de cada toque, opção de pular fim de semana e métricas.
 *
 * Regra de agenda: a mesma do modo simplificado (o próximo toque vence o intervalo planejado
 * depois do toque anterior ter sido feito). Com "pular fim de semana" ligado, uma data que
 * cair no sábado ou no domingo passa para a segunda-feira seguinte.
 *
 * Resultado de um toque:
 * - sem_resposta: avança para o próximo toque.
 * - numero_errado: avança, mas marca o lead com "contato a corrigir".
 * - respondeu: tira o lead da cadência (a conversa segue fora dela).
 * - agendou: tira o lead da cadência como sucesso (reunião marcada).
 */
import { addDays, daysBetween } from "./dates.ts";
import { CHANNEL_LABEL, classify, type CadenceStep, type Channel, type DueState } from "./cadence.ts";
import { toCsv } from "./csv.ts";

export type Outcome = "sem_resposta" | "respondeu" | "agendou" | "numero_errado";

export const OUTCOME_LABEL: Record<Outcome, string> = {
  sem_resposta: "Sem resposta",
  respondeu: "Respondeu",
  agendou: "Agendou reunião",
  numero_errado: "Número errado",
};

/** Resultados que contam como resposta nas métricas. */
export const RESPONSE_OUTCOMES: Outcome[] = ["respondeu", "agendou"];

export interface TemplateStep extends CadenceStep {
  template: string;
}

export interface Cadence {
  id: string;
  name: string;
  description: string;
  steps: TemplateStep[];
}

export type FullStatus = "ativa" | "concluida" | "respondeu" | "agendou";

export interface FullTouch {
  stepIndex: number;
  doneOn: string;
  outcome: Outcome;
  channel: Channel;
}

export interface FullEnrollment {
  id: string;
  leadName: string;
  company: string;
  interest: string;
  cadenceId: string;
  startDate: string;
  touches: FullTouch[];
  status: FullStatus;
  wrongContact: boolean;
}

export interface Settings {
  skipWeekends: boolean;
  sdrName: string;
}

export const DEFAULT_SETTINGS: Settings = { skipWeekends: true, sdrName: "Higor" };

const t = (day: number, channel: Channel, title: string, hint: string, template: string): TemplateStep => ({ day, channel, title, hint, template });

export const DEFAULT_CADENCES: Cadence[] = [
  {
    id: "inbound",
    name: "Inbound",
    description: "Lead que pediu contato (anúncio, formulário, conteúdo).",
    steps: [
      t(1, "whatsapp", "Boas-vindas", "Responder rápido, enquanto o interesse está alto.", "Oi, {nome}! Aqui é o {sdr}, da consultoria de importação. Vi seu interesse em {interesse}. Qual produto você está pensando em importar?"),
      t(1, "ligacao", "Ligação de qualificação", "Mesmo dia: entender experiência, CNPJ, prazo e decisor.", "Roteiro: apresentação, experiência com importação, produto, prazo e quem decide na {empresa}."),
      t(3, "email", "Material de apoio", "Enviar um conteúdo útil e propor horário.", "Assunto: Material sobre {interesse}\n\nOi, {nome}, separei um material que ajuda a entender custo e etapas. Podemos conversar 20 minutos esta semana?"),
      t(5, "whatsapp", "Follow-up", "Retomar o material.", "{nome}, conseguiu ver o material? Faz sentido marcarmos uma conversa com o consultor?"),
      t(8, "ligacao", "Nova tentativa", "Outro horário do dia.", "Tentar em outro horário. Se cair na caixa, deixar recado curto citando a {empresa}."),
      t(12, "email", "Encerramento", "Pausar com a porta aberta.", "Assunto: Vou pausar por aqui\n\nOi, {nome}, como não consegui falar com você, vou pausar os contatos. Quando for o momento de importar, é só responder este e-mail. {sdr}"),
    ],
  },
  {
    id: "outbound",
    name: "Outbound",
    description: "Prospecção ativa de empresas que ainda não conhecem a consultoria.",
    steps: [
      t(1, "linkedin", "Conexão", "Pedido de conexão com nota curta.", "Oi, {nome}! Trabalho com importação da China e vi que a {empresa} atua no seu segmento. Posso te mandar uma ideia?"),
      t(3, "email", "Primeiro e-mail", "Problema concreto em poucas linhas.", "Assunto: Fornecedor na China para a {empresa}\n\n{nome}, empresas do seu segmento têm reduzido custo importando direto. Topa uma conversa de 15 minutos?"),
      t(5, "ligacao", "Ligação", "Validar interesse e decisor.", "Roteiro: contexto do e-mail, se já importam, quem decide compras na {empresa}."),
      t(8, "whatsapp", "Mensagem curta", "Só se houver número comercial.", "{nome}, aqui é o {sdr}. Te mandei um e-mail sobre importação para a {empresa}. Faz sentido conversarmos?"),
      t(12, "email", "Encerramento", "Último toque.", "Assunto: Encerrando por aqui\n\n{nome}, não quero lotar sua caixa. Se importar entrar nos planos da {empresa}, me chame. {sdr}"),
    ],
  },
  {
    id: "pos_no_show",
    name: "Pós no-show",
    description: "Lead que faltou à reunião marcada.",
    steps: [
      t(1, "whatsapp", "Mensagem no mesmo dia", "Sem cobrança, oferecendo novo horário.", "{nome}, senti sua falta na reunião de hoje! Imprevistos acontecem. Prefere remarcar para amanhã ou depois de amanhã?"),
      t(2, "ligacao", "Ligação", "Tentar remarcar na hora.", "Roteiro: confirmar se ainda há interesse em {interesse} e marcar novo horário."),
      t(4, "email", "Novo convite", "Link com dois horários.", "Assunto: Vamos remarcar?\n\nOi, {nome}, deixo dois horários para retomarmos a conversa sobre {interesse}. {sdr}"),
      t(7, "whatsapp", "Último toque", "Encerrar com a porta aberta.", "{nome}, vou deixar a reunião em aberto. Quando quiser retomar, é só me chamar por aqui."),
    ],
  },
  {
    id: "reativacao",
    name: "Reativação",
    description: "Lead antigo que esfriou, retomado com uma novidade.",
    steps: [
      t(1, "email", "Novidade", "Usar um gatilho: feira, mudança de câmbio, nova rota.", "Assunto: Novidade para quem pensa em importar\n\nOi, {nome}, lembrei da nossa conversa sobre {interesse}. Surgiu uma novidade que pode interessar à {empresa}."),
      t(4, "whatsapp", "Mensagem", "Perguntar se o momento mudou.", "{nome}, tudo bem? Os planos de importação da {empresa} mudaram desde a última vez?"),
      t(9, "ligacao", "Ligação", "Requalificar BANT.", "Roteiro: o que mudou desde o último contato, prazo e orçamento."),
      t(16, "email", "Encerramento", "Fechar o ciclo.", "Assunto: Fico à disposição\n\n{nome}, vou deixar o contato em pausa. Quando for o momento, me chame. {sdr}"),
    ],
  },
];

// ---------- datas ----------

/** 0 = domingo, 6 = sábado. */
export function weekday(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function isWeekend(iso: string): boolean {
  const w = weekday(iso);
  return w === 0 || w === 6;
}

/** Sábado e domingo viram a segunda-feira seguinte; dias úteis ficam iguais. */
export function nextBusinessDay(iso: string): string {
  const w = weekday(iso);
  return w === 6 ? addDays(iso, 2) : w === 0 ? addDays(iso, 1) : iso;
}

// ---------- agenda ----------

export function findCadence(cadences: Cadence[], id: string): Cadence | undefined {
  return cadences.find((c) => c.id === id);
}

export function dueDateFull(e: FullEnrollment, steps: TemplateStep[], index: number, settings: Settings): string {
  const adjust = (iso: string) => (settings.skipWeekends ? nextBusinessDay(iso) : iso);
  if (index === 0) return adjust(e.startDate);
  const gap = steps[index]!.day - steps[index - 1]!.day;
  const prev = e.touches[index - 1];
  if (prev) return adjust(addDays(prev.doneOn, gap));
  return adjust(addDays(dueDateFull(e, steps, index - 1, settings), gap));
}

export interface FullNext {
  stepIndex: number;
  step: TemplateStep;
  dueDate: string;
  state: DueState;
  daysLate: number;
}

export function nextTouchFull(e: FullEnrollment, cadence: Cadence | undefined, today: string, settings: Settings): FullNext | null {
  if (!cadence || e.status !== "ativa") return null;
  const index = e.touches.length;
  if (index >= cadence.steps.length) return null;
  const dueDate = dueDateFull(e, cadence.steps, index, settings);
  const state = classify(dueDate, today);
  return { stepIndex: index, step: cadence.steps[index]!, dueDate, state, daysLate: state === "atrasado" ? daysBetween(dueDate, today) : 0 };
}

/** Registra o toque pendente com o resultado. Não muda o objeto original. */
export function registerTouch(e: FullEnrollment, cadence: Cadence, today: string, outcome: Outcome): FullEnrollment {
  if (e.status !== "ativa") return e;
  const index = e.touches.length;
  const step = cadence.steps[index];
  if (!step) return e;
  const touches = [...e.touches, { stepIndex: index, doneOn: today, outcome, channel: step.channel }];
  let status: FullStatus = "ativa";
  if (outcome === "agendou") status = "agendou";
  else if (outcome === "respondeu") status = "respondeu";
  else if (touches.length >= cadence.steps.length) status = "concluida";
  return { ...e, touches, status, wrongContact: e.wrongContact || outcome === "numero_errado" };
}

export function undoLastFull(e: FullEnrollment): FullEnrollment {
  if (e.touches.length === 0) return e;
  const touches = e.touches.slice(0, -1);
  return { ...e, touches, status: "ativa", wrongContact: touches.some((x) => x.outcome === "numero_errado") };
}

export interface FullAgendaItem {
  enrollment: FullEnrollment;
  cadence: Cadence;
  next: FullNext;
}

export function buildFullAgenda(list: FullEnrollment[], cadences: Cadence[], today: string, settings: Settings) {
  const agenda = { atrasado: [] as FullAgendaItem[], hoje: [] as FullAgendaItem[], proximo: [] as FullAgendaItem[], encerradas: [] as FullEnrollment[] };
  for (const enrollment of list) {
    const cadence = findCadence(cadences, enrollment.cadenceId);
    const next = nextTouchFull(enrollment, cadence, today, settings);
    if (!next || !cadence) agenda.encerradas.push(enrollment);
    else agenda[next.state].push({ enrollment, cadence, next });
  }
  const byDue = (a: FullAgendaItem, b: FullAgendaItem) => a.next.dueDate.localeCompare(b.next.dueDate) || a.enrollment.leadName.localeCompare(b.enrollment.leadName);
  agenda.atrasado.sort(byDue);
  agenda.hoje.sort(byDue);
  agenda.proximo.sort(byDue);
  return agenda;
}

// ---------- modelos de mensagem ----------

export const TEMPLATE_VARIABLES = ["nome", "empresa", "interesse", "sdr"] as const;

/** Troca {variavel} pelo valor. Variável desconhecida ou vazia fica como está, para o SDR perceber. */
export function renderTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (vars[key]?.trim() ? vars[key]!.trim() : match));
}

export function templateVars(e: FullEnrollment, settings: Settings): Record<string, string> {
  // Primeiro nome do contato; nos leads fictícios ("Lead Exemplo A") usa o nome inteiro.
  const first = e.leadName.trim().split(/\s+/)[0] ?? "";
  return { nome: first === "Lead" ? e.leadName.trim() : first, empresa: e.company, interesse: e.interest.charAt(0).toLowerCase() + e.interest.slice(1), sdr: settings.sdrName };
}

/** Variáveis usadas no texto que não existem na lista conhecida. */
export function unknownVariables(template: string): string[] {
  const found = [...template.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!);
  return [...new Set(found.filter((v) => !(TEMPLATE_VARIABLES as readonly string[]).includes(v)))];
}

// ---------- edição de cadências ----------

const byDay = (steps: TemplateStep[]) => [...steps].sort((a, b) => a.day - b.day);

export function addStep(c: Cadence, step: TemplateStep): Cadence {
  return { ...c, steps: byDay([...c.steps, step]) };
}

export function updateStep(c: Cadence, index: number, patch: Partial<TemplateStep>): Cadence {
  return { ...c, steps: byDay(c.steps.map((s, i) => (i === index ? { ...s, ...patch } : s))) };
}

export function removeStep(c: Cadence, index: number): Cadence {
  return { ...c, steps: c.steps.filter((_, i) => i !== index) };
}

/**
 * Valida a cadência editada. Diferente do modo simplificado, aqui dois toques podem cair
 * no mesmo dia (ex.: WhatsApp e ligação no dia 1), mas a ordem não pode voltar no tempo.
 */
export function validateFullCadence(c: Cadence): string[] {
  const errors: string[] = [];
  if (!c.name.trim()) errors.push("Dê um nome para a cadência.");
  if (c.steps.length === 0) errors.push("A cadência precisa de pelo menos um toque.");
  if (c.steps[0] && c.steps[0].day !== 1) errors.push("O primeiro toque deve ser no dia 1.");
  for (let i = 1; i < c.steps.length; i++) {
    if (c.steps[i]!.day < c.steps[i - 1]!.day) errors.push(`O toque ${i + 1} não pode vir antes do toque ${i}.`);
  }
  c.steps.forEach((s, i) => {
    if (!Number.isInteger(s.day) || s.day < 1) errors.push(`Toque ${i + 1}: o dia precisa ser um número inteiro a partir de 1.`);
    for (const v of unknownVariables(s.template)) errors.push(`Toque ${i + 1}: variável desconhecida {${v}}.`);
  });
  return errors;
}

// ---------- métricas ----------

export interface Rate {
  touches: number;
  responses: number;
  rate: number; // 0–100, inteiro
}

const rate = (touches: number, responses: number): Rate => ({ touches, responses, rate: touches === 0 ? 0 : Math.round((responses / touches) * 100) });

export function computeMetrics(list: FullEnrollment[], cadences: Cadence[]) {
  const channelMap = new Map<Channel, [number, number]>();
  const stepMap = new Map<string, [number, number]>();
  let touches = 0;
  let responses = 0;
  for (const e of list) {
    for (const tch of e.touches) {
      const resp = RESPONSE_OUTCOMES.includes(tch.outcome) ? 1 : 0;
      touches++;
      responses += resp;
      const c = channelMap.get(tch.channel) ?? [0, 0];
      channelMap.set(tch.channel, [c[0] + 1, c[1] + resp]);
      const key = `${e.cadenceId}#${tch.stepIndex}`;
      const s = stepMap.get(key) ?? [0, 0];
      stepMap.set(key, [s[0] + 1, s[1] + resp]);
    }
  }
  const byChannel = [...channelMap.entries()].map(([channel, [n, r]]) => ({ channel, label: CHANNEL_LABEL[channel], ...rate(n, r) })).sort((a, b) => b.touches - a.touches);
  const byStep = cadences.flatMap((c) =>
    c.steps.map((s, i) => {
      const [n, r] = stepMap.get(`${c.id}#${i}`) ?? [0, 0];
      return { cadenceId: c.id, cadence: c.name, stepIndex: i, title: `D${s.day} · ${s.title}`, channel: s.channel, ...rate(n, r) };
    }).filter((x) => x.touches > 0),
  );
  const started = list.filter((e) => e.touches.length > 0).length;
  const scheduled = list.filter((e) => e.status === "agendou").length;
  return {
    totals: {
      leads: list.length,
      active: list.filter((e) => e.status === "ativa").length,
      concluded: list.filter((e) => e.status === "concluida").length,
      replied: list.filter((e) => e.status === "respondeu").length,
      scheduled,
      wrongContacts: list.filter((e) => e.wrongContact).length,
      ...rate(touches, responses),
      meetingRate: started === 0 ? 0 : Math.round((scheduled / started) * 100),
    },
    byChannel,
    byStep,
  };
}

// ---------- exportação ----------

export function touchesToCsv(list: FullEnrollment[], cadences: Cadence[]): string {
  const rows = list.flatMap((e) => {
    const c = findCadence(cadences, e.cadenceId);
    return e.touches.map((tch) => [e.leadName, e.company, c?.name ?? e.cadenceId, tch.stepIndex + 1, c?.steps[tch.stepIndex]?.title ?? "", CHANNEL_LABEL[tch.channel], tch.doneOn, OUTCOME_LABEL[tch.outcome]]);
  });
  return toCsv(["Lead", "Empresa", "Cadência", "Toque", "Título", "Canal", "Feito em", "Resultado"], rows, { bom: true });
}

export const FULL_STATUS_LABEL: Record<FullStatus, string> = {
  ativa: "Em cadência",
  concluida: "Cadência concluída",
  respondeu: "Respondeu",
  agendou: "Agendou",
};
