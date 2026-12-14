---
title: Chiavi e privacy
description: 'Quali chiavi usa Narsil Mastermind (token dell’hub, chiave della finestra, chiavi Gemini e Fish Audio), dove si conserva ciascuna, come revocarla, e cosa lascia il tuo computer.'
route: mastermind
order: 17
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hub/server.mjs
  - repo: mastermind
    path: hooks/hmac.ts
  - repo: mastermind
    path: hooks/hub-guard.ts
  - repo: mastermind
    path: app/window-key.cjs
  - repo: mastermind
    path: app/voice/gemini.cjs
  - repo: mastermind
    path: app/voice/speech.cjs
  - repo: mastermind
    path: app/terminal.cjs
  - repo: mastermind
    path: hooks/speak.ts
  - repo: mastermind
    path: hooks/suggest.ts
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/project/PROJECT.md
---

## Cosa fa

Un assistente vocale che può approvare permessi è un programma di cui devi fidarti, quindi questa guida elenca ogni segreto che usa e ogni byte che lascia il tuo computer. Ci sono quattro segreti e quattro tipi di traffico.

**I quattro segreti**

| Segreto                   | Cosa protegge                              | Chi lo crea            |
| ------------------------- | ------------------------------------------ | ---------------------- |
| Il token dell'hub         | L'hub, che ascolta solo su `127.0.0.1`     | La mod, una volta      |
| La chiave della finestra  | Le risposte ai permessi e i prompt dettati | La finestra, una volta |
| Una chiave API Gemini     | La dettatura                               | Tu, presso Google      |
| Una chiave API Fish Audio | La lettura ad alta voce                    | Tu, presso Fish Audio  |

Narsil Mastermind non usa nessuna chiave API di Anthropic. Claude Code continua a funzionare con il tuo abbonamento Claude, come ha sempre fatto.

**Cosa lascia il computer**

- **L'audio del tuo microfono** va a Gemini solo mentre una dettatura è aperta: da "Narsil" o dal pulsante del microfono fino alla fine della dettatura. Non si invia niente mentre non detti.
- **Il testo a Fish Audio** va quando la finestra legge ad alta voce, a meno che l'altoparlante sia silenziato: un breve riassunto di una risposta, un resoconto, un avviso, o un permesso o una domanda letti a te.
- **Nomi e versioni dei pacchetti** vanno a OSV.dev quando la finestra controlla una cartella in cerca di vulnerabilità (guida [15](/it/mods/mastermind/vulnerabilities/)). Non serve una chiave.
- **Le richieste a Haiku** vanno ad Anthropic, tramite la tua sessione: un messaggio successivo suggerito e un riassunto parlato, uno ciascuno per turno, conteggiati nel costo della sessione.

**Cosa non lascia mai, o non funziona mai**

- Approvare non dipende dal cloud. "Confirmo" viene sentito dal riconoscitore di Windows stesso sul tuo computer.
- Il token dell'hub non va mai alla porta in una richiesta.
- La mappa mentale riceve un'etichetta breve e una stazione, mai un comando, il contenuto di un file, un pattern di ricerca o un'interrogazione.
- Nessuna delle due chiavi viene mai inviata a un altro host, e nessuna viene messa nella pagina.

## Come funziona dentro

### Il token dell'hub e le richieste firmate

La prima sessione che avvia l'hub crea un token e lo conserva nello store della mod, così ogni sessione usa lo stesso. L'hub scrive `hub.json` con la sua porta e il suo token nella cartella dell'hub (`MASTERMIND_STATE_DIR`, per impostazione predefinita `%LOCALAPPDATA%\narsil-mastermind`), che appartiene al tuo utente Windows.

Una sessione non invia mai il token. Un altro programma locale potrebbe aver preso la porta mentre nessun hub girava, e imparerebbe il token dalla prima richiesta. Perciò la mod firma ogni richiesta. L'intestazione `x-mastermind-sign` contiene un HMAC-SHA256, sotto il token, di `request\n<nonce>\n<method>\n<path and query>\n<body>`, con un nuovo nonce di 32 cifre ogni volta. L'hub risponde con `x-mastermind-proof`, un HMAC della propria risposta, e la mod accetta una risposta solo con quella prova. Una risposta senza di essa conta come un hub spento, quindi i permessi vanno al prompt consueto. Il commit `21bb12d` (2026-12-13) ha fatto il cambio: "sign the mod's requests so a program on the hub's port gets no token and approves nothing". `hooks/hmac.ts` contiene l'HMAC in codice semplice, così firmare non richiede un giro del ciclo degli eventi.

L'hub risponde anche solo alle richieste indirizzate a `127.0.0.1:<port>` o `localhost:<port>`, contro il DNS rebinding, e rifiuta un corpo oltre 1 MB.

### Perché il token non basta

Ogni sessione legge il token, perché è in `hub.json` e nello store. Se bastasse, una sessione potrebbe rispondere al proprio permesso. Perciò le risposte e i prompt dettati richiedono un secondo segreto, la **chiave della finestra**: un'intestazione `x-mastermind-window`. La finestra la crea una volta, 32 byte casuali come 64 cifre esadecimali, e la tiene cifrata per il tuo utente Windows con `safeStorage` di Electron, in un file chiamato `window-key` nella sua cartella dati. Dove il sistema non può cifrare, la chiave non viene salvata e dura quanto la finestra. L'hub tiene solo l'hash della chiave, e lo dimentica quando esce.

Il README dice quanto vale: "raises the cost of an attack rather than closing it" (alza il costo di un attacco invece di chiuderlo). Un programma che gira come te può comunque decifrare la chiave, o registrarne una prima che la finestra si apra.

### La mod si tiene lontana dai file dell'hub

`hooks/hub-guard.ts` chiede al prompt di Claude stesso, mai alla finestra né alla voce, per qualsiasi chiamata il cui input nomini `hub.json`, lo store delle mod (`.claude\plugins\store`, dove è conservato il token), un altro file nella cartella dell'hub o la porta dell'hub. Legge l'input come è scritto, quindi un percorso o un indirizzo composto da uno script non viene visto. I file dell'hub sono l'unico posto dove "approvare a voce" si ferma.

### La chiave Gemini

La dettatura richiede una chiave API Gemini. Il processo principale della finestra (mai la pagina) la legge a ogni dettatura, da uno di due posti:

- la variabile d'ambiente `GEMINI_API_KEY`;
- la prima riga di `gemini-key.txt` nella cartella dell'hub.

Dato che viene letta ogni volta, aggiungerla non richiede un riavvio. Senza una chiave, "Narsil" dice che manca e non si invia niente. La chiave va a Google tramite un WebSocket e da nessun'altra parte: `MASTERMIND_GEMINI_ENDPOINT` accetta solo `ws://127.0.0.1:<port>` o `ws://localhost:<port>`, per prove sulla tua macchina, e qualsiasi altro valore viene ignorato. Un messaggio di errore nasconde la chiave. L'audio viene inviato solo tra l'inizio di una dettatura e la sua fine, e una dettatura cade dopo 10 secondi senza voce e termina a un minuto.

### La chiave Fish Audio

La lettura ad alta voce richiede una chiave API Fish Audio: `FISH_API_KEY`, o la prima riga di `fish-key.txt` nella stessa cartella. La voce è una della libreria di Fish Audio, nominata dall'id di 32 caratteri nel suo indirizzo, in `MASTERMIND_TTS_VOICE` o `fish-voice.txt`. La finestra invia il testo a `https://api.fish.audio/v1/tts` con la chiave come intestazione bearer, e non segue mai un reindirizzamento, perché l'intestazione andrebbe con esso. Legge prima con un modello gratuito, `s3-pro-free`, e quando questo rifiuta (uso equo esaurito o niente credito) usa quello a pagamento, `s3-pro`, per un'ora. La nota sotto la chat dice quando parte il modello a pagamento.

### Tenere le chiavi lontane da ciò che gira nella tua shell

Il terminale della finestra avvia PowerShell per te. Il suo ambiente è filtrato, così `GEMINI_API_KEY`, `FISH_API_KEY` e ogni impostazione `MASTERMIND_*` ne restano fuori. Un programma che esegui lì non vede mai le chiavi. La ricerca di file della voce non trova mai un file nascosto, un deposito di chiavi (`.pem`, `.key`, `.keystore`, `.tfvars`, `id_rsa`), `hub.json`, né un file il cui nome dica key, token, password, credential o secret, quindi un "agrega el archivo" ("aggiungi il file") detto a voce non può allegarne uno.

### Quale testo va a Fish Audio, esattamente

- Un breve riassunto parlato di ogni risposta, che Haiku scrive senza titoli, percorsi, nomi di file né codice. Senza uno, le prime due frasi della risposta.
- La decisione e il riassunto di un resoconto.
- Un nuovo avviso, una volta.
- Un permesso o una domanda mentre aspettano te: chi chiede, per quale strumento e cosa fa ("e2e pide permiso para Bash: npm test. ¿Lo apruebas?"). Un permesso il cui dettaglio supera i 400 caratteri non viene letto; resta sulla sua scheda.

Quindi un comando breve raggiunge Fish Audio quando la finestra lo legge. Silenzia l'altoparlante se è troppo. Tutto è comunque sulla scheda.

### Le richieste a Haiku

Dopo ogni turno, la mod chiede a Haiku due cose brevi: un'ipotesi sul tuo messaggio successivo (dal tuo ultimo messaggio e dalla risposta di Claude, ciascuno tagliato alla sua fine) e un riassunto parlato della risposta (i primi 4.000 e gli ultimi 2.000 caratteri di una risposta quando è lunga). Entrambe sono una chiamata per turno, fatte tramite la tua sessione di Claude Code, e conteggiate nel costo della sessione. Girano solo finché la finestra è aperta.

### Come revocare ogni segreto

- **Il token dell'hub:** viene creato una volta e conservato nello store della mod. Il README non documenta nessuna rotazione. Un modo ragionevole, che questa guida non ha testato: termina il processo dell'hub, elimina il token dallo store, e avvia una nuova sessione perché la mod ne crei un altro.
- **La chiave della finestra:** elimina il file `window-key` nella cartella dati della finestra. La finestra ne crea una nuova. L'hub tiene la prima che gli è stata data finché non esce, quindi esci anche dall'hub.
- **La chiave Gemini:** eliminala presso Google, nella pagina dove l'hai creata (le chiavi API di Google AI Studio), poi rimuovi `GEMINI_API_KEY` e `gemini-key.txt`. Eliminare solo il file lascia viva la chiave presso Google.
- **La chiave Fish Audio:** eliminala nella pagina delle chiavi API del tuo account Fish Audio, poi rimuovi `FISH_API_KEY` e `fish-key.txt`.

### Il permesso minimo

Il codice non richiede più di una chiave per l'unico uso di ogni servizio: una chiave Gemini che raggiunga il WebSocket di Gemini Live (il modello `gemini-3.5-transcribe-live` per impostazione predefinita) e una chiave Fish Audio che possa chiamare il text to speech. Crea ogni chiave solo per questa mod, non riusare mai una chiave di un altro progetto, e limitala all'unica API dove il tuo fornitore ti permette di limitare una chiave. Il livello gratuito basta per iniziare. La nota dell'autore sul livello di Gemini, in `docs/project/PROJECT.md`: passare al livello a pagamento "se hace en Google activando la facturación" (si fa presso Google attivando la fatturazione), e l'app non sa né mostra in quale livello sei.

## Costruiscila con Claude

Chiedi a Claude un piccolo programma che legga un segreto da due posti e lo invii a un solo host. L'idea che deve azzeccare è che il segreto non raggiunga mai la pagina, un log né un altro host.

### Un prompt che puoi usare

Il prompt seguente è stato scritto per questa guida come suggerimento. Non è il prompt dell'autore.

> Nel processo principale della mia app Electron, aggiungi una funzione `readSetting` che restituisce una chiave API da una variabile d'ambiente `EXAMPLE_API_KEY`, oppure dalla prima riga di `example-key.txt` in una cartella di stato (togli un BOM e prendi solo la prima riga), e solo quando corrisponde a `^[A-Za-z0-9._-]{20,200}$`. Leggila a ogni richiesta, non all'avvio. Chiama `https://api.example.com/v1/speak` con essa come intestazione `Bearer` e `redirect: 'error'`. Accetta un endpoint alternativo tramite `EXAMPLE_ENDPOINT` solo quando è `http://127.0.0.1:<port>` o `http://localhost:<port>`. Non passare mai la chiave alla pagina tramite il preload, e filtra `EXAMPLE_API_KEY` da qualsiasi shell che l'app avvii. Aggiungi test per il file, l'ambiente, una chiave malformata, un'alternativa remota e un reindirizzamento.

### Cosa controllare nella risposta di Claude

1. La chiave viene letta nel processo principale, a ogni chiamata, e nessuna funzione del preload la restituisce.
2. Una chiave che non corrisponde alla forma viene trattata come mancante, mai inviata.
3. `redirect: 'error'` è impostato, così l'intestazione non segue mai un reindirizzamento.
4. L'alternativa dell'endpoint rifiuta ogni host tranne quelli locali.
5. Il nome della chiave è filtrato dall'ambiente di una shell figlia, e il file della chiave è in `.gitignore`.

Se un controllo fallisce, di' a Claude ciò che vedi: "un URL remoto nella variabile dell'endpoint è stato accettato e la chiave andrebbe lì".

### Come l'ha chiesta l'autore

Questa è registrata in parte. `docs/project/PROJECT.md` e i log di `odd/tasks/` conservano le parole dell'autore sulle chiavi.

#### Registrato: il vincolo e il livello

I vincoli del progetto in `docs/project/PROJECT.md`:

> "Claude Code usa la suscripción, sin API key de Anthropic; el dictado usa una clave de la Gemini API y la lectura una de Fish Audio."

In italiano: Claude Code usa l'abbonamento, senza chiave API di Anthropic; la dettatura usa una chiave dell'API Gemini e la lettura una di Fish Audio. Lo stesso elenco chiede "Aprobar por voz exige una palabra de confirmación distinta y leer en voz alta qué se aprueba" (approvare a voce richiede una parola di conferma distinta e leggere ad alta voce cosa si approva) e "Ignora el audio de fondo" (ignora l'audio di fondo).

L'idea per il livello, come la conserva `PROJECT.md`:

> "Gemini API empieza en el nivel gratuito; pasar al pago se hace en Google activando la facturación. La app no sabe ni muestra en qué nivel está."

In italiano: l'API Gemini parte dal livello gratuito; passare a quello a pagamento si fa presso Google attivando la fatturazione; l'app non sa né mostra in quale livello sia. Il log dell'ingresso vocale (`odd/tasks/voice-input.md`, S3) ripete il primo vincolo, e le sue ipotesi dicono che la chiave è letta dal processo principale, e "Without a key, the window says so and nothing is sent." (Senza una chiave, la finestra lo dice e non si invia niente.)

#### Registrato: perché la finestra ha una chiave

Il messaggio del commit `5d443e4` (2026-12-13) dice perché: "The hub's token is every session's and sits in hub.json, so a session that read it could answer its own permissions. The window now registers a key of its own, kept encrypted for the user, and the hub refuses the window's routes without it. The mod's guard also covers the mods' store, where the token is kept."

#### Ricostruzione dalla cronologia dei commit

- `dc04745` (2026-12-04) "fix(app): accept Google's AQ. API keys and keep key files out of git".
- `1e24b78` (2026-12-04) "fix(app): never follow a redirect with the Gemini key".
- `b8eab16` (2026-12-04) "feat(app): read aloud with Fish Audio, free model first and the paid one as fallback".
- `618e458` e `0f0045b` (2026-12-12) tengono i segreti della finestra, poi la chiave Fish Audio, fuori dalla shell del terminale.
- `21bb12d` e `5d443e4` (2026-12-13) firmano le richieste della mod, poi aggiungono la chiave della finestra.
- `d4566c0` e `6e73de5` (2026-12-13, 2026-12-14) aggiungono le due richieste a Haiku di ogni turno.

## Codice di riferimento

Questi estratti sono citati così come sono da [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT).

Da `app/voice/speech.cjs`, come si legge un'impostazione, prima l'ambiente e poi un file:

```js
function readSetting({ env, stateDir, name, file, shape }) {
  const fromEnv = env[name]?.trim()
  if (fromEnv && shape.test(fromEnv)) return fromEnv
  const fromFile = firstLine(stateDir, file)
  return fromFile && shape.test(fromFile) ? fromFile : undefined
}
```

Dallo stesso file, la richiesta che non segue mai un reindirizzamento:

```js
headers: { 'content-type': 'application/json', authorization: `Bearer ${key}`, model },
body: JSON.stringify({ text, format: 'mp3', ...(voice ? { reference_id: voice } : {}) }),
// Never follow a redirect: the key's header would go with it.
redirect: 'error',
```

Dallo stesso file, l'unica alternativa che l'endpoint accetta:

```js
const LOCAL_ENDPOINT = /^http:\/\/(127\.0\.0\.1|localhost):\d{1,5}(\/[^?#\s@]*)?$/
```

Da `app/terminal.cjs`, i segreti tenuti fuori dalla shell:

```js
const shellEnv = (env) =>
  Object.fromEntries(
    Object.entries(env).filter(([key]) => !/^(GEMINI_API_KEY|FISH_API_KEY|MASTERMIND_)/i.test(key)),
  )
```

I file delle chiavi sono elencati nel `.gitignore` del repository come `gemini-key.txt` e `fish-key.txt`.

## Errori comuni e come testarlo

- **Mettere una chiave nella pagina.** La pagina gira in sandbox e raggiunge la voce solo tramite chiamate del preload. Dalle audio e testo, mai la chiave.
- **Seguire un reindirizzamento con un'intestazione.** `redirect: 'error'` non costa niente e chiude la falla.
- **Accettare qualsiasi endpoint dall'ambiente.** Un'alternativa che accetta un URL remoto invia lì la chiave. Accetta solo `127.0.0.1` e `localhost`.
- **Avviare una shell figlia con tutto l'ambiente.** Filtra i segreti.
- **Usare il token come prova di una persona.** Ogni sessione lo legge. Le risposte ai permessi richiedono una chiave che solo la finestra possiede.
- **Committare i file delle chiavi.** `gemini-key.txt` e `fish-key.txt` sono nel `.gitignore` del repository. Tieni fuori da git anche i tuoi file di chiavi allo stesso modo.
- **Credere che eliminare un file revochi una chiave.** Revocala prima presso il fornitore.

Per testare, `node --test --test-timeout=8000 hub/server.test.mjs` esegue i controlli di firma e chiave dell'hub, e `node --test --test-timeout=8000 app/test/*.test.mjs` esegue i test della finestra su chiave, voce, Gemini e terminale. Il lato della mod si esegue con `claude plugin test .`, che copre `hooks/hmac.test.ts`. I test della finestra includono `app/test/window-key.test.mjs`, `gemini.test.mjs` e `speech.test.mjs`. A mano: con l'altoparlante silenziato e nessuna chiave impostata, chiedi qualcosa. Non dovrebbe uscire niente tranne il traffico di Claude stesso, e "Narsil" dovrebbe dire che manca la chiave Gemini.

## Per andare oltre

- La guida [9](/it/mods/mastermind/dictation/) e la guida [10](/it/mods/mastermind/reading-aloud/) sono le due funzioni che usano le chiavi.
- La guida [11](/it/mods/mastermind/approving-by-voice/) spiega perché un "Confirmo" isolato approva solo ciò che è appena stato letto.
- Sposta le chiavi dai file al deposito delle credenziali di Windows. Quale parte della finestra le leggerebbe?
- Metti le richieste a Haiku dietro un interruttore per chi non vuole una chiamata in più per turno.
