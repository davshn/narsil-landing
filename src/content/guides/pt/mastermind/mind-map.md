---
title: O mapa mental
description: 'Como cada sessão classifica as próprias chamadas de ferramenta em dez estações e envia ao hub só uma estação e um rótulo curto, nunca um comando nem o conteúdo de um arquivo, para a janela desenhar.'
route: mastermind
order: 5
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/map/classify.ts
  - repo: mastermind
    path: hooks/map/feed.ts
  - repo: mastermind
    path: hooks/map/stations.ts
  - repo: mastermind
    path: hooks/map/words.ts
  - repo: mastermind
    path: hooks/map/classify.test.ts
  - repo: mastermind
    path: hooks/map/LICENSE-lot-map.txt
  - repo: mastermind
    path: app/renderer/map/board.js
  - repo: mastermind
    path: hub/server.mjs
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: odd/tasks/window.md
---

## O que faz

O Claude pode rodar por minutos e tocar em dezenas de arquivos. O mapa mental responde a "o que ele está fazendo agora?" com uma imagem em vez de um registro que rola. Ele fica no alto do centro da janela, acima do chat, e desenha a sessão que você está olhando.

O trabalho do Claude cai em dez **estações**. A janela as mostra com nomes em espanhol:

| Estação     | Significado | O que cai ali                                                               |
| ----------- | ----------- | --------------------------------------------------------------------------- |
| `Tú`        | Você        | As suas mensagens, as respostas do Claude, perguntas e arquivos para você.  |
| `Modelo`    | Modelo      | Cada passo do modelo, uma troca de modelo, uma compactação de contexto.     |
| `Memoria`   | Memória     | Servidores de memória que você nomeia. Vazia por padrão.                    |
| `Archivos`  | Arquivos    | Leituras, edições e buscas, e comandos de shell que só tocam arquivos.      |
| `Terminal`  | Terminal    | Qualquer outro comando.                                                     |
| `Red`       | Rede        | Buscas e consultas na web, comandos de rede, a maioria das ferramentas MCP. |
| `Navegador` | Navegador   | Ferramentas de navegador, como o Claude in Chrome.                          |
| `Agentes`   | Agentes     | Subagentes e trabalho em segundo plano.                                     |
| `Skills`    | Skills      | Skills, busca de ferramentas e o catálogo de plugins.                       |
| `Hooks`     | Hooks       | Um hook que recusou uma chamada, perguntou ou demorou um instante.          |

Em volta delas, o README lista o que a imagem mostra: pulsos ao longo dos raios, falhas, subagentes, tarefas em segundo plano, o modelo e o seu passo, um anel para o quanto o contexto está cheio e a Narsil no centro. A seção se chama `Mapa mental`. A própria Narsil é o assunto dos [níveis e humor da Narsil](/pt/mods/mastermind/narsil-levels-and-mood/).

As entradas levam rótulos curtos em espanhol: `mensaje nuevo` ("mensagem nova"), `respuesta lista` ("resposta pronta"), `turno interrumpido` ("turno interrompido"), `opus 5.5 · paso 3` (modelo e passo), `compactando el contexto` ("compactando o contexto"), `pidió permiso: Bash` ("pediu permissão: Bash").

## Como funciona por dentro

O mapa não é um recurso só da janela. O mod de cada sessão decide o que uma chamada significa, e a janela só desenha o que lhe dizem. A divisão importa para a privacidade, e é a ideia principal deste guia.

### A classificação roda dentro da sessão

`hooks/map/classify.ts` recebe o nome e a entrada de uma ferramenta e devolve uma estação e um rótulo. Só esse par sai da sessão. O README declara a regra: o hub recebe "a station and a short label (a file's name, the description Claude gave a command or an agent, a web address's host), never a command, a file's contents, a search pattern or a query; an MCP tool shows its name only" (uma estação e um rótulo curto: o nome de um arquivo, a descrição que o Claude deu a um comando ou a um agente, o host de um endereço web; nunca um comando, o conteúdo de um arquivo, um padrão de busca ou uma consulta; uma ferramenta MCP mostra só o nome).

O código é um pouco mais exato do que essa frase em dois pontos, então leia o código:

- O rótulo de um arquivo são as **duas últimas partes** do caminho, como `src/app.ts` (`lastTwo`).
- Um comando de shell é rotulado com a `description` que o Claude lhe deu. Sem uma, o rótulo é só o nome do primeiro comando.

Para um endereço web, `hostOf` guarda o host e descarta todo o resto: sem login, sem senha, sem caminho, sem consulta. Uma senha escrita num link, como `user:pa/ss@host`, é lida como o host `host`. O rótulo também é limpo de caracteres de controle e cortado em 120 caracteres (`clean`).

Um comando de shell vai para uma estação conforme o que executa. O código atravessa os envoltórios (`bash -c "…"`, `eval`, `find -exec`, `docker exec`) e depois:

1. Um comando de rede (`curl`, `gh`, `ssh`, `git push`...) vai para `Red`.
2. Uma linha feita só de comandos de arquivo (`cat`, `grep`, `ls`, `rm`...) vai para `Archivos`.
3. Qualquer outra coisa vai para `Terminal`.

O PowerShell tem as próprias listas de palavras, porque os seus comandos têm outros nomes.

### As operações que o hub recebe

O mod transforma cada evento numa **operação do quadro** e a envia ao hub como `POST /sessions/<id>/events`. O README as lista: `begin`, `finish`, `background`, `settle`, `skill`, `clear-faults`, `agent-done`, `turn-end` e `reset`. Alguns exemplos de `hooks/map/feed.ts`:

- Uma chamada de ferramenta abre uma entrada com `begin`. Quando a resposta volta, a entrada fecha com `finish` como `ok`, `err` ou `block`.
- Uma chamada que iniciou uma tarefa em segundo plano (a resposta dela leva um id de tarefa) fica aberta sob `background`. Quando chega a notificação da tarefa, `settle` a fecha. Uma notificação nunca é contada como uma mensagem sua.
- Uma mensagem nova sua envia `clear-faults`, para esquecer o que deu errado no caminho até a última resposta, e depois `begin` em `Tú` com `mensaje nuevo`.
- Um turno terminado escreve `respuesta lista` em `Tú`, ou `turno interrumpido` como erro quando foi interrompido, e envia `turn-end`. As chamadas que nunca responderam fecham, e as tarefas em segundo plano com uma hora de idade também.
- Um passo do modelo escreve `<model> · paso <n>`, e uma troca de modelo aparece como uma comutação, como `opus 5.5 → sonnet 5.5`. Quando um passo termina, o mod lê a porcentagem do contexto no uso da sessão e a envia com `finish`: é o anel.
- Um hook que recusou uma chamada escreve `detuvo <tool>` ("parou <tool>") em `Hooks` como um bloqueio. Um hook que perguntou escreve `pidió permiso: <tool>`. Um hook que levou 400 ms ou mais escreve `comprobación antes de <tool>` ("verificação antes de <tool>"). As palavras da própria recusa ficam de fora, porque podem repetir o comando inteiro.

As operações passam por uma fila que envia uma por vez, de modo que o `finish` de uma ferramenta rápida nunca chega ao hub antes do seu `begin`. No máximo 200 esperam. O código declara mais uma regra: o feed "never waits on the hub or alters an input, a result or a decision" (nunca espera pelo hub nem altera uma entrada, um resultado ou uma decisão). O mapa nunca segura uma ferramenta.

### O que o hub guarda e o que a janela desenha

O hub guarda só os campos próprios do quadro (`tool`, `id`, `station`, `label`, `from`, `status`, `agentId`, `task`, `mark`, `uncounted`, `model`, `step`, `context`) e descarta cada um que esteja malformado. Mantém os 2000 eventos mais novos só na memória. A janela os lê a cada segundo e os aplica com `app/renderer/map/board.js`, um quadro por sessão. O quadro guarda as 80 entradas mais novas, até 16 a mais para tarefas em segundo plano ainda rodando e 12 subagentes, e fecha uma tarefa em segundo plano depois de uma hora. O desenho é uma string SVG simples. Um teste fixa que um rótulo nunca vira marcação.

Se o hub reinicia, ele numera os seus eventos a partir de 1 de novo, e a janela recomeça os quadros. Uma sessão nova ou recarregada envia `reset` primeiro.

### Crédito

O mapa é um port do [lot-map](https://github.com/alexeyw/lot-map), MIT, Copyright (c) 2026 Aleksei Volodin. O aviso viaja com o código em `hooks/map/LICENSE-lot-map.txt` e `app/renderer/map/LICENSE-lot-map.txt`, e os arquivos que levam o código dele dizem isso nos cabeçalhos. Se você reaproveitar a ideia, mantenha esse aviso.

## Construa com o Claude

Peça ao Claude a única ideia que importa: classificar na sessão, enviar só uma estação e um rótulo. Não peça "uma visão ao vivo da sessão" em geral, ou ele pode enviar a entrada da ferramenta para a janela e filtrá-la lá.

### Um prompt que você pode usar

O prompt a seguir foi escrito para este guia como sugestão. Não é o prompt da pessoa autora.

> No meu plugin do Claude Code `my-map`, adicione uma função `classify(tool, input)` que devolva `{ station, label }` para uma chamada de ferramenta, com as estações `you`, `files`, `shell`, `web` e `agents`. Read, Edit e Write vão para `files` e o rótulo são as duas últimas partes do caminho. Bash vai para `shell` e o rótulo é a `description` que lhe foi dada, senão a primeira palavra do comando; um comando que começa com `curl` ou `gh` vai para `web`. WebFetch vai para `web` e o rótulo é só o host, nunca um login, caminho ou consulta. Qualquer ferramenta MCP vai para `web` só com o seu nome. Depois, num hook `tool.call`, envie `{ kind: 'begin', id, station, label }` ao meu servidor local sem aguardá-lo, e `{ kind: 'finish', id, status }` quando a chamada responder. Antes de escrever qualquer coisa, consulte a skill `plugin-authoring` para a API exata dos hooks; não invente chamadas. Escreva testes que provem que um rótulo nunca contém o texto do comando, uma senha numa URL nem um padrão de busca.

### O que conferir na resposta do Claude

1. A classificação roda no hook, na sessão. O servidor recebe `station` e `label`, nunca `input`.
2. Um rótulo vindo de um caminho é o nome do arquivo ou as suas duas últimas partes, não o caminho inteiro.
3. Um rótulo de URL é só o host. Experimente `https://user@example.com/a?q=1` e leia o resultado.
4. Um rótulo de shell vem da `description`, não do texto do comando.
5. O envio não é aguardado: um servidor lento ou morto não pode atrasar uma chamada de ferramenta. Confira que `begin` e `finish` passam por uma só fila, para que `finish` nunca ultrapasse `begin`.
6. O hook devolve a chamada inalterada. O mapa nunca pode alterar uma entrada, um resultado ou uma decisão.

Se uma verificação falhar, diga o que você vê: "o rótulo de uma chamada Bash mostra o comando inteiro".

### Como a pessoa autora pediu

Este foi registrado. `docs/project/PROJECT.md` no narsil-mastermind guarda a ideia que descreve a janela, com o seu id `dzdprx`:

> "Ventana del concepto: al centro el mapa mental de narsil-check con toda su funcionalidad; alrededor Brief, Files, Ideas, Plan, Next steps y Warnings; un cuadro de imagen conceptual o diagrama de flujo según el tipo de proyecto; y el chat con su cuadro de texto como en la app."

Tradução para o português: janela do conceito: no centro, o mapa mental do narsil-check com toda a sua funcionalidade; em volta, Brief, Files, Ideas, Plan, Next steps e Warnings; uma imagem conceitual ou diagrama de fluxo conforme o tipo de projeto; e o chat com a sua caixa de texto como no app.

O passo do plano que decorre dela, o passo 4 do mesmo arquivo:

> "Ventana Electron con el diseño del concepto: mapa mental portado de narsil-check al centro; paneles Brief, Files, Ideas, Plan, Next steps, Warnings y Concepto/diagrama alrededor; chat abajo."

Tradução para o português: janela Electron com o desenho do conceito: mapa mental portado do narsil-check no centro; painéis Brief, Files, Ideas, Plan, Next steps, Warnings e Conceito/diagrama em volta; chat embaixo.

`odd/tasks/window.md` registra que a pessoa dona do projeto começou este passo com a mensagem `"Paso 4"` ("Passo 4"). A sua spec S4 foi escrita pelo agente, não pela pessoa autora. Ela diz que o mapa mantém todo o seu comportamento "with the classification run inside the mod: the hub receives the station and the safe label only, never a command, a file's contents, a pattern, a query or a full URL" (com a classificação rodando dentro do mod: o hub recebe só a estação e o rótulo seguro, nunca um comando, o conteúdo de um arquivo, um padrão, uma consulta nem uma URL completa). Essa é a decisão que este guia explica.

#### Reconstrução a partir do histórico de commits

A partir de `git log -- hooks/map app/renderer/map` no narsil-mastermind, todos em 2026-12-03:

- `33248a6` "feat(mod): classify the work in the session and send the mind map's board operations". A classificação e o feed.
- `008f509` "feat(window): port narsil-check's mind map drawing and board". O desenho na janela.
- `ee6a73e` "feat(window): lay out the concept around the live map and chat". O layout em volta dele.

## Código de referência

São trechos curtos citados como estão do [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT), cujo mapa é um port do lot-map (MIT). A sua própria versão pode ser diferente e estar certa.

De `hooks/map/classify.ts`, os casos que decidem uma estação e um rótulo:

```ts
    case 'WebFetch':
      return { station: 'web', label: hostOf(str(input.url)) }
    case 'WebSearch':
      return { station: 'web', label: t.webSearch }
    case 'Agent':
      return { station: 'agents', label: str(input.description) || t.subagent }
```

Do mesmo arquivo, o rótulo de shell e o plano B para qualquer ferramenta que ele não conhece:

```ts
const label = description.trim() || base(lines[0]?.[0] ?? 'shell')
```

```ts
if (mcp === null) return { station: 'shell', label: tool }
```

De `hooks/map/feed.ts`, a fila que mantém as operações em ordem:

```ts
const PENDING_MAX = 200
const pending: MapOp[] = []
```

```ts
function post($: EngineInterface, op: MapOp): void {
  if (!target) return
  pending.push(op)
  if (pending.length > PENDING_MAX) pending.shift()
  if (!isDraining) void drain($).catch(() => undefined)
}
```

## Erros comuns e como testar

Estes vêm do código e dos seus testes:

- **Enviar a entrada e filtrar depois.** Quando um comando chega ao hub, ele pode ser registrado ou lido por qualquer coisa que leia o hub. Classifique onde o texto mora.
- **Um rótulo de URL que mantém o caminho.** Um caminho pode guardar um token. Guarde só o host e leia-o pela regra de que uma senha pode conter `/`, `?` ou `#`.
- **Rotular um comando com o seu texto.** Use a descrição que o Claude lhe deu, ou o nome do comando.
- **Confiar no texto de recusa de um hook.** Ele pode repetir o comando. O mapa escreve só `detuvo <tool>`.
- **Aguardar o envio.** Um mapa que espera pelo hub atrasa toda ferramenta.
- **Deixar `finish` ultrapassar `begin`.** Envie de uma só fila, uma por vez.
- **Esquecer de recomeçar.** Uma sessão recarregada ou um hub reiniciado envia `reset`, ou as entradas antigas ficam.

Para testar, `claude plugin test .` roda `hooks/map/classify.test.ts`. "every kind of call lands on its station" confere o roteamento, "a command behind a wrapper or inside another is the command it runs" os envoltórios e "labels never carry what was written, searched or a password" a regra de privacidade. Em `hooks/register.test.tsx`, "your message and the answer show on the map and in the chat" e "a call a settings hook refused shows the hook stopping it, and closes as blocked" conferem o feed. Depois abra uma sessão com o plugin, peça ao Claude que leia um arquivo e rode `ls`, e veja as entradas aparecerem em `Archivos`.

## Para ir além

- O lado da janela dessa história está em [a janela](/pt/mods/mastermind/the-window/). O hub que carrega as operações está em [o hub](/pt/mods/mastermind/the-hub/).
- O mapa é só uma parte do que você vê. O chat abaixo dele está em [chat e prompts](/pt/mods/mastermind/chat-and-prompts/).
- A mesma janela também lista as vulnerabilidades conhecidas da pasta que você está olhando: [vulnerabilidades](/pt/mods/mastermind/vulnerabilities/).
- Nomeie os seus próprios servidores de memória em `MapSetup` e a estação `Memoria` deixa de ficar vazia. O tipo de configuração existe em `hooks/map/stations.ts`, mas o mod o entrega com todas as listas vazias.
