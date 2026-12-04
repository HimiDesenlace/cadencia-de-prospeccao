import { describe, expect, it } from "vitest";
import { DEFAULT_MODE, modeStorageKey, parseMode, toggleMode } from "../src/lib/mode.ts";

describe("modo de exibição", () => {
  it("lê os dois modos válidos", () => {
    expect(parseMode("simplificado")).toBe("simplificado");
    expect(parseMode("completo")).toBe("completo");
  });

  it("valor ausente ou inválido volta para o padrão (completo)", () => {
    expect(DEFAULT_MODE).toBe("completo");
    expect(parseMode(null)).toBe("completo");
    expect(parseMode(undefined)).toBe("completo");
    expect(parseMode("COMPLETO")).toBe("completo");
    expect(parseMode("avancado", "simplificado")).toBe("simplificado");
  });

  it("alterna entre os dois modos", () => {
    expect(toggleMode("completo")).toBe("simplificado");
    expect(toggleMode(toggleMode("completo"))).toBe("completo");
  });

  it("cada app usa a própria chave", () => {
    expect(modeStorageKey("app-a")).toBe("app-a:modo");
    expect(modeStorageKey("app-a")).not.toBe(modeStorageKey("app-b"));
  });
});
