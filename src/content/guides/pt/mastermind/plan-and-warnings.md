---
title: Plan, Warnings e Ideas
description: 'Como os painéis Plan, Warnings e Ideas se preenchem: passos do update_plan, set_warnings, propose_idea, verificações de CI, pull requests abertos e uma branch atrasada, lidos do git e do gh.'
route: mastermind
order: 14
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/work/register.ts
  - repo: mastermind
    path: hooks/work/steps.ts
  - repo: mastermind
    path: hooks/proposals/register.ts
  - repo: mastermind
    path: hooks/boss/repo.ts
  - repo: mastermind
    path: app/renderer/warnings.js
  - repo: mastermind
    path: app/renderer/panels.js
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: odd/tasks/window-panels.md
  - repo: mastermind
    path: docs/decisions/2026-12.md
---

## O que faz

Três painéis respondem a três perguntas sobre a conversa que você está olhando: o que ela está fazendo, o que devo conferir e o que ela notou que eu talvez queira guardar.

- **Plan** mostra a lista de tarefas da conversa: quantos passos estão feitos, depois cada passo com o seu estado (feito, em andamento, esperando) e quem o executa: "Principal" (a conversa principal), "Sesión: …" (uma sessão iniciada a partir dela) ou "Subagente: …" (um subagente). Enquanto a conversa não tem passos, o Plan lista os pull requests abertos do repositório dela. O da própria branch é marcado "esta rama" ("esta branch") e os rascunhos "borrador" ("rascunho"). Um clique abre um no seu navegador, ou você diz "abre el PR 59" ("abra o PR 59").
- **Warnings** reúne tudo o que precisa dos seus olhos, o mais urgente primeiro.
- **Ideas** mostra o que o Claude propôs fora da sua tarefa, com um botão para aprovar ou descartar cada uma.

Warnings é montado a partir de três fontes, nesta ordem:

1. As sessões. O freio de gastos para cada limite do plano em 80 % ou mais, com a hora em que reinicia. Uma sessão esperando uma permissão ou uma pergunta, uma decisão (`needs-decision`), ou bloqueada. As verificações falhando de um pull request. Uma branch atrasada em relação à branch padrão.
2. **"Para revisar"** ("para revisar"): os avisos que o Claude mantém para esta conversa com a ferramenta `set_warnings`.
3. **"Vulnerabilidades"**: as vulnerabilidades conhecidas do repositório (guia [15](/pt/mods/mastermind/vulnerabilities/)).

Ideas mostra três coisas. Primeiro **"Por aprobar"** ("por aprovar"), as ideias que a conversa propôs, cada uma com ✓ para aprovar e ✗ para descartar. Depois as ideias do registro de projeto da pasta (guia [12](/pt/mods/mastermind/projects/)). Por último **"En Anduril"**, as tarefas abertas do projeto no Anduril, o assistente de e-mail e agenda de desktop da pessoa autora, que guarda uma lista de tarefas chamada "Pendientes". Uma ideia aprovada vai para lá.

Um painel cuja parte mudou brilha por um instante, e uma lista longa rola dentro do seu painel.

## Como funciona por dentro

Nada disso é lido pela janela. O mod de cada sessão o reúne e o envia ao hub com o seu relatório (guia [2](/pt/mods/mastermind/the-hub/)), e a janela desenha o que o hub guarda.

### Plan: seguindo o update_plan

O app desktop do Claude tem a própria ferramenta de lista de tarefas, `mcp__ccd_turn__update_plan`. O mod acompanha as chamadas dela em `hooks/work/steps.ts`. A entrada recebe `items` (uma lista nova), `done` (posições concluídas), `start` (uma posição que começa) e `advance` (conclui o passo em andamento e começa o seguinte). `applyPlan` é puro:

```ts
// update_plan takes up to 12 steps; a step's text is a short phrase.
export const STEPS_MAX = 12
export const STEP_TEXT_MAX = 200
```

Quem executa um passo é decidido pelo que a conversa principal faz enquanto o passo roda. Um passo que um item dá a uma sessão (o `session` dele), ou uma chamada `start_session`, marca uma sessão. Uma chamada `Agent` marca um subagente. `handOver` escreve isso no passo em andamento. Um passo que uma lista nova ainda guarda pelo seu texto mantém quem o executou. O próprio `update_plan` de um subagente não muda nada. Só os textos curtos dos passos saem da sessão, nunca um briefing.

### Warnings: o que um mod pode ler

O mod lê o repositório de cada sessão no máximo a cada dois minutos e só lê. Nada é baixado nem alterado. De `hooks/boss/repo.ts` e do registro de tarefas:

- O pull request da branch, com `gh pr view`: o número dele, os nomes das verificações que falham (até 10) e quantas estão pendentes. Uma verificação pendente sozinha não diz nada.
- Os pull requests abertos do repositório, com `gh pr list --state open --json number,title,url,isDraft --limit 10`.
- A branch padrão, com `git ls-remote --symref origin HEAD`, comparada com `git rev-list --count` com a branch. Quando os commits nunca foram baixados, a contagem é desconhecida e o painel diz "no tiene lo último" ("não tem o mais recente").

O freio de gastos não precisa ler o repositório: toda sessão envia os limites do plano, e a janela guarda a maior leitura do período atual para cada limite.

O hub guarda cada campo só no seu formato e descarta o resto. Por exemplo, `steps` são até 12 de `{ text, status, runner, by? }`, `notes` até 10 textos de até 300 caracteres e `prs` até 10.

### set_warnings: a lista do próprio Claude

`set_warnings` está listada em toda sessão, e uma seção de todo prompt de sistema pede ao Claude que a mantenha atual:

```ts
export const NOTES_MAX = 10
export const NOTE_TEXT_MAX = 300
```

Cada chamada substitui a lista inteira, então o Claude a chama de novo quando um aviso é resolvido, e com uma lista vazia quando não sobra nenhum. Os exemplos de aviso no prompt são um risco, uma verificação que falhou ou foi pulada, algo não verificado ou uma decisão para você. A lista de tarefas e os avisos ficam guardados em `$.state`, então sobrevivem a um recarregamento.

### propose_idea: as ideias esperam por você

No acordo de trabalho (guia [13](/pt/mods/mastermind/orchestrator/)), o Claude nunca salva uma ideia no Anduril por conta própria. Ele chama `propose_idea` com um `name` (um imperativo curto), uma `description` e, só para a pasta de outro repositório, um `project`. O código os limita: `NAME_MAX` vale 120, `DESCRIPTION_MAX` 1000 e `PROPOSALS_MAX` 20. Quando 20 já esperam, a ferramenta diz ao Claude que ponha a ideia sob `IDEAS` no relatório dele.

A ideia é guardada em `$.state`, então sobrevive a um recarregamento. O seu clique na janela não chama o mod. Ele chega a ele pelo hub: a janela envia a decisão e, no próximo batimento, o mod lê a fila (`GET /sessions/<id>/decisions`). Uma ideia aprovada é salva com o `save_task` do Anduril sob o projeto, que é o nome da pasta do repositório, também a partir de um dos seus worktrees. Uma descartada é largada. Quando o Anduril recusa, a ideia fica com o motivo, sob um id novo, para a janela mostrá-la de novo. O mod também lê as tarefas abertas do projeto com o `list_tasks` do Anduril, junto com o repositório a cada dois minutos e de novo depois de uma aprovação. Se não consegue, o painel diz que o Anduril não pôde ser lido.

### Por que um cartão e não um comando

O fluxo do `propose_idea` foi construído para que uma conversa nunca escreva na sua lista de tarefas por conta própria. Você aprova com um clique ou descarta com outro.

## Construa com o Claude

Peça ao Claude um painel e o caminho dos dados até ele. A ideia que ele precisa acertar é que a janela nunca lê o repositório: o mod o lê, fora do batimento, só em leitura e num ritmo lento.

### Um prompt que você pode usar

O prompt a seguir foi escrito para este guia como sugestão. Não é o prompt da pessoa autora.

> No meu mod do Claude Code `my-status`, reporte a saúde do repositório com o relatório de cada sessão. No máximo a cada dois minutos, e só lendo, rode `gh pr list --state open --json number,title,url,isDraft --limit 10` e `git rev-list --count` entre `HEAD` e a ponta da branch padrão obtida com `git ls-remote --symref origin HEAD`, usando `$.process.run` na pasta da sessão. Guarde `{ prs, behind }` e acrescente-os ao relatório, descartando qualquer campo que não esteja no seu formato. Adicione uma ferramenta `set_warnings` com até 10 linhas curtas, cada chamada substituindo a lista, guarde-a num atom e acrescente-a ao relatório também. Adicione uma seção ao prompt de sistema que peça ao Claude que mantenha a ferramenta atual. Nunca rode `git fetch`. Teste os interpretadores com saídas de exemplo e teste que o repositório é lido uma vez em dois minutos.

### O que conferir na resposta do Claude

1. O repositório é lido no máximo a cada dois minutos, fora do caminho crítico do relatório, com o relógio aguardado.
2. Só comandos de leitura rodam: nada de `fetch`, `pull` nem `checkout`. Um `gh` que falha deixa o campo de fora, não um erro.
3. Cada chamada de `set_warnings` substitui a lista, limita-a a 10 linhas, e a lista é guardada para um recarregamento a manter.
4. O hub ou o relatório guarda um campo só no seu formato e descarta o resto.
5. O painel desenha todo texto como texto, nunca como HTML.

Se uma verificação falhar, diga ao Claude o que você vê: "o painel continua vermelho depois que eu corrigi a verificação que falhava e as verificações passam".

### Como a pessoa autora pediu

Este foi registrado. `odd/tasks/window-panels.md` no narsil-mastermind guarda as palavras, com os seus erros de digitação.

#### Registrado: Plan e Warnings

As specs citam a pessoa autora (2026-12-05). Para o Plan, S3:

> "en plan me vas a mostrar el listado de tareas que este haciendo la conversacion en esta charla y su estado, ese listado de (actualizamdo main, generando tests, etc) y si esta siendo ejecutado por la conversacion principal, una conversacion sacada de esta o un subagente"

Tradução para o português: no Plan você vai me mostrar a lista de tarefas que a conversa está fazendo nesta conversa e o estado delas, essa lista de (atualizando a main, gerando testes etc.) e se está sendo executada pela conversa principal, por uma conversa tirada desta ou por um subagente.

Para os Warnings, S4:

> "los inconvenientes o cosas a revisar que veas en la tarea que estas haciendo"

Tradução para o português: os inconvenientes ou coisas a revisar que você vir na tarefa que está fazendo. As primeiras palavras da pessoa autora no mesmo registro (L1) também pedem todas as vulnerabilidades do repositório nessa seção, que o [guia 15](/pt/mods/mastermind/vulnerabilities/) cobre.

A tarefa do orquestrador (`odd/tasks/orchestrator.md`, S4) registra a ideia dos avisos das sessões:

> "Warnings con contenido real: freno de gasto al 80 %, sesiones bloqueadas esperando una decisión, CI fallido y rama atrasada."

Tradução para o português: Warnings com conteúdo real: freio de gasto em 80 %, sessões bloqueadas esperando uma decisão, CI falhando e branch atrasada.

#### Registrado: Ideas que esperam aprovação

`docs/decisions/2026-12.md` (2026-12-10) cita a pessoa autora:

> "en ideas deberian aparecer opciones para que yo apruebe o no con un boton, si yo las apruebo se van a anduril si no se eliminan, en ideas tambien deberia apareer lo que esta en anduril como hasta ahora"

Tradução para o português: em Ideas deveriam aparecer opções para eu aprovar ou não com um botão; se eu as aprovo, vão para o Anduril, se não, são eliminadas; em Ideas também deveria aparecer o que está no Anduril, como até agora.

#### Reconstrução a partir do histórico de commits

- `ab7e334` (2026-12-05) "feat: report the conversation's task list and Claude's warnings". A mensagem dele: o mod acompanha o `update_plan` e anota quem executa o passo em andamento; `set_warnings` é "listed in every session and asked for in every system prompt".
- `4db2530` (2026-12-05) "feat(app): Ideas and Brief left, live Plan and Warnings right, vulnerabilities in Warnings".
- `955c606` (2026-12-10) "feat: list a repository's open pull requests in Plan and open them by click or voice", lido "at the same two-minute pace as the checks".
- `6fc32c6` (2026-12-10) "feat: approve proposed ideas in the window before they reach Anduril". As sessões propõem com `propose_idea` em vez de salvar.

## Código de referência

Estes trechos são citados como estão do [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT).

De `hooks/work/register.ts`, a ferramenta que o Claude chama para substituir os avisos dele:

```ts
const WARNINGS_TOOL = {
  name: 'set_warnings',
  description:
    "Narsil Mastermind: Replace the warnings the Narsil Mastermind window shows for this conversation: the problems or things to check you notice in the task at hand (a risk, a failing or skipped check, something not verified, a decision the owner should look at). Each one short line in the owner's language. An empty list clears them.",
  inputSchema: {
    type: 'object',
    properties: { warnings: { type: 'array', items: { type: 'string' }, maxItems: NOTES_MAX } },
    required: ['warnings'],
  },
}
```

De `hooks/proposals/register.ts`, a guarda que mantém as ideias em espera limitadas:

```ts
if (shown.length >= PROPOSALS_MAX)
  return {
    deny: `${PROPOSALS_MAX} ideas already wait for the owner in the window: put this one under IDEAS in your report.`,
  }
```

Também dele, o modo como uma pasta vira o nome sob o qual o Anduril arquiva uma ideia, worktrees incluídos:

```ts
export function projectName(path: string): string {
  const parts = path.replace(/\\/g, '/').split('/').filter(Boolean)
  const claude = parts.lastIndexOf('.claude')
  if (claude > 0 && parts[claude + 1] === 'worktrees') return parts[claude - 1] ?? ''
  const parent = parts[parts.length - 2] ?? ''
  if (parent.length > '-worktrees'.length && parent.endsWith('-worktrees'))
    return parent.slice(0, -'-worktrees'.length)
  return parts[parts.length - 1] ?? ''
}
```

## Erros comuns e como testar

- **Ler o repositório a cada relatório.** Um relatório sai a cada cinco segundos. Leia no máximo a cada dois minutos e nunca baixe nada.
- **Aguardar o relógio do jeito errado.** O registro de tarefas guarda que `$.clock.now()` resolve uma promise, e a primeira versão a subtraía sem aguardar, então o limite de dois minutos nunca valia. Um teste pegou isso.
- **Aguardar o estado no relatório.** O relatório do mod lê uma cópia da lista no módulo, porque aguardar o estado atrasava os relatórios e quebrava os testes de tempo.
- **Confiar em qualquer formato.** Um campo malformado é descartado e a sessão é mantida.
- **Contar verificações pendentes como um problema.** As pendentes sozinhas não dizem nada, só as que falham avisam.
- **Salvar uma ideia sem perguntar.** `propose_idea` espera por você. Um salvamento recusado mantém a ideia, com o motivo.
- **Desenhar texto como HTML.** Todo texto passa por `textContent`.

Para testar, `claude plugin test .` roda os testes do mod, incluindo `hooks/work.test.tsx`, `hooks/proposals.test.tsx` e `hooks/boss/repo.test.ts`. O desenho da janela é conferido por `node --test --test-timeout=8000 app/test/*.test.mjs` (`panels` e `warnings` entre eles), e as verificações de campos do hub por `node --test --test-timeout=8000 hub/server.test.mjs`. À mão: peça ao Claude uma tarefa de três passos com `update_plan`, depois peça que ele o avise de uma coisa com `set_warnings`, e veja os dois painéis brilharem.

## Para ir além

- O guia [15](/pt/mods/mastermind/vulnerabilities/) cobre a terceira fonte dos Warnings.
- O guia [16](/pt/mods/mastermind/narsil-levels-and-mood/) cobre os limites do plano no alto da janela.
- Acrescente uma linha aos Warnings para um deploy que falha e decida se o mod, o hub ou a janela deveria saber dela.
- Faça o painel Plan mostrar a hora de início de um passo. Qual lado guarda o relógio?
