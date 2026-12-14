---
title: Lettura ad alta voce
description: 'Come la finestra di Narsil Mastermind legge ad alta voce risposte, resoconti, avvisi e una scheda di aggiornamento con Fish Audio, prima con un modello gratuito e poi con uno a pagamento di riserva.'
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

## Cosa fa

La finestra risponde a voce. Legge con una sola voce di Fish Audio, così tutto suona uguale. Cosa legge:

- **Le nuove risposte della sessione mostrata**, come un breve riepilogo parlato di una-tre frasi, senza titoli, percorsi, nomi di file né codice.
- **Un resoconto** (una risposta nel formato di resoconto, vedi la guida 13) con la decisione per prima: chi è e come sta, poi la decisione che ti serve, poi il riepilogo.
- **Un nuovo avviso**, una volta: il freno alla spesa, una sessione che ti aspetta, una CI che fallisce, un branch indietro (guida 14).
- **Un'altra sessione che finisce o fallisce**, in poche parole, mentre ne guardi un'altra.
- **Un permesso o una domanda che ti aspetta**, prima di ogni altra cosa (guida 11).
- **"Mientras no estabas…"** ("Mentre non c'eri…"), una scheda che dice cosa è cambiato quando torni.

Il pulsante dell'altoparlante accanto al microfono silenzia tutto questo e ferma ciò che si sta leggendo. Resta silenziato tra i riavvii. Premere il microfono, o dire "Narsil" quando la finestra è silenziosa, ferma anche la lettura e apre una dettatura (guida 9).

La lettura richiede una chiave API di Fish Audio. La guida [Chiavi e privacy](/it/mods/mastermind/keys-and-privacy/) tratta il suo permesso, dove vive e come revocarla. Senza di essa, la prima lettura lo dice e non viene letto niente.

## Come funziona dentro

### Due modelli, un ripiego

`app/voice/speech.cjs` invia ogni pezzo di testo al text to speech di Fish Audio (`POST https://api.fish.audio/v1/tts`), con la chiave come token bearer e il modello in un'intestazione, e riceve indietro un MP3. La pagina non tiene mai la chiave.

Legge per primo il modello gratuito, `s3-pro-free` (uso equo). Quando rifiuta con un 429 o un 402, il modello a pagamento, `s3-pro` (circa 15 USD per milione di caratteri, come dice il README), legge quel pezzo e continua a leggere per un'ora. Poi si riprova con quello gratuito. Se anche il modello a pagamento fallisce, il pezzo successivo lo chiede di nuovo a quello gratuito. La nota sotto la chat dice quando avviene il cambio: `El modelo gratis de Fish Audio no respondió: leo con el de pago.` ("Il modello gratuito di Fish Audio non ha risposto: leggo con quello a pagamento.") e `Fish Audio vuelve a leer con el modelo gratis.` ("Fish Audio torna a leggere con il modello gratuito.").

La voce è una della libreria di Fish Audio, scelta dall'id nel suo indirizzo (`fish.audio/m/<id>`, 32 caratteri), in `MASTERMIND_TTS_VOICE` o `fish-voice.txt`. Senza una, Fish Audio sceglie la propria.

### Pezzi di 300 caratteri

La pagina divide una lettura alle fini di frase in pezzi di al massimo 300 caratteri, e scarica il successivo mentre uno suona, al massimo due insieme. La dimensione è una scelta misurata. Il messaggio del commit dice che il modello gratuito ha impiegato oltre 30 secondi per pezzi vicini a 1.200 caratteri, quindi la finestra li ha abbandonati; a 300 caratteri un pezzo richiede da 6 a 11 secondi e dura da 15 a 29 secondi di parlato, quindi il successivo è pronto prima che finisca quello in corso. Una frase finisce ai suoi segni seguiti da uno spazio, così `README.md` non viene letto come "README. md".

### Il riepilogo: Haiku, una chiamata per turno

Letta intera, una risposta porta nella voce i suoi titoli, percorsi ed elenchi. Quindi dopo ogni turno della conversazione principale, mentre la finestra è aperta, la mod chiede a Haiku un riepilogo (`hooks/speak.ts`). La sua istruzione dice di rispondere con una-tre frasi brevi nella lingua della risposta, con ciò che è stato fatto o trovato e qualsiasi domanda che la risposta ti pone, mantenuta come domanda. Non deve usare titoli, elenchi, Markdown, codice, percorsi, nomi di file, link né identificatori, e rispondere `NONE` quando non c'è niente che valga la pena dire.

È una chiamata per turno ed è conteggiata nel costo della sessione. La finestra la aspetta fino a 20 secondi. Senza di essa, perché Haiku ha fallito o è lento, legge le prime due frasi della risposta, senza titoli, percorsi né nomi di file.

### Resoconti, prima la decisione

Un resoconto non viene riassunto. La finestra legge le sue righe: il nome della sessione e il suo stato (`necesita una decisión`, `terminó`…), poi `DECISION` a meno che sia "none", poi `SUMMARY`, e nient'altro. Per esempio, nel controllo end-to-end del log dei task: `e2e necesita una decisión. ¿Sigo con el paso 9? (Sí / No). El paso 8 está listo.` ("e2e ha bisogno di una decisione. Proseguo con il passo 9? (Sì / No). Il passo 8 è pronto.") Mettere la decisione per prima significa che puoi smettere di ascoltare dopo una frase.

### Cosa non viene letto

Ciò che c'è già quando la finestra si apre, o quando cambi sessione, non viene letto come novità. Né una chat che una sessione ricostruisce (quando parte, riprende o si ricarica, o l'hub si riavvia), che è già vecchia. Scegliere una sessione in Conversaciones, o a voce, ne legge l'ultima risposta di proposito. Blocchi di codice, tabelle, indirizzi di link e percorsi lunghi vengono saltati.

### Altre sessioni e avvisi

Mentre guardi una sessione, la finestra dice quando un'altra finisce (`pet terminó.`) o fallisce (`pet tiene un error.`). Una che aspetta un permesso, una domanda o una decisione viene letta da Avvisi: `pet espera una decisión.` Gli avvisi vengono letti quando compaiono, una volta.

### "Mientras no estabas…"

Quando torni al computer, dopo 15 minuti senza usarlo, un blocco o una sospensione (`app/presence.cjs`), o quando apri la finestra, una scheda sopra la mappa dice cosa è cambiato da quando te ne sei andato, e la finestra la legge. È costruita con semplici modelli in `app/renderer/briefing.js`, senza modello, in quest'ordine: cosa ti aspetta, le sessioni che hanno finito, hanno lasciato l'hub, hanno fallito o si sono aperte, le pull request la cui CI fallisce, quelle la cui CI è passata e aspettano la tua revisione, poi i limiti. Mentre sei qui, la finestra annota le sessioni ogni minuto e confronta con la nota di quando te ne sei andato. Quando non è cambiato niente non c'è nessuna scheda. La scheda si chiude con `Entendido` ("Capito").

### La finestra non sente se stessa

Mentre la finestra legge, e per 3 secondi dopo, "Narsil" non apre nessuna dettatura (guida 8), così la sua stessa voce non ne può aprire una. Una lettura non dice mai "Confirmo". Mentre una richiesta (ask) aspetta "Confirmo" o la sua risposta, il resto della lettura aspetta.

## Costruiscila con Claude

Chiedi a Claude un altoparlante con un ripiego. Le parti che contano sono la coda, la dimensione dei pezzi e la chiave che resta fuori dalla pagina.

### Un prompt che puoi usare

Il prompt seguente è stato scritto per questa guida come suggerimento. Non è il prompt dell'autore.

> Nella mia app Electron, aggiungi un `speech.cjs` per il processo principale con una funzione `say(text)` che la pagina può chiamare. Invia il testo a `https://api.fish.audio/v1/tts` con `authorization: Bearer <key>` e un'intestazione `model`, corpo `{ text, format: "mp3", reference_id? }`, e restituisce l'audio in base64. Leggi la chiave da `FISH_API_KEY`, altrimenti dalla prima riga di `fish-key.txt`, a ogni chiamata. Usa prima il modello `s3-pro-free`; quando risponde 402 o 429, usa `s3-pro` per quel pezzo e per un'ora, poi riprova con quello gratuito. Rifiuta i reindirizzamenti, così la chiave non ne segue mai uno. Permetti al massimo due richieste insieme. Non mettere mai la chiave in un errore. Nella pagina, una coda divide una lettura alle fini di frase in pezzi di al massimo 300 caratteri e scarica il successivo mentre uno suona. Testa il ripiego con un finto server su 127.0.0.1 che risponde 429.

### Cosa controllare nella risposta di Claude

1. La chiave viene letta nel processo principale e non compare da nessuna parte nella pagina, in un errore o in un log.
2. Solo 402 e 429 passano al modello a pagamento, e la scelta del modello a pagamento dura un'ora.
3. Le richieste rifiutano i reindirizzamenti, perché un reindirizzamento porterebbe l'intestazione della chiave a un altro host.
4. I pezzi sono brevi, e il successivo viene scaricato mentre uno suona.
5. Un endpoint finto è accettato solo su `127.0.0.1` o `localhost`.

Se un controllo fallisce, di' a Claude ciò che vedi: "una risposta lunga viene letta con lunghe pause tra le frasi".

### Come l'ha chiesta l'autore

Questa è registrata. `docs/project/PROJECT.md` cita l'idea:

> "Voz de salida: lee en voz alta qué se va a aprobar y el resumen de cada reporte, con la decisión primero."

In italiano: voce in uscita: legge ad alta voce cosa si sta per approvare e il riepilogo di ogni resoconto, con la decisione per prima.

Lo stesso file mostra la decisione che ha cambiato il motore. Una prima idea, ora barrata, era "Voz de salida solo con Google (Gemini), para que todo suene parejo" ("Voce in uscita solo con Google (Gemini), perché tutto suoni uniforme"). È stata sostituita da:

> "Voz de salida con Fish Audio: el modelo gratis s3-pro-free primero y el de pago s3-pro como respaldo durante una hora; lee en fragmentos de hasta 300 caracteres (PR #13 y #14)."

In italiano: voce in uscita con Fish Audio: prima il modello gratuito e quello a pagamento come riserva per un'ora; legge in pezzi fino a 300 caratteri. Il registro non dà nessun motivo oltre alla voce, quindi il motivo viene dal commit.

Per la scheda di aggiornamento, la voce dice: "Informe al abrir la ventana ("mientras no estabas…"): qué sesiones terminaron, cuáles esperan una decisión, qué PR tienen la CI fallando o esperan revisión, y en qué van los límites. Armado con plantillas sobre datos del hub y de gh, sin modelo; se lee en voz alta con la decisión primero." In italiano: un rapporto all'apertura della finestra, quali sessioni sono finite, quali aspettano una decisione, quali pull request hanno la CI che fallisce o aspettano revisione, e a che punto sono i limiti; costruito con modelli sui dati dell'hub e di `gh`, senza modello linguistico; letto ad alta voce con la decisione per prima.

#### Ricostruzione dalla cronologia dei commit

Il riepilogo di Haiku non ha una richiesta registrata. Da `git log` in narsil-mastermind:

- `b8eab16` (2026-12-04) "feat(app): read aloud with Fish Audio, free model first and the paid one as fallback". Il suo messaggio: "Gemini TTS ran out of its free daily quota."
- `2ff5ba3` (2026-12-04) "fix(app): read in pieces of 300 characters and wait up to a minute for Fish Audio".
- `6e73de5` "fix(voice): read a Haiku summary of each answer and never a rebuilt chat". Il suo messaggio dice che una chat ricostruita riceveva orari nuovi nell'hub, quindi la finestra rileggeva vecchie risposte.
- `0f0045b` "fix(app): keep the Fish Audio key out of the terminal's shell".

## Codice di riferimento

Citato così com'è da [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). I due modelli in `app/voice/speech.cjs`:

```js
const FREE_MODEL = 's3-pro-free'
const PAID_MODEL = 's3-pro'
// Refusals of the free model that the paid one may not have: fair use spent (429) or no credit for it (402).
const FREE_REFUSALS = new Set([402, 429])
const PAID_RETRY_MS = 60 * 60 * 1000
```

La richiesta, con la sua regola sui reindirizzamenti:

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

Cosa viene detto a Haiku, in `hooks/speak.ts`:

```ts
const SYSTEM = [
  "You turn a coding assistant's answer into what a voice reads aloud to its user.",
  'Reply with one to three short sentences in the language of the answer: what was done or found, and any question',
  'the answer asks the user, kept as a question.',
  'No headings, lists, Markdown, code, file paths, file names, links or identifiers: say what they are about instead.',
  'Reply NONE when there is nothing worth saying.',
].join(' ')
```

## Errori comuni e come testarlo

- **Leggere l'intera risposta.** Titoli, percorsi ed elenchi sono rumore in una voce. Riassumi, e salta il codice.
- **Pezzi troppo lunghi.** Un pezzo lungo rende lento il modello gratuito, e la finestra lo abbandona. Tienili brevi.
- **Seguire un reindirizzamento con l'intestazione della chiave.** Fa trapelare la chiave a un altro host. Rifiuta i reindirizzamenti.
- **Leggere vecchie notizie.** Una chat che l'hub ricostruisce riceve orari nuovi. Segna le voci ricostruite e non leggerle mai.
- **Lasciare che la voce apra il microfono.** Ignora la parola di attivazione mentre legge, e per un momento dopo.
- **Non dire quale modello legge.** Quello a pagamento costa denaro. La nota sotto la chat dice quando inizia.
- **Inviare testo che non volevi inviare.** Ciò che la finestra legge lascia il tuo computer come testo. Un altoparlante silenziato non invia niente.

Per testare, `node --test --test-timeout=8000 app/test/*.test.mjs` in narsil-mastermind. In `speech.test.mjs`, "when the free model refuses (429 or 402), the paid one reads it, and keeps reading for a while before the free one is tried again" copre il ripiego, e "at most two pieces are fetched at once" la coda. In `speech-page.test.mjs`, "a report is read as who and how it is, then the decision, then the summary" copre l'ordine, e "the reader never reads entries a session rebuilt, which are already old" le vecchie notizie. `briefing.test.mjs` copre la scheda di aggiornamento.

## Per andare oltre

- Prova un id di voce tuo in `fish-voice.txt` e ascolta un resoconto con essa.
- Silenzia l'altoparlante e guarda cosa la finestra mostra ancora sotto la chat.
- Leggi [Approvare a voce](/it/mods/mastermind/approving-by-voice/) per cosa legge la finestra prima di chiederti di confermare.
- Leggi [Piano e avvisi](/it/mods/mastermind/plan-and-warnings/) per gli avvisi che legge.
