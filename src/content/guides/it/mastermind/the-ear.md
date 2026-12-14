---
title: L'orecchio
description: 'Come la finestra di Narsil Mastermind ascolta sul tuo computer con il riconoscitore vocale di Windows solo due parole, Narsil e Confirmo, e come silenziarla.'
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

## Cosa fa

Finché la finestra di Narsil Mastermind è aperta, ascolta il tuo microfono predefinito. Non trascrive ciò che dici. Aspetta solo due parole:

- **"Narsil"** apre una dettatura (la guida 9 la tratta).
- **"Confirmo"** ("confermo") è la parola di conferma. La guida 11 tratta come approva un permesso.

L'ascolto lo fa il riconoscitore vocale di Windows stesso, sul tuo computer. Per queste due parole non viene inviato niente da nessuna parte, e approvare non dipende mai dal cloud. Funziona qualunque finestra sia in primo piano, quindi non serve che Claude abbia il focus.

Al riconoscitore viene data una lista chiusa: le due parole più un insieme di parole spagnole di tutti i giorni (`bueno`, `vale`, `claro`, `gracias`, `hola`…) che non hanno altro compito che dare al discorso ordinario un altro posto dove andare a finire. Un riconoscitore a lista adatta ogni frase all'elemento più vicino che conosce, quindi senza quelle esche una frase qualsiasi verrebbe spesso sentita come "Narsil". Ascolta in spagnolo quando Windows ha il riconoscimento vocale spagnolo installato.

Accanto al pulsante del microfono c'è un microfono barrato. Premerlo chiude il microfono stesso: una dettatura in corso viene scartata, e non si sente niente (né "Narsil" né "Confirmo") finché non lo premi di nuovo. Il pulsante allora dice `Micrófono silenciado` ("Microfono silenziato"). La scelta si conserva tra i riavvii.

## Come funziona dentro

### Un processo PowerShell separato

Il processo principale della finestra avvia `app/voice/listen.ps1` nascosto e parla con esso a righe di JSON. Lo script riporta `ready`, poi eventi `heard` con la parola, quanto è sicuro il riconoscitore e il testo grezzo; invia anche un tick `voice` ogni 200 ms che dice se il microfono sta captando suono. La finestra gli invia comandi sul suo input: `stream on`, `stream off` e `quit`.

Lo script usa l'API `Windows.Media.SpeechRecognition` con vincoli a lista. Legge il microfono tramite `winmm` di Windows a 16 kHz, 16 bit mono, che è anche il formato audio che Gemini accetta per una dettatura. Quell'audio resta sul computer finché non inizia una dettatura.

`app/voice/listener.cjs` lo supervisiona: una riga malformata viene scartata, uno script che muore viene riavviato, e dopo cinque fallimenti di fila senza `ready` rinuncia. Se Windows non ha nessuna lingua vocale installata (codice di uscita 3), lo dice una volta e non riprova.

### Tre parole per "Narsil", una per "Confirmo"

Il riconoscitore riscrive ogni parola nel modo in cui gli è stata data. La lista tiene tre grafie della parola di attivazione e le tratta tutte come tale:

| Lista       | Parole                                                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------------------------------------- |
| attivazione | `Narsil`, `Nar sil`, `Narcil`                                                                                             |
| conferma    | `Confirmo`                                                                                                                |
| altre       | le esche, come `si`, `no`, `bueno`, e alcune vicine a "Confirmo" (`informo`, `conforme`, `confio`, `con firma`, `comino`) |

Una parola sentita nella terza lista viene scartata. Le esche vicine a "Confirmo" ci sono perché "informo" o "conforme" non diventino un'approvazione.

### Cosa conta come detto di proposito

Riconoscere la parola non basta. Il controller (`app/voice/controller.cjs`) guarda anche la forma del suono intorno a essa, dai tick da 200 ms. Una parola detta di proposito è un breve scoppio di voce dopo un silenzio. Il parlato di un video o di persone vicine è più lungo o ininterrotto.

|                      | "Confirmo"                    | "Narsil"                          |
| -------------------- | ----------------------------- | --------------------------------- |
| Scoppio più lungo    | 2 s                           | 3 s                               |
| Silenzio prima       | almeno 0,6 s                  | almeno 0,6 s                      |
| Sentita entro        | 2,5 s dalla sua fine          | 3 s dalla sua fine                |
| Riconoscitore sicuro | High o Medium (per approvare) | High, Medium o Low (non Rejected) |

"Narsil" è più permissiva perché apre solo una dettatura, ed era difficile da dire bene. "Confirmo" approva cose, quindi resta severa. La guida 11 tratta l'unico limite che nessuna regola risolve: la finestra non sa distinguere la tua voce da quella di un'altra persona.

### La finestra non sente se stessa

Il microfono capta anche la voce della finestra stessa attraverso gli altoparlanti. Mentre la finestra legge ad alta voce (guida 10), e per 3 secondi dopo, che è il ritardo del riconoscitore, "Narsil" non apre nessuna dettatura. Il pulsante del microfono invece sì. Una lettura non dice mai "Confirmo": una richiesta (ask) che contiene la parola viene lasciata alla sua scheda.

### Silenziare

`app/voice/muted.cjs` conserva il silenziamento nella cartella propria dell'app, in `microphone.json`. Qualsiasi cosa illeggibile conta come non silenziato, ma una finestra che si apre silenziata non avvia affatto l'orecchio. Mentre è silenziato, una richiesta viene letta con dove rispondervi, `El micrófono está silenciado: apruébalo en su tarjeta.` ("Il microfono è silenziato: approvala sulla sua scheda."), e lasciata alla sua scheda. Il pulsante dell'altoparlante è un silenziamento separato per ciò che la finestra legge ad alta voce.

### Senza un riconoscitore

Fuori da Windows, o senza una lingua di riconoscimento vocale installata (Impostazioni, Ora e lingua, Voce), il pulsante dice perché e resta spento. Se imposti `MASTERMIND_VOICE_LANG` su una lingua che Windows non ha, l'orecchio resta spento e lo dice. Non ripiega mai su un'altra lingua.

### Da dove viene l'orecchio

L'ascoltatore è `app/voice/listen.ps1`. Ha un vincolo a lista e un lettore del microfono, con due liste (la parola di attivazione e la parola di conferma), nessun controllo di quale finestra sia in primo piano e nessun tasto premuto.

## Costruiscila con Claude

Chiedi a Claude la versione più piccola di questo orecchio: un riconoscitore sulla tua macchina che riporta due parole, e nient'altro. L'unica idea che deve azzeccare è la lista chiusa con le esche. Un riconoscitore a cui si danno solo due parole le sentirà in tutto.

### Un prompt che puoi usare

Il prompt seguente è stato scritto per questa guida come suggerimento. Non è il prompt dell'autore.

> Nella mia app Electron per Windows, aggiungi un orecchio: uno script PowerShell `listen.ps1` che usa `Windows.Media.SpeechRecognition` con tre liste `SpeechRecognitionListConstraint`, etichettate `wake` (Narsil, Nar sil, Narcil), `confirm` (Confirmo) e `other` (una quarantina di parole spagnole di tutti i giorni, più alcune che suonano come Confirmo). Sceglie una lingua di riconoscimento spagnola se Windows ne ha una, ed esce con codice 3 se non ha nessuna lingua. Stampa un oggetto JSON per riga su stdout: `ready`, `heard` con `word` (`wake`, `confirm`) e `confidence`, e niente per la lista `other`. Un modulo Node lo avvia nascosto, analizza le righe, scarta quelle malformate, lo riavvia dopo un fallimento e rinuncia dopo cinque fallimenti di fila. Testa il lato Node con uno script finto che stampa righe.

### Cosa controllare nella risposta di Claude

1. Le liste sono tre, non due. Le esche sono la terza, e ciò che sente viene buttato via.
2. Lo script esce quando non ha una lingua di riconoscimento, e il lato Node non riprova in quel caso.
3. Il lato Node scarta una riga che non è JSON valido, e una riga spezzata su due blocchi arriva intera.
4. Niente nello script invia audio da qualche parte. Il riconoscitore gira sulla macchina.
5. `quit` ferma il processo, e un processo che lo ignora viene terminato dopo una breve attesa.

Se un controllo fallisce, di' a Claude ciò che vedi: "il parlato ordinario viene sentito come Narsil, non c'è una lista di parole esca".

### Come l'ha chiesta l'autore

Questa è registrata. Il suo piano, in `docs/project/PROJECT.md`, elenca l'idea che l'autore ha tenuto, in spagnolo:

> "Transcripción híbrida: reconocedor local de Windows con gramática cerrada para la palabra de activación y la de confirmación (aprobar nunca depende de la nube), y Gemini Live por API solo para el dictado largo."

In italiano: trascrizione ibrida: riconoscitore locale di Windows con grammatica chiusa per la parola di attivazione e quella di conferma (approvare non dipende mai dal cloud), e Gemini Live tramite API solo per la dettatura lunga.

Lo stesso file registra il vincolo "Ignora el audio de fondo." ("Ignora l'audio di fondo.") e, più tardi, una correzione dopo che un video aveva svegliato l'orecchio:

> "«Narsil» solo como palabra aislada, igual que «Confirmo», para que el audio de fondo no abra dictados."

In italiano: «Narsil» solo come parola isolata, come «Confirmo», perché l'audio di fondo non apra dettature.

Il log dei task `odd/tasks/voice-input.md` registra la scelta dell'autore tra le opzioni come "Narsil / Confirmo (Recomendado)" (L3). Il testo dell'opzione diceva: "Activación «Narsil», ya afinada en narsil-pet con sus palabras señuelo; confirmación «Confirmo», distinta y poco común en una charla." In italiano: attivazione «Narsil», già messa a punto in narsil-pet con le sue parole esca; conferma «Confirmo», distinta e poco comune in una conversazione. Quel testo era scritto come una delle opzioni offerte, quindi è la scelta ad essere registrata, non una frase dell'autore.

#### Ricostruzione dalla cronologia dei commit

Da `git log` in narsil-mastermind:

- `c5e2358` (2026-12-04) "fix(app): open a dictation only on Narsil said on its own". Il suo messaggio: il parlato di un video o di persone vicine svegliava l'orecchio su "Narsil".
- `8c19eb9` (2026-12-04) "fix(voice): loosen the Narsil wake word, keep Confirmo strict". Lo scoppio della parola di attivazione è diventato più lungo e la sua soglia di sicurezza più bassa.
- `4e1c445` (2026-12-09) "feat(app): mute the microphone from the window". Il suo messaggio: la scelta si conserva tra i riavvii, quindi una finestra che si apre silenziata non apre mai il microfono.

## Codice di riferimento

Citato così com'è da [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Le tre liste in `app/voice/listen.ps1`:

```powershell
$WakeWords = @('Narsil', 'Nar sil', 'Narcil')
$ConfirmWords = @('Confirmo')
$DecoyWords = @(
  'si', 'no', 'bueno', 'entonces', 'pero', 'ahora', 'vale', 'listo', 'claro',
  ...
  'siempre', 'informo', 'conforme', 'confio', 'con firma', 'comino'
)
```

Le parole dette di proposito, in `app/voice/controller.cjs`:

```js
const CONFIRM_WORD = { wordMaxMs: 2_000, silenceBeforeMs: 600, heardWithinMs: 2_500 }
const WAKE_WORD = { wordMaxMs: 3_000, silenceBeforeMs: 600, heardWithinMs: 3_000 }
const WAKE_CONFIDENCES = new Set(['High', 'Medium', 'Low'])
const TICK_MS = 200
```

Il silenziamento, in `app/voice/muted.cjs`:

```js
function readMuted(dir) {
  try {
    return JSON.parse(readFileSync(path.join(dir, FILE), 'utf8'))?.muted === true
  } catch {
    return false
  }
}
```

## Errori comuni e come testarlo

Vengono dal codice, dai suoi test e dal suo log dei task:

- **Solo due liste.** Senza esche il riconoscitore adatta il parlato ordinario a "Narsil". Dagli un altro posto dove andare a finire.
- **Fidarsi della sola parola.** Una parola sentita in un video resta una parola. Guarda lo scoppio e il silenzio prima.
- **L'orecchio che sente la finestra.** Una lettura che dice la parola di attivazione, o una sessione il cui nome contiene "Narsil", potrebbe aprire una dettatura da sola. La finestra ignora la parola mentre legge.
- **Ripiegare su un'altra lingua.** Una lingua che Windows non ha deve lasciare l'orecchio spento, non trasformarsi in inglese mentre lo schermo dice pronto.
- **Un silenziamento che si dimentica.** Tienilo su disco e leggilo prima di avviare l'orecchio.
- **Non testare con un microfono vero.** Il log dei task lo dice chiaramente: l'ascoltatore è stato eseguito contro il riconoscitore di Windows e le parole non gli sono state pronunciate. Le esche e le soglie dello scoppio sono messe a punto con l'uso, non dimostrate da un test.

Per testare, `node --test --test-timeout=8000 app/test/*.test.mjs` in narsil-mastermind esegue i test della finestra. In `listener.test.mjs`, "a line split across chunks arrives whole, and malformed lines are dropped" e "an ear that keeps failing before it is ready gives up" coprono il supervisore. "a MASTERMIND_VOICE_LANG that is not installed: says so once and does not fall back to another" copre la lingua. `muted.test.mjs` copre "the mute is kept and read back; none kept reads as not muted".

## Per andare oltre

- Aggiungi una parola tua alla lista di attivazione e guarda cosa le fanno le esche.
- Prova l'orecchio con un video in riproduzione, e confronta quante volte "Narsil" apre una dettatura con e senza la regola dello scoppio.
- Leggi [Dettatura](/it/mods/mastermind/dictation/) per cosa succede dopo "Narsil", e [Approvare a voce](/it/mods/mastermind/approving-by-voice/) per cosa può fare "Confirmo".
- La guida [Chiavi e privacy](/it/mods/mastermind/keys-and-privacy/) dice cosa lascia il tuo computer e quando.
