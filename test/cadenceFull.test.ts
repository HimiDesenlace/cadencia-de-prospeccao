import { describe, expect, it } from "vitest";
import {
  DEFAULT_CADENCES, DEFAULT_SETTINGS, addStep, buildFullAgenda, computeMetrics, dueDateFull, isWeekend, nextBusinessDay,
  nextTouchFull, registerTouch, removeStep, renderTemplate, templateVars, touchesToCsv, undoLastFull, unknownVariables,
  updateStep, validateFullCadence, type Cadence, type FullEnrollment, type Settings,
} from "../src/lib/cadenceFull.ts";
import { parseFullState } from "../src/lib/fullStorage.ts";

// 2026-12-04 é sexta-feira.
const CAD: Cadence = {
  id: "teste", name: "Teste", description: "",
  steps: [
    { day: 1, channel: "whatsapp", title: "Oi", hint: "", template: "Oi, {nome}!" },
    { day: 2, channel: "ligacao", title: "Ligação", hint: "", template: "" },
    { day: 4, channel: "email", title: "E-mail", hint: "", template: "Assunto: {empresa}" },
  ],
};
const NO_SKIP: Settings = { ...DEFAULT_SETTINGS, skipWeekends: false };
const SKIP: Settings = { ...DEFAULT_SETTINGS, skipWeekends: true };

function lead(over: Partial<FullEnrollment> = {}): FullEnrollment {
  return { id: "1", leadName: "Ana Exemplo", company: "Empresa Exemplo", interest: "Consultoria de importação", cadenceId: "teste", startDate: "2026-12-04", touches: [], status: "ativa", wrongContact: false, ...over };
}

describe("cadências padrão", () => {
  it("tem inbound, outbound, pós no-show e reativação, todas válidas", () => {
    expect(DEFAULT_CADENCES.map((c) => c.id)).toEqual(["inbound", "outbound", "pos_no_show", "reativacao"]);
    for (const c of DEFAULT_CADENCES) expect(validateFullCadence(c), c.id).toEqual([]);
  });
});

describe("fim de semana", () => {
  it("identifica sábado e domingo e empurra para segunda", () => {
    expect(isWeekend("2026-12-05")).toBe(true);
    expect(isWeekend("2026-12-06")).toBe(true);
    expect(isWeekend("2026-12-07")).toBe(false);
    expect(nextBusinessDay("2026-12-05")).toBe("2026-12-07");
    expect(nextBusinessDay("2026-12-06")).toBe("2026-12-07");
    expect(nextBusinessDay("2026-12-04")).toBe("2026-12-04");
  });

  it("com a opção ligada, o toque que cairia no sábado vai para segunda", () => {
    const e = registerTouch(lead(), CAD, "2026-12-04", "sem_resposta");
    expect(dueDateFull(e, CAD.steps, 1, NO_SKIP)).toBe("2026-12-05");
    expect(dueDateFull(e, CAD.steps, 1, SKIP)).toBe("2026-12-07");
  });

  it("a projeção de toques futuros também respeita o fim de semana", () => {
    // Sem pular: 04 → 05 → 07. Pulando: 04 → 07 (seg) → 09 (qua).
    expect(dueDateFull(lead(), CAD.steps, 2, NO_SKIP)).toBe("2026-12-07");
    expect(dueDateFull(lead(), CAD.steps, 2, SKIP)).toBe("2026-12-09");
  });
});

describe("resultado do toque", () => {
  it("sem resposta avança para o próximo toque", () => {
    const e = registerTouch(lead(), CAD, "2026-12-04", "sem_resposta");
    expect(e.touches[0]).toEqual({ stepIndex: 0, doneOn: "2026-12-04", outcome: "sem_resposta", channel: "whatsapp" });
    expect(nextTouchFull(e, CAD, "2026-12-07", SKIP)?.step.title).toBe("Ligação");
  });

  it("número errado avança e marca o contato a corrigir", () => {
    const e = registerTouch(lead(), CAD, "2026-12-04", "numero_errado");
    expect(e.status).toBe("ativa");
    expect(e.wrongContact).toBe(true);
  });

  it("respondeu e agendou tiram o lead da cadência", () => {
    expect(registerTouch(lead(), CAD, "2026-12-04", "respondeu").status).toBe("respondeu");
    const a = registerTouch(lead(), CAD, "2026-12-04", "agendou");
    expect(a.status).toBe("agendou");
    expect(nextTouchFull(a, CAD, "2026-12-05", SKIP)).toBeNull();
    expect(registerTouch(a, CAD, "2026-12-05", "sem_resposta")).toBe(a);
  });

  it("último toque sem resposta conclui a cadência", () => {
    let e = lead();
    for (let i = 0; i < 3; i++) e = registerTouch(e, CAD, "2026-12-10", "sem_resposta");
    expect(e.status).toBe("concluida");
  });

  it("desfazer reabre e recalcula a marca de contato errado", () => {
    const e = registerTouch(registerTouch(lead(), CAD, "2026-12-04", "sem_resposta"), CAD, "2026-12-07", "numero_errado");
    const u = undoLastFull(e);
    expect(u.touches).toHaveLength(1);
    expect(u.wrongContact).toBe(false);
    expect(undoLastFull(lead())).toEqual(lead());
  });
});

describe("agenda com várias cadências", () => {
  it("usa a cadência de cada lead e separa atrasados, hoje e próximos", () => {
    const list = [
      lead({ id: "hoje" }),
      lead({ id: "atrasado", startDate: "2026-12-01" }),
      lead({ id: "proximo", startDate: "2026-12-08" }),
      lead({ id: "sem-cadencia", cadenceId: "apagada" }),
    ];
    const a = buildFullAgenda(list, [CAD], "2026-12-04", SKIP);
    expect(a.hoje.map((i) => i.enrollment.id)).toEqual(["hoje"]);
    expect(a.atrasado.map((i) => i.enrollment.id)).toEqual(["atrasado"]);
    expect(a.atrasado[0]?.next.daysLate).toBe(3);
    expect(a.proximo.map((i) => i.enrollment.id)).toEqual(["proximo"]);
    expect(a.encerradas.map((e) => e.id)).toEqual(["sem-cadencia"]);
  });
});

describe("modelos de mensagem", () => {
  it("troca as variáveis conhecidas", () => {
    expect(renderTemplate("Oi, {nome}, da {empresa}! Sou {sdr}.", { nome: "Ana", empresa: "Empresa Exemplo", sdr: "Higor" })).toBe("Oi, Ana, da Empresa Exemplo! Sou Higor.");
  });

  it("variável vazia ou desconhecida fica visível para o SDR completar", () => {
    expect(renderTemplate("{nome} da {empresa} {xyz}", { nome: "Ana", empresa: " " })).toBe("Ana da {empresa} {xyz}");
    expect(unknownVariables("{nome} {xyz} {xyz} {abc}")).toEqual(["xyz", "abc"]);
  });

  it("usa o primeiro nome do contato (ou o nome inteiro nos leads fictícios)", () => {
    expect(templateVars(lead(), DEFAULT_SETTINGS).nome).toBe("Ana");
    expect(templateVars(lead({ leadName: "Lead Exemplo B" }), DEFAULT_SETTINGS).nome).toBe("Lead Exemplo B");
  });
});

describe("edição de cadência", () => {
  it("adicionar e editar mantém os toques ordenados por dia", () => {
    const c = addStep(CAD, { day: 3, channel: "linkedin", title: "LinkedIn", hint: "", template: "" });
    expect(c.steps.map((s) => s.day)).toEqual([1, 2, 3, 4]);
    expect(updateStep(c, 0, { day: 5 }).steps.map((s) => s.title)).toEqual(["Ligação", "LinkedIn", "E-mail", "Oi"]);
    expect(CAD.steps).toHaveLength(3);
  });

  it("remover tira o toque", () => {
    expect(removeStep(CAD, 1).steps.map((s) => s.title)).toEqual(["Oi", "E-mail"]);
  });

  it("valida nome, dia 1, ordem, dia inteiro e variáveis", () => {
    expect(validateFullCadence({ ...CAD, name: " " })[0]).toContain("nome");
    expect(validateFullCadence({ ...CAD, steps: [{ ...CAD.steps[0]!, day: 2 }] })[0]).toContain("dia 1");
    expect(validateFullCadence({ ...CAD, steps: [CAD.steps[0]!, CAD.steps[2]!, CAD.steps[1]!] }).join()).toContain("antes");
    expect(validateFullCadence({ ...CAD, steps: [CAD.steps[0]!, { ...CAD.steps[1]!, day: 1.5 }] }).join()).toContain("inteiro");
    expect(validateFullCadence({ ...CAD, steps: [{ ...CAD.steps[0]!, template: "{cidade}" }] }).join()).toContain("{cidade}");
    expect(validateFullCadence({ ...CAD, steps: [CAD.steps[0]!, { ...CAD.steps[1]!, day: 1 }] })).toEqual([]);
  });
});

describe("métricas", () => {
  const a = registerTouch(registerTouch(lead({ id: "a" }), CAD, "2026-12-01", "sem_resposta"), CAD, "2026-12-02", "respondeu");
  const b = registerTouch(lead({ id: "b" }), CAD, "2026-12-01", "agendou");
  const c = registerTouch(lead({ id: "c" }), CAD, "2026-12-01", "numero_errado");
  const d = lead({ id: "d" });
  const m = computeMetrics([a, b, c, d], [CAD]);

  it("calcula totais, taxa de resposta e taxa de reunião", () => {
    expect(m.totals).toMatchObject({ leads: 4, active: 2, replied: 1, scheduled: 1, wrongContacts: 1, touches: 4, responses: 2, rate: 50 });
    // 3 leads com pelo menos um toque, 1 agendou → 33%
    expect(m.totals.meetingRate).toBe(33);
  });

  it("taxa de resposta por canal", () => {
    expect(m.byChannel).toEqual([
      { channel: "whatsapp", label: "WhatsApp", touches: 3, responses: 1, rate: 33 },
      { channel: "ligacao", label: "Ligação", touches: 1, responses: 1, rate: 100 },
    ]);
  });

  it("taxa de resposta por toque da cadência", () => {
    expect(m.byStep.map((s) => [s.title, s.touches, s.rate])).toEqual([["D1 · Oi", 3, 33], ["D2 · Ligação", 1, 100]]);
  });

  it("sem toques, taxas ficam em zero (sem divisão por zero)", () => {
    expect(computeMetrics([d], [CAD]).totals).toMatchObject({ rate: 0, meetingRate: 0 });
  });

  it("exporta um CSV com uma linha por toque", () => {
    const lines = touchesToCsv([a, b], [CAD]).replace("\uFEFF", "").split("\r\n");
    expect(lines).toHaveLength(4);
    expect(lines[0]).toBe("Lead;Empresa;Cadência;Toque;Título;Canal;Feito em;Resultado");
    expect(lines[2]).toContain("Respondeu");
  });
});

describe("armazenamento do modo completo", () => {
  const fallback = { cadences: [CAD], enrollments: [], settings: DEFAULT_SETTINGS };
  it("null quando não há nada salvo; JSON inválido mantém as cadências padrão", () => {
    expect(parseFullState(null, fallback)).toBeNull();
    expect(parseFullState("{", fallback)?.cadences).toEqual([CAD]);
  });
  it("descarta leads inválidos e completa configurações faltando", () => {
    const raw = JSON.stringify({ cadences: [CAD], enrollments: [lead(), { ...lead(), id: "x", status: "?" }], settings: { sdrName: "Outro" } });
    const s = parseFullState(raw, fallback)!;
    expect(s.enrollments.map((e) => e.id)).toEqual(["1"]);
    expect(s.settings).toEqual({ skipWeekends: true, sdrName: "Outro" });
  });
});
