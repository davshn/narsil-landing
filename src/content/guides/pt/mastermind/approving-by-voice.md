---
title: Aprovação por voz
description: 'Como a janela do Narsil Mastermind lê uma permissão ou pergunta em voz alta e espera o Confirmo, e as regras que impedem o áudio de fundo e a própria voz dela de aprovar qualquer coisa.'
route: mastermind
order: 11
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: app/renderer/approve.js
  - repo: mastermind
    path: app/renderer/asks.js
  - repo: mastermind
    path: app/voice/controller.cjs
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: odd/tasks/voice-approval.md
  - repo: mastermind
    path: docs/project/PROJECT.md
---

## O que faz

Quando uma sessão precisa da sua resposta, a janela a lê em voz alta e espera uma palavra. Uma permissão:

```text
e2e pide permiso para Bash: npm test. ¿Lo apruebas?
```

("e2e pede permissão para Bash: npm test. Você aprova?") Você diz "Confirmo" e ela é aprovada. O cartão mostra o que a voz está fazendo: lendo, esperando "Confirmo" ou esperando a sua resposta ditada. O nome da sessão e o comando acima são inventados.

Uma pergunta do Claude é lida com as opções numeradas: "Uno: …. Dos: …. Dicta tu respuesta." ("Um: …. Dois: …. Dite a sua resposta.") O microfone abre sozinho quando a pergunta foi lida inteira. Você diz o número da opção ("la dos", "segunda"), o rótulo dela, ou outra coisa, que vira a resposta escrita. A janela a lê de volta, `Respondo: …. ¿Lo envío?` ("Respondo: …. Eu envio?"), e "Confirmo" a envia.

Negar por voz não é oferecido. O silêncio deixa os 30 segundos de uma permissão se esgotarem, e o prompt do próprio Claude Code aparece. O cartão tem o botão de negar.

Este é o único lugar em que a voz pode agir sem um clique, então a maior parte do guia trata do que a impede de agir errado. A regra principal: o que não foi lido não é aprovado por voz.

## Como funciona por dentro

### Um pedido por vez

A janela procura pedidos quatro vezes por segundo, de modo que um é lido assim que chega. Ela os lê um por vez, do mais antigo ao mais novo, de qualquer sessão. Um "Confirmo" aprova só o pedido que acabou de ser lido. `app/renderer/approve.js` é o aprovador: uma pequena máquina de estados sobre os pedidos, as palavras que o ouvido escuta e os ditados.

### Quando o "Confirmo" conta

Ele só conta quando tudo isto vale:

1. O pedido foi **lido inteiro**, e a leitura dele **terminou há pelo menos 1 segundo** (`CONFIRM_GRACE_MS`). A própria voz da janela pelos alto-falantes, ou o seu eco, portanto não aprova nada.
2. O pedido **ainda espera**. Depois dos 30 segundos, ou depois de um clique no cartão, um "Confirmo" é fundo.
3. O reconhecedor **tem certeza da palavra**: confiança High ou Medium. Low ou Rejected não aprova nada.
4. É uma **palavra isolada**: uma rajada de voz de no máximo 2 segundos, depois de um silêncio de pelo menos 0,6 segundo, ouvida em até 2,5 segundos (guia 8). Um "Confirmo" no meio da fala de um vídeo ou de pessoas por perto é fundo.

Qualquer outro "Confirmo" é áudio de fundo e não aprova nada. Ele também aprova uma coisa só uma vez: um segundo não faz nada.

### O que não foi lido não é aprovado

Um pedido fica no seu cartão, e o cartão diz o motivo, quando:

| Caso                                                                                | O cartão diz                                                                                 |
| ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| O alto-falante está silenciado, ou o Fish Audio falha ou não tem chave              | `La voz está silenciada: respóndelo aquí.` e `No se pudo leer en voz alta: respóndelo aquí.` |
| O microfone está silenciado                                                         | `El micrófono está silenciado: respóndelo aquí.`                                             |
| O detalhe de uma permissão tem mais de 400 caracteres                               | `Es largo para leerlo: respóndelo aquí.`                                                     |
| Resta pouco tempo: menos de 8 s para uma permissão, menos de 15 s para uma pergunta | `Sin tiempo para leerlo: respóndelo aquí.`                                                   |
| O pedido tem várias perguntas                                                       | `Por voz va una pregunta a la vez: respóndelas aquí.`                                        |
| O pedido ou a resposta ditada contém a palavra "Confirmo"                           | `Lleva una palabra de voz: respóndelo aquí.`                                                 |
| O conteúdo do pedido mudou sob o mesmo id enquanto era lido                         | `Cambió mientras se leía: respóndelo aquí.`                                                  |

("Responda aqui" termina cada linha.) Os dois últimos são guardas para texto que a sessão controla. Uma sessão poderia pôr "Confirmo" num comando ou numa pergunta, para que a janela o lesse em voz alta e depois tomasse o próprio eco por você. Um pedido que contém a palavra fica para o seu cartão, e o resto da leitura espera enquanto um pedido espera por "Confirmo" ou pela resposta dele. O nome de uma sessão é lido inteiro, mas nunca como "Confirmo".

### Responder a uma pergunta

A resposta ditada é associada a uma opção pelo número (`uno`, `la dos`, `segunda`, `3`, até dez) ou pelo rótulo dela. Um rótulo conta pelas palavras inteiras: "push" não nomeia "Pushear todo". Para uma escolha única, exatamente uma opção precisa ser nomeada. Para uma escolha múltipla, toda opção nomeada conta. Qualquer outra coisa é a resposta escrita, `Otra respuesta` ("Outra resposta"). Um novo ditado antes do "Confirmo" substitui a resposta.

Enquanto uma pergunta espera a sua resposta falada, um ditado vai para ela em vez de ir para a sessão. Uma resposta ditada logo depois de a pergunta fechar, até 20 segundos, não vai a lugar nenhum. A janela diz `Esa pregunta ya se cerró: no envié tu respuesta.` ("Essa pergunta já fechou: não enviei a sua resposta.")

### O limite que a janela diz em voz alta

Nada distingue a sua voz da de outra pessoa. Um "Confirmo" isolado e claro vindo de um alto-falante na sala ainda conta. O README diz isso. A próxima seção conta como a pessoa autora enfrentou isso.

## Construa com o Claude

Peça ao Claude o aprovador, mas faça-o partir das regras e teste-as com fragmentos soltos de fala. O código é curto. Os testes são o trabalho.

### Um prompt que você pode usar

O prompt a seguir foi escrito para este guia como sugestão. Não é o prompt da pessoa autora.

> No meu app Electron, adicione `approve.js`, um módulo puro que recebe pedidos pendentes (`{ id, sessionId, kind, tool, summary, questions, openedAt }`), os eventos `confirm` do ouvido com uma `confidence` e uma flag `isolated`, e os ditados. Ele lê um pedido por vez, do mais antigo ao mais novo, com uma função `speak(text)` que resolve como a leitura terminou (`done`, `failed`, `stopped` ou `muted`). Um "Confirmo" aprova só o pedido que acabou de ser lido, só se a leitura terminou `done` há pelo menos 1 segundo, o pedido ainda espera, a confiança é High ou Medium e `isolated` é verdadeiro. Ele deixa para o cartão um pedido cujo detalhe passa de 400 caracteres, que tem várias perguntas, com menos de 8 segundos restantes (15 para uma pergunta), ou cujo texto contém a palavra "confirm". Para uma pergunta, associe o ditado por palavras numéricas até dez ou por rótulo de palavra inteira, leia a resposta de volta e envie-a com "Confirmo". Teste com fragmentos: "Confirmo" durante a leitura, 0,5 segundo depois, com confiança Low, sem pedido, depois de o pedido terminar, duas vezes.

### O que conferir na resposta do Claude

1. Todo caso da última frase do prompt **não aprova nada**. Cada um tem o seu teste.
2. Uma leitura que contém "Confirmo" nunca é lida, e o pedido fica para o seu cartão.
3. `speak` devolver qualquer coisa que não seja `done` deixa o pedido para o seu cartão.
4. Um rótulo é associado por palavras inteiras.
5. A guarda está no módulo que aprova, não só na página que desenha o cartão.

Se uma verificação falhar, diga ao Claude o que você vê: "um Confirmo dito menos de um segundo depois da leitura aprovou a permissão".

### Como a pessoa autora pediu

Este foi registrado. `odd/tasks/voice-approval.md` cita o passo do plano, a S1, em espanhol:

> "9. Aprobación por voz completa: la app lee en voz alta qué se aprueba, espera la palabra de confirmación e ignora el audio de fondo; se prueba con fragmentos sueltos."

Tradução para o português: passo 9, aprovação por voz completa: o app lê em voz alta o que se aprova, espera a palavra de confirmação e ignora o áudio de fundo; é testado com fragmentos soltos.

A S2 cita as restrições, do `PROJECT.md`: "Aprobar por voz exige una palabra de confirmación distinta y leer en voz alta qué se aprueba." e "Ignora el audio de fondo." ("Aprovar por voz exige uma palavra de confirmação distinta e ler em voz alta o que se aprova." e "Ignora o áudio de fundo.")

A S3 registra a escolha da pessoa autora, "Permisos y preguntas", com os textos das duas opções:

> "La ventana lee cada permiso pendiente (qué sesión, qué herramienta y qué hace) y «Confirmo» lo aprueba."

> "Además lee cada pregunta con sus opciones; respondes con «Narsil» y dictando la opción, la ventana repite la respuesta y «Confirmo» la envía. Va justo en 30 s (leer, dictar, repetir, confirmar) y usa más Gemini."

Tradução para o português: a janela lê cada permissão pendente (qual sessão, qual ferramenta e o que faz) e "Confirmo" a aprova. Além disso lê cada pergunta com as suas opções; você responde com "Narsil" e ditando a opção, a janela repete a resposta e "Confirmo" a envia. Fica justo em 30 s (ler, ditar, repetir, confirmar) e usa mais Gemini. Os textos são opções oferecidas à pessoa autora; o que está registrado como dela mesma é a escolha.

#### Registrado no registro de tarefas: dois fragmentos soltos e uma decisão

A entrada de log L3 (2026-12-04) registra uma falha que deu forma às regras. Dois fragmentos soltos de áudio de fundo chegaram como mensagens de chat, e não foram tomados como instruções nem respostas. A entrada L9 registra uma revisão nativa que achou um problema crítico na guarda: "nothing tells the owner's voice from background speech" (nada distingue a voz da pessoa dona da fala de fundo). Uma correção delimitada acrescentou a regra da rajada depois do silêncio que o guia 8 descreve. O validador achou que ela estreitou o risco sem enfrentá-lo, porque a identidade de quem fala não é tratada. A entrada L10 então registra a decisão da pessoa autora, literalmente:

> "Aceptar el riesgo"

Tradução para o português: "Aceitar o risco." A opção dizia que fica como está, "Confirmo" sozinho, seguro e depois da leitura, e que o README já diz que um "Confirmo" claro de outra pessoa conta. Por isso este guia, e o README, também dizem isso.

#### Reconstrução a partir do histórico de commits

A partir de `git log` no narsil-mastermind:

- `e66deb7` "feat(app): approve permissions and answer questions by voice" e depois `75fe620` "feat(app): wire voice approval into the window and its cards".
- `2215822` "fix(app): keep the window's own voice from approving or waking", a correção que veio do verificador independente.
- `1d78e25` (2026-12-04) "feat: let questions wait for a spoken answer with no time limit", para que uma pergunta não se esgote enquanto você pensa.
- `81ac242` "fix(app): read asks at once, name options up to ten, and leave asks to their cards while the microphone is muted".

## Código de referência

Citado como está do [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Os números que o delimitam, em `app/renderer/approve.js`:

```js
/** After a reading ends, a «Confirmo» this soon is its echo through the speakers, not you. */
export const CONFIRM_GRACE_MS = 1_000
/** The longest permission detail read aloud; a longer one is approved on its card. */
export const SUMMARY_MAX = 400
/** Least time left to read a permission and hear «Confirmo», and to read, dictate, read back and confirm. */
export const PERMISSION_MIN_MS = 8_000
export const QUESTION_MIN_MS = 15_000
/** How sure the recognizer must be of «Confirmo». */
const SURE = new Set(['High', 'Medium'])
```

A guarda contra uma leitura que contém a palavra:

```js
/** Whether text holds «Confirmo» in any form (Confirmó, confirmo). */
const hasConfirm = (text) => plain(String(text ?? '')).includes('confirm')
```

A leitura da permissão:

```js
return {
  text: summary
    ? `${name} pide permiso para ${tool}: ${sentence(summary)} ¿Lo apruebas?`
    : `${name} pide permiso para ${tool}. ¿Lo apruebas?`,
  isWhole: true,
}
```

## Erros comuns e como testar

- **Aprovar o que não foi lido.** Se a leitura falhou, foi silenciada ou foi cortada, a pessoa não a ouviu. Deixe para o cartão.
- **Ouvir a própria voz.** Um período de carência depois da leitura, e nenhum "Confirmo" no que é lido.
- **Confiar em texto que a sessão controla.** Um comando, o rótulo de uma pergunta ou o nome de uma sessão podem conter a palavra. Confira tudo.
- **Contar qualquer "Confirmo".** Olhe a confiança, o pedido ainda esperando e o formato do som.
- **Manter o id do pedido como única prova.** Se o conteúdo dele muda sob o mesmo id, pare de confiar nele.
- **Prometer o que você não consegue fazer.** A janela não distingue a sua voz da de outra pessoa. Diga isso.
- **Chamar de verificado o que só foi testado com falsos.** O registro de tarefas diz que a confiança do reconhecedor real e os limites da rajada não foram conferidos com fala de verdade.

Para testar, `node --test --test-timeout=8000 app/test/approve.test.mjs` no narsil-mastermind. "loose fragments approve nothing: no ask, an ask that ended, an ask answered on its card" e "a Confirmo that was not a word on its own approves nothing" são os fragmentos soltos. "what is not read whole is not approved by voice: muted, failed, stopped, or too long" é a regra principal, e "a reading never says Confirmo: what holds it stays on its card; Narsil is said as it is" o eco. "a question: read, answered by dictation, read back, and sent with Confirmo" é o fluxo inteiro de uma pergunta.

## Para ir além

- Acrescente uma defesa que um vídeo não consiga enfrentar. O registro de tarefas a deixa em aberto: identidade de quem fala e limites conferidos com fala de verdade.
- Faça a janela também negar por voz, e pense no motivo de a pessoa autora ter deixado isso de fora.
- Leia [Permissões e perguntas](/pt/mods/mastermind/permissions-and-questions/) para os cartões que esta voz responde, e [O ouvido](/pt/mods/mastermind/the-ear/) para o formato da palavra.
- Leia [Chaves e privacidade](/pt/mods/mastermind/keys-and-privacy/) para o que a leitura envia para fora.
