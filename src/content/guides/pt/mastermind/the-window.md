---
title: A janela
description: 'Como a janela do Narsil Mastermind é feita: um app Electron que lê o hub, mostra todas as conversas, mantém a página isolada e abre na tela em que você trabalha.'
route: mastermind
order: 4
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: app/main.cjs
  - repo: mastermind
    path: app/preload.cjs
  - repo: mastermind
    path: app/hub-client.cjs
  - repo: mastermind
    path: app/page-protocol.cjs
  - repo: mastermind
    path: app/daylight.cjs
  - repo: mastermind
    path: app/renderer/app.js
  - repo: mastermind
    path: hooks/window.ts
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: odd/tasks/window.md
---

## O que faz

A janela é onde você vê e decide. É um app Electron, em `app/`, e é a única parte do Mastermind com uma tela. Uma janela mostra todas as conversas que o hub conhece, com a que mais precisa de você na frente.

O README a descreve. O mapa mental ao vivo de uma sessão fica no alto do centro. Em volta ficam os painéis: Brief e Ideas à esquerda, Conversaciones ("Conversas"), Plan e Warnings à direita. O chat ocupa o resto do centro. Sobre o mapa, aparece um cartão para cada permissão ou pergunta à sua espera. No alto estão os limites do plano, o nível da Narsil e o estado do hub. A janela não tem barra de Arquivo, Editar ou Exibir: o código chama `Menu.setApplicationMenu(null)`.

Raramente você precisa abri-la. Uma conversa do app Claude a abre quando começa, e de novo na sua primeira mensagem, quando ela está fechada e o Electron está instalado ao lado do mod. A janela roda uma vez só: um segundo início "quits at once" (encerra na hora) (`app.requestSingleInstanceLock()` em `app/main.cjs`).

Cada um dos próximos guias trata de uma peça dela: o [mapa mental](/pt/mods/mastermind/mind-map/), o [chat e os prompts](/pt/mods/mastermind/chat-and-prompts/), os [cartões](/pt/mods/mastermind/permissions-and-questions/), os [painéis de plano e avisos](/pt/mods/mastermind/plan-and-warnings/), os [projetos](/pt/mods/mastermind/projects/) e a [voz](/pt/mods/mastermind/the-ear/). Este guia trata da janela como programa: em que ela roda, o que pode fazer e onde abre.

## Como funciona por dentro

### Ela só fala com o hub

A janela nunca toca numa sessão do Claude Code. Tudo o que ela mostra vem do [hub](/pt/mods/mastermind/the-hub/), e tudo o que você decide volta por meio do hub: o mod de cada sessão o lê no seu próximo batimento.

A página consulta de tempos em tempos: `app/renderer/app.js` define `POLL_MS = 1000` para a rodada de sessões e mapa, e `ASK_POLL_MS = 250` para os pedidos, "so a permission is read as soon as it arrives" (para que uma permissão seja lida assim que chega). A janela também bate para o hub a cada 3 segundos (`BEAT_MS` em `app/main.cjs`), que é como o hub sabe que a janela está aberta. O hub a conta como aberta por 10 segundos depois do último batimento.

### Dois mundos: a página e o processo principal

O Electron divide um app em um processo principal, que tem o Node e o sistema operacional, e uma página, que é uma página web. A janela mantém tudo o que é sensível no processo principal:

- O **processo principal** lê `hub.json`, guarda o token e a chave da janela, roda o terminal e o navegador, copia anexos, lê o registro do projeto e abre links.
- A **página** (`app/renderer/`) desenha as coisas e não tem como fazer nada além de pedir ao processo principal por uma curta lista de chamadas nomeadas.

A página é criada isolada, com o isolamento de contexto ligado e a integração com o Node desligada. São `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false` em `app/main.cjs`. O preload, `app/preload.cjs`, é a única saída da página. O cabeçalho dele diz isso: "the page's only way out: the sixteen calls of bridge.cjs, by name, and the voice" (a única saída da página: as dezesseis chamadas de bridge.cjs, por nome, e a voz). A página nunca guarda o token, a chave do Gemini nem a do Fish Audio; o cabeçalho acrescenta "the token, the Gemini and Fish Audio keys and every check stay in the main process" (o token, as chaves do Gemini e do Fish Audio e toda verificação ficam no processo principal).

Cada chamada é uma linha no preload:

```js
const call =
  (name) =>
  (...args) =>
    ipcRenderer.invoke(`hub:${name}`, ...args)
```

e o processo principal confere toda chamada antes de repassá-la. O README lista o que isso significa na prática: uma resposta é exatamente um allow, um deny com um motivo opcional, ou respostas em texto; `project` recebe só um id de sessão, nunca um caminho; a pasta de uma sessão só é usada quando é uma pasta nesta máquina, com a sua unidade, "never a network share, to whose server Windows would send your credentials" (nunca um compartilhamento de rede, para cujo servidor o Windows enviaria as suas credenciais).

### Uma página servida por um esquema próprio

Uma versão antiga carregava a página de `file:`. Isso deixava o `script-src 'self'` da página aceitar qualquer script do disco. `app/page-protocol.cjs` corrige isso: a página é servida sob `mastermind://app/`, e o tratador entrega só os arquivos de `app/renderer` e do xterm, por tipo de arquivo. O comentário do arquivo diz o motivo: "under this scheme 'self' is only what is served here" (sob este esquema, 'self' é só o que é servido aqui). O commit é `3f5c14b` (2026-12-13), "fix(app): serve the window's page from a scheme of its own, not from file:".

### Como a janela encontra o hub

`app/hub-client.cjs` lê `hub.json`, o arquivo que o hub escreve com a sua porta e o seu token, a cada requisição. Um hub que reiniciou com uma porta ou um token novo é encontrado sem reiniciar a janela. O cliente envia o token em `x-mastermind-token` e, quando tem uma, a chave da janela em `x-mastermind-window`. O README acrescenta que a janela "sends the token to a new port only after it answered `/health` as the hub" (só envia o token a uma porta nova depois que ela respondeu a `/health` como o hub).

A janela cria a sua chave uma vez e a guarda criptografada para o seu usuário do Windows, usando o `safeStorage` do Electron, num arquivo chamado `window-key`. Onde o sistema não consegue criptografar, a chave não é salva e dura enquanto a janela durar. Se outro programa registrou uma chave primeiro, a janela avisa e só consegue ler até o hub iniciar de novo.

### Onde ela abre

A janela abre maximizada na tela em que o app desktop do Claude está. `app/claude-screen.ps1` lê onde fica a janela do Claude, em pixels físicos, e a janela abre na tela mais próxima dela. Se o Claude está minimizado ou fechado, ou o localizador leva mais de 4 segundos, ela abre na tela que está sob o mouse. A janela tem a própria entrada na barra de tarefas, definida com `app.setAppUserModelId('narsil-mastermind')`, para que o Windows mostre o rosto da Narsil como ícone e não o do Electron.

### Clara de dia, escura à noite

Das 6:00 às 18:00 pelo relógio do PC a janela é clara, e no resto do dia é escura. `app/daylight.cjs` tem poucas linhas:

```js
/** Day runs from 6:00 until 18:00. */
const isDay = (hour) => hour >= 6 && hour < 18
```

Ele define `nativeTheme.themeSource` e confere de novo a cada minuto, de modo que os estilos, o mapa e a Narsil acompanham. O comentário do arquivo diz que a regra é a do narsil-skin e que as duas precisam mudar juntas "or the Narsils stop switching as one" (ou as Narsils deixam de trocar como uma só). `MASTERMIND_THEME=light` ou `dark` fixa um esquema, para capturas de tela.

### Como o mod a traz à tona

Quem inicia a janela é o mod, não o usuário. `hooks/window.ts` tem três funçõezinhas:

- `isWindowOpen` pergunta ao `GET /window` do hub, que diz se a janela bateu recentemente.
- `openWindow` inicia o Electron pelo `Start-Process` do PowerShell, a partir de `app\node_modules\electron\dist\electron.exe` na pasta do plugin, e não faz nada se esse arquivo não existe ou o sistema não é o Windows.
- `showWindow` pede ao hub que dê foco a esta conversa (`POST /focus`) e então inicia a janela se ela está fechada. Uma janela aberta vem para a frente nessa conversa, e uma fechada abre nela.

O modo de ideias e o modo orquestrador chamam `showWindow`, e é por isso que `/idea` e `/orquestar` trazem a janela à tona.

## Construa com o Claude

O exercício: uma janela Electron que lê um servidor local por meio de um preload trancado. Esse é o padrão que importa aqui, mais do que qualquer painel.

### Um prompt que você pode usar

O prompt a seguir foi escrito para este guia como sugestão. Não é o prompt da pessoa autora.

> Numa pasta `app/` do meu projeto, crie um pequeno app Electron (CommonJS, `main.cjs`, `preload.cjs`, `renderer/index.html`, `renderer/app.js`). A janela deve usar `sandbox: true`, `contextIsolation: true` e `nodeIntegration: false`, e não ter menu. A página não pode carregar de `file:`: sirva `renderer/` sob um esquema próprio `myapp://app/` com um tratador que só devolva arquivos dentro de `renderer/`, por extensão. A página recebe exatamente duas chamadas do preload: `sessions()` e `reply(id, decision)`, cada uma por `ipcRenderer.invoke`, e o processo principal valida que `decision` é `'allow'` ou `'deny'` antes de qualquer outra coisa. O processo principal lê `hub.json` (`{ port, token }`) de `%LOCALAPPDATA%\my-hub` a cada requisição e fala com `http://127.0.0.1:<port>`; a página nunca vê o token. A página consulta `sessions()` uma vez por segundo e desenha uma lista. Permita só uma instância do app. Não invente opções do Electron: confira a documentação do Electron para `protocol.handle`, `safeStorage` e `requestSingleInstanceLock`.

### O que conferir na resposta do Claude

1. As três preferências web estão definidas exatamente como pedido, e o preload usa `contextBridge.exposeInMainWorld`, não uma atribuição global.
2. O preload expõe só chamadas nomeadas. Não pode expor o próprio `ipcRenderer`.
3. O tratador do esquema recusa caminhos que saem de `renderer/`, incluindo segmentos `..`.
4. O token é lido no processo principal e nunca aparece em nenhum arquivo sob `renderer/`.
5. O processo principal valida o argumento de cada chamada, não só a página.
6. Um segundo início encerra, e o app não quebra quando `hub.json` não existe.

Se a resposta expuser uma função genérica de "invocar qualquer canal", peça que ela seja trocada por chamadas fixas.

### Como a pessoa autora pediu

Este foi registrado. A janela vem da ideia do conceito em `docs/project/PROJECT.md` (id `dzdprx`, marcada como feita):

> "Ventana del concepto: al centro el mapa mental de narsil-check con toda su funcionalidad; alrededor Brief, Files, Ideas, Plan, Next steps y Warnings; un cuadro de imagen conceptual o diagrama de flujo según el tipo de proyecto; y el chat con su cuadro de texto como en la app."

Tradução para o português: a janela do conceito: no centro, o mapa mental do narsil-check com toda a sua funcionalidade; em volta, Brief, Files, Ideas, Plan, Next steps e Warnings; uma caixa de imagem conceitual ou diagrama de fluxo conforme o tipo de projeto; e o chat com a sua caixa de texto como no app.

O passo 4 do plano o põe em ordem: "Ventana Electron con el diseño del concepto: mapa mental portado de narsil-check al centro; paneles Brief, Files, Ideas, Plan, Next steps, Warnings y Concepto/diagrama alrededor; chat abajo" (uma janela Electron com o desenho do conceito: o mapa mental portado do narsil-check no centro; painéis Brief, Files, Ideas, Plan, Next steps, Warnings e Conceito/diagrama em volta; o chat embaixo).

O registro de tarefas `odd/tasks/window.md` guarda a escolha da pessoa autora sobre como responder a uma permissão, como a sua spec S3:

> "Mostrarlos con botones (Recomendado)"

Tradução para o português: mostrá-los com botões (Recomendado). Essa opção, nas palavras do registro, era: a janela mostra cada permissão, inteira, e cada pergunta com as suas opções, e você responde com um clique ali. A entrada de log L1 registra a pessoa autora começando o passo com "Paso 4" ("Passo 4").

Duas coisas mudaram depois, e o README mostra o estado posterior: a espera de 30 segundos nessa opção acabou (o mod espera sem limite enquanto a janela está aberta, desde o commit `c246f4b`, 2026-12-06), e a suposição de "só tema escuro" virou clara de dia e escura à noite, com a ideia `saqezp` em `PROJECT.md`: "Ventana clara de día y oscura de noche, como todos los Narsil (claro de 6:00 a 18:00 por el reloj del PC)" (janela clara de dia e escura à noite, como todas as Narsils, clara das 6:00 às 18:00 pelo relógio do PC).

#### Reconstrução a partir do histórico de commits

A janela chegou num pull request de vários commits (2026-12-03), segundo `git log -- app/`: `c704f41` "feat(app): reach the hub from the main process and beat while the window is open", `008f509` "feat(window): port narsil-check's mind map drawing and board", `ee6a73e` "feat(window): lay out the concept around the live map and chat" e `9a436bc` "feat(window): answer permissions and questions with a click". O endurecimento veio depois: `3f5c14b` (o esquema próprio da página) e `5d443e4` (2026-12-13), "fix: take a reply or a message for a session only with the window's own key".

## Código de referência

Citado como está do [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). A saída da página, de `app/preload.cjs`:

```js
const { contextBridge, ipcRenderer, webUtils } = require('electron')

const call = name => (...args) => ipcRenderer.invoke(`hub:${name}`, ...args)

contextBridge.exposeInMainWorld('mastermind', {
  sessions: call('sessions'),
  events: call('events'),
  chat: call('chat'),
  asks: call('asks'),
  prompt: call('prompt'),
  decide: call('decide'),
  reply: call('reply'),
  ...
```

Como o mod pede à janela que mostre uma conversa, de `hooks/window.ts`:

```ts
export async function showWindow($: EngineInterface): Promise<Shown> {
  const sessionId = await hostSessionId($)
  if (sessionId && (await ensureHub($).catch(() => false))) {
    await hubFetch($, '/focus', { method: 'POST', body: { sessionId } })
  }
  if (await isWindowOpen($)) return 'open'
  return (await openWindow($).catch(() => false)) ? 'opening' : 'closed'
}
```

E a regra de instância única da janela, de `app/main.cjs`:

```js
if (!app.requestSingleInstanceLock()) app.quit()
```

## Erros comuns e como testar

- **Desligar o isolamento para simplificar a página.** Sem `sandbox` e `contextIsolation`, uma página que renderiza o texto do Claude poderia alcançar o Node. Mantenha o preload estreito.
- **Pôr o token na página.** Leia-o no processo principal e envie-o de lá.
- **Carregar a página de `file:`.** O `'self'` dela é o disco inteiro. Use um esquema próprio.
- **Abrir uma segunda cópia.** Duas janelas responderiam as duas às permissões. Pegue o bloqueio de instância única.
- **Acreditar que a janela precisa ficar aberta para o trabalho continuar.** Não precisa. Enquanto ela está fechada, as permissões e perguntas vão para o prompt habitual, e as sessões continuam rodando.
- **Iniciá-la sem o Electron instalado ao lado do mod.** `openWindow` retorna false sem `app\node_modules\electron\dist\electron.exe`. Rode `npm install` em `app/`.

Para testar: a janela tem a própria suíte, `node --test --test-timeout=8000 app/test/*.test.mjs`. Ela cobre, entre outros, `app/test/hub-client.test.mjs` para o cliente do hub e `app/test/daylight.test.mjs` para a regra de claro e escuro. Para uma conferência rápida a olho, abra a janela e olhe o estado do hub no alto: ele diz se a janela alcança o hub. `MASTERMIND_THEME=dark` mostra o esquema da noite durante o dia.

## Para ir além

- `app/main.cjs` documenta `MASTERMIND_SCREENSHOT=<file.png>`: a janela se desenha, salva a imagem e encerra, depois de `MASTERMIND_SCREENSHOT_DELAY_MS` (padrão 3000). É um jeito prático de testar o layout sem ficar olhando.
- Leia `app/renderer/app.js` para ver como a página decide qual sessão mostrar: ela abre na que mais precisa de você e só muda quando você escolhe outra ou pede por voz.
- O [próximo guia](/pt/mods/mastermind/mind-map/) trata do centro da janela: o mapa e as suas estações.
