import { describe, expect, it } from "vitest";
import { parseEnrollments, serializeEnrollments } from "../src/lib/storage.ts";
import type { Enrollment } from "../src/lib/cadence.ts";

const ok: Enrollment = { id: "1", leadName: "Lead Exemplo", company: "Empresa Exemplo", interest: "Consultoria", startDate: "2026-12-01", touches: [{ stepIndex: 0, doneOn: "2026-12-01" }], status: "ativa" };

describe("storage", () => {
  it("null quando não há nada salvo", () => {
    expect(parseEnrollments(null)).toBeNull();
  });

  it("JSON inválido vira lista vazia", () => {
    expect(parseEnrollments("{")).toEqual([]);
    expect(parseEnrollments("42")).toEqual([]);
  });

  it("descarta registros inválidos", () => {
    const raw = JSON.stringify([ok, { ...ok, id: "2", startDate: "04/12/2026" }, { ...ok, id: "3", status: "x" }]);
    expect(parseEnrollments(raw)?.map((e) => e.id)).toEqual(["1"]);
  });

  it("ida e volta preserva os dados", () => {
    expect(parseEnrollments(serializeEnrollments([ok]))).toEqual([ok]);
  });
});
