---
title: Ditado
description: 'Como dizer Narsil abre um ditado do Gemini Live que termina sozinho, como a lista de vocabulário ajuda e quais comandos falados agem sobre a janela em vez de serem enviados.'
route: mastermind
order: 9
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: app/voice/gemini.cjs
  - repo: mastermind
    path: app/voice/controller.cjs
  - repo: mastermind
    path: app/voice/vocabulary.cjs
  - repo: mastermind
    path: app/renderer/open.js
  - repo: mastermind
    path: app/renderer/schedule.js
  - repo: mastermind
    path: app/renderer/attach-voice.js
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: odd/tasks/voice-input.md
  - repo: mastermind
    path: docs/project/PROJECT.md
---

## O que faz

Você diz "Narsil" (o guia 8 cobre como ela é ouvida) ou aperta o botão do microfone, e a janela começa a escutar uma mensagem. Você fala. Cerca de dois segundos depois de parar, o texto vai para a sessão que a janela mostra, como se você o tivesse digitado na caixa do chat. Você nunca toca no mouse.

As palavras aparecem sob o chat à medida que chegam. Um ditado é um prompt, então você pode dizer "revisa el build" ("revise o build") e vê-lo chegar à sessão. Quando a sessão o recebe, a janela diz `Recibido, arranco.` ("Recebido, começando."). Se a sessão está ocupada, ela diz na hora `Se lo paso en cuanto termine el paso en curso.` ("Passo para ela assim que o passo em andamento terminar."), e a mensagem entra no turno depois desse passo.

Algumas frases não são mensagens. "Ve a la conversación orquestadora" ("vá para a conversa orquestadora") muda a sessão mostrada. "Abre el PR 59" ("abra o PR 59") abre um pull request. A janela reconhece alguns desses e age sobre eles em vez de enviá-los. A seção "Comandos de voz" abaixo os lista.

O ditado precisa de uma chave de API do Gemini. O guia [Chaves e privacidade](/pt/mods/mastermind/keys-and-privacy/) cobre a permissão da chave, onde ela fica e como revogá-la. Sem ela, "Narsil" diz que a chave está faltando e nada é enviado.

## Como funciona por dentro

### Um socket do Gemini Live por ditado

Quando um ditado abre, `app/voice/gemini.cjs` abre um WebSocket para o Gemini Live e envia um `setup` com o modelo (`gemini-3.5-transcribe-live` por padrão), texto como única saída e `inputAudioTranscription`. A detecção automática de atividade fica desligada: a janela diz quando a sua fala começa (`activityStart`) e termina (`activityEnd`). Assim o áudio só sai do computador entre a palavra de ativação, ou o botão, e o fim do ditado.

O áudio é o PCM de 16 kHz, 16 bits, mono do ouvido, enviado em base64. Enquanto o Gemini abre, o ouvido guarda até cerca de 10 segundos de áudio, para que as primeiras palavras não se percam. A transcrição é reunida de `serverContent.inputTranscription`; a resposta do próprio modelo é ignorada. O fim se resolve em `turnComplete`, ou 4 segundos depois com as palavras até ali. Se a conexão cai no meio do ditado, as palavras até ali são mantidas.

Dois sinais sonoros dizem o que o microfone está fazendo: duas notas ascendentes quando abre, duas descendentes quando fecha, e duas graves quando um ditado falha. Os primeiros 0,3 segundo depois do sinal de abertura ficam de fora, de modo que o sinal não é enviado nem tomado pela sua voz.

### O idioma

Deixado a adivinhar, o Gemini tomava frases curtas em espanhol por hindi ou coreano. Por isso o ditado pede o idioma do ouvido, e o espanhol vira `es-419`, o espanhol latino-americano, o espanhol que o Gemini lista. `MASTERMIND_DICTATION_LANG` define outro (`en-US`), ou `auto` para deixar o Gemini adivinhar.

### Como um ditado termina

`app/voice/controller.cjs` usa os tiques de 200 ms do ouvido como relógio:

| Situação                                             | O que acontece              |
| ---------------------------------------------------- | --------------------------- |
| Cerca de 2 s de silêncio depois de falar             | o ditado termina            |
| As palavras até ali ficam penduradas e vem uma pausa | ele espera 4 s em vez disso |
| 10 s sem fala nenhuma                                | descartado, nada é enviado  |
| Um minuto                                            | o máximo que um ditado dura |
| O botão do microfone, apertado de novo               | termina na hora             |

As palavras ficam "penduradas" quando terminam numa palavra de ligação, um artigo, uma preposição ou uma vírgula: `que`, `y`, `el`, `para`, uma vírgula, dois-pontos. Uma pausa depois de "Quiero que…" ("Quero que…") é você pensando, não o fim. Um sinal de fim de frase as encerra.

Dentro de um ditado, "Confirmo" e "Narsil" são só palavras dele. Nada é aprovado, e nada novo abre.

### O vocabulário

Cada ditado dá ao Gemini uma lista de palavras para escrever como se pretende (`customVocabulary`). `app/voice/vocabulary.cjs` a monta a partir de três fontes, cada palavra uma vez:

1. Uma lista embutida: os nomes da Narsil (`Narsil`, `Mastermind`, `gentle-ai`, `Anduril`, `Confirmo`…) e palavras de software como se dizem em espanhol (`mergear`, `commitear`, `pushear`, `deployar`, `pull request`, `rama`…).
2. O nome da pasta de cada sessão aberta, para que os nomes dos projetos saiam certos.
3. As suas próprias palavras, uma palavra ou frase por linha em `vocabulary.txt` na pasta do hub (`#` inicia um comentário).

Ela é lida a cada ditado, então uma palavra nova não precisa de reinício. O Gemini aceita até 1.000 palavras e funciona melhor com cerca de 100, por isso a lista embutida fica abaixo disso.

### Comandos de voz

Um ditado que combina com um destes padrões age em vez de ser enviado. Cada padrão é estreito de propósito: quando não está claro, o texto vai para a sessão como uma mensagem comum.

- **Mudar de sessão.** "Ve a la conversación orquestadora", "cambiar la conversación de Narsil Mastermind". A palavra `conversación` é obrigatória, então uma mensagem que começa com "ve a" e contém o nome de uma sessão ainda é enviada. O nome é comparado sem maiúsculas nem acentos com o título e a pasta da sessão. A janela diz para onde foi (`Ahora veo pet.`) e lê a última resposta dessa sessão. Um nome que cabe em várias sessões é lido numerado, e "la dos" escolhe uma.
- **Abrir uma conversa.** "Abre una conversación en anduril para arreglar el login" ("abra uma conversa em anduril para consertar o login") abre uma conversa nova e independente nesse repositório como rascunho no app Claude, por um link `claude://code/new`. A janela pergunta `¿La envío? Di «Confirmo», o envíala tú.` ("Eu a envio? Diga Confirmo, ou envie você."). Os repositórios são as pastas com um `.git` na sua pasta de projetos. O app Claude pede a sua permissão antes de abrir um rascunho a partir de um link, toda vez.
- **Abrir um pull request.** "Abre el PR 59" abre esse pull request no navegador, quando é um dos pull requests abertos que o Plan lista para o repositório da conversa mostrada.
- **Agendar uma tarefa na nuvem.** "Programa una tarea en backendTemplate para revisar las dependencias cada lunes a las 9" ("programe uma tarefa em backendTemplate para revisar as dependências toda segunda às 9") abre uma conversa cuja primeira mensagem pede ao Claude que crie a tarefa agendada na nuvem com `RemoteTrigger`. "Crea una tarea en anduril" sozinha continua sendo uma mensagem, já que é uma tarefa pendente do Anduril.
- **Anexar uma captura de tela.** "Agrega un pantallazo de Chrome" ("adicione uma captura de tela do Chrome") tira uma foto dessa janela e a anexa à sua próxima mensagem. Um "captura" solto só conta depois de "toma", "saca" ou "haz".
- **Anexar um arquivo.** "Adjunta el archivo informe que está en Descargas" ("anexe o arquivo informe que está em Downloads") encontra o arquivo pelo nome nas pastas nomeadas e o anexa. Arquivos ocultos, repositórios de chaves e arquivos cujo nome diz key, token, password, credential ou secret nunca são encontrados.

O guia [Chat e prompts](/pt/mods/mastermind/chat-and-prompts/) cobre a caixa do chat em que eles vão parar.

## Construa com o Claude

Peça ao Claude o ditado como uma pequena máquina de estados. A parte que dá errado é quando ele termina, não como transcreve.

### Um prompt que você pode usar

O prompt a seguir foi escrito para este guia como sugestão. Não é o prompt da pessoa autora.

> No meu app Electron, adicione um módulo de ditado `gemini.cjs` que abra um WebSocket para o Gemini Live (`BidiGenerateContent`) com o modelo `gemini-3.5-transcribe-live`. O `setup` dele pede saída em texto e `inputAudioTranscription` com `languageCodes` e `customVocabulary`, e desliga a detecção automática de atividade. Depois do setup, envie `activityStart`; envie o áudio em base64 `audio/pcm;rate=16000`; no fim, envie `activityEnd` e espere `turnComplete` ou 4 segundos. Reúna só `serverContent.inputTranscription.text`. Leia a chave de `GEMINI_API_KEY`, senão de `gemini-key.txt`, a cada ditado. Nunca ponha a chave numa mensagem de erro. Depois um controlador que encerre o ditado após 2 segundos de silêncio, 4 se as palavras até ali terminarem numa palavra de ligação ou numa vírgula, o descarte após 10 segundos sem fala e o limite em um minuto. Teste com um servidor WebSocket falso em 127.0.0.1.

### O que conferir na resposta do Claude

1. A detecção de atividade está desligada, e a janela envia `activityStart` e `activityEnd` por conta própria.
2. O áudio só é enviado enquanto um ditado está aberto, e as primeiras palavras são guardadas enquanto o socket abre.
3. A chave é lida a cada ditado e não aparece em nenhum erro, registro ou mensagem para a página.
4. A regra do silêncio tem dois comprimentos, e uma frase que termina com uma palavra pendurada espera mais.
5. Um endpoint falso só é aceito em `127.0.0.1` ou `localhost`. A chave de verdade nunca pode poder ser enviada a outro host.
6. O idioma está definido. Sem ele, frases curtas saem no idioma errado.

Se uma verificação falhar, diga ao Claude o que você vê: "eu disse uma frase curta e ela foi transcrita em coreano".

### Como a pessoa autora pediu

Este foi registrado. `docs/project/PROJECT.md` cita a ideia que a pessoa autora guardou: "Transcripción híbrida: reconocedor local de Windows con gramática cerrada para la palabra de activación y la de confirmación (aprobar nunca depende de la nube), y Gemini Live por API solo para el dictado largo." Tradução para o português: transcrição híbrida, com o reconhecedor local para as duas palavras e o Gemini Live por API só para o ditado longo.

O registro de tarefas `odd/tasks/voice-input.md` guarda a escolha da pessoa autora para como um ditado termina, "Lo envía solo (Recomendado)" ("Envia sozinho (Recomendado)"), com o texto dela:

> "Al callarte ~1,5 s, el texto va como prompt a la sesión mostrada (por la cola del hub, como el cuadro del chat) y aparece en el chat. Sin tocar el mouse; si Gemini lo entiende mal, lo corriges con otro dictado."

Tradução para o português: quando você se cala por cerca de 1,5 s, o texto vai como prompt para a sessão mostrada (pela fila do hub, como a caixa do chat) e aparece no chat. Sem mouse; se o Gemini entender mal, você corrige com outro ditado. Esse texto era uma opção oferecida à pessoa autora, e o que está registrado é a escolha. O código hoje espera cerca de 2 segundos (`silenceMs = 2_000`), e 4 quando as palavras ficam penduradas; o README descreve esses valores, não os 1,5 segundo da opção.

`PROJECT.md` também registra duas melhorias posteriores como feitas: "Fijar el español en el dictado de Gemini Live, para que las frases cortas no salgan en hindi o coreano." ("Fixar o espanhol no ditado do Gemini Live, para que as frases curtas não saiam em hindi ou coreano."), e o vocabulário: "Vocabulario propio en el dictado (customVocabulary de Gemini Live): darle palabras como «Narsil», «Mastermind», «gentle-ai», «Anduril» o los nombres de los proyectos para que las transcriba bien." ("Vocabulário próprio no ditado: dar a ele palavras como Narsil, Mastermind, gentle-ai, Anduril ou os nomes dos projetos para que as transcreva bem.")

#### Reconstrução a partir do histórico de commits

Os comandos de voz não têm pedido registrado próprio. A partir de `git log` no narsil-mastermind:

- `302afd2` (2026-12-04) "feat(app): change the session shown by voice" e depois `68403b5` "feat(app): require 'conversación' to change session by voice", de modo que uma mensagem que começa com "ve a" ainda é enviada.
- `4808c9a` "feat(app): open a new conversation in a repository by voice" e `dabff7a` (2026-12-09) "feat(app): send a new conversation's draft by voice".
- `955c606` (2026-12-10) "feat: list a repository's open pull requests in Plan and open them by click or voice".
- `072d517` (2026-12-07) "feat(app): schedule a cloud task by voice" e `28ce870` "feat: add a screenshot or a file to a message by voice".
- `5817fd6` (2026-12-05) "fix(voice): let a pause mid-sentence keep the dictation open", a regra de 4 segundos para palavras penduradas.

## Código de referência

Citado como está do [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). O setup que o Gemini recebe, em `app/voice/gemini.cjs`:

```js
send({
  setup: {
    model: `models/${model}`,
    generationConfig: { responseModalities: ['TEXT'] },
    inputAudioTranscription: {
      ...(languageCodes.length > 0 ? { languageCodes } : {}),
      ...(vocabulary.length > 0 ? { customVocabulary: vocabulary } : {}),
    },
    realtimeInputConfig: { automaticActivityDetection: { disabled: true } },
  },
})
```

O que faz as palavras ficarem penduradas, em `app/voice/controller.cjs`:

```js
function looksUnfinished(text) {
  const trimmed = String(text ?? '').trim()
  if (trimmed === '') return false
  if (/[,:;…]$|\.\.\.$/.test(trimmed)) return true
  if (/[.!?]["»)\]]*$/.test(trimmed)) return false
  const word = trimmed
    .split(/\s+/)
    .at(-1)
    .toLowerCase()
    .replace(/[^\p{L}]/gu, '')
  return HANGING_WORDS.has(word)
}
```

## Erros comuns e como testar

- **Deixar o Gemini detectar a atividade.** Então ele decide quando você falou, e o áudio seria transmitido enquanto você está em silêncio. A janela diz quando a fala começa e termina.
- **Não definir o idioma.** Frases curtas saem em outro idioma.
- **Terminar a cada pausa.** "Quiero que…" não é uma mensagem terminada. Olhe como as palavras terminam.
- **Enviar um texto que era para ser um comando.** Uma mensagem que começa com "ve a" ainda é uma mensagem. Exija a palavra inequívoca, aqui `conversación`.
- **Uma chave que pode alcançar outro host.** `MASTERMIND_GEMINI_ENDPOINT` só é aceito para `ws://127.0.0.1` ou `ws://localhost`, de modo que a chave vai para o Google ou para lugar nenhum.
- **Tratar o texto como seguro.** O que o Gemini devolve é mostrado como texto e enviado como prompt. Nunca o renderize como marcação.

Para testar, `node --test --test-timeout=8000 app/test/*.test.mjs` roda os testes da janela. Em `voice.test.mjs`, "about 2 s of silence after speaking ends the dictation and gives its text" e "a pause where the words so far hang («Quiero que») waits 4 s before ending the dictation" cobrem o fim, e "a dictation is capped at a minute" o limite. `gemini.test.mjs` tem "opens Gemini Live with the key, asks for the transcription only, and starts the activity once set up" e "dictations go to Google, or to a stand-in on this computer, never elsewhere". `vocabulary.test.mjs` confere "never more words than Gemini takes".

## Para ir além

- Acrescente as suas próprias palavras a `vocabulary.txt`: os nomes dos seus clientes, das suas ferramentas, o nome de um colega.
- Faça um ditado com uma pausa longa no meio e veja qual regra o encerra.
- Leia [Aprovação por voz](/pt/mods/mastermind/approving-by-voice/), em que um ditado vira a resposta a uma pergunta em vez de uma mensagem.
- Leia [Leitura em voz alta](/pt/mods/mastermind/reading-aloud/) para o que a janela diz de volta.
