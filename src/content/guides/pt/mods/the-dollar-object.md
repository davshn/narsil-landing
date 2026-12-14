---
title: O objeto $
description: As áreas da interface do motor que todo hook recebe, com suas assinaturas reais e onde o Narsil Mastermind usa cada uma.
route: mods
order: 2
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/register.tsx
  - repo: mastermind
    path: hooks/hub.ts
  - repo: mastermind
    path: hooks/window.ts
  - repo: mastermind
    path: hooks/work/register.ts
  - repo: mastermind
    path: hooks/boss/register.ts
  - repo: mastermind
    path: hooks/idea/register.ts
  - repo: mastermind
    path: types/index.d.ts
---

## O que faz

Todo hook recebe `$`, a interface do motor. Um mod não tem Node nem navegador, então `$` é a sua única forma de acessar o que está fora dele: a tela, seus dados salvos, o relógio, a rede, os processos, os arquivos, a sessão, o modelo, as ferramentas e os comandos.

Este guia é um mapa de `$`. Ele mostra qual área faz o quê, para que você possa pedir ao Claude a coisa certa e reconhecer uma chamada que não existe. Cada método aparece com a sua assinatura tal como o Claude Code 2.1.332 a declara e com o lugar onde o Narsil Mastermind o usa.

`$` tem mais do que o que está aqui (temas, configurações, agentes, telemetria e outros). O arquivo de declarações, `claude-code.d.ts`, documenta cada substantivo e cada método com seu comentário de documentação e um exemplo.

## Como funciona por dentro

Cada método de `$` é uma chamada que passa pelo host: ela é emitida como um evento, então os hooks de outros plugins podem vê-la, reescrevê-la ou recusá-la, e quase todos os métodos retornam uma promise. Os tipos vêm do módulo `claude-code`:

```ts
import type { EngineInterface } from 'claude-code'
```

Uma função auxiliar que recebe `$: EngineInterface` pode usar as mesmas chamadas que um hook.

| Área        | Para que serve                                                                                                 | Usado no Narsil Mastermind                                              |
| ----------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `$.ui`      | Toasts, notificações, linhas de log, a linha de status, painéis, a área de transferência, tabelas de elementos | não usado pelo Narsil Mastermind                                        |
| `$.store`   | Dados JSON mantidos entre sessões                                                                              | `hooks/hub.ts`, `hooks/register.tsx`                                    |
| `$.state`   | Valores nomeados para a sessão, lidos durante o desenho                                                        | por meio de `atom`, `read`, `update`: `hooks/work/register.ts` e outros |
| `$.clock`   | A hora e os temporizadores                                                                                     | `hooks/register.tsx`, `hooks/hub.ts`                                    |
| `$.process` | Comandos no host                                                                                               | `hooks/hub.ts`, `hooks/window.ts`, `hooks/register.tsx`                 |
| `$.http`    | Requisições de rede pelo host                                                                                  | `hooks/hub.ts`                                                          |
| `$.fs`      | Arquivos                                                                                                       | `hooks/idea/register.ts`, `hooks/window.ts`                             |
| `$.session` | O diretório, o id, o uso e as superfícies da sessão                                                            | `hooks/register.tsx`, `hooks/idea/register.ts`                          |
| `$.model`   | Completions avulsas                                                                                            | `hooks/register.tsx`, `hooks/suggest.ts`                                |
| `$.tool`    | Ferramentas que o modelo pode chamar                                                                           | `hooks/work/register.ts`, `hooks/boss/register.ts` e outros             |
| `$.command` | Comandos de barra                                                                                              | `hooks/register.tsx`                                                    |
| `$.mcp`     | Chamar as ferramentas de um servidor MCP conectado                                                             | não usado pelo Narsil Mastermind                                        |
| `$.prompt`  | A caixa de prompt e o envio de prompts                                                                         | `hooks/register.tsx`, `hooks/idea/register.ts`                          |
| `$.audio`   | Fala e som                                                                                                     | não usado pelo Narsil Mastermind                                        |
| `$.env`     | Variáveis de ambiente                                                                                          | `hooks/hub.ts`, `hooks/window.ts`, `hooks/register.tsx`                 |
| `$.plugin`  | O nome e a pasta do próprio plugin                                                                             | `hooks/hub.ts`, `hooks/window.ts`                                       |

## Construa com o Claude

Você não precisa decorar `$`. O que ajuda é saber qual área faz o quê, para descrever a sua ideia nesses termos e perceber uma chamada que não existe. Uma boa forma de trabalhar é pedir ao Claude um plano antes do código:

> Usando a skill plugin-authoring, quero que o meu mod do Claude Code `greeter` conte quantas sessões eu iniciei, mantenha esse número entre sessões, mostre-o em um toast quando uma sessão começar e responda a um comando `/greeter` com o mesmo número. Primeiro, diga quais áreas de `$` você usaria para cada parte e por quê. Depois, escreva o código, conferindo cada chamada com `claude-code.d.ts`.

A etapa do plano importa. Se o Claude disser que vai guardar o número em `$.state`, você já sabe que algo está errado: `$.state` termina com a sessão, e `$.store` é o que permanece. Perceber isso em uma frase sai mais barato do que encontrá-lo depois no código.

Quando o Claude escrever o código, confira:

1. Cada chamada de `$` aparece na tabela acima ou em `claude-code.d.ts`. Se você não encontrar uma chamada, pergunte ao Claude onde ela está declarada.
2. O número é lido e gravado com `$.store.get` e `$.store.set`.
3. O comando é registrado com `$.command.register` em `session.start` e respondido em um hook `command.run`.
4. As chamadas que podem falhar têm um `.catch`, ou o resultado delas é verificado (`isSent`, `isAnswered` e similares).

## Entenda cada área, com exemplos

Cada área abaixo tem algumas linhas escritas do jeito que o Claude as escreveria, e o que cada método retorna. Você não precisa memorizá-las: use-as para reconhecer o que o Claude escreve e para pedir a coisa certa.

### $.ui: o que a pessoa vê

```ts
$.ui.toast('Saved 3 notes')
$.ui.log('greeter: cache warmed', { to: 'debug' })
$.ui.status('greeter: 2 tool calls')
$.ui.status(undefined)

const sent = await $.ui.notify('Tests passed', { title: 'greeter' })
if (!sent.isSent) $.ui.log(`no notification: ${sent.reason}`)

const opened = await $.ui.open({ id: 'notes', title: 'Notes' })
if (!opened.isPlaced) $.ui.log(`pane waits: ${opened.reason}`)
```

- `toast(text, options?)` mostra uma pequena caixa por alguns segundos (`timeoutMs`, padrão 4000). Não afeta a transcrição nem o modelo.
- `log(text, options?)` acrescenta à transcrição uma linha esmaecida que o modelo não lê ou, com `{ to: 'debug' }`, escreve apenas no log de depuração.
- `status(text | undefined)` fixa uma linha para este plugin sob o prompt; `undefined` a remove.
- `notify(text, options?)` dispara uma notificação nativa pelo canal da própria pessoa e resolve `{ isSent: true, channel }` ou `{ isSent: false, reason }`.
- `open(pane)` abre um painel que o plugin então desenha com um hook `ui.render` em `{ component: 'Pane' }`. Resolve `{ isPlaced: true }` ou `{ isPlaced: false, reason }`.
- `copy({ text, surface })` coloca o texto na área de transferência da superfície indicada e resolve `{ isCopied: true }` ou `{ isCopied: false, reason }`. Um tratador de toque passa `e.surface`.
- `resolve(e)` retorna a tabela de elementos (`Box`, `Text`, `Button` e outros) da superfície em que um hook `ui.render` desenha. O guia "Superfícies" trata disso.

O Narsil Mastermind não chama `$.ui` em nenhum momento: ele mostra a sua interface em uma janela Electron própria, não nas superfícies do Claude Code (veja "Superfícies"). Todos os exemplos desta seção seguem os exemplos do arquivo de declarações.

### $.store: dados entre sessões

```ts
const runs = Number((await $.store.get('runs')) ?? 0) + 1
await $.store.set('runs', runs)

const old = (await $.store.keys()).filter((key) => key.startsWith('day:'))
for (const key of old) await $.store.delete(key)
```

- `get(key)` resolve o valor ou `undefined`. O tipo é `unknown`, então verifique ou converta.
- `set(key, value)` armazena dados JSON. Um `Date` volta como sua string ISO, e um campo `undefined` é descartado. Rejeita uma função, uma referência circular ou um armazenamento com mais de 4 MiB de JSON no total.
- `keys()` resolve todas as chaves na ordem de inserção; `delete(key)` remove uma.

O armazenamento é um arquivo JSON próprio do plugin, no diretório de configuração do Claude Code do usuário. O Narsil Mastermind guarda duas coisas ali: o token com que o seu hub é assinado e os pontos de experiência da Narsil. Em `hooks/hub.ts`, `hubToken` lê o token salvo com `$.store.get('hubToken')` e, quando não há nenhum, reivindica um com `$.store.set('hubToken', id, { ifVersion: 0 })`, de modo que duas sessões que começam ao mesmo tempo terminem com o mesmo token; `set` resolve `{ isSet }`, e `ifVersion: 0` só grava enquanto a chave não existe. Em `hooks/register.tsx`, `session.start` restaura os pontos com `$.store.get`. O Narsil Mastermind não chama `$.store.keys()` nem `$.store.delete()`.

### $.state: valores para desenhar

`$.state` guarda valores nomeados para a sessão. Eles sobrevivem a uma recarga a quente do código do mod, e um hook `ui.render` que lê um deles é desenhado de novo quando ele muda, sem chamar `$.ui.invalidate`. Cada valor é declarado no contrato do mod (`types/index.d.ts`) em `PluginState`.

As chamadas diretas recebem uma referência cujos `plugin` e `key` são literais:

```ts
const ref = { plugin: 'greeter', key: 'calls' } as const

const held = await $.state.get(ref)
await $.state.set(ref, (held.value ?? 0) + 1, { ifVersion: held.version })
```

`get` resolve `{ value, version }` (`undefined` na versão 0 quando nunca foi gravado). `set` com `ifVersion` só grava enquanto o valor estiver nessa versão. O Narsil Mastermind usa, em vez disso, os auxiliares de `claude-code`, que fazem isso por você:

```ts
import { atom, read, update } from 'claude-code'

const calls = atom({ plugin: 'greeter', key: 'calls' } as const, 0)

const now = await read($, calls)
await update($, calls, (n) => n + 1)
```

A diferença que importa: `$.state` dura a sessão e `$.store` dura entre sessões. Para manter um valor de estado depois que a sessão termina, grave-o também em `$.store`. Um hook de desenho nunca grava estado (`$.state.set` durante o desenho é recusado); grave a partir de um tratador de toque ou de outro evento. O Narsil Mastermind declara todo o seu estado em `types/index.d.ts` em `PluginState['narsil-mastermind']` (`idea`, `boss`, `work` e `proposals`) e cria cada valor com `atom` no topo do arquivo que o possui, por exemplo `hooks/work/register.ts`, com uma opção `shape` que nomeia o formato do valor para que uma recarga consiga lidar com valores que uma versão mais antiga guardou.

### $.clock: hora e temporizadores

```ts
const startedAt = await $.clock.now()
await $.clock.sleep(500)

const once = $.clock.after(10_000, () => $.ui.toast('Ten seconds in'))
const tick = $.clock.every(2000, () => $.ui.status('still here'))
once.cancel()
tick.cancel()
```

`now()` resolve os milissegundos desde a época Unix. `sleep(ms, options?)` espera e aceita um `signal`. `after(ms, fn)` e `every(ms, fn)` retornam um temporizador com `cancel()`. Uma recarga a quente cancela os temporizadores pendentes. O Narsil Mastermind inicia o seu primeiro relatório com `$.clock.after(0, ...)` e um pulso a cada 5 segundos com `$.clock.every(5000, ...)` em `session.start`, e espera o seu hub subir com `$.clock.sleep(250)` em `hooks/hub.ts`.

### $.process, $.http, $.env, $.plugin: o host

```ts
const { exitCode, stdout } = await $.process.run(['git', 'status', '--short'], { timeoutMs: 5000 })
const { ok, status, text } = await $.http.fetch('https://example.com/status')
const home = await $.env.get('HOME')
const script = `${$.plugin.root}/scripts/hello.sh`
```

- `process.run(argv, init?)` executa um comando pelo seu vetor de argumentos, sem shell, e resolve `{ exitCode, stdout, stderr }` para qualquer código de saída. `init` aceita `cwd`, `env`, `stdin` e `timeoutMs` (30 s por padrão).
- `http.fetch(url, init?)` passa pelo host e resolve `{ status, ok, headers, text }`. `init` aceita `method`, `headers`, `body`, `auth` e `socketPath`.
- `env.get(name)` resolve a variável ou `undefined`. O nome precisa ser um literal de string, para que o validate possa listar o que o módulo lê.
- `plugin.root` é a pasta do plugin (absoluta) e `plugin.name`, o nome no manifesto. Os dois são strings simples, não chamadas.

O Narsil Mastermind lê o estado do seu repositório com `gh` e `git` por meio de `$.process.run` em `hooks/register.tsx`, e fala com o seu hub local (`127.0.0.1`, porta 47290) com `$.http.fetch` em `hooks/hub.ts`. Ele lê `OS` com `$.env.get` antes de iniciar o hub e monta o caminho do script do hub a partir de `$.plugin.root`. Um processo que precisa sobreviver à sessão é iniciado desvinculado pelo `Start-Process` do PowerShell com `$.process.run`, porque um filho de `$.process.spawn` morre junto com o mod.

### $.fs: arquivos

```ts
const path = `${await $.session.cwd()}/notes.json`
if (await $.fs.exists(path)) {
  const notes = JSON.parse(await $.fs.read(path)) as unknown
  await $.fs.write(path, JSON.stringify(notes, null, 2))
}
const entries = await $.fs.list(await $.session.cwd())
```

`read(path)` resolve o texto (ou os bytes, com `{ as: 'bytes' }`) e rejeita quando o arquivo não existe ou tem mais de 4 MiB. `write(path, text)` cria o arquivo e seus diretórios. `exists(path)` e `list(path?)` fazem o que o nome diz; cada entrada de `list` tem `name`, `kind`, `size`, `mtimeMs` e `isLink`. O facilitador de projetos do Narsil Mastermind, em `hooks/idea/register.ts`, lê e grava o registro do projeto `docs/project/project.json` com `$.fs.exists`, `$.fs.read` e `$.fs.write`, na pasta de `$.session.root()`.

### $.session: a própria sessão

```ts
const cwd = await $.session.cwd()
const id = await $.session.id()
const usage = await $.session.usage()
const inApp = (await $.session.surfaces()).some((s) => s !== 'terminal')
```

`cwd()` é o diretório em que a sessão roda, `id()` é o seu id, `usage()` informa quando ela começou e o quanto a janela de contexto está cheia, e `surfaces()` lista todas as superfícies em que ela desenha. O Narsil Mastermind lê `cwd()` e `usage()`, e também `$.session.repo()` (se a pasta está em um repositório), `$.session.root()` e `$.session.messages()` (para reconstruir o seu chat depois de uma recarga); ele não chama `id()` nem `surfaces()`, e obtém o id da sessão do app desktop da variável de ambiente `CLAUDE_CODE_HOST_SESSION_ID`.

### $.model: completions

```ts
const reply = await $.model.complete({
  model: 'haiku',
  system: 'Answer in one line.',
  prompt: 'Name a color.',
  maxTokens: 50,
})
const color = reply.isAnswered ? reply.text : `no answer: ${reply.reason}`

const forked = await $.model.fork({ prompt: 'Summarize this session in one sentence.' })
```

`complete` executa uma completion sem ferramentas e sem histórico e sempre resolve um resultado: `isAnswered` com `text`, ou `isAnswered: false` com um `reason`. `fork` executa uma completion sem ferramentas sobre a própria transcrição da sessão. As duas contam para o custo da sessão. O Narsil Mastermind usa `$.model.complete` com o Haiku para adivinhar a sua próxima mensagem (`hooks/suggest.ts`) e para escrever o resumo curto que é lido em voz alta (`hooks/register.tsx`); ele não chama `$.model.fork`.

### $.tool e $.command: o que o modelo e a pessoa podem chamar

```tsx
on('session.start', async ($, e, next) => {
  await $.command.register({
    name: 'notes',
    description: 'Show the notes count',
    argumentHint: 'clear',
  })
  await $.tool.register({
    name: 'add_note',
    description: 'Add a note to the list.',
    inputSchema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] },
  })
  return next(e)
})

on('command.run', { command: 'notes' }, async ($, e) => {
  const count = Number((await $.store.get('count')) ?? 0)
  return { text: e.args.trim() === 'clear' ? 'Cleared.' : `${count} notes` }
})

on('tool.call', { tool: 'mcp__greeter__add_note' }, async ($, e) => {
  const text = (e as unknown as { text?: unknown }).text
  if (typeof text !== 'string') return { deny: 'A note needs text.' }
  return { result: `Added: ${text}` }
})
```

`command.register` declara `/<name>`; um hook `command.run` em `{ command: '<name>' }` responde a ele com `{ text }`. `tool.register` declara uma ferramenta chamada `mcp__<plugin>__<name>`; um hook com esse nome responde a ela, com `{ result }` ou `{ deny }`: o arquivo de declarações diz para responder a partir de `tool.run`, que fica atrás da checagem de permissão, enquanto `tool.call` responde antes dela. Os dois registram a partir de `session.start`. O Narsil Mastermind registra suas ferramentas assim: `hooks/work/register.ts` registra `set_warnings` com `$.tool.register` e `setWarnings` responde a ela com `{ result }` ou `{ deny }`, a partir de um hook `tool.run` em `hooks/register.tsx`; `hooks/boss/register.ts` registra `orchestrator_mode` do mesmo modo. O exemplo acima usa `tool.call` só para ficar curto.

### $.mcp, $.prompt, $.audio

```ts
const result = await $.mcp.call('example-server', 'list_items', { limit: 5 })
await $.prompt.fill({ text: 'Run the tests again' })
await $.prompt.submit({ text: 'List the files changed today' })
await $.audio.speak('Done')
```

- `mcp.call(server, tool, args?)` chama uma ferramenta em um servidor MCP conectado usando a própria conexão do motor e resolve blocos `content` e `isError`. O Narsil Mastermind não usa `$.mcp`.
- `prompt.fill({ text })` coloca texto na caixa de prompt como rascunho. O Narsil Mastermind não usa isso.
- `prompt.submit({ text })` enfileira um prompt que inicia seu próprio turno assim que a sessão fica ociosa. O Narsil Mastermind usa isso para entregar à sessão os prompts que você dita na janela dele, e o comando `/idea` do facilitador também o usa (`hooks/register.tsx`, `hooks/idea/register.ts`).
- `audio.speak(text)` fala com o sintetizador da plataforma. O Narsil Mastermind não usa isso: a voz dele roda na janela própria.

## Erros comuns e como testar

- **Tratar `$.state` como permanente.** Ele termina com a sessão. Persista por meio de `$.store`.
- **Gravar estado durante o desenho.** `$.state.set` dentro de um hook `ui.render` é recusado. Grave a partir de `onPress` ou de outro evento.
- **Chaves de estado ou nomes de variáveis calculados.** `plugin` e `key` em uma referência de estado, e o nome passado para `$.env.get`, precisam ser literais no código-fonte.
- **Ignorar as formas dos resultados.** `$.model.complete`, `$.ui.notify`, `$.ui.open` e `$.ui.copy` resolvem um resultado que diz se funcionou, em vez de rejeitar. Verifique `isAnswered`, `isSent`, `isPlaced` ou `isCopied`.
- **Esquecer que as chamadas podem falhar.** O Narsil Mastermind envolve as chamadas opcionais em `.catch(() => undefined)` para que uma falha não interrompa um hook.

`claude plugin validate` lista todas as chamadas a `$` que o módulo faz (`calls: $.state.get, $.ui.toast, ...`), as chaves de estado que ele lê e grava e os nomes de variáveis de ambiente que usa. A verificação de tipos com o arquivo de declarações detecta um nome de método ou um argumento errado antes que uma sessão carregue o mod.

## Para ir além

- `hooks/register.tsx` do Narsil Mastermind: `session.start` usa `$.command.register`, `$.store.get`, `$.clock.after` e `$.clock.every`, e inicia cada parte com uma função que registra as suas ferramentas.
- `hooks/hub.ts`: `$.store.get` e `$.store.set` com `ifVersion`, `$.http.fetch`, `$.process.run` e `$.env.get` em um só lugar.
- `hooks/work/register.ts`: `$.tool.register`, `atom`, `read` e `update`, e as respostas `{ result }` e `{ deny }` de `setWarnings`.
- `types/index.d.ts`: as declarações de `PluginState` por trás de cada `atom`.
