import type { Page } from "@playwright/test";
import { expect, handoffHash, noHorizontalScroll, test } from "./fixtures.ts";

/** Linha do lead na tabela "Todos os leads" (há outra tabela de próximos toques na página). */
const allLeadsRow = (page: Page, name: string) =>
  page.locator(".card", { has: page.getByRole("heading", { name: /^Todos os leads/ }) }).locator("tbody tr", { hasText: name });

test.describe("modo simplificado", () => {
  test.use({ mode: "simplificado" });

  test("coloca um lead na cadência começando hoje e registra o primeiro toque @celular", async ({ page }) => {
    await page.goto("./");
    await page.getByLabel("Lead", { exact: true }).fill("Lead Exemplo E2E");
    await page.getByLabel("Empresa (opcional)").fill("Empresa Demo");
    await page.getByRole("button", { name: "Adicionar" }).click();

    const todo = page.locator(".todo li", { hasText: "Lead Exemplo E2E" });
    await expect(todo).toContainText("Toque 1 de");
    await todo.getByRole("button", { name: "Marcar como feito" }).click();
    await expect(page.locator(".todo li", { hasText: "Lead Exemplo E2E" })).toHaveCount(0);
    await expect(allLeadsRow(page, "Lead Exemplo E2E")).toBeVisible();
    await noHorizontalScroll(page);
  });
});

test("recebe o lead do qualificador, sugere a cadência e só inscreve depois de confirmar", async ({ page }) => {
  const lead = { nome: "Lead Exemplo Quente", empresa: "Loja Demo", interesse: "Imersão Canton Fair", temperatura: "quente", pontuacao: 86 };
  await page.goto(`./${handoffHash("qualificador-de-leads", "cadencia-de-prospeccao", "lead", lead)}`);
  const banner = page.getByRole("region", { name: "Dados recebidos de outro app" });
  await expect(banner).toContainText("Dados recebidos do Qualificador de Leads");
  await expect(banner).toContainText("lead quente (86/100)");
  await expect(allLeadsRow(page, "Lead Exemplo Quente")).toHaveCount(0);

  await banner.getByRole("button", { name: "Preencher a inscrição" }).click();
  await expect(banner).toBeHidden();
  await expect(page).not.toHaveURL(/importar=/);
  await expect(page.locator("#fl-name")).toHaveValue("Lead Exemplo Quente");
  await expect(page.locator("#fl-cad")).toHaveValue("inbound");
  await expect(page.locator("#fl-int")).toHaveValue("Imersão Canton Fair");

  await page.getByRole("button", { name: "Adicionar" }).click();
  await expect(allLeadsRow(page, "Lead Exemplo Quente")).toContainText("Inbound");
});

test("link de outra versão mostra o motivo e não importa nada", async ({ page }) => {
  await page.goto(`./${handoffHash("qualificador-de-leads", "cadencia-de-prospeccao", "lead", { nome: "X", temperatura: "frio" }, 2)}`);
  await expect(page.getByRole("alert")).toContainText("Versão do link não suportada");
  await page.getByRole("button", { name: "Fechar" }).click();
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("modo completo: registra o resultado de um toque da agenda", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByRole("tab", { name: "Agenda do dia" })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("button", { name: "Respondeu" }).first().click();
  await expect(page.locator(".ui-toast")).toContainText("respondeu registrado");
  await page.getByRole("tab", { name: "Métricas" }).click();
  await expect(page.getByRole("tab", { name: "Métricas" })).toHaveAttribute("aria-selected", "true");
});
