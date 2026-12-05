import type { Shortcut } from "./ui/shortcuts.ts";
import type { TourStep } from "./ui/tour.ts";

export const TOUR_STEPS: TourStep[] = [
  { target: ".mode-toggle", title: "Dois modos", body: "Simplificado: uma cadência pronta de 5 toques. Completo: várias cadências editáveis, modelos com variáveis e métricas." },
  { target: ".grid > .card, .grid > section", title: "Agenda do dia", body: "Atrasados primeiro, depois os toques de hoje. Registre o resultado e o próximo toque é calculado sozinho." },
  { target: ".hero", title: "Datas didáticas", body: "Os dados são fictícios e ficam só neste navegador. Use Backup para levar o estado para outro computador." },
  { target: ".ui-theme-toggle", title: "Tema e atalhos", body: "Alterne claro/escuro com T e veja todos os atalhos com ?." },
];

export const VIEW_SHORTCUTS: Omit<Shortcut, "run">[] = [
  { key: "n", label: "Novo lead na cadência" },
  { key: "1", label: "Aba Agenda (modo completo)" },
  { key: "2", label: "Aba Cadências (modo completo)" },
  { key: "3", label: "Aba Métricas (modo completo)" },
];
