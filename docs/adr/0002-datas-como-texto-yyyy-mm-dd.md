# 0002 — Datas como texto YYYY-MM-DD

Registrada em 05/12/2026 · Situação: aceita

## Contexto

A agenda compara "hoje", "atrasado" e "próximos dias". Objetos `Date` com fuso causam erro na virada do horário de verão e entre UTC e Brasília.

## Decisão

- Datas sem horário são strings `YYYY-MM-DD`: comparar strings já ordena.
- Somar dias usa meio-dia local para não cair no dia errado.

## Alternativas consideradas

- Timestamps em UTC: obrigariam conversão em toda comparação.

## Consequências

- Testes com datas fixas, sem depender do relógio da máquina.
