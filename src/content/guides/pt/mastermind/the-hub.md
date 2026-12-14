---
title: O hub
description: 'Como o hub funciona: um servidor local em 127.0.0.1 ao qual toda sessão reporta e do qual a janela lê, com token, requisições assinadas e um tempo limite de inatividade.'
route: mastermind
order: 2
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hub/server.mjs
  - repo: mastermind
    path: hub/registry.mjs
  - repo: mastermind
    path: hooks/hub.ts
  - repo: mastermind
    path: hub/server.test.mjs
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: odd/tasks/mod-bridge.md
---

## O que faz

O Claude Code roda cada conversa por conta própria. Uma conversa não enxerga outra, e uma janela não alcança o interior de uma conversa. O Mastermind precisa das duas coisas: uma janela que mostre todas as conversas, e conversas que esperem o que você decide nessa janela. O hub é o ponto de encontro.

É um pequeno servidor Node, `hub/server.mjs`, que escuta em `127.0.0.1` e em mais nenhum lugar. O README diz o que ele guarda: "sessions, work-map events, and permissions and questions waiting for a reply" (sessões, eventos do mapa de trabalho e permissões e perguntas à espera de resposta). Concretamente:

- as sessões, cada uma como o seu mod a reportou por último;
- os eventos do mapa mental de cada sessão (os 2.000 mais novos);
- um chat de até 200 entradas por sessão;
- os prompts que você ditou, na fila até o mod da sessão pegá-los;
- os pedidos (asks), que são as permissões e perguntas à espera da sua resposta.

Existe exatamente um hub por computador. Quando a porta está ocupada, um segundo hub "exits quietly" (sai em silêncio). Quando ninguém fala com ele por um tempo, ele encerra sozinho. Você nunca o inicia nem o para: quem faz isso é o mod.

Você pode vê-lo funcionando com um comando. Digite `/mastermind` numa sessão. Ele responde "the hub is up at 127.0.0.1:47290" (o hub está no ar em 127.0.0.1:47290) ou diz que está fora do ar e voltará a iniciar no próximo batimento.

## Como funciona por dentro

### Quem o inicia

O hub não tem instalador nem serviço. A primeira sessão que precisa dele o inicia. `ensureHub` em `hooks/hub.ts` consulta `/health`; se o hub não está no ar e o sistema é o Windows, roda um comando do PowerShell que localiza o `node` e chama `Start-Process -WindowStyle Hidden`. O comentário acima de `startHub` dá o motivo: "a child of `$.process.spawn` dies with the mod" (um filho de `$.process.spawn` morre com o mod), e o hub precisa sobreviver à sessão que o iniciou.

Depois ele consulta `/health` a cada 250 ms por até 5 segundos. Uma sessão que não consegue alcançá-lo desiste até o seu próximo batimento de 5 segundos, de modo que um hub lento para iniciar nunca segura uma sessão.

### A porta e o token

`MASTERMIND_PORT` vale `47290` por padrão, e `0` pega uma porta livre. O hub imprime `listening <port>` quando está no ar. O token vem de `MASTERMIND_TOKEN`, definido por quem o inicia. Sem token, o hub "answers only /health" (responde só a /health): o README explica o motivo, "an open hub would let any local program approve a permission" (um hub aberto deixaria qualquer programa local aprovar uma permissão).

O token é criado uma vez. `hubToken` em `hooks/hub.ts` o guarda no armazenamento do mod, e a primeira sessão o reivindica com `ifVersion: 0`, de modo que duas sessões que iniciam ao mesmo tempo acabam com o mesmo token, não um cada.

Assim que o hub escuta, ele escreve `hub.json` (`{ port, token, pid }`) para a janela o encontrar. O arquivo vai primeiro para um nome temporário e depois é renomeado, para que quem lê nunca veja meio arquivo. Ele fica em `%LOCALAPPDATA%\narsil-mastermind`, a menos que `MASTERMIND_STATE_DIR` diga outra coisa, e o hub o remove ao sair só enquanto o `pid` dentro dele for o seu. O raciocínio do README: a pasta é do usuário, então só ele, e o que roda como ele, pode ler o token.

### Por que o mod nunca envia o token

O token sozinho seria um risco. Se o hub não está rodando, qualquer programa local pode tomar a porta 47290 e esperar uma sessão enviar-lhe o token. Por isso o mod assina:

1. Ele cria um nonce novo de 32 dígitos hexadecimais para cada requisição.
2. Envia `x-mastermind-nonce` e `x-mastermind-sign`, o HMAC-SHA256 de `request`, do nonce, do método, do caminho e do corpo, sob o token.
3. A resposta do hub leva `x-mastermind-proof`, o HMAC de `response`, do nonce, do status e do corpo.
4. O mod só aceita a resposta quando a prova confere.

Uma resposta sem a prova conta como "um hub fora do ar". O efeito, nas palavras do README, é que "a program that holds the hub's port learns no token and cannot answer for the hub" (um programa que segura a porta do hub não aprende nenhum token e não pode responder pelo hub), então as permissões e perguntas voltam ao prompt habitual em vez de serem aprovadas por um impostor. A janela é o único cliente que ainda envia o token, para a porta que lê de `hub.json`.

### A chave da própria janela

Um token não basta para responder a uma permissão. `hub.json` pode ser lido por uma sessão, então o hub exige um segundo segredo para tudo o que só a janela pode fazer: `POST /window`, `/archives`, `/asks/<id>/reply`, e os `/prompts`, `/decisions`, `/stop` e `/choice` de uma sessão precisam de um cabeçalho `x-mastermind-window` com uma chave que a janela registrou por `POST /window/key`. Sem ele respondem `403`. O hub guarda só o hash da chave e a esquece quando encerra.

O README é franco sobre o limite: isso "raises the cost of an attack rather than closing it" (eleva o custo de um ataque em vez de fechá-lo), já que um programa rodando como você ainda pode decifrar a chave ou registrar uma primeiro.

### Pequenas regras de endurecimento

O servidor é curto, então as regras são fáceis de ler no código e nos testes:

- Só são respondidas as requisições endereçadas a `127.0.0.1:<port>` ou `localhost:<port>`. Todo o resto recebe `403`. É a defesa contra o DNS rebinding, em que um site aponta o próprio nome para 127.0.0.1.
- Um corpo acima de 1 MB é recusado com `413`, enviado depois que o hub lê e descarta o resto. Um cliente que envia mais de 8 MB além do limite, ou por mais de 5 segundos, é cortado.
- Tudo, menos `/health`, precisa do token ou de uma assinatura. O próprio `/health` diz apenas que este é o hub, um hash da sua pasta e um hash do seu código, nunca um caminho.
- As contagens têm teto: 50 prompts na fila por sessão, 20 pedidos pendentes por sessão, 10 perguntas de 10 opções cada num pedido.
- Uma sessão em silêncio há uma hora é descartada (`SESSION_FORGET_MS`), "long enough for one the app put to sleep" (tempo suficiente para uma que o app colocou para dormir).

### Reiniciar quando o código muda

Um hub deixado rodando mantém o código antigo depois que você atualiza o plugin. Uma vez por minuto, cada sessão compara o hash que `/health` dá com um hash do `hub/server.mjs` e do `hub/registry.mjs` da pasta do seu próprio plugin. Se forem diferentes, e o hub pertencer a essa mesma pasta, manda-se que ele encerre com `POST /quit`, mas só quando nenhum pedido está pendente, de modo que uma permissão à sua espera nunca se perde. O batimento seguinte inicia o código novo. Um hub de outra pasta, como um worktree testado com `--plugin-dir`, é deixado em paz para que duas pastas nunca se revezem.

### A lista de sessões

A lista que `GET /sessions` devolve põe primeiro o que precisa de você. No código, `PRIORITY` ordena `error`, depois `waiting`, depois `working`, depois `done`, depois `idle`, e dentro de cada faixa o mais novo vem primeiro. A janela abre na primeira. Cada relatório de sessão substitui o anterior; o [próximo guia](/pt/mods/mastermind/session-reports/) diz o que há nele.

### Os endpoints, agrupados

O README tem a tabela completa. Por finalidade:

| Finalidade         | Requisições                                                                    |
| ------------------ | ------------------------------------------------------------------------------ |
| Vitalidade         | `GET /health`, `POST /quit`                                                    |
| Sessões            | `POST /sessions`, `GET /sessions`, `DELETE /sessions/<id>`                     |
| Mapa               | `POST /sessions/<id>/events`, `GET /events?since=<seq>`                        |
| Chat               | `POST` e `GET /sessions/<id>/chat`, `/chat/spoken`, `/chat/seed`, `/live`      |
| Prompts            | `POST`, `GET`, `DELETE` sob `/sessions/<id>/prompts`, e `/queue`               |
| Pedidos (asks)     | `POST /asks`, `GET /asks`, `GET /asks/<id>?wait=<ms>`, `POST /asks/<id>/reply` |
| Janela             | `POST /window/key`, `POST /window`, `GET /window`                              |
| Escolhas da janela | `/decisions`, `/stop`, `/choice`, `/archives`                                  |
| Comandos           | `POST` e `GET /sessions/<id>/commands`                                         |

`GET /asks/<id>?wait=<ms>` é o que torna a espera possível. O mod pergunta e depois mantém a requisição aberta até o pedido se resolver, por no máximo 30 segundos (`MAX_WAIT_MS`); se precisa esperar mais, o mod simplesmente pergunta de novo em rodadas. É assim que uma permissão pode esperar sem limite de tempo enquanto a janela está aberta.

## Construa com o Claude

O padrão do hub vale a pena ser construído por si só: um servidor local minúsculo que recusa tudo o que não consegue verificar. Peça ao Claude uma versão reduzida e julgue-a pelo que ela recusa.

### Um prompt que você pode usar

O prompt a seguir foi escrito para este guia como sugestão. Não é o prompt da pessoa autora.

> Escreva `hub/server.mjs`, um servidor Node sem dependências que escute só em `127.0.0.1` (porta de `MY_PORT`, padrão 47291, `0` para uma livre) e imprima `listening <port>`. Ele guarda sessões na memória: `POST /sessions` recebe `{ sessionId, status }`, onde `sessionId` casa com `^local_[A-Za-z0-9-]{1,64}$` e `status` é um entre `error`, `waiting`, `working`, `done`, `idle`; `GET /sessions` as lista com erros primeiro, depois waiting, working, done, idle. Regras: responda `GET /health` sem token, recuse toda outra requisição sem um cabeçalho `x-my-token` igual a `MY_TOKEN` (compare em tempo constante) e recuse todas se nenhum token estiver definido; recuse qualquer cabeçalho `Host` que não seja `127.0.0.1:<port>` ou `localhost:<port>`; recuse corpos acima de 1 MB com 413; descarte uma sessão em silêncio há uma hora; encerre após 60 segundos sem uma requisição autorizada. Adicione testes com `node --test` que iniciem o servidor na porta 0 e verifiquem cada regra.

### O que conferir na resposta do Claude

1. Ele escuta em `'127.0.0.1'`, não em todas as interfaces, e o cabeçalho `Host` é conferido.
2. Só `/health` responde sem token, e um servidor iniciado sem token recusa todo o resto.
3. A comparação do token não vaza tempo: o `isSame` da pessoa autora usa `timingSafeEqual` depois de conferir que os dois buffers têm o mesmo tamanho.
4. O temporizador de inatividade conta só as requisições autorizadas, de modo que um estranho cutucando a porta não consegue manter o hub vivo.
5. Um segundo servidor na mesma porta sai em silêncio em vez de quebrar com um rastro de pilha.

Se uma verificação falhar, peça primeiro o teste: "adicione um teste que envia `Host: evil.example` e espera 403", e depois corrija o código.

### Como a pessoa autora pediu

Este foi registrado. A ideia do projeto em `docs/project/PROJECT.md` (id `sa8v2t`, marcada como feita) diz:

> "Hub local: un solo proceso por PC (como el servidor de narsil-pet) al que cada conversación reporta por el mod; la ventana Electron lo lee."

Tradução para o português: um hub local, um único processo por PC (como o servidor do narsil-pet) ao qual cada conversa reporta pelo mod; a janela Electron o lê. E o passo 2 do plano:

> "Hub local: un proceso por PC en 127.0.0.1, siguiendo el patrón del servidor de narsil-pet; registro de sesiones, eventos, permisos pendientes y preguntas."

Tradução para o português: um hub local, um processo por PC em 127.0.0.1, seguindo o padrão do servidor do narsil-pet; registro de sessões, eventos, permissões pendentes e perguntas.

O registro de tarefas `odd/tasks/mod-bridge.md` guarda a decisão sobre a inicialização, na sua entrada de log L3 (uma nota do agente, não as palavras da pessoa autora): "`$.process.spawn` cannot detach, so the hub starts through PowerShell `Start-Process` from `$.process.run`" (o `$.process.spawn` não consegue se desvincular, então o hub é iniciado pelo `Start-Process` do PowerShell a partir de `$.process.run`).

#### Reconstrução a partir do histórico de commits

O endurecimento veio depois, como pull requests próprios. A partir de `git log -- hub/ hooks/hub.ts` no narsil-mastermind:

- `2c4e857` (2026-12-03) "feat(hub): track sessions, map events and pending asks": o primeiro hub.
- `4993317` (2026-12-03) "feat(hub): queue dictated prompts and track the window's beat".
- `f933412` (2026-12-09) "feat: restart the hub when its code on disk changes", depois `9e71bd6` "check the hub's code off the beat and restart it once per version".
- `21bb12d` (2026-12-13) "fix: sign the mod's requests so a program on the hub's port gets no token and approves nothing".
- `9520878` (2026-12-13) "fix(hub): name the hub's folder on /health by a hash, not by its path".
- `ee740b3` (2026-12-13) "fix(hub): read and drop an oversized body before answering 413, so the client gets it".

## Código de referência

Estes trechos são citados como estão do [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Primeiro, a comparação do token e a verificação, de `hub/server.mjs`:

```js
// Compared in constant time, so the answer's timing does not give the secret away.
function isSame(sent, secret) {
  const a = Buffer.from(sent)
  const b = Buffer.from(secret)
  return a.length === b.length && timingSafeEqual(a, b)
}

function hasToken(req) {
  const sent = req.headers['x-mastermind-token']
  return token !== '' && typeof sent === 'string' && isSame(sent, token)
}
```

A ordem das verificações no tratador de requisições, também de `hub/server.mjs`:

```js
  if (req.headers.host !== `127.0.0.1:${port}` && req.headers.host !== `localhost:${port}`) return send(403, { error: 'forbidden' })
  ...
    nonce = await signedNonce(req)
    if (req.method === 'GET' && url.pathname === '/health') return send(200, { name: 'narsil-mastermind-hub', ok: true, ...CODE })
    if (nonce === undefined && !hasToken(req)) return send(403, { error: 'forbidden' })
    lastContact = Date.now()
```

Repare que `lastContact` só avança depois que a requisição é autorizada, que é a regra de inatividade da lista de conferência acima. E a requisição assinada em `hooks/hub.ts`:

```ts
const headers: Record<string, string> = { 'x-mastermind-nonce': nonce, 'x-mastermind-sign': hmacSha256(token, `request\n${nonce}\n${method}\n${path}\n${body}`) }
...
if (proof !== hmacSha256(token, `response\n${nonce}\n${reply.status}\n${reply.text}`)) return { ok: false, status: 0, text: '' }
```

## Erros comuns e como testar

- **Escutar em `0.0.0.0` ou só em `localhost`.** Vincule o endereço explícito `127.0.0.1` e confira também o cabeçalho `Host`.
- **Enviar o token para uma porta que você não verificou.** Assine em vez disso e aceite a resposta só com a prova.
- **Contar requisições não autorizadas como atividade.** Uma requisição perdida manteria o hub vivo para sempre. O teste "requests without the token do not keep the hub alive" fixa isso.
- **Escrever o arquivo de estado no próprio lugar.** Quem lê pode ver metade dele. Escreva um arquivo temporário e renomeie.
- **Apagar o arquivo de estado de outro.** O hub remove `hub.json` só enquanto o `pid` dentro dele for o seu.
- **Reiniciar o hub com um pedido pendente.** A permissão que você estava prestes a responder se perderia.

Para testar, o hub tem a própria suíte: `node --test --test-timeout=8000 hub/server.test.mjs`. Nomes de testes que valem a leitura: "everything but /health needs the token", "a request under another host name is turned away", "a signed request needs no token, and its answer proves the hub knows the token", "a body over the size limit is refused and the hub stays up" e "a hub started without a token refuses every protected request". Para uma conferência rápida à mão com um hub de verdade, rode `/mastermind` e veja a resposta.

## Para ir além

- Leia `hub/registry.mjs`: é a parte sem rede nenhuma, só as regras do que um relatório pode conter (`SESSION_FIELDS`), e é por isso que um campo malformado é descartado e a sessão é mantida.
- Pense no que o hub não guarda. Os eventos e a resposta ao vivo ficam só na memória, então reiniciar o hub esvazia o mapa, e o mod reconstrói o chat a partir das mensagens da própria conversa quando o hub responde a um relatório com `201`.
- O [próximo guia](/pt/mods/mastermind/session-reports/) segue a outra ponta do fio: o que uma sessão diz ao hub e com que frequência.
