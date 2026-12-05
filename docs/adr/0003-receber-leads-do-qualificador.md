# 0003 — Receber leads do qualificador

Registrada em 05/12/2026 · Situação: aceita

## Contexto

O lead qualificado no app vizinho chega pelo link (`#importar=`) e precisa entrar na cadência certa.

## Decisão

- `suggestCadence`: quente → inbound, morno → outbound, frio → reativação.
- O formulário de cadastro é preenchido, mas o lead só é criado quando o SDR confirma e salva.
- Envelope de versão desconhecida ou com dados inválidos mostra erro e não preenche nada.

## Alternativas consideradas

- Criar o lead direto ao abrir o link: um link repetido criaria duplicatas.

## Consequências

- Sugestão explicada no banner; o SDR pode trocar a cadência antes de salvar.
