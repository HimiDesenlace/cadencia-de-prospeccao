import { describe, expect, it } from "vitest";
import { enrollmentForm, interestFor, suggestCadence } from "../src/lib/fromQualifier.ts";

const ids = ["inbound", "outbound", "pos_no_show", "reativacao"];

describe("lead vindo do qualificador", () => {
  it("sugere a cadência pela temperatura", () => {
    expect(suggestCadence("quente", ids)).toBe("inbound");
    expect(suggestCadence("morno", ids)).toBe("outbound");
    expect(suggestCadence("frio", ids)).toBe("reativacao");
    expect(suggestCadence("frio", ["outbound"])).toBe("outbound");
    expect(suggestCadence("frio", [])).toBe("");
  });

  it("casa o interesse com as opções da cadência", () => {
    expect(interestFor("imersão canton fair")).toBe("Imersão Canton Fair");
    expect(interestFor("Outra coisa")).toBe("Ainda pesquisando");
  });

  it("preenche o formulário de inscrição com dia 1 = hoje", () => {
    expect(enrollmentForm({ nome: "Lead Exemplo", empresa: "Loja Demo", interesse: "Consultoria de importação", temperatura: "quente", pontuacao: 80 }, ids, "2026-12-05")).toEqual({
      leadName: "Lead Exemplo", company: "Loja Demo", interest: "Consultoria de importação", cadenceId: "inbound", startDate: "2026-12-05",
    });
  });
});
