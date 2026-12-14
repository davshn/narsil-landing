---
title: Chat e prompts
description: 'Como o chat da janela é reconstruído a partir da conversa, como os seus prompts digitados ou ditados chegam à sessão e como funcionam a resposta ao vivo, os comandos de barra, o Detener e os anexos.'
route: mastermind
order: 6
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/chat.ts
  - repo: mastermind
    path: hooks/register.tsx
  - repo: mastermind
    path: hooks/suggest.ts
  - repo: mastermind
    path: hooks/chat.test.ts
  - repo: mastermind
    path: app/attachments.cjs
  - repo: mastermind
    path: app/renderer/view.js
  - repo: mastermind
    path: app/renderer/attachments.js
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

Abaixo do [mapa mental](/pt/mods/mastermind/mind-map/), a janela tem um chat. Ele mostra a conversa que você escolheu na lista de conversas: as suas mensagens como você as escreveu e as respostas do Claude como o Markdown as lê (títulos, negrito, código, listas, citações, tabelas). A caixa dele envia um prompt para essa conversa, e você não precisa do app Claude na frente para isso.

O que você pode fazer a partir do chat:

- **Escrever um prompt.** Enter envia, Shift+Enter começa uma linha nova, e a caixa cresce até cerca de oito linhas. O prompt vai para a sessão como se você o tivesse digitado no Claude.
- **Ver a resposta enquanto é escrita.** Enquanto um turno roda, um último balão apagado com um cursor mostra o texto que o Claude está escrevendo. Ele some quando a resposta chega ao chat.
- **Ver a sua fila.** Uma mensagem que ainda espera aparece como um balão apagado marcado `En cola` ("Na fila"). Um lápis a leva de volta para a caixa para editar, e uma cruz a cancela.
- **Rodar um comando de barra.** Digite `/` no começo e a janela lista até oito comandos que combinam, sobre a caixa.
- **Parar e retomar.** Um quadrado vermelho para o turno que está rodando. Depois, um botão de play envia `Continúa donde lo dejaste.` ("Continue de onde parou."), e a sessão aparece como `detenida` ("parada").
- **Aceitar uma sugestão.** Com a caixa vazia, um palpite sobre a sua próxima mensagem aparece apagado nela. A seta para a direita ou o Tab o põe na caixa.
- **Anexar arquivos.** Um botão de clipe, arrastar e soltar, ou colar.
- **Copiar.** Um botão em cada mensagem a copia como foi escrita, e um em cada bloco de código copia só o código.

Ditar um prompt por voz usa o mesmo caminho que digitá-lo. Essa parte está no [ditado](/pt/mods/mastermind/dictation/).

## Como funciona por dentro

A janela nunca fala com o Claude. O chat é uma visão do que o mod de cada sessão reporta ao hub, e a caixa só acrescenta a uma fila que o mod lê. Veja [o hub](/pt/mods/mastermind/the-hub/) para o servidor e [a janela](/pt/mods/mastermind/the-window/) para o app.

### O chat é reconstruído a partir da conversa

O hub guarda o chat na memória. Quando ele reinicia, ou quando você inicia uma sessão que já estava rodando antes, essa memória está vazia. Por isso o mod a reconstrói a partir da própria conversa. `hooks/chat.ts` é puro: recebe as mensagens da sessão (lidas com `$.session.messages`) e devolve as entradas.

- Cada mensagem sua conta, e a **última resposta de cada turno** também.
- Resultados de ferramentas, notificações de tarefas, lembretes do sistema, o resumo de uma conversa anterior e linhas de comando ficam de fora. Um texto que começa com `<` não é uma mensagem sua.
- Um turno que ainda roda não tem resposta ainda.
- As 200 mais novas são mantidas, e o corpo inteiro precisa caber no limite de requisição do hub, então as entradas mais antigas são descartadas até caber.

A reconstrução roda quando o mod carrega (uma conversa iniciada, retomada ou recarregada) e sempre que o hub responde a um relatório com `201`, que significa "eu não conhecia esta sessão". Ela substitui o que o hub guardava. Depois disso, as entradas novas chegam ao vivo: a sua mensagem no início de um turno e a resposta do Claude no fim. O que o hub esquece, como as ações do Claude entre duas mensagens, não volta com uma reconstrução.

### Os seus prompts passam por uma fila

A caixa envia o texto a `POST /sessions/<id>/prompts`. O hub enfileira até 50 por sessão e recusa mais com `429`. Essa chamada precisa da chave própria da janela, então nada além da janela pode enfileirar um prompt (veja [permissões e perguntas](/pt/mods/mastermind/permissions-and-questions/)).

O mod lê a fila a cada batimento (a cada 5 segundos) e envia cada prompt, em ordem, com `$.prompt.submit` e `asUser: true`, de modo que o Claude o trata como mensagem sua. Quando a sessão está parada, cada um inicia um turno. Enquanto um turno da conversa principal roda, uma segunda verificação a cada segundo deixa uma mensagem entrar nesse turno depois das chamadas de ferramenta em andamento (`wait: false`), como uma mensagem digitada no meio de um turno no app. O turno de um subagente sozinho não aceita nenhuma. Uma mensagem que entra num turno em andamento aparece no chat quando entra, e não de novo se depois iniciar um turno próprio.

Enquanto prompts esperam no hub, a janela os mostra depois do chat como `En cola`. O lápis e a cruz chamam o `DELETE /sessions/<id>/prompts/<promptId>` do hub. Depois que o mod pegou uma mensagem, ela não pode ser retirada pela janela.

### A resposta ao vivo

Enquanto um turno da conversa principal roda, o mod envia o texto que o Claude está escrevendo a `POST /sessions/<id>/live` a cada meio segundo. A janela o lê duas vezes por segundo. O hub o guarda só na memória e o apaga quando a resposta chega ao chat. A voz ainda lê só a resposta terminada.

### Comandos de barra

Com o seu primeiro relatório, o mod envia os comandos de barra da sessão, de `$.command.list()`. Uma mensagem da janela que começa com uma barra e nomeia um deles é executada com `$.command.run`. Ela não vai para o Claude. A linha dela aparece no chat e, embaixo, o que o comando imprimiu. Um enviado enquanto um turno roda espera no hub o turno terminar. Um nome que a sessão não tem é respondido no chat: `No hay ningún comando /x en esta sesión.` ("Não há nenhum comando /x nesta sessão.").

### O prompt sugerido

Depois de cada turno da conversa principal, enquanto a janela está aberta, o mod pede ao Haiku uma linha curta com a sua provável próxima mensagem, a partir da sua última mensagem e da resposta do Claude. O app Claude recebe o próprio palpite do motor por um canal que nenhum hook ouve, então isto é **mais uma requisição ao Haiku por turno, contada no custo da sessão**. Um palpite que falha, ou que chega depois que outro turno começou, é descartado. Se o motor oferece um por `prompt.suggest`, esse é usado no lugar.

### Detener e Reanudar

Enquanto o turno da conversa principal roda, o relatório diz `running`, e o mod pergunta ao hub a cada segundo se o Detener ("Parar") da janela foi apertado. Se sim, ele encerra o turno com `$.turn.abort`. Um turno parado assim, ou com Esc, deixa a sessão `paused` até o seu próximo turno, então a janela oferece Reanudar ("Retomar").

### Anexos

Um mod não consegue pôr os bytes de um arquivo num prompt. Por isso o processo principal da janela copia cada arquivo para uma pasta de anexos com um nome simples, e a mensagem lista os caminhos depois do seu texto: `Adjuntos (ábrelos con Read): …` ("Anexos (abra-os com Read)"). O Claude os abre com `Read`, que mostra imagens e PDFs.

- Até 10 arquivos por mensagem. Um arquivo acima de 30 MB, uma pasta ou uma imagem colada que não seja PNG, JPEG, GIF ou WebP não é anexada, e uma nota sob o chat diz o motivo.
- As cópias anexadas há mais de 7 dias são removidas quando a janela abre e antes de cada cópia nova.
- A pasta é a pasta de estado do hub mais `attachments` (`%LOCALAPPDATA%\narsil-mastermind\attachments` por padrão).
- O mod deixa o Claude ler essa pasta, e nada mais ao redor, sem perguntar. A regra exata está em [permissões e perguntas](/pt/mods/mastermind/permissions-and-questions/).

## Construa com o Claude

Peça ao Claude o chat na ordem em que ele realmente funciona: a visão é uma cópia, a fila é a verdade. Se o Claude deixar a janela falar diretamente com a sessão, você perde tanto a segurança quanto a ordem.

### Um prompt que você pode usar

O prompt a seguir foi escrito para este guia como sugestão. Não é o prompt da pessoa autora.

> No meu plugin do Claude Code `my-chat`, adicione um chat que uma janela local separada possa ler e escrever por um pequeno servidor local. Num hook `turn.start`, envie `{ from: 'you', text }` e, em `turn.complete`, `{ from: 'claude', text: lastAnswer }`, ambos sem aguardar. A cada 5 segundos, pegue os prompts da fila do servidor, do mais antigo ao mais novo, e envie cada um com `$.prompt.submit({ text, asUser: true })`; se um turno está rodando, passe `wait: false` para que ele entre nesse turno. Adicione uma função `chatFromMessages` num arquivo próprio que reconstrua o chat a partir de `$.session.messages`: mantenha as suas mensagens e a última resposta de cada turno, descarte resultados de ferramentas, lembretes e notificações, e mantenha as 200 mais novas. Chame-a quando o plugin carregar. Antes de escrever qualquer coisa, consulte a skill `plugin-authoring` para o hook exato e as chamadas `$.prompt`, `$.session` e `$.turn`; não invente nenhuma. Teste `chatFromMessages` com uma conversa que tenha resultados de ferramentas e um turno em andamento.

### O que conferir na resposta do Claude

1. A janela nunca chama o Claude. Ela envia ao servidor e o mod submete.
2. O mod submete com `asUser: true`, e com `wait: false` só enquanto o seu próprio turno roda.
3. A reconstrução mantém as suas mensagens e a última resposta de cada turno, e deixa de fora resultados de ferramentas e lembretes.
4. Um turno que ainda roda não tem resposta no chat reconstruído ainda.
5. A fila tem um limite e uma forma de retirar uma mensagem.
6. Um prompt digitado enquanto um turno roda não inicia um segundo turno por cima dele.

Se uma verificação falhar, diga ao Claude o que você vê: "o chat reconstruído mostra todo resultado de ferramenta como uma mensagem".

### Como a pessoa autora pediu

O chat faz parte do desenho que `docs/project/PROJECT.md` registra na ideia `dzdprx`. As últimas palavras dela:

> "y el chat con su cuadro de texto como en la app."

Tradução para o português: e o chat com a sua caixa de texto como no app.

Os recursos posteriores do chat estão registrados num só lugar: os anexos. O mesmo arquivo guarda a ideia `3sbj0k`:

> "Adjuntos desde Mastermind: 📎, arrastrar y pegar en el chat, y por voz «agrega un pantallazo de Chrome» o «agrega el archivo informe de Descargas». Cada archivo se copia a una carpeta propia y su ruta va con el mensaje; Claude solo puede leer esa carpeta sin preguntar."

Tradução para o português: anexos a partir do Mastermind: o clipe, arrastar e colar no chat, e por voz "adicione uma captura de tela do Chrome" ou "adicione o arquivo relatório de Downloads". Cada arquivo é copiado para uma pasta própria e o seu caminho vai com a mensagem; o Claude só pode ler essa pasta sem perguntar.

E o passo 12 do plano no mesmo arquivo ordena o trabalho: "primero 📎, arrastrar y pegar en el chat de la ventana (...); después pantallazos y archivos por voz" (primeiro o clipe, arrastar e colar no chat da janela; depois capturas de tela e arquivos por voz).

O log em `odd/tasks/window.md` tem uma spec para o chat, a S6, mas foi o agente quem a escreveu, então ela não é citada aqui como da pessoa autora.

#### Reconstrução a partir do histórico de commits

Os outros recursos não têm pedido registrado, só commits no narsil-mastermind:

- `d5e92cf` (2026-12-09) "feat: rebuild a conversation's chat from its own messages when the hub has none" e `2d0d401` "fix: rebuild a conversation's chat whenever the mod loads". A mensagem do segundo diz por quê: "A conversation the hub already knew never got its chat rebuilt".
- `5f12803` (2026-12-10) "feat: stop and resume a conversation from the window".
- `c66ef9f` (2026-12-11) "feat: offer the Claude app's suggested prompt in the window's chat" e depois `d4566c0` (2026-12-13) "feat: guess your next message with Haiku after each turn, for the window's chat box".
- Em 2026-12-12: `40adc1d` "send the window's messages into the running turn", `7041eda` "show Claude's reply in the window's chat as it is written", `e63335d` "show Claude's actions in the window's chat, and keep a longer history", `120f727` "run the session's slash commands from the window" e `3dec3d8` "show the messages waiting in the hub in the window's chat, to edit or cancel them".
- `0213d73` (2026-12-07) "feat: attach files to a message from the window".

## Código de referência

Estes trechos são citados como estão do [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). A sua própria versão pode ser diferente e estar certa.

De `hooks/chat.ts`, o que a reconstrução mantém:

```ts
export function chatFromMessages(messages: readonly Message[], options: { isTurnRunning?: boolean } = {}): ChatEntry[] {
  const chat: ChatEntry[] = []
  let answer: string | undefined
  const closeTurn = () => {
    if (answer !== undefined) chat.push({ from: 'claude', text: answer })
    answer = undefined
  }
```

De `hooks/register.tsx`, como um prompt da fila entra, num turno em andamento ou como um novo:

```ts
if (!isInTurn) {
  await $.prompt.submit({ text, asUser: true })
  continue
}
await $.prompt.submit({ text, asUser: true, wait: false })
chatMidTurn($, text)
```

E o Detener, que encerra o turno só enquanto ele é o da própria sessão:

```ts
if (!held || typeof held !== 'object' || (held as { stop?: unknown }).stop !== true) return
if (mainTurn === turnId) await $.turn.abort({ turnId })
```

## Erros comuns e como testar

Estes vêm do código e dos testes do mod:

- **Mostrar um resultado de ferramenta como mensagem.** A reconstrução precisa descartar resultados, lembretes e notificações de tarefas. Teste-a com uma conversa que tenha os três.
- **Reconstruir só uma vez.** Uma conversa que o hub já conhecia uma vez nunca recebeu o chat de volta. Reconstrua quando o mod carrega e quando o hub diz que não conhece a sessão.
- **Iniciar um segundo turno.** Enquanto um turno roda, uma mensagem precisa entrar nele, não enfileirar um novo atrás. Uma mensagem que entra e depois também inicia o próprio turno precisa aparecer uma vez.
- **Uma semente grande demais para o hub.** Descarte as entradas mais antigas até o corpo caber, como `fitting` faz.
- **Esconder o custo do palpite.** O prompt sugerido é uma requisição extra ao modelo por turno. Diga isso.
- **Ler um anexo de qualquer lugar.** A janela copia arquivos para uma só pasta com nomes simples. Não deixe passar um caminho fora dela.

Para testar, `claude plugin test .` roda `hooks/chat.test.ts`: "the chat is each of your messages and the turn's last answer, as the window shows it", "a task notification, a summary of an earlier conversation and a command line are no message of yours" e "a turn still running has no answer yet, and the newest 200 are kept". `hooks/register.test.tsx` tem "dictated prompts are submitted in order, as your own words, at the next beat", "while a turn runs, a message from the window enters it within a second and shows in the chat" e "a stop from the window ends the running turn within a second, and the session reports it stopped until its next turn".

## Para ir além

- O próximo guia cobre a outra coisa que a janela responde por você: [permissões e perguntas](/pt/mods/mastermind/permissions-and-questions/).
- A sua voz pode escrever na mesma caixa: [ditado](/pt/mods/mastermind/dictation/), e a janela lendo as respostas de volta: [leitura em voz alta](/pt/mods/mastermind/reading-aloud/).
- Uma sessão pode manter uma lista de passos e avisos ao lado do chat: [plano e avisos](/pt/mods/mastermind/plan-and-warnings/).
- As ações entre duas mensagens aparecem como uma linha no chat: fechada, quantas foram e a última, com ✓, ✗, ⊘ ou … para uma ainda em andamento. Abri-la lista cada ação, e a de um subagente é marcada com `Agente:`.
