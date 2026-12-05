# Cadência de Prospecção — rotina de SDR

<!-- badges:inicio -->
[![CI](https://github.com/HimiDesenlace/cadencia-de-prospeccao/actions/workflows/ci.yml/badge.svg)](https://github.com/HimiDesenlace/cadencia-de-prospeccao/actions/workflows/ci.yml)
![Cobertura de linhas da lógica: 95%](https://img.shields.io/badge/cobertura-95%25-brightgreen)
[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue)](LICENSE)
[![Testar online](https://img.shields.io/badge/testar-online-2f5bea)](https://himidesenlace.github.io/cadencia-de-prospeccao/)
<!-- badges:fim -->

Organiza a **sequência de toques** de prospecção: cada lead novo entra numa cadência planejada (dia 1 WhatsApp, dia 2 ligação, dia 4 e-mail, dia 7 follow-up…). A tela mostra **o que fazer hoje**, **o que está atrasado** e, quando marco um toque como feito, agenda o próximo. Tem **dois modos**, escolhidos no alternador do topo (a escolha fica salva no navegador):

- **Simplificado**: uma cadência fixa de 6 toques e os botões "feito" e "respondeu".
- **Completo** (padrão): quatro cadências editáveis, modelos de mensagem com variáveis, resultado de cada toque, métricas por canal e por toque, pular fim de semana e exportação CSV.

![Modo completo: abas, contadores com taxa de resposta, agenda do dia com a mensagem pronta e os botões de resultado, próximos toques e o formulário para colocar um lead numa cadência](docs/screenshot.png)

<details>
<summary>Modo simplificado</summary>

![Modo simplificado: cadência padrão no topo, contadores, lista do que fazer hoje e tabela com o progresso de cada lead](docs/screenshot-simplificado.png)

</details>

<details>
<summary>Tema escuro</summary>

![Modo completo no tema escuro](docs/screenshot-escuro.png)

</details>

> Todos os leads da demonstração ("Lead Exemplo A…H") são fictícios. As datas deles são calculadas a partir do dia em que a página abre, para sempre haver toques de hoje e atrasados.

## O problema

Como SDR numa consultoria de importação, eu não falo com um lead uma vez só: são vários contatos, em canais diferentes, com intervalos combinados. O difícil não é lembrar de **um** follow-up, é saber em que ponto da sequência cada lead está e qual canal usar agora. Quando um toque atrasa, a tentação é mandar dois seguidos para "compensar", e isso cansa o lead.

### Como é diferente dos outros projetos

- A [central-de-leads](../central-de-leads) é um **quadro de pipeline**: status do lead e a data do próximo follow-up.
- A [followup-api](../followup-api) é um **CRUD de tarefas** soltas.
- Aqui o foco é a **cadência**: uma sequência fixa de toques por canal, com a ordem e o espaçamento como regra.

## Modo completo

- **Quatro cadências** prontas e editáveis: **inbound** (6 toques), **outbound** (5), **pós no-show** (4) e **reativação** (4). Dá para mudar dia, canal, título e texto de cada toque, adicionar e remover toques
- **Modelos de mensagem** com `{nome}`, `{empresa}`, `{interesse}` e `{sdr}`, com prévia ao vivo. Variável desconhecida ou vazia **fica visível** na mensagem (ex.: `{empresa}`), para eu não mandar texto quebrado sem perceber
- Agenda do dia com a mensagem já preenchida e botão **Copiar**
- **Resultado de cada toque**: respondeu, sem resposta, número errado ou agendou reunião. "Respondeu" e "agendou" tiram o lead da cadência; "número errado" marca o contato para corrigir e segue para o próximo toque
- **Pular fim de semana**: toque que cairia em sábado ou domingo vai para segunda (dá para desligar)
- **Métricas**: leads ativos, concluídos, que responderam e que agendaram; **taxa de resposta por canal e por toque** (resposta = respondeu ou agendou ÷ toques feitos)
- **Exportar CSV** com todos os toques (lead, cadência, toque, canal, data, resultado)
- Dados salvos separados do modo simplificado (`localStorage`), com leads fictícios na primeira visita

## Funcionalidades do modo simplificado

- Cadência padrão de 6 toques em 14 dias, por canal (WhatsApp, ligação, e-mail), com uma dica do que falar em cada toque
- Contadores de atrasados, para hoje, próximos dias e fora da cadência
- Lista "Para fazer hoje", com os atrasados primeiro e quantos dias de atraso
- Botões **Marcar como feito** (avança para o próximo toque) e **Lead respondeu** (tira o lead da cadência)
- Tabela com o progresso de cada lead em bolinhas, botão para desfazer o último toque e para remover
- Formulário para colocar um lead novo na cadência, escolhendo o dia 1
- Tudo salvo no navegador (localStorage)

## A regra da agenda

1. O primeiro toque vence no dia em que o lead entra na cadência (dia 1).
2. Cada toque seguinte vence **o intervalo planejado depois do toque anterior ter sido feito**. Ex.: do dia 2 para o dia 4 são 2 dias. Se a ligação do dia 2 atrasou e foi feita no dia 3, o e-mail vence no dia 5.
3. Assim o espaçamento entre contatos é mantido e o lead nunca recebe dois toques colados.
4. "Lead respondeu" encerra a cadência: a conversa continua fora dela.

## Interface e acessibilidade

- Mesma barra e identidade visual dos outros apps do portfólio: tokens de cor, tipografia, espaçamento e sombras compartilhados, com a cor de destaque de cada app
- Tema claro/escuro no botão da barra (atalho **T**), salvo no navegador e respeitando o tema do sistema na primeira visita
- Atalhos de teclado (lista completa no botão **?**): **M** alterna Simplificado/Completo, **T** troca o tema
- Dicas de primeiro uso (tour curto que aparece só na primeira visita e pode ser revisto na ajuda)
- Avisos (toasts) ao salvar, copiar e exportar, anunciados para leitores de tela; foco visível, rótulos nos campos, link "pular para o conteúdo" e animações desligadas com *prefers-reduced-motion*
- Backup e restauração em JSON de cadências, leads e ajustes do modo completo
- Atalhos **N** novo lead e **1/2/3** para as abas Agenda, Cadências e Métricas
- Aviso ao copiar a mensagem do toque, já pronta para colar


<!-- qualidade:inicio -->
## Demonstração

**[▶ Testar online](https://himidesenlace.github.io/cadencia-de-prospeccao/)** · funciona no celular e pode ser instalado como app.

![Colocando um lead na cadência e marcando o primeiro toque](docs/demo.gif)

## Integração com os outros apps

Recebe leads do [qualificador](https://himidesenlace.github.io/qualificador-de-leads/) pelo link (`#importar=`): o banner mostra a temperatura e a cadência sugerida (quente → inbound, morno → outbound, frio → reativação) e só preenche a inscrição depois de confirmar. Link adulterado ou de versão desconhecida mostra erro e não preenche nada.

## Novidades técnicas

- **Instalável (PWA)**: no celular ou no Chrome, "Instalar app"/"Adicionar à tela inicial". Depois da primeira visita funciona offline (service worker gerado pelo `vite-plugin-pwa`).

## Qualidade

| Verificação | Resultado |
| --- | --- |
| Testes de unidade (Vitest) | 51 passando · cobertura de linhas da lógica: 95% (mínimo exigido no CI: 85%) |
| Testes E2E (Playwright, build de produção) | 4 no desktop + 1 no celular (Pixel 7): inscrição e primeiro toque, recebimento do lead do qualificador com confirmação, link inválido e modo completo |
| Lighthouse (desktop, exigido no CI) | Performance 100 · Acessibilidade 100 · Boas práticas 100 · SEO 100 |
| Lighthouse (celular, medido localmente) | Performance 100 · Acessibilidade 100 · Boas práticas 100 · SEO 100 |

Pontuações medidas em 05/12/2026 no build de produção. O workflow de CI roda checagem de tipos, testes com cobertura, build, E2E e o Lighthouse CI (falha se performance < 90 ou acessibilidade < 95) e guarda os relatórios como artefato. O deploy no GitHub Pages é feito pelo GitHub Actions. As decisões de arquitetura estão em [docs/adr](docs/adr/README.md).
<!-- qualidade:fim -->

## Stack

- React 19 + TypeScript, Vite
- Regras em TypeScript puro (`src/lib`), sem dependência do React
- Vitest para testes unitários
- GitHub Actions rodando testes, checagem de tipos e build

## Como rodar

> **Kit de interface:** este app usa o pacote [`kit-ui-portfolio`](https://github.com/HimiDesenlace/kit-ui-portfolio) por `file:../kit-ui-portfolio`. Clone os dois lado a lado antes do `npm install`:
>
> ```bash
> git clone https://github.com/HimiDesenlace/kit-ui-portfolio.git
> git clone https://github.com/HimiDesenlace/cadencia-de-prospeccao.git
> cd kit-ui-portfolio && npm install && cd ../cadencia-de-prospeccao && npm install
> ```
>
> Alternativa sem clonar o kit: `"kit-ui-portfolio": "github:HimiDesenlace/kit-ui-portfolio#v1.0.0"` no `package.json` (o kit tem um script que faz a troca). A escolha está em [docs/adr](docs/adr).

Requisito: Node.js 22.12 ou superior.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # testes unitários
npm run build && npm run e2e   # testes E2E (Playwright) no build de produção
npm run typecheck  # checagem de tipos
npm run build      # checagem de tipos + build de produção em dist/
```

## Estrutura

```
src/App.tsx              escolhe o modo (simplificado ou completo) e guarda a escolha
src/SimpleView.tsx       tela do modo simplificado
src/FullView.tsx         tela do modo completo (agenda, editor de cadências, métricas)
src/lib/cadence.ts       modo simplificado: cadência, vencimento, feito/respondeu/desfazer, agenda do dia
src/lib/cadenceFull.ts   modo completo: cadências, modelos, resultados, dias úteis, métricas e CSV
src/lib/dates.ts         datas "YYYY-MM-DD": somar dias, diferença em dias, formatação
src/lib/storage.ts       leitura segura do localStorage (simplificado)
src/lib/fullStorage.ts   leitura segura do localStorage (completo)
src/lib/mode.ts, csv.ts  modo de visualização e geração de CSV
src/demo.ts, demoFull.ts leads fictícios com datas relativas a hoje
test/                    testes unitários
```

## Decisões técnicas

- **Guardar o que aconteceu, calcular o resto**: cada lead guarda só a data de entrada e os toques feitos. O vencimento do próximo toque é sempre calculado, então não existe "data do próximo toque" desatualizada.
- **Datas como texto `YYYY-MM-DD`**: comparar strings já ordena, e somar dias usando meio-dia local evita erro na virada do horário de verão.
- **Funções puras e imutáveis**: `markDone`, `markReplied` e `undoLast` devolvem um lead novo. Isso deixa os testes diretos e o estado do React previsível.
- **Validação da cadência**: o primeiro toque precisa ser no dia 1 e os dias precisam crescer; a regra está testada para quando a cadência virar configurável.

## Testes

62 testes unitários. No modo completo (23): dias úteis e pulo de fim de semana, vencimento com atraso, registro de cada resultado, "número errado" marcando o contato, desfazer, agenda, modelos com variáveis (inclusive variável desconhecida visível), edição e validação de cadências, métricas por canal e por toque, CSV e leitura do localStorage. Mais 7 do alternador de modo e do CSV. No modo simplificado (22): a cadência do enunciado sem atrasos (dias 1, 2, 4 e 7), atraso empurrando os próximos toques, contagem de dias de atraso, fim da cadência, lead que respondeu, desfazer, progresso, separação da agenda em atrasados/hoje/próximos, datas atravessando mês e ano, e leitura do localStorage. Mais 10 do kit de interface (tema, atalhos, tour e backup JSON).

## O que aprendi

- A diferença entre guardar estado derivado e calcular na hora; calcular eliminou uma classe inteira de bugs.
- Decidir a regra de atraso foi uma decisão de negócio, não de código; escrever o teste primeiro ajudou a escolher.
- Lidar com datas sem fuso usando strings simples.

## Próximos passos

- [ ] Opcional: salvar os dados numa conta (Supabase com login), para usar em mais de um aparelho. Hoje tudo fica no navegador, de propósito.
- [ ] Cadência própria para a Imersão Canton Fair, com datas contadas a partir da feira
- [ ] Persistir numa API, como a [followup-api](../followup-api)

---

## English summary

**Cadência de Prospecção** is a sales-cadence tracker for an SDR at an import consultancy, with two views. The **full view** (default) has four editable cadences (inbound, outbound, post no-show, reactivation), message templates with {nome}/{empresa} variables, an outcome for each touch (replied, no answer, wrong number, booked), weekend skipping, response-rate metrics by channel and by touch, and CSV export. In the **simple view**, each new lead enters a planned sequence of touches by channel (day 1 WhatsApp, day 2 call, day 4 email, day 7 follow-up, …). The app shows what is due today and what is overdue; marking a touch as done schedules the next one, keeping the planned spacing even when a touch was late. "Lead replied" removes the lead from the cadence. Built with React + TypeScript (Vite); the cadence rules are pure TypeScript covered by 62 Vitest tests. Demo data is fictional and stored in localStorage. Both modes share the portfolio's design tokens and app bar, with a light/dark theme, keyboard shortcuts, a first-use tour, toasts and a validated JSON backup.

## Licença

[MIT](LICENSE)
