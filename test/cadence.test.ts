import { describe, expect, it } from "vitest";
import {
  DEFAULT_CADENCE,
  buildAgenda,
  dueDateFor,
  markDone,
  markReplied,
  nextTouch,
  progress,
  undoLast,
  validateCadence,
  type CadenceStep,
  type Enrollment,
} from "../src/lib/cadence.ts";

// Cadência curta do enunciado: dia 1 WhatsApp, dia 2 ligação, dia 4 e-mail, dia 7 follow-up.
const CAD: CadenceStep[] = [
  { day: 1, channel: "whatsapp", title: "Apresentação", hint: "" },
  { day: 2, channel: "ligacao", title: "Ligação", hint: "" },
  { day: 4, channel: "email", title: "E-mail", hint: "" },
  { day: 7, channel: "whatsapp", title: "Follow-up", hint: "" },
];

function lead(over: Partial<Enrollment> = {}): Enrollment {
  return { id: "1", leadName: "Lead Exemplo", company: "", interest: "", startDate: "2026-12-01", touches: [], status: "ativa", ...over };
}

describe("validateCadence", () => {
  it("aceita a cadência padrão e a do enunciado", () => {
    expect(validateCadence(DEFAULT_CADENCE)).toEqual([]);
    expect(validateCadence(CAD)).toEqual([]);
  });

  it("recusa cadência vazia, que não começa no dia 1 ou fora de ordem", () => {
    expect(validateCadence([])).toHaveLength(1);
    expect(validateCadence([{ ...CAD[0]!, day: 2 }])[0]).toContain("dia 1");
    expect(validateCadence([CAD[0]!, CAD[2]!, CAD[1]!])[0]).toContain("depois");
  });
});

describe("agenda dos toques", () => {
  it("o primeiro toque vence no dia de entrada na cadência", () => {
    const n = nextTouch(lead(), CAD, "2026-12-01");
    expect(n?.stepIndex).toBe(0);
    expect(n?.dueDate).toBe("2026-12-01");
    expect(n?.state).toBe("hoje");
  });

  it("sem atrasos, segue exatamente o plano: dias 1, 2, 4 e 7", () => {
    let e = lead();
    const feitos: string[] = [];
    for (const day of ["2026-12-01", "2026-12-02", "2026-12-04", "2026-12-07"]) {
      expect(nextTouch(e, CAD, day)?.dueDate).toBe(day);
      feitos.push(day);
      e = markDone(e, CAD, day);
    }
    expect(e.status).toBe("concluida");
    expect(e.touches.map((t) => t.doneOn)).toEqual(feitos);
  });

  it("toque atrasado empurra os próximos e mantém o espaçamento", () => {
    // Dia 1 feito em 01/12; ligação (dia 2) só feita em 03/12, um dia atrasada.
    let e = markDone(lead(), CAD, "2026-12-01");
    e = markDone(e, CAD, "2026-12-03");
    // E-mail era dia 4 (2 dias depois da ligação) => 05/12, não 04/12.
    expect(dueDateFor(e, CAD, 2)).toBe("2026-12-05");
  });

  it("marca como atrasado e conta os dias de atraso", () => {
    const n = nextTouch(lead(), CAD, "2026-12-04");
    expect(n?.state).toBe("atrasado");
    expect(n?.daysLate).toBe(3);
  });

  it("toque futuro aparece como próximo, sem atraso", () => {
    const e = markDone(lead(), CAD, "2026-12-01");
    const n = nextTouch(e, CAD, "2026-12-01");
    expect(n?.state).toBe("proximo");
    expect(n?.dueDate).toBe("2026-12-02");
    expect(n?.daysLate).toBe(0);
  });

  it("projeta datas futuras mesmo com toques anteriores pendentes", () => {
    expect(dueDateFor(lead(), CAD, 3)).toBe("2026-12-07");
  });
});

describe("marcar toques", () => {
  it("marcar feito avança para o próximo toque", () => {
    const e = markDone(lead(), CAD, "2026-12-01");
    expect(e.touches).toEqual([{ stepIndex: 0, doneOn: "2026-12-01" }]);
    expect(nextTouch(e, CAD, "2026-12-02")?.step.channel).toBe("ligacao");
  });

  it("não altera o objeto original (função pura)", () => {
    const original = lead();
    markDone(original, CAD, "2026-12-01");
    expect(original.touches).toHaveLength(0);
  });

  it("depois do último toque a cadência termina e não há próximo toque", () => {
    let e = lead();
    for (let i = 0; i < CAD.length; i++) e = markDone(e, CAD, "2026-12-10");
    expect(e.status).toBe("concluida");
    expect(nextTouch(e, CAD, "2026-12-10")).toBeNull();
    expect(markDone(e, CAD, "2026-12-11")).toBe(e);
  });

  it("lead que respondeu sai da cadência", () => {
    const e = markReplied(markDone(lead(), CAD, "2026-12-01"));
    expect(e.status).toBe("respondeu");
    expect(nextTouch(e, CAD, "2026-12-02")).toBeNull();
    expect(markDone(e, CAD, "2026-12-02")).toBe(e);
  });

  it("desfazer remove o último toque e reabre a cadência concluída", () => {
    let e = lead();
    for (let i = 0; i < CAD.length; i++) e = markDone(e, CAD, "2026-12-10");
    const u = undoLast(e);
    expect(u.status).toBe("ativa");
    expect(u.touches).toHaveLength(CAD.length - 1);
    expect(undoLast(lead())).toEqual(lead());
  });

  it("calcula o progresso", () => {
    const e = markDone(markDone(lead(), CAD, "2026-12-01"), CAD, "2026-12-02");
    expect(progress(e, CAD)).toEqual({ done: 2, total: 4, percent: 50 });
  });
});

describe("buildAgenda", () => {
  it("separa atrasados, hoje, próximos e encerrados, em ordem de vencimento", () => {
    const today = "2026-12-04";
    const list: Enrollment[] = [
      lead({ id: "hoje", leadName: "Lead Hoje", startDate: today }),
      lead({ id: "muito", leadName: "Lead Muito Atrasado", startDate: "2026-11-25" }),
      lead({ id: "pouco", leadName: "Lead Pouco Atrasado", startDate: "2026-12-03" }),
      lead({ id: "prox", leadName: "Lead Próximo", startDate: "2026-12-04", touches: [{ stepIndex: 0, doneOn: "2026-12-04" }] }),
      lead({ id: "resp", leadName: "Lead Respondeu", status: "respondeu" }),
    ];
    const a = buildAgenda(list, CAD, today);
    expect(a.atrasado.map((i) => i.enrollment.id)).toEqual(["muito", "pouco"]);
    expect(a.hoje.map((i) => i.enrollment.id)).toEqual(["hoje"]);
    expect(a.proximo.map((i) => i.enrollment.id)).toEqual(["prox"]);
    expect(a.encerradas.map((e) => e.id)).toEqual(["resp"]);
  });
});
