---
title: Approvare a voce
description: "Come la finestra di Narsil Mastermind legge ad alta voce un permesso o una domanda e aspetta Confirmo, e le regole che impediscono all'audio di fondo e alla sua stessa voce di approvare qualcosa."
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

## Cosa fa

Quando una sessione ha bisogno della tua risposta, la finestra la legge ad alta voce e aspetta una parola. Un permesso:

```text
e2e pide permiso para Bash: npm test. ¿Lo apruebas?
```

("e2e chiede il permesso per Bash: npm test. Lo approvi?") Dici "Confirmo" e viene approvato. La scheda mostra cosa sta facendo la voce: leggere, aspettare "Confirmo", o aspettare la tua risposta dettata. Il nome della sessione e il comando qui sopra sono inventati.

Una domanda di Claude viene letta con le sue opzioni numerate: "Uno: …. Dos: …. Dicta tu respuesta." ("Uno: …. Due: …. Detta la tua risposta.") Il microfono si apre da solo quando la domanda è stata letta per intero. Dici il numero dell'opzione ("la dos", "segunda"), la sua etichetta, o qualcos'altro, che diventa la risposta scritta. La finestra la rilegge, `Respondo: …. ¿Lo envío?` ("Rispondo: …. La invio?"), e "Confirmo" la invia.

Negare a voce non è previsto. Il silenzio lascia scadere i 30 secondi di un permesso, e compare il prompt di Claude Code stesso. La scheda ha il pulsante per negare.

Questo è l'unico posto in cui la voce può agire senza un clic, quindi gran parte della guida riguarda ciò che le impedisce di agire in modo sbagliato. La regola principale: ciò che non viene letto non viene approvato a voce.

## Come funziona dentro

### Una richiesta alla volta

La finestra cerca le richieste (asks) quattro volte al secondo, quindi una viene letta appena arriva. Le legge una alla volta, dalla più vecchia, da qualsiasi sessione. Un "Confirmo" approva solo la richiesta appena letta. `app/renderer/approve.js` è l'approvatore: una piccola macchina a stati sulle richieste, le parole che sente l'orecchio e le dettature.

### Quando "Confirmo" conta

Conta solo quando valgono tutte queste condizioni:

1. La richiesta è stata **letta per intero**, e la sua lettura è **finita almeno 1 secondo fa** (`CONFIRM_GRACE_MS`). La voce stessa della finestra attraverso gli altoparlanti, o il suo eco, quindi non approva niente.
2. La richiesta **aspetta ancora**. Dopo i 30 secondi, o dopo un clic sulla scheda, un "Confirmo" è rumore di fondo.
3. Il riconoscitore è **sicuro della parola**: confidenza High o Medium. Low o Rejected non approva niente.
4. È una **parola da sola**: uno scoppio di voce di al massimo 2 secondi, dopo un silenzio di almeno 0,6 secondi, sentito entro 2,5 secondi (guida 8). Un "Confirmo" dentro il parlato di un video o di persone vicine è rumore di fondo.

Qualsiasi altro "Confirmo" è audio di fondo e non approva niente. Approva inoltre una cosa sola una volta: un secondo non fa niente.

### Ciò che non viene letto non viene approvato

Una richiesta resta sulla sua scheda, e la scheda dice perché, quando:

| Caso                                                                               | La scheda dice                                                                               |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| L'altoparlante è silenziato, o Fish Audio fallisce o non ha chiave                 | `La voz está silenciada: respóndelo aquí.` e `No se pudo leer en voz alta: respóndelo aquí.` |
| Il microfono è silenziato                                                          | `El micrófono está silenciado: respóndelo aquí.`                                             |
| Il dettaglio di un permesso supera i 400 caratteri                                 | `Es largo para leerlo: respóndelo aquí.`                                                     |
| Resta troppo poco tempo: meno di 8 s per un permesso, meno di 15 s per una domanda | `Sin tiempo para leerlo: respóndelo aquí.`                                                   |
| La richiesta ha più domande                                                        | `Por voz va una pregunta a la vez: respóndelas aquí.`                                        |
| La richiesta o la risposta dettata contiene la parola "Confirmo"                   | `Lleva una palabra de voz: respóndelo aquí.`                                                 |
| Il contenuto della richiesta è cambiato sotto lo stesso id mentre veniva letta     | `Cambió mientras se leía: respóndelo aquí.`                                                  |

("Respóndelo aquí", cioè "rispondi qui", chiude ogni riga.) Le ultime due sono protezioni per il testo che la sessione controlla. Una sessione potrebbe mettere "Confirmo" in un comando o in una domanda, così che la finestra lo leggesse ad alta voce e poi scambiasse il proprio eco per te. Una richiesta che contiene la parola viene lasciata alla sua scheda, e il resto della lettura aspetta finché una richiesta aspetta "Confirmo" o la sua risposta. Il nome di una sessione viene letto per intero, ma mai come "Confirmo".

### Rispondere a una domanda

La risposta dettata viene abbinata a un'opzione per numero (`uno`, `la dos`, `segunda`, `3`, fino a dieci) o per etichetta. Un'etichetta conta per parole intere: "push" non nomina "Pushear todo". Per una scelta singola, deve essere nominata esattamente un'opzione. Per una scelta multipla, conta ogni opzione nominata. Qualsiasi altra cosa è la risposta scritta, `Otra respuesta` ("Un'altra risposta"). Una nuova dettatura prima di "Confirmo" sostituisce la risposta.

Mentre una domanda aspetta la sua risposta parlata, una dettatura va a essa invece che alla sessione. Una risposta dettata subito dopo che la domanda si è chiusa, fino a 20 secondi, non va da nessuna parte. La finestra dice `Esa pregunta ya se cerró: no envié tu respuesta.` ("Quella domanda si è già chiusa: non ho inviato la tua risposta.")

### Il limite che la finestra dice ad alta voce

Niente distingue la tua voce da quella di un'altra persona. Un "Confirmo" isolato e chiaro da un altoparlante nella stanza conta comunque. Lo dice il README. La sezione successiva racconta come l'autore ha affrontato la cosa.

## Costruiscila con Claude

Chiedi a Claude l'approvatore, ma fallo partire dalle regole e testale con frammenti sciolti di parlato. Il codice è breve. I test sono il lavoro.

### Un prompt che puoi usare

Il prompt seguente è stato scritto per questa guida come suggerimento. Non è il prompt dell'autore.

> Nella mia app Electron, aggiungi `approve.js`, un modulo puro che riceve le richieste in sospeso (`{ id, sessionId, kind, tool, summary, questions, openedAt }`), gli eventi `confirm` dell'orecchio con una `confidence` e un flag `isolated`, e le dettature. Legge una richiesta alla volta, dalla più vecchia, con una funzione `speak(text)` che risolve come è finita la lettura (`done`, `failed`, `stopped` o `muted`). Un "Confirmo" approva solo la richiesta appena letta, solo se la lettura è finita `done` almeno 1 secondo fa, la richiesta aspetta ancora, la confidenza è High o Medium e `isolated` è true. Lascia alla scheda una richiesta il cui dettaglio supera 400 caratteri, che ha più domande, con meno di 8 secondi rimasti (15 per una domanda), o il cui testo contiene la parola "confirm". Per una domanda, abbina la dettatura per numeri a parole fino a dieci o per etichetta a parole intere, rileggi la risposta e inviala con "Confirmo". Testalo con frammenti: "Confirmo" durante la lettura, 0,5 secondi dopo, con confidenza Low, senza nessuna richiesta, dopo che la richiesta è finita, due volte.

### Cosa controllare nella risposta di Claude

1. Ogni caso dell'ultima frase del prompt non approva **niente**. Ognuno ha il suo test.
2. Una lettura che contiene "Confirmo" non viene mai letta, e la richiesta viene lasciata alla sua scheda.
3. `speak` che restituisce qualcosa di diverso da `done` lascia la richiesta alla sua scheda.
4. Un'etichetta viene abbinata per parole intere.
5. La protezione sta nel modulo che approva, non solo nella pagina che disegna la scheda.

Se un controllo fallisce, di' a Claude ciò che vedi: "un Confirmo detto meno di un secondo dopo la lettura ha approvato il permesso".

### Come l'ha chiesta l'autore

Questa è registrata. `odd/tasks/voice-approval.md` cita il passo del piano, S1, in spagnolo:

> "9. Aprobación por voz completa: la app lee en voz alta qué se aprueba, espera la palabra de confirmación e ignora el audio de fondo; se prueba con fragmentos sueltos."

In italiano: passo 9, approvazione vocale completa: l'app legge ad alta voce cosa si approva, aspetta la parola di conferma e ignora l'audio di fondo; si testa con frammenti sciolti.

S2 cita i vincoli, da `PROJECT.md`: "Aprobar por voz exige una palabra de confirmación distinta y leer en voz alta qué se aprueba." e "Ignora el audio de fondo." ("Approvare a voce richiede una parola di conferma distinta e leggere ad alta voce cosa si approva." e "Ignora l'audio di fondo.")

S3 registra la scelta dell'autore, "Permisos y preguntas", con i testi delle due opzioni:

> "La ventana lee cada permiso pendiente (qué sesión, qué herramienta y qué hace) y «Confirmo» lo aprueba."

> "Además lee cada pregunta con sus opciones; respondes con «Narsil» y dictando la opción, la ventana repite la respuesta y «Confirmo» la envía. Va justo en 30 s (leer, dictar, repetir, confirmar) y usa más Gemini."

In italiano: la finestra legge ogni permesso in sospeso (quale sessione, quale strumento e cosa fa) e «Confirmo» lo approva. Legge inoltre ogni domanda con le sue opzioni; rispondi con «Narsil» e dettando l'opzione, la finestra ripete la risposta e «Confirmo» la invia. È al limite dei 30 s (leggere, dettare, ripetere, confermare) e usa più Gemini. I testi sono opzioni offerte all'autore; ciò che è registrato come dell'autore è la scelta.

#### Registrato nel log dei task: due frammenti vaganti, e una decisione

La voce di log L3 (2026-12-04) registra un guasto che ha dato forma alle regole. Due frammenti sciolti di audio di fondo sono arrivati come messaggi della chat, e non sono stati presi per istruzioni né per risposte. La voce L9 registra una revisione nativa che ha trovato un problema critico nella protezione: "nothing tells the owner's voice from background speech" (niente distingue la voce del proprietario dal parlato di fondo). Una correzione circoscritta ha aggiunto la regola dello scoppio dopo il silenzio che la guida 8 descrive. Il validatore ha trovato che restringeva il rischio senza affrontarlo, perché l'identità di chi parla non è trattata. La voce L10 registra poi la decisione dell'autore, alla lettera:

> "Aceptar el riesgo"

In italiano: "Accettare il rischio." L'opzione diceva che resta com'è, "Confirmo" da solo, sicuro e dopo la lettura, e che il README già dice che un "Confirmo" chiaro da un'altra persona conta. Ecco perché lo dice anche questa guida, e il README.

#### Ricostruzione dalla cronologia dei commit

Da `git log` in narsil-mastermind:

- `e66deb7` "feat(app): approve permissions and answer questions by voice", poi `75fe620` "feat(app): wire voice approval into the window and its cards".
- `2215822` "fix(app): keep the window's own voice from approving or waking", la correzione venuta dal verificatore indipendente.
- `1d78e25` (2026-12-04) "feat: let questions wait for a spoken answer with no time limit", così una domanda non scade mentre ci pensi.
- `81ac242` "fix(app): read asks at once, name options up to ten, and leave asks to their cards while the microphone is muted".

## Codice di riferimento

Citato così com'è da [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). I numeri che lo delimitano, in `app/renderer/approve.js`:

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

La protezione contro una lettura che contiene la parola:

```js
/** Whether text holds «Confirmo» in any form (Confirmó, confirmo). */
const hasConfirm = (text) => plain(String(text ?? '')).includes('confirm')
```

La lettura del permesso:

```js
return {
  text: summary
    ? `${name} pide permiso para ${tool}: ${sentence(summary)} ¿Lo apruebas?`
    : `${name} pide permiso para ${tool}. ¿Lo apruebas?`,
  isWhole: true,
}
```

## Errori comuni e come testarlo

- **Approvare ciò che non è stato letto.** Se la lettura è fallita, era silenziata o è stata interrotta, la persona non l'ha sentita. Lasciala alla scheda.
- **Sentire la propria voce.** Un periodo di tolleranza dopo la lettura, e nessun "Confirmo" in ciò che si legge.
- **Fidarsi di testo che la sessione controlla.** Un comando, l'etichetta di una domanda o il nome di una sessione possono contenere la parola. Controlla tutto.
- **Contare qualsiasi "Confirmo".** Guarda la confidenza, la richiesta che aspetta ancora e la forma del suono.
- **Tenere l'id della richiesta come unica prova.** Se il suo contenuto cambia sotto lo stesso id, smetti di fidarti.
- **Promettere ciò che non puoi fare.** La finestra non sa distinguere la tua voce da quella di un altro. Dillo.
- **Dichiararlo verificato quando è stato testato solo con finti.** Il log dei task dice che la confidenza del riconoscitore vero e le soglie dello scoppio non sono state verificate con parlato reale.

Per testare, `node --test --test-timeout=8000 app/test/approve.test.mjs` in narsil-mastermind. "loose fragments approve nothing: no ask, an ask that ended, an ask answered on its card" e "a Confirmo that was not a word on its own approves nothing" sono i frammenti sciolti. "what is not read whole is not approved by voice: muted, failed, stopped, or too long" è la regola principale, e "a reading never says Confirmo: what holds it stays on its card; Narsil is said as it is" l'eco. "a question: read, answered by dictation, read back, and sent with Confirmo" è l'intero flusso della domanda.

## Per andare oltre

- Aggiungi una difesa che un video non possa superare. Il log dei task la lascia aperta: l'identità di chi parla, e soglie verificate con parlato reale.
- Lascia che la finestra neghi anche a voce, e pensa al perché l'autore l'ha lasciato fuori.
- Leggi [Permessi e domande](/it/mods/mastermind/permissions-and-questions/) per le schede a cui risponde questa voce, e [L'orecchio](/it/mods/mastermind/the-ear/) per la forma della parola.
- Leggi [Chiavi e privacy](/it/mods/mastermind/keys-and-privacy/) per ciò che la lettura invia all'esterno.
