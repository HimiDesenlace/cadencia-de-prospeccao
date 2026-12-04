# Cadência de Prospecção — rotina de SDR

Organiza a **sequência de toques** de prospecção: cada lead novo entra numa cadência planejada (dia 1 WhatsApp, dia 2 ligação, dia 4 e-mail, dia 7 follow-up…). A tela mostra **o que fazer hoje**, **o que está atrasado** e, quando marco um toque como feito, agenda o próximo.

![Tela da cadência com os toques planejados no topo, os contadores, a lista do que fazer hoje e a tabela com o progresso de cada lead](docs/screenshot.png)

> Todos os leads da demonstração ("Lead Exemplo A…H") são fictícios. As datas deles são calculadas a partir do dia em que a página abre, para sempre haver toques de hoje e atrasados.

## O problema

Como SDR numa consultoria de importação, eu não falo com um lead uma vez só: são vários contatos, em canais diferentes, com intervalos combinados. O difícil não é lembrar de **um** follow-up, é saber em que ponto da sequência cada lead está e qual canal usar agora. Quando um toque atrasa, a tentação é mandar dois seguidos para "compensar", e isso cansa o lead.

### Como é diferente dos outros projetos

- A [central-de-leads](../central-de-leads) é um **quadro de pipeline**: status do lead e a data do próximo follow-up.
- A [followup-api](../followup-api) é um **CRUD de tarefas** soltas.
- Aqui o foco é a **cadência**: uma sequência fixa de toques por canal, com a ordem e o espaçamento como regra.

## Funcionalidades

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

## Stack

- React 19 + TypeScript, Vite
- Regras em TypeScript puro (`src/lib`), sem dependência do React
- Vitest para testes unitários
- GitHub Actions rodando testes, checagem de tipos e build

## Como rodar

Requisito: Node.js 22.12 ou superior.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # testes unitários
npm run typecheck  # checagem de tipos
npm run build      # checagem de tipos + build de produção em dist/
```

## Estrutura

```
src/lib/cadence.ts   cadência, cálculo de vencimento, marcar feito/respondeu/desfazer, agenda do dia
src/lib/dates.ts     datas "YYYY-MM-DD": somar dias, diferença em dias, formatação
src/lib/storage.ts   leitura segura do localStorage
src/demo.ts          leads fictícios com datas relativas a hoje
test/                testes unitários
```

## Decisões técnicas

- **Guardar o que aconteceu, calcular o resto**: cada lead guarda só a data de entrada e os toques feitos. O vencimento do próximo toque é sempre calculado, então não existe "data do próximo toque" desatualizada.
- **Datas como texto `YYYY-MM-DD`**: comparar strings já ordena, e somar dias usando meio-dia local evita erro na virada do horário de verão.
- **Funções puras e imutáveis**: `markDone`, `markReplied` e `undoLast` devolvem um lead novo. Isso deixa os testes diretos e o estado do React previsível.
- **Validação da cadência**: o primeiro toque precisa ser no dia 1 e os dias precisam crescer; a regra está testada para quando a cadência virar configurável.

## Testes

22 testes unitários cobrem: a cadência do enunciado sem atrasos (dias 1, 2, 4 e 7), atraso empurrando os próximos toques, contagem de dias de atraso, fim da cadência, lead que respondeu, desfazer, progresso, separação da agenda em atrasados/hoje/próximos, datas atravessando mês e ano, e leitura do localStorage.

## O que aprendi

- A diferença entre guardar estado derivado e calcular na hora; calcular eliminou uma classe inteira de bugs.
- Decidir a regra de atraso foi uma decisão de negócio, não de código; escrever o teste primeiro ajudou a escolher.
- Lidar com datas sem fuso usando strings simples.

## Próximos passos

- [ ] Editar a cadência na tela (canais, dias e textos)
- [ ] Várias cadências: uma para consultoria e outra para a Imersão Canton Fair
- [ ] Modelos de mensagem com o nome do lead
- [ ] Persistir numa API, como a [followup-api](../followup-api)

---

## English summary

**Cadência de Prospecção** is a sales-cadence tracker for an SDR at an import consultancy. Each new lead enters a planned sequence of touches by channel (day 1 WhatsApp, day 2 call, day 4 email, day 7 follow-up, …). The app shows what is due today and what is overdue; marking a touch as done schedules the next one, keeping the planned spacing even when a touch was late. "Lead replied" removes the lead from the cadence. Built with React + TypeScript (Vite); the cadence rules are pure TypeScript covered by 22 Vitest tests. Demo data is fictional and stored in localStorage.

## Licença

[MIT](LICENSE)
