---
title: Permissões e perguntas
description: 'Como o mod espera a resposta da janela às permissões e perguntas do Claude sem limite de tempo enquanto a janela está aberta, volta ao prompt habitual e mantém o hub fora de alcance.'
route: mastermind
order: 7
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/register.tsx
  - repo: mastermind
    path: hooks/hub-guard.ts
  - repo: mastermind
    path: hooks/attachments.ts
  - repo: mastermind
    path: hooks/label.ts
  - repo: mastermind
    path: hooks/attachments.test.ts
  - repo: mastermind
    path: hooks/register.test.tsx
  - repo: mastermind
    path: app/renderer/asks.js
  - repo: mastermind
    path: app/renderer/cards.js
  - repo: mastermind
    path: hub/server.mjs
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: odd/tasks/mod-bridge.md
  - repo: mastermind
    path: odd/tasks/window.md
---

## O que faz

O Claude Code lhe pergunta coisas. Uma permissão: "posso rodar este comando?" Uma pergunta: "qual opção você quer?" Normalmente cada uma espera por você no terminal ou no app Claude, e você precisa estar lá.

Com o Narsil Mastermind, enquanto a janela dele está aberta, toda permissão e toda pergunta de todas as sessões também aparece como um **cartão** sobre o mapa mental. Um cartão de permissão mostra a sessão, a ferramenta e tudo o que você está aprovando, com `Permitir` ("Permitir") e `Denegar` ("Negar"). Um cartão de pergunta mostra cada pergunta com as suas opções e um campo para outra resposta, e `Responder` ("Responder") fica disponível quando toda pergunta tem uma resposta. Os dois cartões dizem `sin límite` ("sem limite"): a sessão espera enquanto a janela estiver aberta.

Três coisas para saber:

- Você pode responder pelo cartão, sem limite de tempo. A voz também pode responder, que é a [aprovação por voz](/pt/mods/mastermind/approving-by-voice/). Este guia trata do lado que espera.
- Se a janela fecha, a sessão para de esperar e o prompt habitual do Claude aparece. Com a janela fechada desde o começo, o prompt habitual aparece na hora.
- Algumas chamadas nunca são oferecidas à janela: as que tocam o próprio hub.

## Como funciona por dentro

Quem espera é o mod. A janela só responde por meio do hub ([o hub](/pt/mods/mastermind/the-hub/)). Uma permissão é decidida no hook `classic.PermissionRequest`, uma pergunta em `tool.call`.

### A permissão, passo a passo

O hook dispara quando o Claude Code está prestes a lhe perguntar, depois de aplicadas as suas regras e o seu modo. A ordem das verificações do mod em `hooks/register.tsx` é:

1. **Um arquivo que a janela anexou.** Um `Read` de um arquivo na pasta de anexos é permitido sem perguntar. Veja a regra dos anexos abaixo.
2. **O resumo.** `permissionSummary` monta o que você aprovaria: para um comando de shell sozinho, o comando; para qualquer outra coisa, o nome da ferramenta e toda a entrada como JSON. Se não couber em 2000 caracteres, não há resumo. O prompt habitual decide, nunca uma janela ou uma voz que viu uma parte. O comentário diz o motivo: "a yes approves all of the input, so all of it is shown" (um sim aprova toda a entrada, então toda ela é mostrada).
3. **A ferramenta de pergunta.** `AskUserQuestion` tem a própria permissão, que fica com o prompt do Claude. As respostas dela são pedidas em `tool.call`, então um allow da janela aqui a aprovaria sem resposta.
4. **A guarda do hub.** Uma chamada que nomeia os arquivos ou a porta do próprio hub vai para o prompt habitual. Veja abaixo.
5. **A espera.** Só agora `askByVoice` roda. O nome é antigo: ele serve ao cartão e à voz igualmente.

### A espera

`askByVoice` pergunta ao hub se a janela está aberta (`GET /window`). A janela bate a cada 3 segundos, e o hub a conta como aberta por 10 segundos depois do último batimento. Se não está aberta, a resposta é `undefined` e o prompt habitual aparece.

Se está aberta, o mod envia o pedido (`POST /asks`, com `openEnded: true`, que diz à janela que não há contagem regressiva) e pergunta ao hub em **rodadas de 25 segundos** (`GET /asks/<id>?wait=25000`, já que o hub responde em no máximo 30 segundos). Entre as rodadas, confere se a janela ainda está aberta e se o turno ainda roda. O laço para quando uma destas coisas acontece:

- O pedido é respondido.
- A janela fecha.
- O turno termina.

Aconteça o que acontecer, o pedido é retirado com `DELETE /asks/<id>` num `finally`. Enquanto espera, a sessão reporta `waiting`, então a linha da conversa na janela diz `TE NECESITA` ("precisa de você").

### O que conta como resposta

Só uma resposta simples decide. Para uma permissão, a resposta precisa ser exatamente `allow` ou `deny`. Um deny leva um motivo; se a resposta não tem nenhum, ele recebe `Denied by voice in Narsil Mastermind.`, e o Denegar da própria janela envia `Denied from the Narsil Mastermind window.`. Qualquer outra coisa, como uma resposta de outro formato, um hub fora do ar ou um lento, é `undefined`, e o prompt habitual aparece. Uma falha nunca vira um allow.

Para uma pergunta, as respostas precisam cobrir **toda** pergunta feita, cada uma com texto, e nada mais. A resposta volta como o resultado da ferramenta, `{ result: { questions, answers } }`, e o diálogo do motor nunca abre. Uma resposta a uma pergunta que ninguém fez, ou uma que deixa alguma de fora, abre o diálogo habitual.

### O que o hub deixa responder

O hub responde a uma permissão só para uma requisição que leve a chave da janela (`POST /asks/<id>/reply`). O token sozinho, que toda sessão tem, não responde nada nem enfileira nada. Os mods assinam as suas requisições, e o hub se prova nas suas respostas, de modo que um programa que tomou a porta do hub enquanto nenhum hub rodava não aprende nenhum token e não pode responder pelo hub. Uma resposta sem a prova conta como um hub fora do ar, e o prompt habitual aparece.

São segredos locais, e nenhum guia aqui pede que você digite um:

- **O token** é criado uma vez, guardado no armazenamento do mod e escrito pelo hub em `hub.json` na sua pasta de estado (`%LOCALAPPDATA%\narsil-mastermind` por padrão). Nunca sai do computador. O README não descreve um comando de rotação.
- **A chave da janela** é criada uma vez pela janela e guardada criptografada para o seu usuário do Windows (`window-key` na pasta de dados da própria janela). O hub guarda só o hash dela e a esquece quando encerra.
- As chaves dos serviços de voz são outro assunto: [chaves e privacidade](/pt/mods/mastermind/keys-and-privacy/).

### A guarda do hub

`hooks/hub-guard.ts` existe por um único motivo. Com o token em `hub.json`, uma sessão poderia pedir ao hub as próprias permissões. Por isso uma chamada cuja entrada nomeia qualquer uma destas é perguntada pelo próprio prompt do Claude, nunca pela janela nem pela voz:

- `hub.json`.
- O armazenamento dos mods (`.claude\plugins\store`, onde o token é guardado).
- Um arquivo na pasta de estado do hub que não seja um anexo.
- A porta do hub neste computador: `127.0.0.1:47290`, `localhost:47290` ou `[::1]:47290`.

O README declara o limite: a guarda "reads the input as written, so a path or address put together by a script is not seen." (lê a entrada como foi escrita, então um caminho ou endereço montado por um script não é visto.) É uma barreira contra o caso simples, não contra um script que monta o caminho.

### A regra dos anexos

Os arquivos que você anexa no chat são cópias numa só pasta. `hooks/attachments.ts` deixa o Claude fazer `Read` de um arquivo ali sem perguntar, só quando tudo isto vale:

- Ele está diretamente na pasta de anexos, não abaixo nem ao lado dela.
- O nome dele é só letras, dígitos, pontos, hifens e sublinhados, como a janela os escreve.
- O caminho tem uma unidade, nenhum `..`, nenhum stream e nenhum prefixo `\\?\`.
- Não é um nome de dispositivo do Windows como `CON`, `NUL` ou `COM1`.

Qualquer outra ferramenta nessa pasta, ou qualquer outro arquivo, é perguntado como de costume. O README admite um limite: a verificação lê o caminho como foi escrito e não segue links, então um link que alguém fez nessa pasta também seria lido. Criá-lo já é um comando que o Claude pergunta.

## Construa com o Claude

Peça ao Claude a espera, não um novo sistema de permissões. A parte difícil são os caminhos de falha: todos eles precisam terminar no prompt habitual.

### Um prompt que você pode usar

O prompt a seguir foi escrito para este guia como sugestão. Não é o prompt da pessoa autora.

> No meu plugin do Claude Code `my-approvals`, no hook `classic.PermissionRequest`, pergunte ao meu servidor local se a minha janela está aberta. Se estiver, envie a permissão (nome da ferramenta e toda a entrada como texto, só se tiver menos de 2000 caracteres) e espere a resposta em rodadas de 25 segundos, sem limite de tempo total, enquanto a janela ainda estiver aberta e o turno ainda estiver rodando. Devolva `{ decision: { behavior: 'allow' } }` só quando a resposta for exatamente `allow`, e um deny com um motivo só quando for exatamente `deny`. Em todos os outros casos, incluindo um servidor que falhou ou está lento, devolva `next(e)` para que o prompt do próprio Claude apareça. Retire sempre o pedido ao terminar. Pule a janela para qualquer chamada cuja entrada mencione a porta do próprio servidor ou o seu arquivo de estado. Antes de escrever qualquer coisa, consulte a skill `plugin-authoring` para a API exata dos hooks; não invente chamadas. Teste: janela fechada, janela fechando no meio da espera, uma resposta que não é nem allow nem deny, um servidor fora do ar e um comando de 3000 caracteres.

### O que conferir na resposta do Claude

1. O hook devolve um allow só para um `allow` literal do servidor. Todo o resto devolve `next(e)`.
2. Com a janela fechada, nada espera: o prompt habitual aparece na hora.
3. A espera tem rodadas mais curtas que o teto do servidor e confere entre as rodadas que a janela está aberta e o turno ainda roda.
4. O pedido é retirado em todos os caminhos, incluindo erros.
5. Um comando longo demais para mostrar inteiro nunca é oferecido à janela.
6. Uma chamada que nomeia a porta ou o arquivo do próprio servidor vai para o prompt habitual.
7. Para perguntas, uma resposta que deixa alguma de fora é recusada.

Se uma verificação falhar, diga ao Claude o que você vê: "uma janela fechada deixa a permissão esperando 30 segundos".

### Como a pessoa autora pediu

Este foi registrado. `odd/tasks/mod-bridge.md` no narsil-mastermind guarda a decisão da pessoa autora na sua spec S5 e no seu log L2. A primeira versão era uma espera com limite de tempo. A opção que a pessoa autora escolheu, como o registro de tarefas a cita, diz:

> "Si la ventana está abierta, espera tu respuesta por voz hasta 30 s y después muestra el aviso nativo para que hagas clic. Sin ventana, muestra el aviso nativo de inmediato."

Tradução para o português: se a janela está aberta, espera a sua resposta por voz até 30 s e depois mostra o aviso nativo para você clicar. Sem janela, mostra o aviso nativo na hora. A entrada de log L2 (2026-12-04) registra a escolha como `"Si la 1"` ("Sim, a primeira").

`odd/tasks/window.md` registra a escolha para os cartões (L3, 2026-12-04): `"Mostrarlos con botones (Recomendado)"` ("Mostrá-los com botões (Recomendado)"). As duas restrições por trás do lado da voz vêm do resumo em `docs/project/PROJECT.md`: "Aprobar por voz exige una palabra de confirmación distinta y leer en voz alta qué se aprueba." ("Aprovar por voz exige uma palavra de confirmação distinta e ler em voz alta o que se aprova.") e "Ignora el audio de fondo." ("Ignora o áudio de fundo.")

#### Reconstrução a partir do histórico de commits

A regra do sem limite não está registrada como pedido. Ela chegou em dois commits:

- `1d78e25` (2026-12-04) "feat: let questions wait for a spoken answer with no time limit". A mensagem dele: "While the window is open, a session waits for the answer to Claude's question as long as it takes, asking the hub in 25 s rounds; it stops when the window closes or the turn ends."
- `c246f4b` (2026-12-06) "feat: let a permission wait for the window's card with no time limit".

A guarda veio depois, como `06bb397` (2026-12-13) "fix(mod): ask calls on the hub's own files or port natively, never through the window". As requisições assinadas e a chave da janela vieram no mesmo dia: `21bb12d` (2026-12-13) "sign the mod's requests so a program on the hub's port gets no token and approves nothing" e `5d443e4` (2026-12-13) "take a reply or a message for a session only with the window's own key".

A regra dos anexos é `0213d73` (2026-12-07), e `8af071c` acrescentou "refuse device names".

## Código de referência

Estes trechos são citados como estão do [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). A sua própria versão pode ser diferente e estar certa.

De `hooks/register.tsx`, as rodadas da espera:

```ts
for (;;) {
  const waited = await hubFetch($, `/asks/${id}?wait=${ASK_ROUND_MS}`, {
    timeoutMs: ASK_ROUND_MS + 5000,
  })
  state = waited.ok ? parse(waited.text) : undefined
  if (state?.status !== 'pending') break
  await $.clock.sleep(ROUND_PAUSE_MS).catch(() => undefined)
  if (turnsEnded !== turn || !(await isWindowOpen($))) break
}
```

Do mesmo arquivo, só um allow ou deny literal decide:

```ts
function permissionDecision(reply: Record<string, unknown>): Decision | undefined {
  if (reply.decision === 'allow') return { decision: { behavior: 'allow' } }
  if (reply.decision !== 'deny') return undefined
```

E a ordem do hook, de `classic.PermissionRequest`:

```ts
if (summary === undefined || e.tool_name === 'AskUserQuestion') return next(e)
if (await namesHub($, e.tool_input).catch(() => true)) return next(e)
const voice = await askByVoice(
  $,
  { kind: 'permission', tool: e.tool_name, summary },
  permissionDecision,
).catch(() => undefined)
return voice ?? next(e)
```

Repare no `.catch(() => true)` da guarda: quando a própria verificação falha, a chamada é tratada como se tocasse o hub.

## Erros comuns e como testar

Estes vêm do código, dos testes dele e dos achados do próprio registro de tarefas:

- **Cortar um comando longo.** O registro de tarefas guarda um bug achado pelo verificador independente: um comando com mais de 2000 caracteres era cortado em silêncio, "so a spoken yes approved what nobody heard" (então um sim falado aprovava o que ninguém ouviu). Agora não há resumo e o prompt habitual decide.
- **Esperar com a janela fechada.** Confira a janela primeiro. Caso contrário, uma janela fechada atrasa todo prompt.
- **Uma espera que nunca termina.** Confira entre as rodadas que a janela está aberta e o turno ainda roda.
- **Tratar "não allow" como "deny".** Qualquer coisa que não seja uma resposta literal precisa cair no prompt habitual.
- **Deixar o pedido no hub.** Retire-o num `finally`.
- **Uma pergunta respondida pela metade.** Exija uma resposta para toda pergunta.
- **Abrir um jeito de responder às suas próprias permissões.** Mantenha as chamadas sobre os arquivos e a porta do próprio hub fora do alcance da janela, e saiba que um script ainda pode montar um caminho.

Para testar, `claude plugin test .` roda `hooks/register.test.tsx` e `hooks/attachments.test.ts`. Leia estes nomes: "a permission waits for its reply as long as the window is open, with no time limit", "a permission still unanswered when the window closes withdraws the ask and shows the native prompt", "a reply that is neither allow nor deny shows the native prompt", "with the window closed, the native prompt shows at once and no ask opens", "a permission too long to show whole goes to the native prompt, never to the voice", "a question still unanswered when the turn ends is withdrawn", "a program that took the hub's port gets no token, approves no permission and dictates no prompt" e "nothing outside the folder, below it, or reached by a trick counts as attached". O registro de tarefas também diz o que não foi conferido numa sessão real: se o prompt habitual continua oculto durante a espera.

## Para ir além

- Aprovar uma permissão dizendo `Confirmo`, e o que faz o áudio de fundo não aprovar nada: [aprovação por voz](/pt/mods/mastermind/approving-by-voice/).
- Alguns prompts são cartões do próprio app Claude, como iniciar uma sessão em outra pasta. Os hooks não os veem, então nunca são aprovados por voz nem pela janela. [A janela](/pt/mods/mastermind/the-window/) mostra o que a sessão espera.
- As chaves dos serviços de voz e o que sai do computador: [chaves e privacidade](/pt/mods/mastermind/keys-and-privacy/).
- O chat que fica ao lado dos cartões: [chat e prompts](/pt/mods/mastermind/chat-and-prompts/).
