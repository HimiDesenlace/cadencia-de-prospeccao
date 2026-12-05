# 0001 — Guardar o que aconteceu e calcular o resto

Registrada em 05/12/2026 · Situação: aceita

## Contexto

Uma cadência tem toques em dias definidos. Guardar a "data do próximo toque" cria um campo que fica desatualizado quando o SDR marca, desfaz ou pula um toque.

## Decisão

- Cada lead guarda só a data de entrada e os toques feitos.
- O vencimento do próximo toque é sempre calculado; `markDone`, `markReplied` e `undoLast` devolvem um lead novo (imutável).

## Alternativas consideradas

- Guardar o próximo vencimento: mais simples de ler, fácil de corromper.

## Consequências

- Desfazer é trivial e o estado do React fica previsível.
- A cadência precisa ser válida (primeiro toque no dia 1, dias crescentes), o que está testado.
