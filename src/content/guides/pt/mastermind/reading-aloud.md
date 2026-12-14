---
title: Leitura em voz alta
description: 'Como a janela do Narsil Mastermind lê em voz alta respostas, relatórios, avisos e um cartão de resumo com o Fish Audio, usando primeiro um modelo gratuito e um pago como reserva.'
route: mastermind
order: 10
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: app/voice/speech.cjs
  - repo: mastermind
    path: app/renderer/speech.js
  - repo: mastermind
    path: app/renderer/briefing.js
  - repo: mastermind
    path: app/presence.cjs
  - repo: mastermind
    path: hooks/speak.ts
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: odd/tasks/voice-output.md
  - repo: mastermind
    path: docs/project/PROJECT.md
---

## O que faz

A janela fala de volta. Ela lê com uma voz do Fish Audio, então tudo soa igual. O que ela lê:

- **As respostas novas da sessão mostrada**, como um resumo falado curto de uma a três frases, sem títulos, caminhos, nomes de arquivos nem código.
- **Um relatório** (uma resposta no formato de relatório, veja o guia 13) com a decisão primeiro: quem é e como está, depois a decisão de que precisa de você, depois o resumo.
- **Um aviso novo**, uma vez: o freio de gastos, uma sessão esperando você, CI falhando, uma branch atrasada (guia 14).
- **Outra sessão terminando ou falhando**, em poucas palavras, enquanto você olha para uma diferente.
- **Uma permissão ou uma pergunta esperando você**, antes de tudo o mais (guia 11).
- **"Mientras no estabas…"** ("Enquanto você não estava…"), um cartão que diz o que mudou quando você volta.

O botão do alto-falante ao lado do microfone silencia tudo isso e para o que está sendo lido. Ele continua silenciado entre reinícios. Apertar o microfone, ou dizer "Narsil" quando a janela está em silêncio, também para a leitura e abre um ditado (guia 9).

A leitura precisa de uma chave de API do Fish Audio. O guia [Chaves e privacidade](/pt/mods/mastermind/keys-and-privacy/) cobre a permissão dela, onde fica e como revogá-la. Sem ela, a primeira leitura diz isso e nada é lido.

## Como funciona por dentro

### Dois modelos, uma reserva

`app/voice/speech.cjs` envia cada trecho de texto ao texto-para-fala do Fish Audio (`POST https://api.fish.audio/v1/tts`), com a chave como bearer token e o modelo num cabeçalho, e recebe um MP3 de volta. A página nunca guarda a chave.

O modelo gratuito, `s3-pro-free` (uso justo), lê primeiro. Quando ele recusa com 429 ou 402, o modelo pago, `s3-pro` (cerca de USD 15 por milhão de caracteres, como diz o README), lê esse trecho e continua lendo por uma hora. Depois o gratuito é tentado de novo. Se o modelo pago também falha, o trecho seguinte pergunta de novo ao gratuito. A nota sob o chat diz quando a mudança acontece: `El modelo gratis de Fish Audio no respondió: leo con el de pago.` ("O modelo gratuito do Fish Audio não respondeu: estou lendo com o pago.") e `Fish Audio vuelve a leer con el modelo gratis.` ("O Fish Audio volta a ler com o modelo gratuito.").

A voz é uma da biblioteca do Fish Audio, escolhida pelo id no endereço dela (`fish.audio/m/<id>`, 32 caracteres), em `MASTERMIND_TTS_VOICE` ou `fish-voice.txt`. Sem uma, o Fish Audio escolhe a sua.

### Trechos de 300 caracteres

A página divide uma leitura nos fins de frase em trechos de no máximo 300 caracteres e busca o seguinte enquanto um toca, no máximo dois ao mesmo tempo. O tamanho é uma escolha medida. A mensagem do commit diz que o modelo gratuito levava mais de 30 segundos para trechos perto de 1.200 caracteres, então a janela os abandonou; com 300 caracteres um trecho leva de 6 a 11 segundos e dura de 15 a 29 segundos de fala, então o seguinte está pronto antes de o atual terminar. Uma frase termina nos seus sinais seguidos de um espaço, de modo que `README.md` não é lido como "README. md".

### O resumo: Haiku, uma chamada por turno

Lida inteira, uma resposta leva os seus títulos, caminhos e listas para a voz. Por isso, depois de cada turno da conversa principal, enquanto a janela está aberta, o mod pede ao Haiku um resumo (`hooks/speak.ts`). A instrução dele diz para responder com uma a três frases curtas no idioma da resposta, com o que foi feito ou encontrado e qualquer pergunta que a resposta faz a você, mantida como pergunta. Ele não pode usar títulos, listas, Markdown, código, caminhos, nomes de arquivos, links nem identificadores, e deve responder `NONE` quando não há nada que valha dizer.

É uma chamada por turno e é contada no custo da sessão. A janela espera até 20 segundos por ela. Sem uma, porque o Haiku falhou ou está lento, ela lê as duas primeiras frases da resposta, sem títulos, caminhos nem nomes de arquivos.

### Relatórios, decisão primeiro

Um relatório não é resumido. A janela lê as próprias linhas dele: o nome da sessão e o seu estado (`necesita una decisión`, `terminó`…), depois `DECISION` a menos que seja "none", depois `SUMMARY`, e nada mais. Por exemplo, na verificação ponta a ponta do registro de tarefas: `e2e necesita una decisión. ¿Sigo con el paso 9? (Sí / No). El paso 8 está listo.` ("e2e precisa de uma decisão. Sigo com o passo 9? (Sim / Não). O passo 8 está pronto.") Pôr a decisão primeiro significa que você pode parar de ouvir depois de uma frase.

### O que não é lido

O que já está lá quando a janela abre, ou quando você troca de sessão, não é lido como novidade. Nem um chat que uma sessão reconstrói (quando inicia, retoma ou recarrega, ou o hub reinicia), que já é antigo. Escolher uma sessão em Conversaciones, ou por voz, lê a última resposta dela de propósito. Blocos de código, tabelas, endereços de links e caminhos longos são pulados.

### Outras sessões e avisos

Enquanto você olha para uma sessão, a janela diz quando outra termina (`pet terminó.`) ou falha (`pet tiene un error.`). Uma que espera uma permissão, uma pergunta ou uma decisão é lida a partir de Warnings: `pet espera una decisión.` Os avisos são lidos quando aparecem, uma vez.

### "Mientras no estabas…"

Quando você volta ao computador, depois de 15 minutos sem usá-lo, um bloqueio ou uma suspensão (`app/presence.cjs`), ou quando abre a janela, um cartão sobre o mapa diz o que mudou desde que você saiu, e a janela o lê. Ele é montado com modelos simples em `app/renderer/briefing.js`, sem modelo de IA, nesta ordem: o que espera você, as sessões que terminaram, saíram do hub, falharam ou abriram, os pull requests cuja CI falha, os que tiveram a CI aprovada e esperam a sua revisão, depois os limites. Enquanto você está aqui, a janela anota as sessões a cada minuto e compara com a nota de quando você saiu. Quando nada mudou, não há cartão. O cartão se fecha com `Entendido` ("Entendido").

### A janela não se ouve

Enquanto a janela lê, e por 3 segundos depois, "Narsil" não abre nenhum ditado (guia 8), então a própria voz dela não pode abrir um. Uma leitura nunca diz "Confirmo". Enquanto um pedido espera por "Confirmo" ou pela resposta dele, o resto da leitura espera.

## Construa com o Claude

Peça ao Claude um leitor com uma reserva. O que importa são a fila, o tamanho dos trechos e a chave ficando fora da página.

### Um prompt que você pode usar

O prompt a seguir foi escrito para este guia como sugestão. Não é o prompt da pessoa autora.

> No meu app Electron, adicione um `speech.cjs` para o processo principal com uma função `say(text)` que a página possa chamar. Ela envia o texto a `https://api.fish.audio/v1/tts` com `authorization: Bearer <key>` e um cabeçalho `model`, corpo `{ text, format: "mp3", reference_id? }`, e devolve o áudio em base64. Leia a chave de `FISH_API_KEY`, senão da primeira linha de `fish-key.txt`, a cada chamada. Use primeiro o modelo `s3-pro-free`; quando ele responder 402 ou 429, use `s3-pro` para esse trecho e por uma hora, depois tente o gratuito de novo. Recuse redirecionamentos, para que a chave nunca siga um. Permita no máximo duas requisições ao mesmo tempo. Nunca ponha a chave num erro. Na página, uma fila divide uma leitura nos fins de frase em trechos de no máximo 300 caracteres e busca o seguinte enquanto um toca. Teste a reserva com um servidor falso em 127.0.0.1 que responda 429.

### O que conferir na resposta do Claude

1. A chave é lida no processo principal e não aparece em lugar nenhum da página, num erro ou num registro.
2. Só 402 e 429 passam para o modelo pago, e a escolha do modelo pago dura uma hora.
3. As buscas recusam redirecionamentos, porque um redirecionamento levaria o cabeçalho da chave a outro host.
4. Os trechos são curtos, e o seguinte é buscado enquanto um toca.
5. Um endpoint falso só é aceito em `127.0.0.1` ou `localhost`.

Se uma verificação falhar, diga ao Claude o que você vê: "uma resposta longa é lida com pausas longas entre as frases".

### Como a pessoa autora pediu

Este foi registrado. `docs/project/PROJECT.md` cita a ideia:

> "Voz de salida: lee en voz alta qué se va a aprobar y el resumen de cada reporte, con la decisión primero."

Tradução para o português: a voz de saída lê em voz alta o que está para ser aprovado e o resumo de cada relatório, com a decisão primeiro.

O mesmo arquivo mostra a decisão que mudou o motor. Uma primeira ideia, agora riscada, era "Voz de salida solo con Google (Gemini), para que todo suene parejo" ("Voz de saída só com o Google (Gemini), para que tudo soe uniforme"). Ela foi substituída por:

> "Voz de salida con Fish Audio: el modelo gratis s3-pro-free primero y el de pago s3-pro como respaldo durante una hora; lee en fragmentos de hasta 300 caracteres (PR #13 y #14)."

Tradução para o português: voz de saída com o Fish Audio: o modelo gratuito primeiro e o pago como reserva por uma hora; lê em trechos de até 300 caracteres. O registro não dá motivo além da entrada, então o motivo vem do commit.

Para o cartão de resumo, a entrada diz: "Informe al abrir la ventana ("mientras no estabas…"): qué sesiones terminaron, cuáles esperan una decisión, qué PR tienen la CI fallando o esperan revisión, y en qué van los límites. Armado con plantillas sobre datos del hub y de gh, sin modelo; se lee en voz alta con la decisión primero." Tradução para o português: um informe ao abrir a janela, quais sessões terminaram, quais esperam uma decisão, quais pull requests têm a CI falhando ou esperam revisão e onde estão os limites; montado com modelos sobre os dados do hub e do `gh`, sem modelo de IA; lido em voz alta com a decisão primeiro.

#### Reconstrução a partir do histórico de commits

O resumo do Haiku não tem pedido registrado. A partir de `git log` no narsil-mastermind:

- `b8eab16` (2026-12-04) "feat(app): read aloud with Fish Audio, free model first and the paid one as fallback". A mensagem dele: "Gemini TTS ran out of its free daily quota."
- `2ff5ba3` (2026-12-04) "fix(app): read in pieces of 300 characters and wait up to a minute for Fish Audio".
- `6e73de5` "fix(voice): read a Haiku summary of each answer and never a rebuilt chat". A mensagem dele diz que um chat reconstruído ganhou horários novos no hub, então a janela lia respostas antigas de novo.
- `0f0045b` "fix(app): keep the Fish Audio key out of the terminal's shell".

## Código de referência

Citado como está do [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Os dois modelos em `app/voice/speech.cjs`:

```js
const FREE_MODEL = 's3-pro-free'
const PAID_MODEL = 's3-pro'
// Refusals of the free model that the paid one may not have: fair use spent (429) or no credit for it (402).
const FREE_REFUSALS = new Set([402, 429])
const PAID_RETRY_MS = 60 * 60 * 1000
```

A requisição, com a sua regra de redirecionamento:

```js
response = await fetch(endpoint, {
  method: 'POST',
  headers: { 'content-type': 'application/json', authorization: `Bearer ${key}`, model },
  body: JSON.stringify({ text, format: 'mp3', ...(voice ? { reference_id: voice } : {}) }),
  // Never follow a redirect: the key's header would go with it.
  redirect: 'error',
  signal: controller.signal,
})
```

O que se diz ao Haiku, em `hooks/speak.ts`:

```ts
const SYSTEM = [
  "You turn a coding assistant's answer into what a voice reads aloud to its user.",
  'Reply with one to three short sentences in the language of the answer: what was done or found, and any question',
  'the answer asks the user, kept as a question.',
  'No headings, lists, Markdown, code, file paths, file names, links or identifiers: say what they are about instead.',
  'Reply NONE when there is nothing worth saying.',
].join(' ')
```

## Erros comuns e como testar

- **Ler a resposta inteira.** Títulos, caminhos e listas são ruído numa voz. Resuma e pule o código.
- **Trechos longos demais.** Um trecho longo deixa o modelo gratuito lento, e a janela o abandona. Mantenha-os curtos.
- **Seguir um redirecionamento com o cabeçalho da chave.** Isso vaza a chave para outro host. Recuse redirecionamentos.
- **Ler notícia velha.** Um chat que o hub reconstrói ganha horários novos. Marque as entradas reconstruídas e nunca as leia.
- **Deixar a voz abrir o microfone.** Ignore a palavra de ativação enquanto lê, e por um instante depois.
- **Não dizer qual modelo lê.** O pago custa dinheiro. A nota sob o chat diz quando ele começa.
- **Enviar texto que você não queria enviar.** O que a janela lê sai do seu computador como texto. Um alto-falante silenciado não envia nada.

Para testar, `node --test --test-timeout=8000 app/test/*.test.mjs` no narsil-mastermind. Em `speech.test.mjs`, "when the free model refuses (429 or 402), the paid one reads it, and keeps reading for a while before the free one is tried again" cobre a reserva, e "at most two pieces are fetched at once" a fila. Em `speech-page.test.mjs`, "a report is read as who and how it is, then the decision, then the summary" cobre a ordem, e "the reader never reads entries a session rebuilt, which are already old" a notícia velha. `briefing.test.mjs` cobre o cartão de resumo.

## Para ir além

- Experimente o id de uma voz sua em `fish-voice.txt` e ouça um relatório com ela.
- Silencie o alto-falante e veja o que a janela ainda mostra sob o chat.
- Leia [Aprovação por voz](/pt/mods/mastermind/approving-by-voice/) para o que a janela lê antes de lhe pedir que confirme.
- Leia [Plano e avisos](/pt/mods/mastermind/plan-and-warnings/) para os avisos que ela lê.
