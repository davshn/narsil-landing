---
title: O que é o Narsil Mastermind
description: 'As três partes do Narsil Mastermind (o mod, o hub e a janela), como instalá-lo e quais mods anteriores da pessoa autora ele substitui.'
route: mastermind
order: 1
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: .claude-plugin/plugin.json
  - repo: mastermind
    path: .claude-plugin/marketplace.json
  - repo: mastermind
    path: hooks/hooks.json
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: odd/tasks/retire-boss-idea.md
---

## O que faz

O Narsil Mastermind é um assistente de voz para o Claude Code, para uma só pessoa no Windows. As primeiras linhas do README dizem para que serve: a partir de uma janela, ele orquestra o trabalho entre repositórios, facilita projetos e aprova permissões e responde às perguntas do Claude por voz. Todo o trabalho continua acontecendo no Claude Code, na sua assinatura do Claude. O Mastermind não acrescenta nenhum modelo próprio para o trabalho e não pede chave de API da Anthropic.

Ele tem três partes, e a tabela de estrutura do README diz onde mora cada uma:

| Parte    | Onde                        | O que faz                                                                                                                       |
| -------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| O mod    | `.claude-plugin/`, `hooks/` | Roda dentro de cada sessão do Claude Code e a reporta, espera a sua decisão sobre permissões e perguntas, envia o que você diz. |
| O hub    | `hub/server.mjs`            | Um servidor local por computador, só em `127.0.0.1`. Os mods reportam a ele e a janela lê dele.                                 |
| A janela | `app/`                      | Um app Electron: o mapa mental ao vivo, os painéis, o chat, um cartão para cada permissão ou pergunta, e a voz.                 |

Os próximos guias tratam delas uma a uma: [o hub](/pt/mods/mastermind/the-hub/), [os relatórios de sessão](/pt/mods/mastermind/session-reports/) (o que o mod envia) e [a janela](/pt/mods/mastermind/the-window/). O resto da trilha cobre os recursos que ficam por cima: o [mapa mental](/pt/mods/mastermind/mind-map/), o [chat](/pt/mods/mastermind/chat-and-prompts/), as [permissões e perguntas](/pt/mods/mastermind/permissions-and-questions/), a voz ([o ouvido](/pt/mods/mastermind/the-ear/), o [ditado](/pt/mods/mastermind/dictation/), a [leitura em voz alta](/pt/mods/mastermind/reading-aloud/), a [aprovação por voz](/pt/mods/mastermind/approving-by-voice/)), os [projetos](/pt/mods/mastermind/projects/), o [orquestrador](/pt/mods/mastermind/orchestrator/), o [plano e os avisos](/pt/mods/mastermind/plan-and-warnings/), as [vulnerabilidades](/pt/mods/mastermind/vulnerabilities/), os [níveis e o humor da Narsil](/pt/mods/mastermind/narsil-levels-and-mood/) e as [chaves e a privacidade](/pt/mods/mastermind/keys-and-privacy/).

### O que ele substitui

O Mastermind agora reúne os recursos dos mods anteriores da pessoa autora, que foram aposentados. As regras do orquestrador (`/orquestar`) e o facilitador de projetos (`/idea`) estão nos guias do [orquestrador](/pt/mods/mastermind/orchestrator/) e dos [projetos](/pt/mods/mastermind/projects/). O mapa mental, as vulnerabilidades, os níveis da Narsil, a lista de conversas e o ouvinte da voz estão nos guias do [mapa mental](/pt/mods/mastermind/mind-map/), das [vulnerabilidades](/pt/mods/mastermind/vulnerabilities/), dos [níveis e do humor da Narsil](/pt/mods/mastermind/narsil-levels-and-mood/) e do [ouvido](/pt/mods/mastermind/the-ear/).

Se um mod antigo que também oferece `/idea` e `project_mode` ainda estiver instalado ao lado do Mastermind, os dois respondem aos mesmos comandos. Desinstale o antigo.

## Como funciona por dentro

### Uma sessão, um mod, um hub

Toda conversa do Claude Code carrega o mod. O mod não desenha nada. Ele envia ao hub o que acontece na sua sessão e aplica o que o hub devolve. A janela nunca fala com o Claude Code; ela fala com o hub. Essa divisão é o desenho inteiro:

```text
Sessão do Claude Code ──(mod)──▶ hub em 127.0.0.1 ◀── janela (Electron)
   várias delas                  um por computador       uma
```

Como o hub é um processo por computador, uma janela pode mostrar todas as conversas ao mesmo tempo, e uma conversa continua funcionando com a janela fechada.

### O que o mod faz em cada sessão

O README lista isso, e vale a pena ler os títulos como um mapa de recursos. Cada sessão:

- inicia o hub se ele não estiver no ar, e reporta a sessão a cada 5 segundos;
- transforma cada chamada de ferramenta numa operação no mapa mental da sessão;
- alimenta o chat com as suas mensagens e as respostas do Claude;
- espera o seu sim ou não nas permissões e perguntas enquanto a janela está aberta;
- envia os prompts que você dita, como se você os tivesse digitado;
- reporta o que o painel de Avisos lê: limites de uso, o estado do relatório, as verificações dos pull requests.

### Instalação

O README dá uma linha, para rodar no Claude Code, no Windows, com o Node.js instalado:

```text
/plugin install narsil-mastermind --marketplace davshn/narsil-mastermind
```

Isso dá o mod e o hub. A janela é um passo à parte: ela precisa do Electron, do node-pty e do xterm.js instalados uma vez ao lado do mod, e então iniciados.

```text
cd app
npm install
npm start
```

O README acrescenta que, se o npm deixar de fora o binário do Electron, `node node_modules/electron/install.js` o baixa. Uma conversa do app Claude abre a janela sozinha quando o Electron está instalado ao lado do mod; o [guia da janela](/pt/mods/mastermind/the-window/) diz quando. Para conferir a instalação, digite `/mastermind` numa sessão: ele responde se o hub está no ar.

### Só no Windows

O mod inicia o hub pelo PowerShell, a janela lê a tela em que o app Claude está com um script do PowerShell, e a voz usa o reconhecedor de fala do Windows. O código confere isso: `hooks/hub.ts` retorna sem iniciar nada a menos que o `OS` do ambiente seja `Windows_NT`. O resumo do projeto diz o mesmo com as próprias palavras, "Solo yo, en mi PC con Windows" ("Só eu, no meu PC com Windows").

### Quem decide o quê

O README e o resumo declaram as regras que dão forma ao que você verá nos outros guias:

- Aprobar por voz "exige una palabra de confirmación distinta y leer en voz alta qué se aprueba": aprovar por voz exige uma palavra de confirmação distinta e que o app leia em voz alta o que está sendo aprovado.
- O hub é local e recusa toda requisição sem o seu token.
- O orquestrador nunca faz push, abre um pull request nem faz merge sem você.

## Construa com o Claude

O exercício útil para este primeiro guia é o esqueleto: um plugin do Claude Code que carrega em toda sessão. Peça ao Claude a menor versão do mod e leia a resposta comparando-a com os próprios arquivos de manifesto do Mastermind.

### Um prompt que você pode usar

O prompt a seguir foi escrito para este guia como sugestão. Não é o prompt da pessoa autora.

> Crie um plugin do Claude Code chamado `my-assistant` na pasta `E:\Projects\my-assistant`. Ele precisa de `.claude-plugin/plugin.json` (nome, versão, descrição, autor, licença MIT), de um `.claude-plugin/marketplace.json` que liste o plugin com `"source": "./"` e de um `hooks/hooks.json` que carregue um módulo, `./register.tsx`. O módulo registra um comando de barra `/my-assistant` que responde uma linha de texto. Antes de escrever qualquer coisa, consulte a skill `plugin-authoring` para a API exata de hooks e comandos; não invente chamadas. Depois mostre como instalá-lo a partir do marketplace local e como rodar o teste dele com `claude plugin test .`.

### O que conferir na resposta do Claude

1. O manifesto do plugin e o arquivo do marketplace são dois arquivos separados, e a entrada do marketplace aponta para a pasta do plugin com `"source": "./"`.
2. `hooks/hooks.json` lista os módulos sob uma chave `modules`, e o comando é registrado em `session.start`, não na hora do import.
3. A resposta do comando de barra volta como `{ text }`, do jeito que o `/mastermind` do Mastermind faz.
4. Nada precisa de rede, de chave nem de servidor nesta primeira versão.
5. O comando de instalação nomeia um marketplace, como em `--marketplace owner/repo`, e o Claude não inventa flags.

Se algo estiver errado, diga o que você viu: "o comando aparece duas vezes na lista", e deixe o Claude rastrear.

### Como a pessoa autora pediu

Este foi registrado. `docs/project/PROJECT.md` no narsil-mastermind guarda o resumo do projeto que a pessoa autora escreveu com o facilitador. O problema:

> "El trabajo está repartido en tres piezas: narsil-boss orquesta desde una conversación de texto, narsil-idea facilita proyectos desde otro mod, y la voz depende de que la app de Claude esté al frente. No puedo dirigir varias conversaciones ni aprobar permisos sin tocar el mouse."

Tradução para o português: o trabalho está dividido em três peças: o narsil-boss orquestra a partir de uma conversa de texto, o narsil-idea facilita projetos a partir de outro mod, e a voz depende de o app Claude estar na frente. Não consigo dirigir várias conversas nem aprovar permissões sem tocar no mouse.

E o objetivo:

> "Una sola app de escritorio de asistente de voz que reemplaza a narsil-boss y a narsil-idea: orquesta con las reglas de narsil-boss (...), facilita proyectos con las acciones de narsil-idea (...), escucha siempre, aprueba por voz los permisos y responde las preguntas de Claude. Todo el trabajo sigue ocurriendo en Claude Code con mi suscripción."

Tradução para o português: um único app de desktop de assistente de voz que substitui o narsil-boss e o narsil-idea: orquestra com as regras do narsil-boss, facilita projetos com as ações do narsil-idea, escuta sempre, aprova permissões por voz e responde às perguntas do Claude. Todo o trabalho continua acontecendo no Claude Code, na minha assinatura. As reticências marcam listas entre parênteses omitidas aqui.

O plano do resumo tem dez passos numerados, do passo 1, "Repo y esqueleto: repo narsil-mastermind con tres partes: el mod, el hub y la app Electron" (o repositório e o seu esqueleto: o mod, o hub e o app Electron), até o último passo, que aposenta os mods anteriores.

#### Reconstrução a partir do histórico de commits

Os primeiros commits (2026-12-03) mostram o esqueleto entrando como o resumo o descreve: `9e8e71c` "chore: initial commit", `a49e294` "feat: add mod, hub and window skeleton" e `9515e24` "chore: add MIT license". O hub, o mod e a janela chegam depois como pull requests separados.

## Código de referência

Estes são os manifestos reais, citados como estão do [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT).

`.claude-plugin/plugin.json`:

```json
{
  "name": "narsil-mastermind",
  "version": "0.1.0",
  "description": "A voice assistant for Claude Code: orchestrates sessions, facilitates projects and approves by voice from one window",
  "author": { "name": "Davshn" },
  "license": "MIT",
  "types": "./types/index.d.ts"
}
```

`.claude-plugin/marketplace.json`:

```json
{
  "name": "narsil-mastermind",
  "description": "Narsil Mastermind, a voice assistant for Claude Code",
  "owner": { "name": "Davshn" },
  "plugins": [{ "name": "narsil-mastermind", "source": "./" }]
}
```

`hooks/hooks.json`:

```json
{ "modules": ["./register.tsx"] }
```

Tudo o que o mod faz pende desse único módulo, `hooks/register.tsx`, que por sua vez registra o facilitador de projetos, o orquestrador e os avisos do próprio Claude. A entrada `types` aponta para um `types/index.d.ts` local, de modo que um editor conhece a API do motor enquanto você escreve hooks.

## Erros comuns e como testar

- **Esperar a janela depois da linha de instalação.** A linha de instalação dá o mod e o hub. A janela precisa de `npm install` e `npm start` em `app/` uma vez, a menos que uma conversa do app Claude a abra para você.
- **Rodar em outro sistema.** O hub e a janela iniciam pelo PowerShell; em qualquer sistema que não seja o Windows, o mod não os inicia.
- **Instalar os mods antigos ao lado e manter os dois.** Se um mod antigo que também oferece `/idea` e `project_mode` ainda estiver instalado, os dois respondem a eles. Desinstale um.
- **Achar que a janela é onde o trabalho acontece.** Não é. Fechá-la não interrompe uma sessão; só significa que as permissões e perguntas voltam ao prompt habitual do Claude Code.

Para testar: numa sessão do Claude Code, digite `/mastermind`. Com o hub no ar, ele responde "Narsil Mastermind: the hub is up at 127.0.0.1:47290." Quando está fora do ar, diz que volta a iniciar no próximo batimento. Os testes do próprio mod rodam com `claude plugin test .` no repositório.

## Para ir além

- Leia `docs/project/PROJECT.md` de ponta a ponta. É um exemplo prático de registro de projeto: resumo, ideias com o seu estado (feita, descartada, aberta), plano e próximos passos.
- O próximo guia, [o hub](/pt/mods/mastermind/the-hub/), explica o processo com o qual todo o resto conversa: a porta, o token e por que ele recusa a maioria das requisições.
