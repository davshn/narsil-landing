---
title: O ouvido
description: 'Como a janela do Narsil Mastermind escuta no seu próprio computador, com o reconhecedor de fala do Windows, só duas palavras, Narsil e Confirmo, e como silenciá-la.'
route: mastermind
order: 8
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: app/voice/listen.ps1
  - repo: mastermind
    path: app/voice/listener.cjs
  - repo: mastermind
    path: app/voice/controller.cjs
  - repo: mastermind
    path: app/voice/muted.cjs
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: odd/tasks/voice-input.md
  - repo: mastermind
    path: docs/project/PROJECT.md
---

## O que faz

Enquanto a janela do Narsil Mastermind está aberta, ela escuta o seu microfone padrão. Ela não transcreve o que você diz. Espera só duas palavras:

- **"Narsil"** abre um ditado (o guia 9 o cobre).
- **"Confirmo"** ("eu confirmo") é a palavra de confirmação. O guia 11 cobre como ela aprova uma permissão.

A escuta é feita pelo próprio reconhecedor de fala do Windows, no seu computador. Nada é enviado a lugar nenhum por essas duas palavras, e aprovar nunca depende da nuvem. Funciona seja qual for a janela que está na frente, então o Claude não precisa estar com o foco.

O reconhecedor recebe uma lista fechada: as duas palavras mais um conjunto de palavras comuns em espanhol (`bueno`, `vale`, `claro`, `gracias`, `hola`…) que não têm outra função além de dar à conversa comum outro lugar para cair. Um reconhecedor de lista encaixa cada frase no item mais próximo que conhece, então, sem esses chamarizes, uma frase solta muitas vezes seria ouvida como "Narsil". Ele escuta em espanhol quando o Windows tem o reconhecimento de fala em espanhol instalado.

Ao lado do botão do microfone há um microfone riscado. Apertá-lo fecha o próprio microfone: um ditado em andamento é descartado, e nada é ouvido (nem "Narsil", nem "Confirmo") até você apertá-lo de novo. O botão então diz `Micrófono silenciado` ("Microfone silenciado"). A escolha é mantida entre reinícios.

## Como funciona por dentro

### Um processo PowerShell separado

O processo principal da janela inicia `app/voice/listen.ps1` oculto e fala com ele por linhas de JSON. O script reporta `ready` e depois eventos `heard` com a palavra, o quanto o reconhecedor tem certeza e o texto bruto; também envia um tique `voice` a cada 200 ms dizendo se o microfone está captando som. A janela lhe envia comandos na entrada dele: `stream on`, `stream off` e `quit`.

O script usa a API `Windows.Media.SpeechRecognition` com restrições de lista. Ele lê o microfone pelo `winmm` do Windows a 16 kHz, 16 bits, mono, que também é o formato de áudio que o Gemini aceita num ditado. Esse áudio fica no computador até um ditado começar.

`app/voice/listener.cjs` o supervisiona: uma linha malformada é descartada, um script que morre é iniciado de novo, e depois de cinco falhas seguidas sem `ready` ele desiste. Se o Windows não tem nenhum idioma de fala instalado (código de saída 3), ele diz isso uma vez e não tenta de novo.

### Três grafias para "Narsil", uma para "Confirmo"

O reconhecedor devolve cada palavra do jeito que foi dada. A lista guarda três grafias da palavra de ativação e trata todas como ela:

| Lista   | Palavras                                                                                                                            |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| wake    | `Narsil`, `Nar sil`, `Narcil`                                                                                                       |
| confirm | `Confirmo`                                                                                                                          |
| other   | os chamarizes, como `si`, `no`, `bueno`, e alguns parecidos com "Confirmo" (`informo`, `conforme`, `confio`, `con firma`, `comino`) |

Uma palavra ouvida na terceira lista é descartada. Os chamarizes parecidos com "Confirmo" estão ali para que "informo" ou "conforme" não virem uma aprovação.

### O que conta como dito de propósito

Reconhecer a palavra não basta. O controlador (`app/voice/controller.cjs`) também olha o formato do som em volta dela, a partir dos tiques de 200 ms. Uma palavra dita de propósito é uma rajada curta de voz depois de um silêncio. A fala de um vídeo ou de pessoas por perto é mais longa ou contínua.

|                         | "Confirmo"                    | "Narsil"                           |
| ----------------------- | ----------------------------- | ---------------------------------- |
| Rajada mais longa       | 2 s                           | 3 s                                |
| Silêncio antes          | pelo menos 0,6 s              | pelo menos 0,6 s                   |
| Ouvida dentro de        | 2,5 s do fim dela             | 3 s do fim dela                    |
| Certeza do reconhecedor | High ou Medium (para aprovar) | High, Medium ou Low (não Rejected) |

"Narsil" é mais frouxa porque só abre um ditado, e era difícil de dizer direito. "Confirmo" aprova coisas, então continua rigorosa. O guia 11 cobre o único limite que nenhuma regra resolve: a janela não distingue a sua voz da de outra pessoa.

### A janela não se ouve

O microfone também capta a própria voz da janela pelos alto-falantes. Enquanto a janela lê em voz alta (guia 10), e por 3 segundos depois, que é o atraso do reconhecedor, "Narsil" não abre nenhum ditado. O botão do microfone ainda abre. Uma leitura nunca diz "Confirmo": um pedido que contém a palavra fica para o seu cartão.

### Silenciar

`app/voice/muted.cjs` guarda o silenciamento na pasta do próprio app, em `microphone.json`. Qualquer coisa ilegível conta como não silenciado, mas uma janela que abre silenciada nunca inicia o ouvido. Enquanto silenciada, um pedido é lido com o lugar onde responder, `El micrófono está silenciado: apruébalo en su tarjeta.` ("O microfone está silenciado: aprove-o no cartão dele."), e deixado para o cartão. O botão do alto-falante é um silenciamento à parte, para o que a janela lê em voz alta.

### Sem um reconhecedor

Fora do Windows, ou sem um idioma de reconhecimento de fala instalado (Configurações, Hora e idioma, Fala), o botão diz o motivo e fica desligado. Se você definir `MASTERMIND_VOICE_LANG` para um idioma que o Windows não tem, o ouvido fica desligado e diz isso. Nunca recorre a outro idioma.

### De onde veio o ouvido

O ouvinte é `app/voice/listen.ps1`. Ele tem uma restrição de lista e um leitor de microfone, com duas listas (a palavra de ativação e a de confirmação), sem verificar qual janela está na frente e sem apertar teclas.

## Construa com o Claude

Peça ao Claude a menor versão deste ouvido: um reconhecedor na sua máquina que reporta duas palavras, e nada mais. A única ideia que ele precisa acertar é a lista fechada com chamarizes. Um reconhecedor que recebe só duas palavras as ouvirá em tudo.

### Um prompt que você pode usar

O prompt a seguir foi escrito para este guia como sugestão. Não é o prompt da pessoa autora.

> No meu app Electron para Windows, adicione um ouvido: um script PowerShell `listen.ps1` que use `Windows.Media.SpeechRecognition` com três listas `SpeechRecognitionListConstraint`, etiquetadas `wake` (Narsil, Nar sil, Narcil), `confirm` (Confirmo) e `other` (cerca de quarenta palavras comuns em espanhol, mais algumas que soam como Confirmo). Ele escolhe um idioma de reconhecimento em espanhol se o Windows tiver um e sai com o código 3 se não tiver nenhum idioma. Imprime um objeto JSON por linha na saída padrão: `ready`, `heard` com `word` (`wake`, `confirm`) e `confidence`, e nada para a lista `other`. Um módulo Node o inicia oculto, interpreta as linhas, descarta as malformadas, o reinicia depois de uma falha e desiste depois de cinco falhas seguidas. Teste o lado Node com um script falso que imprime linhas.

### O que conferir na resposta do Claude

1. São três listas, não duas. Os chamarizes são a terceira, e o que ela ouve é jogado fora.
2. O script sai quando não tem idioma de reconhecimento, e o lado Node não tenta de novo nesse caso.
3. O lado Node descarta uma linha que não é JSON válido, e uma linha dividida em dois pedaços chega inteira.
4. Nada no script envia áudio a lugar nenhum. O reconhecedor roda na máquina.
5. `quit` encerra o processo, e um processo que o ignora é morto depois de uma espera curta.

Se uma verificação falhar, diga ao Claude o que você vê: "a conversa comum é ouvida como Narsil, não há lista de palavras chamariz".

### Como a pessoa autora pediu

Este foi registrado. O plano dele, em `docs/project/PROJECT.md`, lista a ideia que a pessoa autora guardou, em espanhol:

> "Transcripción híbrida: reconocedor local de Windows con gramática cerrada para la palabra de activación y la de confirmación (aprobar nunca depende de la nube), y Gemini Live por API solo para el dictado largo."

Tradução para o português: transcrição híbrida: reconhecedor local do Windows com gramática fechada para a palavra de ativação e a de confirmação (aprovar nunca depende da nuvem), e o Gemini Live por API só para o ditado longo.

O mesmo arquivo registra a restrição "Ignora el audio de fondo." ("Ignora o áudio de fundo.") e, depois, uma correção quando um vídeo despertou o ouvido:

> "«Narsil» solo como palabra aislada, igual que «Confirmo», para que el audio de fondo no abra dictados."

Tradução para o português: "Narsil" só como palavra isolada, como "Confirmo", para que o áudio de fundo não abra ditados.

O registro de tarefas `odd/tasks/voice-input.md` registra a escolha da pessoa autora entre opções como "Narsil / Confirmo (Recomendado)" (L3). O texto da opção dizia: "Activación «Narsil», ya afinada en narsil-pet con sus palabras señuelo; confirmación «Confirmo», distinta y poco común en una charla." Tradução para o português: ativação "Narsil", já ajustada no narsil-pet com as suas palavras chamariz; confirmação "Confirmo", diferente e pouco comum numa conversa. Esse texto foi escrito como uma das opções oferecidas, então o que está registrado é a escolha, não uma frase da própria pessoa autora.

#### Reconstrução a partir do histórico de commits

A partir de `git log` no narsil-mastermind:

- `c5e2358` (2026-12-04) "fix(app): open a dictation only on Narsil said on its own". A mensagem dele: a fala de um vídeo ou de pessoas por perto despertava o ouvido com "Narsil".
- `8c19eb9` (2026-12-04) "fix(voice): loosen the Narsil wake word, keep Confirmo strict". A rajada da palavra de ativação ficou mais longa e o seu piso de confiança mais baixo.
- `4e1c445` (2026-12-09) "feat(app): mute the microphone from the window". A mensagem dele: a escolha é mantida entre reinícios, de modo que uma janela que abre silenciada nunca abre o microfone.

## Código de referência

Citado como está do [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). As três listas em `app/voice/listen.ps1`:

```powershell
$WakeWords = @('Narsil', 'Nar sil', 'Narcil')
$ConfirmWords = @('Confirmo')
$DecoyWords = @(
  'si', 'no', 'bueno', 'entonces', 'pero', 'ahora', 'vale', 'listo', 'claro',
  ...
  'siempre', 'informo', 'conforme', 'confio', 'con firma', 'comino'
)
```

As palavras ditas de propósito, em `app/voice/controller.cjs`:

```js
const CONFIRM_WORD = { wordMaxMs: 2_000, silenceBeforeMs: 600, heardWithinMs: 2_500 }
const WAKE_WORD = { wordMaxMs: 3_000, silenceBeforeMs: 600, heardWithinMs: 3_000 }
const WAKE_CONFIDENCES = new Set(['High', 'Medium', 'Low'])
const TICK_MS = 200
```

O silenciamento, em `app/voice/muted.cjs`:

```js
function readMuted(dir) {
  try {
    return JSON.parse(readFileSync(path.join(dir, FILE), 'utf8'))?.muted === true
  } catch {
    return false
  }
}
```

## Erros comuns e como testar

Estes vêm do código, dos testes dele e do registro de tarefas:

- **Só duas listas.** Sem chamarizes, o reconhecedor encaixa a conversa comum em "Narsil". Dê a ele outro lugar para cair.
- **Confiar só na palavra.** Uma palavra ouvida num vídeo continua sendo uma palavra. Olhe a rajada e o silêncio antes dela.
- **O ouvido ouvindo a janela.** Uma leitura que diz a palavra de ativação, ou uma sessão cujo nome contém "Narsil", poderia abrir o próprio ditado. A janela ignora a palavra enquanto lê.
- **Recorrer a outro idioma.** Um idioma que o Windows não tem precisa deixar o ouvido desligado, não virar inglês enquanto a tela diz pronto.
- **Um silenciamento que se esquece.** Guarde-o em disco e leia-o antes de iniciar o ouvido.
- **Não testar com um microfone de verdade.** O registro de tarefas diz isso claramente: o ouvinte foi rodado contra o reconhecedor do Windows e as palavras não foram faladas para ele. Os chamarizes e os limites da rajada são ajustados pelo uso, não provados por um teste.

Para testar, `node --test --test-timeout=8000 app/test/*.test.mjs` no narsil-mastermind roda os testes da janela. Em `listener.test.mjs`, "a line split across chunks arrives whole, and malformed lines are dropped" e "an ear that keeps failing before it is ready gives up" cobrem o supervisor. "a MASTERMIND_VOICE_LANG that is not installed: says so once and does not fall back to another" cobre o idioma. `muted.test.mjs` cobre "the mute is kept and read back; none kept reads as not muted".

## Para ir além

- Acrescente uma palavra sua à lista de ativação e veja o que os chamarizes fazem com ela.
- Teste o ouvido com um vídeo tocando e compare com que frequência "Narsil" abre um ditado com e sem a regra da rajada.
- Leia [Ditado](/pt/mods/mastermind/dictation/) para o que acontece depois de "Narsil", e [Aprovação por voz](/pt/mods/mastermind/approving-by-voice/) para o que "Confirmo" pode fazer.
- O guia [Chaves e privacidade](/pt/mods/mastermind/keys-and-privacy/) diz o que sai do seu computador e quando.
