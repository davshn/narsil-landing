---
title: Dettatura
description: "Come dire Narsil apre una dettatura con Gemini Live che finisce da sola, come la aiuta l'elenco del vocabolario e quali comandi vocali agiscono sulla finestra invece di essere inviati."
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

## Cosa fa

Dici "Narsil" (la guida 8 spiega come viene sentita), o premi il pulsante del microfono, e la finestra inizia ad ascoltare un messaggio. Parli. Circa due secondi dopo che hai smesso, il testo va alla sessione che la finestra mostra, come se lo avessi digitato nella casella della chat. Non tocchi mai il mouse.

Le parole compaiono sotto la chat mentre arrivano. Una dettatura è un prompt, quindi puoi dire "revisa el build" ("controlla la build") e vederlo arrivare nella sessione. Quando la sessione lo prende, la finestra dice `Recibido, arranco.` ("Ricevuto, parto."). Se la sessione è occupata, dice subito `Se lo paso en cuanto termine el paso en curso.` ("Glielo passo appena finisce il passo in corso."), e il messaggio entra nel turno dopo quel passo.

Alcune frasi non sono messaggi. "Ve a la conversación orquestadora" ("vai alla conversazione orquestadora") cambia la sessione mostrata. "Abre el PR 59" apre una pull request. La finestra ne riconosce alcune e agisce su di esse invece di inviarle. La sezione "Comandi vocali" più sotto le elenca.

La dettatura richiede una chiave API di Gemini. La guida [Chiavi e privacy](/it/mods/mastermind/keys-and-privacy/) tratta il permesso della chiave, dove vive e come revocarla. Senza di essa, "Narsil" dice che manca la chiave e non viene inviato niente.

## Come funziona dentro

### Un socket Gemini Live per dettatura

Quando si apre una dettatura, `app/voice/gemini.cjs` apre un WebSocket verso Gemini Live e invia un `setup` con il modello (`gemini-3.5-transcribe-live` di default), il testo come unica uscita e `inputAudioTranscription`. Il rilevamento automatico dell'attività è disattivato: è la finestra a dire quando inizia il tuo parlato (`activityStart`) e quando finisce (`activityEnd`). Quindi l'audio lascia il computer solo tra la parola di attivazione, o il pulsante, e la fine della dettatura.

L'audio è il PCM a 16 kHz, 16 bit mono dell'orecchio, inviato in base64. Mentre Gemini si apre, l'orecchio conserva fino a circa 10 secondi di audio, così le prime parole non si perdono. La trascrizione si raccoglie da `serverContent.inputTranscription`; la risposta del modello stesso viene ignorata. La fine si assesta su `turnComplete`, o 4 secondi dopo con le parole fin lì raccolte. Se la connessione cade durante una dettatura, le parole fin lì raccolte vengono tenute.

Due suoni ti dicono cosa sta facendo il microfono: due note ascendenti quando si apre, due discendenti quando si chiude, e due basse quando una dettatura fallisce. I primi 0,3 secondi dopo il suono di apertura vengono lasciati fuori, così il suono non viene né inviato né scambiato per la tua voce.

### La lingua

Lasciato a indovinare, Gemini scambiava brevi frasi spagnole per hindi o coreano. Quindi la dettatura chiede la lingua dell'orecchio, e lo spagnolo diventa `es-419`, lo spagnolo latinoamericano, lo spagnolo che Gemini elenca. `MASTERMIND_DICTATION_LANG` ne imposta un'altra (`en-US`), oppure `auto` per lasciare indovinare a Gemini.

### Come finisce una dettatura

`app/voice/controller.cjs` usa i tick da 200 ms dell'orecchio come suo orologio:

| Situazione                                           | Cosa succede                       |
| ---------------------------------------------------- | ---------------------------------- |
| Circa 2 s di silenzio dopo aver parlato              | la dettatura finisce               |
| Le parole fin lì restano sospese, e arriva una pausa | aspetta invece 4 s                 |
| 10 s senza nessun parlato                            | scartata, non viene inviato niente |
| Un minuto                                            | il massimo che dura una dettatura  |
| Il pulsante del microfono, premuto di nuovo          | la chiude subito                   |

Le parole "restano sospese" quando finiscono con una parola di collegamento, un articolo, una preposizione o una virgola: `que`, `y`, `el`, `para`, una virgola, due punti. Una pausa dopo "Quiero que…" ("Voglio che…") è te che pensi, non la fine. Un segno di fine frase le chiude.

Dentro una dettatura, "Confirmo" e "Narsil" sono semplici parole di essa. Non si approva niente, e non si apre niente di nuovo.

### Il vocabolario

Ogni dettatura dà a Gemini un elenco di parole da scrivere come si intendono (`customVocabulary`). `app/voice/vocabulary.cjs` lo costruisce da tre fonti, ogni parola una volta:

1. Un elenco incorporato: i nomi di Narsil (`Narsil`, `Mastermind`, `gentle-ai`, `Anduril`, `Confirmo`…) e parole del software come si dicono in spagnolo (`mergear`, `commitear`, `pushear`, `deployar`, `pull request`, `rama`…).
2. Il nome della cartella di ogni sessione aperta, così i nomi dei progetti escono giusti.
3. Le tue parole, una parola o frase per riga in `vocabulary.txt` nella cartella dell'hub (`#` inizia un commento).

Viene letto a ogni dettatura, quindi una parola nuova non richiede un riavvio. Gemini accetta fino a 1.000 parole e funziona meglio con circa 100, quindi l'elenco incorporato resta sotto quel numero.

### Comandi vocali

Una dettatura che corrisponde a uno di questi schemi agisce invece di essere inviata. Ogni schema è stretto di proposito: quando non è chiaro, il testo va alla sessione come un messaggio ordinario.

- **Cambiare sessione.** "Ve a la conversación orquestadora", "cambiar la conversación de Narsil Mastermind". La parola `conversación` è richiesta, quindi un messaggio che inizia con "ve a" e contiene il nome di una sessione viene comunque inviato. Il nome viene confrontato senza maiuscole né accenti con il titolo e la cartella della sessione. La finestra dice dove è andata (`Ahora veo pet.`, "Ora vedo pet.") e legge l'ultima risposta di quella sessione. Un nome che corrisponde a più sessioni viene letto numerato, e "la dos" ne sceglie una.
- **Aprire una conversazione.** "Abre una conversación en anduril para arreglar el login" apre una nuova conversazione indipendente in quel repository come bozza nell'app Claude, tramite un link `claude://code/new`. La finestra chiede `¿La envío? Di «Confirmo», o envíala tú.` ("La invio? Di' «Confirmo», o inviala tu."). I repository sono le cartelle con un `.git` nella tua cartella dei progetti. L'app Claude chiede il tuo permesso prima di aprire una bozza da un link, ogni volta.
- **Aprire una pull request.** "Abre el PR 59" apre quella pull request nel browser, quando è una delle pull request aperte che Piano elenca per il repository della conversazione mostrata.
- **Programmare un'attività nel cloud.** "Programa una tarea en backendTemplate para revisar las dependencias cada lunes a las 9" apre una conversazione il cui primo messaggio chiede a Claude di creare l'attività programmata nel cloud con `RemoteTrigger`. "Crea una tarea en anduril" da solo resta un messaggio, dato che è un'attività da fare di Anduril.
- **Allegare uno screenshot.** "Agrega un pantallazo de Chrome" scatta un'immagine di quella finestra e la allega al tuo messaggio successivo. Un semplice "captura" conta solo dopo "toma", "saca" o "haz".
- **Allegare un file.** "Adjunta el archivo informe que está en Descargas" trova il file per nome nelle cartelle indicate e lo allega. I file nascosti, gli archivi di chiavi e i file il cui nome dice key, token, password, credential o secret non vengono mai trovati.

La guida [Chat e prompt](/it/mods/mastermind/chat-and-prompts/) tratta la casella della chat in cui finiscono.

## Costruiscila con Claude

Chiedi a Claude la dettatura come una piccola macchina a stati. La parte che va storta è quando finisce, non come trascrive.

### Un prompt che puoi usare

Il prompt seguente è stato scritto per questa guida come suggerimento. Non è il prompt dell'autore.

> Nella mia app Electron, aggiungi un modulo di dettatura `gemini.cjs` che apre un WebSocket verso Gemini Live (`BidiGenerateContent`) con il modello `gemini-3.5-transcribe-live`. Il suo `setup` chiede l'uscita di testo e `inputAudioTranscription` con `languageCodes` e `customVocabulary`, e disattiva il rilevamento automatico dell'attività. Dopo il setup, invia `activityStart`; invia l'audio come base64 `audio/pcm;rate=16000`; alla fine invia `activityEnd` e aspetta `turnComplete` o 4 secondi. Raccogli solo `serverContent.inputTranscription.text`. Leggi la chiave da `GEMINI_API_KEY`, altrimenti da `gemini-key.txt`, a ogni dettatura. Non mettere mai la chiave in un messaggio di errore. Poi un controller che chiude la dettatura dopo 2 secondi di silenzio, 4 se le parole fin lì finiscono con una parola di collegamento o una virgola, la scarta dopo 10 secondi senza parlato e la limita a un minuto. Testa con un finto server WebSocket su 127.0.0.1.

### Cosa controllare nella risposta di Claude

1. Il rilevamento dell'attività è disattivato, e la finestra invia da sé `activityStart` e `activityEnd`.
2. L'audio viene inviato solo mentre una dettatura è aperta, e le prime parole vengono conservate mentre il socket si apre.
3. La chiave viene letta a ogni dettatura e non compare in nessun errore, log o messaggio alla pagina.
4. La regola del silenzio ha due durate, e una frase che finisce con una parola sospesa aspetta di più.
5. Un endpoint finto è accettato solo su `127.0.0.1` o `localhost`. La chiave vera non deve mai poter essere inviata a un altro host.
6. La lingua è impostata. Senza, le frasi brevi escono nella lingua sbagliata.

Se un controllo fallisce, di' a Claude ciò che vedi: "ho detto una frase breve ed è stata trascritta in coreano".

### Come l'ha chiesta l'autore

Questa è registrata. `docs/project/PROJECT.md` cita l'idea che l'autore ha tenuto: "Transcripción híbrida: reconocedor local de Windows con gramática cerrada para la palabra de activación y la de confirmación (aprobar nunca depende de la nube), y Gemini Live por API solo para el dictado largo." In italiano: trascrizione ibrida, con il riconoscitore locale per le due parole e Gemini Live tramite API solo per la dettatura lunga.

Il log dei task `odd/tasks/voice-input.md` registra la scelta dell'autore su come finisce una dettatura, "Lo envía solo (Recomendado)" ("Si invia da sola (consigliato)"), con il suo testo:

> "Al callarte ~1,5 s, el texto va como prompt a la sesión mostrada (por la cola del hub, como el cuadro del chat) y aparece en el chat. Sin tocar el mouse; si Gemini lo entiende mal, lo corriges con otro dictado."

In italiano: quando stai zitto per circa 1,5 s, il testo va come prompt alla sessione mostrata (tramite la coda dell'hub, come la casella della chat) e compare nella chat. Senza mouse; se Gemini capisce male, correggi con un'altra dettatura. Quel testo era un'opzione offerta all'autore, e ciò che è registrato è la scelta. Il codice oggi aspetta circa 2 secondi (`silenceMs = 2_000`), e 4 quando le parole restano sospese; il README descrive quelli, non gli 1,5 secondi dell'opzione.

`PROJECT.md` registra anche due seguiti come fatti: "Fijar el español en el dictado de Gemini Live, para que las frases cortas no salgan en hindi o coreano." ("Fissare lo spagnolo nella dettatura di Gemini Live, perché le frasi brevi non escano in hindi o coreano."), e il vocabolario: "Vocabulario propio en el dictado (customVocabulary de Gemini Live): darle palabras como «Narsil», «Mastermind», «gentle-ai», «Anduril» o los nombres de los proyectos para que las transcriba bien." ("Un vocabolario proprio nella dettatura: dargli parole come Narsil, Mastermind, gentle-ai, Anduril o i nomi dei progetti perché le trascriva bene.")

#### Ricostruzione dalla cronologia dei commit

I comandi vocali non hanno una richiesta registrata propria. Da `git log` in narsil-mastermind:

- `302afd2` (2026-12-04) "feat(app): change the session shown by voice", poi `68403b5` "feat(app): require 'conversación' to change session by voice", così un messaggio che inizia con "ve a" viene comunque inviato.
- `4808c9a` "feat(app): open a new conversation in a repository by voice", e `dabff7a` (2026-12-09) "feat(app): send a new conversation's draft by voice".
- `955c606` (2026-12-10) "feat: list a repository's open pull requests in Plan and open them by click or voice".
- `072d517` (2026-12-07) "feat(app): schedule a cloud task by voice", e `28ce870` "feat: add a screenshot or a file to a message by voice".
- `5817fd6` (2026-12-05) "fix(voice): let a pause mid-sentence keep the dictation open", la regola dei 4 secondi per le parole sospese.

## Codice di riferimento

Citato così com'è da [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Il setup che riceve Gemini, in `app/voice/gemini.cjs`:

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

Cosa fa restare sospese le parole, in `app/voice/controller.cjs`:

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

## Errori comuni e come testarlo

- **Lasciare che Gemini rilevi l'attività.** Allora decide lui quando hai parlato, e l'audio andrebbe in streaming mentre stai zitto. È la finestra a dire quando il parlato inizia e finisce.
- **Non impostare la lingua.** Le frasi brevi escono in un'altra lingua.
- **Finire a ogni pausa.** "Quiero que…" non è un messaggio finito. Guarda come finiscono le parole.
- **Inviare un testo che era pensato come comando.** Un messaggio che inizia con "ve a" è comunque un messaggio. Richiedi la parola non ambigua, qui `conversación`.
- **Una chiave che può raggiungere un altro host.** `MASTERMIND_GEMINI_ENDPOINT` viene accettato solo per `ws://127.0.0.1` o `ws://localhost`, così la chiave va a Google o da nessuna parte.
- **Trattare il testo come sicuro.** Ciò che Gemini restituisce viene mostrato come testo e inviato come prompt. Non renderlo mai come markup.

Per testare, `node --test --test-timeout=8000 app/test/*.test.mjs` esegue i test della finestra. In `voice.test.mjs`, "about 2 s of silence after speaking ends the dictation and gives its text" e "a pause where the words so far hang («Quiero que») waits 4 s before ending the dictation" coprono la fine, e "a dictation is capped at a minute" il tetto. `gemini.test.mjs` ha "opens Gemini Live with the key, asks for the transcription only, and starts the activity once set up" e "dictations go to Google, or to a stand-in on this computer, never elsewhere". `vocabulary.test.mjs` verifica "never more words than Gemini takes".

## Per andare oltre

- Aggiungi parole tue a `vocabulary.txt`: i nomi dei tuoi clienti, dei tuoi strumenti, il nome di un collega.
- Di' una dettatura con una lunga pausa nel mezzo e guarda quale regola la chiude.
- Leggi [Approvare a voce](/it/mods/mastermind/approving-by-voice/), dove una dettatura diventa la risposta a una domanda invece di un messaggio.
- Leggi [Lettura ad alta voce](/it/mods/mastermind/reading-aloud/) per ciò che la finestra risponde.
