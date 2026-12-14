---
title: Chat e prompt
description: 'Come la chat della finestra viene ricostruita dalla conversazione, come i tuoi prompt scritti o dettati arrivano alla sessione, e la risposta in diretta, i comandi slash, Detener e gli allegati.'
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

## Cosa fa

Sotto [la mappa mentale](/it/mods/mastermind/mind-map/), la finestra ha una chat. Mostra la conversazione che hai scelto nell'elenco delle conversazioni: i tuoi messaggi come li hai scritti, e le risposte di Claude come le legge il Markdown (titoli, grassetto, codice, elenchi, citazioni, tabelle). La sua casella invia un prompt a quella conversazione, e non serve avere l'app Claude in primo piano per farlo.

Cosa puoi fare dalla chat:

- **Scrivere un prompt.** Invio manda, Maiusc+Invio va a capo, e la casella cresce fino a circa otto righe. Il prompt arriva alla sessione come se lo avessi digitato in Claude.
- **Guardare la risposta mentre si scrive.** Mentre un turno è in corso, un'ultima bolla tenue con un cursore mostra il testo che Claude sta scrivendo. Sparisce quando la risposta arriva nella chat.
- **Vedere la tua coda.** Un messaggio ancora in attesa compare come una bolla tenue segnata `En cola` ("In coda"). Una matita lo riporta nella casella per modificarlo, e una croce lo annulla.
- **Eseguire un comando slash.** Scrivi `/` all'inizio e la finestra elenca fino a otto comandi corrispondenti sopra la casella.
- **Fermare e riprendere.** Un quadrato rosso ferma il turno in corso. Dopo, un pulsante play invia `Continúa donde lo dejaste.` ("Continua da dove avevi lasciato."), e la sessione risulta `detenida` ("fermata").
- **Accettare un suggerimento.** Con la casella vuota, un'ipotesi del tuo prossimo messaggio compare tenue al suo interno. La freccia destra o Tab la mette nella casella.
- **Allegare file.** Un pulsante a graffetta, trascinare e rilasciare, o incollare.
- **Copiare.** Un pulsante su ogni messaggio lo copia com'è scritto, e uno su ogni blocco di codice copia solo il codice.

Dettare un prompt a voce usa lo stesso percorso del digitarlo. Quella parte è nella [dettatura](/it/mods/mastermind/dictation/).

## Come funziona dentro

La finestra non parla mai con Claude. La chat è una vista di ciò che la mod di ogni sessione riferisce all'hub, e la casella aggiunge soltanto a una coda che la mod legge. Vedi [l'hub](/it/mods/mastermind/the-hub/) per il server e [la finestra](/it/mods/mastermind/the-window/) per l'app.

### La chat viene ricostruita dalla conversazione

L'hub tiene la chat in memoria. Quando si riavvia, o quando avvii una sessione che girava prima, quella memoria è vuota. Perciò la mod la ricostruisce dalla conversazione stessa. `hooks/chat.ts` è puro: prende i messaggi della sessione (letti con `$.session.messages`) e restituisce le voci.

- Conta ogni tuo messaggio, e conta anche l'**ultima risposta di ogni turno**.
- Restano fuori i risultati degli strumenti, le notifiche delle attività, i promemoria di sistema, il riepilogo di una conversazione precedente e le righe di comando. Un testo che inizia con `<` non è un tuo messaggio.
- Un turno ancora in corso non ha ancora una risposta.
- Si tengono le 200 più recenti, e l'intero corpo deve stare sotto il limite di richiesta dell'hub, quindi le voci più vecchie vengono scartate finché ci sta.

La ricostruzione gira quando la mod si carica (una conversazione avviata, ripresa o ricaricata) e ogni volta che l'hub risponde a un resoconto con `201`, che significa "non conoscevo questa sessione". Sostituisce ciò che l'hub teneva. Dopo, le nuove voci arrivano in diretta: il tuo messaggio all'inizio di un turno e la risposta di Claude alla sua fine. Ciò che l'hub dimentica, come le azioni di Claude tra due messaggi, non torna con una ricostruzione.

### I tuoi prompt passano per una coda

La casella invia il testo a `POST /sessions/<id>/prompts`. L'hub ne mette in coda fino a 50 per sessione e rifiuta il resto con `429`. Quella chiamata richiede la chiave propria della finestra, quindi nient'altro che la finestra può mettere in coda un prompt (vedi [permessi e domande](/it/mods/mastermind/permissions-and-questions/)).

La mod legge la coda a ogni battito (ogni 5 secondi) e invia ogni prompt, in ordine, con `$.prompt.submit` e `asUser: true`, così Claude lo tratta come un tuo messaggio. Quando la sessione è ferma, ognuno avvia un turno. Mentre un turno della conversazione principale è in corso, un secondo controllo ogni secondo lascia entrare un messaggio in quel turno dopo le chiamate agli strumenti in corso (`wait: false`), come fa un messaggio digitato a metà turno nell'app. Il turno di un subagente da solo non ne prende nessuno. Un messaggio che entra in un turno in corso compare nella chat quando entra, e non di nuovo se poi avvia un turno suo.

Finché i prompt aspettano nell'hub, la finestra li mostra dopo la chat come `En cola`. La matita e la croce chiamano `DELETE /sessions/<id>/prompts/<promptId>` dell'hub. Una volta che la mod ha preso un messaggio, non può essere ripreso dalla finestra.

### La risposta in diretta

Mentre un turno della conversazione principale è in corso, la mod invia a `POST /sessions/<id>/live` il testo che Claude sta scrivendo ogni mezzo secondo. La finestra lo legge due volte al secondo. L'hub lo tiene solo in memoria, e lo cancella quando la risposta arriva nella chat. La voce legge comunque solo la risposta finita.

### Comandi slash

Con il suo primo resoconto, la mod invia i comandi slash della sessione, da `$.command.list()`. Un messaggio della finestra che inizia con una barra e ne nomina uno viene eseguito con `$.command.run`. Non va a Claude. La sua riga compare nella chat, e sotto di essa ciò che il comando ha stampato. Uno inviato mentre un turno è in corso aspetta nell'hub che il turno finisca. Un nome che la sessione non ha riceve risposta nella chat: `No hay ningún comando /x en esta sesión.` ("Non c'è nessun comando /x in questa sessione.").

### Il prompt suggerito

Dopo ogni turno della conversazione principale, mentre la finestra è aperta, la mod chiede a Haiku una breve riga con il tuo probabile prossimo messaggio, a partire dal tuo ultimo messaggio e dalla risposta di Claude. L'app Claude ottiene la propria ipotesi dal motore su un canale che nessun hook sente, quindi questa è **una richiesta Haiku in più per turno, conteggiata nel costo della sessione**. Un'ipotesi che fallisce, o che arriva quando è già iniziato un altro turno, viene scartata. Se il motore ne offre una tramite `prompt.suggest`, si prende quella.

### Detener e Reanudar

Mentre il turno della conversazione principale è in corso, il resoconto dice `running`, e la mod chiede all'hub ogni secondo se Detener ("Ferma") della finestra è stato premuto. Se sì, chiude il turno con `$.turn.abort`. Un turno fermato così, o con Esc, lascia la sessione `paused` fino al suo turno successivo, quindi la finestra offre Reanudar ("Riprendi").

### Allegati

Una mod non può mettere i byte di un file in un prompt. Perciò il processo principale della finestra copia ogni file in una cartella degli allegati con un nome semplice, e il messaggio elenca i percorsi dopo il tuo testo: `Adjuntos (ábrelos con Read): …` ("Allegati (aprili con Read)"). Claude li apre con `Read`, che mostra immagini e PDF.

- Fino a 10 file per messaggio. Un file oltre 30 MB, una cartella o un'immagine incollata che non sia PNG, JPEG, GIF o WebP non viene allegata, e una nota sotto la chat dice perché.
- Le copie allegate più di 7 giorni fa vengono rimosse quando la finestra si apre e prima di ogni nuova copia.
- La cartella è la cartella di stato dell'hub più `attachments` (`%LOCALAPPDATA%\narsil-mastermind\attachments` di default).
- La mod lascia che Claude legga quella cartella, e nient'altro intorno, senza chiedere. La regola esatta è in [permessi e domande](/it/mods/mastermind/permissions-and-questions/).

## Costruiscila con Claude

Chiedi a Claude la chat nell'ordine in cui funziona davvero: la vista è una copia, la coda è la verità. Se Claude lascia che la finestra parli direttamente con la sessione, perdi sia la sicurezza sia l'ordine.

### Un prompt che puoi usare

Il prompt seguente è stato scritto per questa guida come suggerimento. Non è il prompt dell'autore.

> Nel mio plugin di Claude Code `my-chat`, aggiungi una chat che una finestra locale separata possa leggere e scrivere tramite un piccolo server locale. In un hook `turn.start` invia `{ from: 'you', text }`, e in `turn.complete` invia `{ from: 'claude', text: lastAnswer }`, entrambi senza attenderli. Ogni 5 secondi, prendi dal server i prompt in coda, dal più vecchio, e invia ciascuno con `$.prompt.submit({ text, asUser: true })`; se un turno è in corso, passa `wait: false` così entra in quel turno. Aggiungi una funzione `chatFromMessages` in un file a sé che ricostruisca la chat da `$.session.messages`: tieni i tuoi messaggi e l'ultima risposta di ogni turno, scarta i risultati degli strumenti, i promemoria e le notifiche, e tieni le 200 più recenti. Chiamala quando il plugin si carica. Prima di scrivere qualsiasi cosa, controlla la skill `plugin-authoring` per l'API esatta degli hook e delle chiamate `$.prompt`, `$.session` e `$.turn`; non inventarne nessuna. Testa `chatFromMessages` con una conversazione che ha risultati di strumenti e un turno in corso.

### Cosa controllare nella risposta di Claude

1. La finestra non chiama mai Claude. Invia al server e la mod sottomette.
2. La mod sottomette con `asUser: true`, e con `wait: false` solo mentre il suo turno è in corso.
3. La ricostruzione tiene i tuoi messaggi e l'ultima risposta di ogni turno, e lascia fuori risultati degli strumenti e promemoria.
4. Un turno ancora in corso non ha ancora una risposta nella chat ricostruita.
5. La coda ha un limite e un modo per riprendere un messaggio.
6. Un prompt digitato mentre un turno è in corso non avvia un secondo turno sopra di esso.

Se un controllo fallisce, di' a Claude ciò che vedi: "la chat ricostruita mostra ogni risultato di strumento come un messaggio".

### Come l'ha chiesta l'autore

La chat fa parte del disegno che `docs/project/PROJECT.md` registra nell'idea `dzdprx`. Le sue ultime parole:

> "y el chat con su cuadro de texto como en la app."

In italiano: e la chat con la sua casella di testo come nell'app.

Le funzionalità successive della chat sono registrate in un solo posto: gli allegati. Lo stesso file conserva l'idea `3sbj0k`:

> "Adjuntos desde Mastermind: 📎, arrastrar y pegar en el chat, y por voz «agrega un pantallazo de Chrome» o «agrega el archivo informe de Descargas». Cada archivo se copia a una carpeta propia y su ruta va con el mensaje; Claude solo puede leer esa carpeta sin preguntar."

In italiano: allegati da Mastermind: la graffetta, trascinare e incollare nella chat, e a voce «aggiungi uno screenshot di Chrome» o «aggiungi il file informe da Download». Ogni file viene copiato in una cartella propria e il suo percorso va con il messaggio; Claude può leggere solo quella cartella senza chiedere.

E il passo 12 del piano nello stesso file ordina il lavoro: "primero 📎, arrastrar y pegar en el chat de la ventana (...); después pantallazos y archivos por voz" (prima la graffetta, trascinare e incollare; poi screenshot e file a voce).

Il log in `odd/tasks/window.md` ha una specifica per la chat, S6, ma l'ha scritta l'agente, quindi non è citata qui come dell'autore.

#### Ricostruzione dalla cronologia dei commit

Le altre funzionalità non hanno nessuna richiesta registrata, solo commit in narsil-mastermind:

- `d5e92cf` (2026-12-09) "feat: rebuild a conversation's chat from its own messages when the hub has none", e `2d0d401` "fix: rebuild a conversation's chat whenever the mod loads". Il messaggio del secondo dice perché: "A conversation the hub already knew never got its chat rebuilt".
- `5f12803` (2026-12-10) "feat: stop and resume a conversation from the window".
- `c66ef9f` (2026-12-11) "feat: offer the Claude app's suggested prompt in the window's chat", poi `d4566c0` (2026-12-13) "feat: guess your next message with Haiku after each turn, for the window's chat box".
- Il 2026-12-12: `40adc1d` "send the window's messages into the running turn", `7041eda` "show Claude's reply in the window's chat as it is written", `e63335d` "show Claude's actions in the window's chat, and keep a longer history", `120f727` "run the session's slash commands from the window" e `3dec3d8` "show the messages waiting in the hub in the window's chat, to edit or cancel them".
- `0213d73` (2026-12-07) "feat: attach files to a message from the window".

## Codice di riferimento

Questi estratti sono citati così come sono da [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). La tua versione può essere diversa ed essere comunque giusta.

Da `hooks/chat.ts`, cosa tiene la ricostruzione:

```ts
export function chatFromMessages(messages: readonly Message[], options: { isTurnRunning?: boolean } = {}): ChatEntry[] {
  const chat: ChatEntry[] = []
  let answer: string | undefined
  const closeTurn = () => {
    if (answer !== undefined) chat.push({ from: 'claude', text: answer })
    answer = undefined
  }
```

Da `hooks/register.tsx`, come entra un prompt in coda, in un turno in corso o come uno nuovo:

```ts
if (!isInTurn) {
  await $.prompt.submit({ text, asUser: true })
  continue
}
await $.prompt.submit({ text, asUser: true, wait: false })
chatMidTurn($, text)
```

E il Detener, che chiude il turno solo finché è quello della sessione stessa:

```ts
if (!held || typeof held !== 'object' || (held as { stop?: unknown }).stop !== true) return
if (mainTurn === turnId) await $.turn.abort({ turnId })
```

## Errori comuni e come testarlo

Vengono dal codice e dai test della mod:

- **Mostrare un risultato di strumento come un messaggio.** La ricostruzione deve scartare risultati, promemoria e notifiche delle attività. Testala con una conversazione che ha tutti e tre.
- **Ricostruire una volta sola.** Una conversazione che l'hub conosceva già non ha mai riavuto la sua chat. Ricostruisci quando la mod si carica e quando l'hub dice di non conoscere la sessione.
- **Avviare un secondo turno.** Mentre un turno è in corso, un messaggio deve entrarvi, non metterne in coda uno nuovo dietro. Un messaggio che entra e poi avvia anche un turno suo deve comparire una volta sola.
- **Un seed troppo grande per l'hub.** Scarta le voci più vecchie finché il corpo ci sta, come fa `fitting`.
- **Nascondere il costo dell'ipotesi.** Il prompt suggerito è una richiesta al modello in più per turno. Dillo.
- **Leggere un allegato da qualsiasi posto.** La finestra copia i file in una sola cartella con nomi semplici. Non lasciar passare un percorso fuori da essa.

Per testare, `claude plugin test .` esegue `hooks/chat.test.ts`: "the chat is each of your messages and the turn's last answer, as the window shows it", "a task notification, a summary of an earlier conversation and a command line are no message of yours" e "a turn still running has no answer yet, and the newest 200 are kept". `hooks/register.test.tsx` ha "dictated prompts are submitted in order, as your own words, at the next beat", "while a turn runs, a message from the window enters it within a second and shows in the chat" e "a stop from the window ends the running turn within a second, and the session reports it stopped until its next turn".

## Per andare oltre

- La guida successiva tratta l'altra cosa a cui la finestra risponde per te: [permessi e domande](/it/mods/mastermind/permissions-and-questions/).
- La tua voce può scrivere nella stessa casella: [dettatura](/it/mods/mastermind/dictation/), e la finestra che rilegge le risposte: [lettura ad alta voce](/it/mods/mastermind/reading-aloud/).
- Una sessione può tenere un elenco di passi e avvisi accanto alla chat: [piano e avvisi](/it/mods/mastermind/plan-and-warnings/).
- Le azioni tra due messaggi compaiono come una sola riga nella chat: chiusa, quante sono e l'ultima, con ✓, ✗, ⊘ o … per una ancora in corso. Aprendola si elenca ogni azione, e quella di un subagente è segnata `Agente:`.
