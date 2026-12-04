import { describe, expect, it } from "vitest";
import { escapeCsv, toCsv } from "../src/lib/csv.ts";

describe("CSV", () => {
  it("escapa separador, aspas e quebra de linha", () => {
    expect(escapeCsv("simples")).toBe("simples");
    expect(escapeCsv("a;b")).toBe('"a;b"');
    expect(escapeCsv('diz "oi"')).toBe('"diz ""oi"""');
    expect(escapeCsv("linha1\nlinha2")).toBe('"linha1\nlinha2"');
  });

  it("converte vazios, números e booleanos", () => {
    expect(escapeCsv(null)).toBe("");
    expect(escapeCsv(undefined)).toBe("");
    expect(escapeCsv(42)).toBe("42");
    expect(escapeCsv(true)).toBe("sim");
    expect(escapeCsv(false)).toBe("não");
  });

  it("monta cabeçalho e linhas com ; e CRLF, com BOM opcional", () => {
    expect(toCsv(["a", "b"], [[1, "x;y"]])).toBe('a;b\r\n1;"x;y"');
    expect(toCsv(["a"], [], { bom: true }).charCodeAt(0)).toBe(0xfeff);
  });
});
