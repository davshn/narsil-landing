---
title: Relatórios de sessão
description: 'O que cada sessão do Claude Code diz ao hub, com que frequência, como o estado é calculado a partir dos turnos e por que só rótulos curtos saem da sessão.'
route: mastermind
order: 3
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/register.tsx
  - repo: mastermind
    path: hooks/hub.ts
  - repo: mastermind
    path: hooks/boss/register.ts
  - repo: mastermind
    path: hooks/map/classify.ts
  - repo: mastermind
    path: hub/registry.mjs
  - repo: mastermind
    path: hooks/register.test.tsx
  - repo: mastermind
    path: hub/server.test.mjs
  - repo: mastermind
    path: odd/tasks/mod-bridge.md
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: hooks/label.ts
  - repo: mastermind
    path: app/renderer/app.js
---

## O que faz

Toda conversa do Claude Code que tem o mod reporta a si mesma ao [hub](/pt/mods/mastermind/the-hub/). O relatório é o que faz a conversa aparecer na lista da janela, com um estado, um nome, o quanto o contexto está cheio e o que ela está esperando. Sem ele, a janela não teria nada para mostrar.

Um relatório diz, em resumo: quem é esta sessão, onde ela roda, se está trabalhando, terminada, esperando você, parada ou com erro e, quando são conhecidos, os fatos extras que o painel de Avisos lê (limites de uso, verificações de pull requests, uma branch atrasada, os passos do plano).

O README dá o ritmo: o mod "reports the session every 5 seconds and at each turn's start and end" (reporta a sessão a cada 5 segundos e no início e no fim de cada turno). Os estados são `working` durante um turno, depois `done`, `error` ou `idle`, e `waiting` enquanto espera você. O turno de um subagente não conta.

Você vê o resultado na janela como a palavra de estado em cada linha de conversa. As palavras estão em espanhol, como na janela: TRABAJANDO ("trabalhando"), TE NECESITA ("precisa de você"), TERMINADA ("terminada"), PARADA ("parada") e ERROR.

## Como funciona por dentro

### O relatório em si

`report` em `hooks/register.tsx` monta um objeto e o envia por `POST /sessions` ao hub. O núcleo dele é:

```ts
const body = {
  sessionId,
  cwd,
  title,
  status: status(),
  mood,
  ...(xp > 0 ? { xp: progressOf(xp) } : {}),
  ...(await warningsFields($)),
}
```

- `sessionId` é o id da conversa no app desktop do Claude, lido da variável de ambiente `CLAUDE_CODE_HOST_SESSION_ID`. O código aceita só `local_` seguido de até 64 letras, dígitos ou hifens. Fora do app não existe esse id, então a sessão não reporta e não aparece na janela.
- `cwd` é a pasta em que ela roda, e `title` é o último nome dessa pasta. O mod lê a pasta de novo a cada batimento, já que o app inicia uma conversa numa sessão reserva e depois a move para o projeto.
- `status` é um entre `error`, `waiting`, `working`, `done`, `idle`.
- `mood` e `xp` são da Narsil; o [guia dos níveis e do humor](/pt/mods/mastermind/narsil-levels-and-mood/) os cobre.
- `warningsFields` acrescenta o que se sabe: `role` (`orchestrator`), o modelo e o esforço do último passo, os `limits` de uso, `context`, `cache`, o último estado de `report`, `paused`, `running`, uma `suggestion`, um `approval` que o app Claude espera, `ci`, `branch`, `prs`, os `steps` do plano e as próprias `notes` do Claude. Cada um é omitido quando desconhecido.

O hub não confia no corpo. Cada campo opcional passa por uma verificação em `hub/registry.mjs` (`SESSION_FIELDS`): um campo de formato errado é descartado e a sessão é mantida. Um `status` ruim ou um id de sessão ruim é recusado com `400`.

### Como o estado é calculado

Não vem do motor. As próprias notas do mod em `odd/tasks/mod-bridge.md` explicam o motivo: "a test cannot raise `session.state` (only the engine does), so the status comes from `turn.start`, `turn.complete` and the mod's own asks" (um teste não consegue levantar `session.state`, só o motor consegue, então o estado vem de `turn.start`, `turn.complete` e dos próprios pedidos do mod). A função é curta:

```ts
function status(): Status {
  if (openAsks > 0) return 'waiting'
  if (isTurnRunning || (outcome === 'done' && background > 0)) return 'working'
  return outcome
}
```

Leia em ordem:

1. **Waiting vence.** Enquanto uma permissão ou uma pergunta desta sessão está aberta no hub, a sessão está `waiting`, seja o que for que mais seja verdade.
2. **Working** enquanto um turno roda. Também depois de uma resposta que deixou trabalho em segundo plano rodando, até um turno terminar sem nenhum.
3. Caso contrário, aquilo em que o último turno resultou: `outcome`. Em `turn.complete` ele vira `done` para uma resposta, `idle` para um turno abortado e `error` para qualquer outra coisa.

O turno de um subagente termina dentro do turno da própria sessão, então `turn.complete` retorna cedo para ele e não muda nada. O teste "a subagent's turn does not change the session's status" fixa isso.

### O batimento

`BEAT_MS` vale 5000. `$.clock.every(BEAT_MS, ...)` começa em `session.start` e, a cada vez, o mod:

1. lê de novo a pasta da sessão e o modelo e o esforço escolhidos na janela;
2. reporta;
3. envia os prompts ditados que esperam no hub (o [guia do chat](/pt/mods/mastermind/chat-and-prompts/) cobre isso);
4. aplica as suas aprovações de ideias, quando há alguma;
5. lê o repositório (pull requests, branch) em segundo plano, no máximo a cada dois minutos (`REPO_EVERY_MS`), porque `gh` e `git ls-remote` consultam o GitHub.

Entre batimentos, um relatório também sai na hora quando algo muda: um turno começa ou termina, o humor da Narsil muda ou o Claude chama `set_warnings`. O comentário em `setMood` diz "the same one again sends nothing, so streaming text reports once" (o mesmo de novo não envia nada, então o texto em streaming reporta uma vez).

### Quando o hub não conhece você

Se o envio falha, o mod chama `ensureHub` e envia de novo. O hub responde `201` na primeira vez que ouve falar de uma sessão e `204` depois. Um `201` depois de a sessão já ser conhecida significa que o hub reiniciou ou que a janela removeu a sessão. Nos dois casos o mod reconstrói o chat a partir das mensagens da própria conversa (`$.session.messages`), as 200 mais novas, de modo que o chat sobrevive a um reinício do hub.

Uma sessão em silêncio há uma hora é descartada pelo hub, e a janela também pode remover uma por conta própria. Uma sessão removida reaparece no seu próximo relatório.

### A linha STATUS

O acordo de trabalho e o formato de relatório que o mod põe no prompt de sistema de uma sessão (toda conversa os recebe; o orquestrador recebe as próprias regras) pedem ao Claude que comece um relatório com uma linha `STATUS:`. O mod a lê da resposta com uma expressão regular, em `hooks/boss/register.ts`:

```ts
const REPORT_STATUS = /^\s*STATUS:\s*(plan|working|needs-decision|blocked|done)\b/m
```

Ele só olha os primeiros 400 caracteres da resposta (`reportStatus` os recorta). O valor vai com o próximo relatório como `report`, até a sua próxima mensagem. É assim que o painel de Avisos pode mostrar "uma sessão esperando uma decisão, ou bloqueada". O hub aceita só essas cinco palavras.

### O que sai da sessão e o que não sai

Esta é a regra de privacidade, e o README a declara claramente para o mapa mental: "the hub gets a station and a short label (a file's name, the description Claude gave a command or an agent, a web address's host), never a command, a file's contents, a search pattern or a query; an MCP tool shows its name only" (o hub recebe uma estação e um rótulo curto: o nome de um arquivo, a descrição que o Claude deu a um comando ou a um agente, o host de um endereço web; nunca um comando, o conteúdo de um arquivo, um padrão de busca ou uma consulta; uma ferramenta MCP mostra só o nome).

O mesmo cuidado vale para o plano: "Only the steps' own short texts leave the session, never a subagent's or a session's brief" (só os textos curtos dos próprios passos saem da sessão, nunca o resumo de um subagente ou de uma sessão). As leituras do repositório são `gh pr view`, `gh pr list` e `git ls-remote`, "only read: nothing is fetched or changed" (só leitura: nada é baixado nem alterado).

Uma coisa sai por inteiro: o que uma permissão pede para você aprovar, porque um sim aprova tudo. `permissionSummary` em `hooks/label.ts` guarda até 2.000 caracteres e, quando o texto não cabe, não devolve nada e "the native prompt then decides, never a voice that heard part of it" (o prompt nativo então decide, nunca uma voz que ouviu uma parte). O [guia de permissões](/pt/mods/mastermind/permissions-and-questions/) entra nesse assunto.

## Construa com o Claude

O exercício: uma sessão que reporta a si mesma a um servidor local, com um estado calculado a partir dos próprios turnos.

### Um prompt que você pode usar

O prompt a seguir foi escrito para este guia como sugestão. Não é o prompt da pessoa autora.

> No meu mod do Claude Code, adicione `hooks/report.ts` que reporta a sessão a um servidor local em `http://127.0.0.1:47291/sessions` com `$.http.fetch`. Mantenha quatro variáveis de módulo: `isTurnRunning`, `openAsks`, `outcome` (`'done' | 'error' | 'idle'`, começando em `'idle'`) e o id da sessão lido de `$.env.get('CLAUDE_CODE_HOST_SESSION_ID')`. Escreva `status()`: `waiting` se `openAsks > 0`, `working` se um turno roda, senão `outcome`. Atualize-as em `turn.start` e `turn.complete`, ignorando os turnos em que `e.agentId` está definido (subagentes). Reporte em `session.start`, no início e no fim de cada turno e a cada 5 segundos com `$.clock.every`. Nunca deixe um fetch que falhou lançar uma exceção dentro da sessão. Consulte `plugin-authoring` para os nomes dos hooks e o formato dos eventos; não os invente. Escreva testes com `claude plugin test .` para: o estado segue os turnos, o turno de um subagente não muda nada e um hub fora do ar nunca quebra o turno.

### O que conferir na resposta do Claude

1. `status()` é uma função pura de três variáveis, na ordem waiting, working, outcome.
2. Os turnos de subagentes são ignorados nos dois hooks, conferindo `e.agentId`.
3. Toda chamada ao servidor é envolvida de modo que um servidor fora do ar resulte em "não ok", nunca numa rejeição.
4. O corpo do relatório leva o nome de uma pasta e um estado, não texto de comandos nem conteúdo de arquivos.
5. O id da sessão é validado antes de ser usado: um padrão como `^local_[A-Za-z0-9-]{1,64}$`.

Se uma verificação falhar, diga ao Claude o que você vê: "a sessão continua `working` depois que um subagente termina".

### Como a pessoa autora pediu

Este foi registrado. O passo 3 do plano em `docs/project/PROJECT.md`, o que este guia cobre, diz:

> "Mod en cada sesión: reporta al hub el estado, las llamadas a herramientas para el mapa, los permisos y las preguntas; recibe del hub las decisiones de tool.check, las respuestas a AskUserQuestion y los prompts dictados."

Tradução para o português: um mod em cada sessão: ele reporta ao hub o estado, as chamadas de ferramentas para o mapa, as permissões e as perguntas; recebe do hub as decisões de `tool.check`, as respostas a `AskUserQuestion` e os prompts ditados.

O registro de tarefas `odd/tasks/mod-bridge.md` o cita como a sua spec S1 e registra o início da sessão como L1: "Vamos con el paso 3" ("Vamos com o passo 3"). A sua spec S3 fixa a regra que este guia explica: "The mod reports its session (`POST /sessions`) with status `working`, `waiting`, `done`, `error` or `idle`, from `turn.start`, `turn.complete` (subagents' ignored) and its own open asks, plus a heartbeat." (O mod reporta a sua sessão com o estado `working`, `waiting`, `done`, `error` ou `idle`, a partir de `turn.start`, `turn.complete` (os de subagentes ignorados) e dos próprios pedidos abertos, mais um batimento.) Essa frase é a leitura do agente sobre o passo; as palavras registradas da pessoa autora são o próprio passo.

#### Reconstrução a partir do histórico de commits

A partir de `git log -- hooks/register.tsx` no narsil-mastermind:

- `63ce87c` (2026-12-03) "feat(mod): start the hub and report the session's status".
- `e8dc4ac` (2026-12-03) "feat(mod): report every tool call to the work map".
- `0c6df2e` (2026-12-04) "feat(hub): report what Warnings reads from every session".
- `c35ec8e` (2026-12-07) "feat: report each session's context fill and prompt cache to the hub".
- `d5e92cf` (2026-12-09) "feat: rebuild a conversation's chat from its own messages when the hub has none".

## Código de referência

Citado como está do [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). De `hooks/register.tsx`, o ritmo e o estado:

```ts
const BEAT_MS = 5000
...
function status(): Status {
  if (openAsks > 0) return 'waiting'
  if (isTurnRunning || (outcome === 'done' && background > 0)) return 'working'
  return outcome
}
```

De `turn.complete` no mesmo arquivo, como um turno terminado define o resultado e capta a linha STATUS:

```ts
    outcome = e.reason === 'answer' ? 'done' : e.reason === 'aborted' ? 'idle' : 'error'
    ...
    lastReport = e.isAborted ? undefined : reportStatus(e.answer)
```

De `hub/registry.mjs`, alguns dos campos que o hub aceita e como os limita:

```js
const STATUSES = new Set(['error', 'waiting', 'working', 'done', 'idle'])
// What comes first in the list: an error, then what needs you, then what works.
const PRIORITY = { error: 0, waiting: 1, working: 2, done: 3, idle: 4 }
// A session silent this long is dropped: long enough for one the app put to sleep.
const SESSION_FORGET_MS = 60 * 60_000
```

## Erros comuns e como testar

- **Tirar o estado de uma única fonte.** Waiting depende dos pedidos, working dos turnos e do trabalho em segundo plano, e done ou error do último turno. Combine-os numa só função.
- **Deixar o turno de um subagente encerrar o turno da sessão.** Os dois hooks precisam olhar `agentId`.
- **Reportar só no batimento.** Um turno que começa e termina entre dois batimentos nunca apareceria. Reporte também nas bordas do turno.
- **Deixar um relatório que falhou quebrar o turno.** Todo relatório é `.catch(() => undefined)`.
- **Enviar tudo.** Um relatório que levasse comandos ou conteúdo de arquivos os poria num servidor que outros programas locais podem tentar alcançar. Envie uma estação e um rótulo curto.

Para testar, os testes do mod cobrem cada regra com o kit de testes: "a new session reports itself to the hub as idle, with the stored token", "the status follows the turns: working, then done, error or idle", "a subagent's turn does not change the session's status", "an answer that leaves background work running keeps the session working until a turn ends without any" e "the session beats every 5 seconds". Do lado do hub, "a session reports itself and the list puts what needs you first" e "a malformed Warnings field is dropped and the session kept". Rode-os com `claude plugin test .` e `node --test --test-timeout=8000 hub/server.test.mjs`.

## Para ir além

- Compare o objeto `report` com `SESSION_FIELDS` em `hub/registry.mjs` campo a campo. Os limites do hub (até 12 passos, até 10 notas, até 5 limites de uso) fazem parte do contrato.
- A [janela](/pt/mods/mastermind/the-window/) é a outra ponta desses relatórios: ela lê a lista uma vez por segundo (`POLL_MS` em `app/renderer/app.js`) e desenha uma linha para cada uma.
- Para ver o que o mod classifica de uma chamada de ferramenta sem enviá-la, leia `hooks/map/classify.ts`; o [guia do mapa mental](/pt/mods/mastermind/mind-map/) o usa.
