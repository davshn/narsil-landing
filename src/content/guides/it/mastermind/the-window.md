---
title: La finestra
description: "Come è costruita la finestra di Narsil Mastermind: un'app Electron che legge l'hub, mostra ogni conversazione, tiene la pagina isolata e si apre sullo schermo in cui lavori."
route: mastermind
order: 4
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: app/main.cjs
  - repo: mastermind
    path: app/preload.cjs
  - repo: mastermind
    path: app/hub-client.cjs
  - repo: mastermind
    path: app/page-protocol.cjs
  - repo: mastermind
    path: app/daylight.cjs
  - repo: mastermind
    path: app/renderer/app.js
  - repo: mastermind
    path: hooks/window.ts
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: odd/tasks/window.md
---

## Cosa fa

La finestra è dove vedi e decidi. È un'app Electron, in `app/`, ed è l'unica parte di Mastermind che ha uno schermo. Una sola finestra mostra ogni conversazione che l'hub conosce, con quella che ha più bisogno di te in primo piano.

Lo spiega il README. La mappa mentale in diretta di una sessione sta in alto, al centro. Intorno ci sono i pannelli: Brief e Idee a sinistra, Conversaciones ("Conversazioni"), Piano e Avvisi a destra. La chat occupa il resto del centro. Sopra la mappa compare una scheda per ogni permesso o domanda che ti aspetta. In alto ci sono i limiti del piano, il livello di Narsil e lo stato dell'hub. La finestra non ha la barra File, Modifica o Visualizza: il codice chiama `Menu.setApplicationMenu(null)`.

Raramente devi aprirla. Una conversazione dell'app Claude la apre quando parte, e di nuovo al tuo primo messaggio, quando è chiusa ed Electron è installato accanto alla mod. La finestra gira una volta sola: un secondo avvio "quits at once" (esce subito) (`app.requestSingleInstanceLock()` in `app/main.cjs`).

Ognuna delle prossime guide prende un suo pezzo: la [mappa mentale](/it/mods/mastermind/mind-map/), la [chat e i prompt](/it/mods/mastermind/chat-and-prompts/), le [schede](/it/mods/mastermind/permissions-and-questions/), i [pannelli di piano e avvisi](/it/mods/mastermind/plan-and-warnings/), i [progetti](/it/mods/mastermind/projects/) e la [voce](/it/mods/mastermind/the-ear/). Questa guida riguarda la finestra come programma: su cosa gira, cosa può fare e dove si apre.

## Come funziona dentro

### Parla solo con l'hub

La finestra non tocca mai una sessione di Claude Code. Tutto ciò che mostra viene dall'[hub](/it/mods/mastermind/the-hub/), e tutto ciò che decidi torna attraverso l'hub: la mod di ogni sessione lo legge al suo battito successivo.

La pagina interroga a intervalli: `app/renderer/app.js` imposta `POLL_MS = 1000` per il giro di sessioni e mappa, e `ASK_POLL_MS = 250` per le richieste (asks), "so a permission is read as soon as it arrives" (così un permesso viene letto appena arriva). La finestra manda anche un battito all'hub ogni 3 secondi (`BEAT_MS` in `app/main.cjs`), ed è così che l'hub sa che la finestra è aperta. L'hub la considera aperta per 10 secondi dopo l'ultimo battito.

### Due mondi: la pagina e il processo principale

Electron divide un'app in un processo principale, che ha Node e il sistema operativo, e una pagina, che è una pagina web. La finestra tiene tutto ciò che è sensibile nel processo principale:

- Il **processo principale** legge `hub.json`, tiene il token e la chiave della finestra, esegue il terminale e il browser, copia gli allegati, legge il record del progetto e apre i link.
- La **pagina** (`app/renderer/`) disegna le cose e non ha modo di fare altro che chiedere al processo principale tramite un breve elenco di chiamate con nome.

La pagina viene creata isolata (sandbox), con l'isolamento del contesto attivo e l'integrazione di Node disattivata. Sono `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false` in `app/main.cjs`. Il preload, `app/preload.cjs`, è l'unica uscita della pagina. La sua intestazione lo dice: "the page's only way out: the sixteen calls of bridge.cjs, by name, and the voice" (l'unica uscita della pagina: le sedici chiamate di bridge.cjs, per nome, e la voce). La pagina non tiene mai il token, la chiave di Gemini né la chiave di Fish Audio; l'intestazione aggiunge "the token, the Gemini and Fish Audio keys and every check stay in the main process" (il token, le chiavi di Gemini e Fish Audio e ogni controllo restano nel processo principale).

Ogni chiamata è una riga nel preload:

```js
const call =
  (name) =>
  (...args) =>
    ipcRenderer.invoke(`hub:${name}`, ...args)
```

e il processo principale controlla ogni chiamata prima di passarla. Il README elenca cosa significa in pratica: una risposta è esattamente un consenso, un rifiuto con un motivo facoltativo, o testo come risposta; `project` prende solo un id di sessione, mai un percorso; la cartella di una sessione viene usata solo quando è una cartella su questa macchina, con la sua unità, "never a network share, to whose server Windows would send your credentials" (mai una condivisione di rete, al cui server Windows invierebbe le tue credenziali).

### Una pagina servita da uno schema proprio

Una prima versione caricava la pagina da `file:`. Questo lasciava che il `script-src 'self'` della pagina accettasse qualsiasi script sul disco. `app/page-protocol.cjs` lo risolve: la pagina viene servita sotto `mastermind://app/`, e il gestore dà solo i file di `app/renderer` e di xterm, per tipo di file. Il commento del file ne dà il motivo: "under this scheme 'self' is only what is served here" (sotto questo schema 'self' è solo ciò che viene servito qui). Il commit è `3f5c14b` (2026-12-13), "fix(app): serve the window's page from a scheme of its own, not from file:".

### Come la finestra trova l'hub

`app/hub-client.cjs` legge `hub.json`, il file che l'hub scrive con la sua porta e il suo token, a ogni richiesta. Un hub che si è riavviato con una nuova porta o un nuovo token viene trovato senza riavviare la finestra. Il client invia il token in `x-mastermind-token` e, quando ce l'ha, la chiave della finestra in `x-mastermind-window`. Il README aggiunge che la finestra "sends the token to a new port only after it answered `/health` as the hub" (invia il token a una nuova porta solo dopo che ha risposto a `/health` come hub).

La finestra crea la sua chiave una volta sola e la conserva cifrata per il tuo utente Windows, con `safeStorage` di Electron, in un file chiamato `window-key`. Dove il sistema non può cifrare, la chiave non viene salvata e dura quanto la finestra. Se un altro programma ha registrato una chiave per primo, la finestra lo dice e può solo leggere finché l'hub non riparte.

### Dove si apre

La finestra si apre ingrandita sullo schermo in cui si trova l'app desktop di Claude. `app/claude-screen.ps1` legge dove sta la finestra di Claude, in pixel fisici, e la finestra si apre sullo schermo più vicino. Se Claude è ridotto a icona o non è aperto, o il localizzatore impiega più di 4 secondi, si apre sullo schermo sotto il mouse. La finestra ha una propria voce nella barra delle applicazioni, impostata con `app.setAppUserModelId('narsil-mastermind')`, così Windows mostra il volto di Narsil come icona e non quella di Electron.

### Chiara di giorno, scura di notte

Dalle 6:00 alle 18:00 secondo l'orologio del PC la finestra è chiara, e per il resto del giorno scura. `app/daylight.cjs` è poche righe:

```js
/** Day runs from 6:00 until 18:00. */
const isDay = (hour) => hour >= 6 && hour < 18
```

Imposta `nativeTheme.themeSource` e ricontrolla ogni minuto, così gli stili, la mappa e Narsil seguono. Il commento del file dice che la regola è quella di narsil-skin, e che entrambe devono cambiare insieme "or the Narsils stop switching as one" (o le Narsil smettono di cambiare all'unisono). `MASTERMIND_THEME=light` o `dark` tiene fisso uno schema, per le schermate.

### Come la mod la fa comparire

È la mod, non l'utente, ad avviare la finestra. `hooks/window.ts` ha tre piccole funzioni:

- `isWindowOpen` chiede a `GET /window` dell'hub, che dice se la finestra ha battuto di recente.
- `openWindow` avvia Electron tramite `Start-Process` di PowerShell, da `app\node_modules\electron\dist\electron.exe` sotto la cartella del plugin, e non fa niente se quel file non esiste o il sistema non è Windows.
- `showWindow` chiede all'hub di mettere a fuoco questa conversazione (`POST /focus`), poi avvia la finestra se è chiusa. Una finestra aperta passa in primo piano su quella conversazione, e una chiusa si apre su di essa.

La modalità idee e la modalità orchestratore chiamano `showWindow`, ed è per questo che `/idea` e `/orquestar` portano su la finestra.

## Costruiscila con Claude

L'esercizio: una finestra Electron che legge un server locale tramite un preload blindato. È questo lo schema che conta qui, più di qualsiasi pannello.

### Un prompt che puoi usare

Il prompt seguente è stato scritto per questa guida come suggerimento. Non è il prompt dell'autore.

> In una cartella `app/` del mio progetto, crea una piccola app Electron (CommonJS, `main.cjs`, `preload.cjs`, `renderer/index.html`, `renderer/app.js`). La finestra deve usare `sandbox: true`, `contextIsolation: true` e `nodeIntegration: false`, e non avere menu. La pagina non può caricarsi da `file:`: servi `renderer/` sotto uno schema personalizzato `myapp://app/` con un gestore che restituisce solo file dentro `renderer/`, per estensione. La pagina riceve esattamente due chiamate dal preload: `sessions()` e `reply(id, decision)`, ciascuna tramite `ipcRenderer.invoke`, e il processo principale convalida che `decision` sia `'allow'` o `'deny'` prima di qualsiasi altra cosa. Il processo principale legge `hub.json` (`{ port, token }`) da `%LOCALAPPDATA%\my-hub` a ogni richiesta e parla con `http://127.0.0.1:<port>`; la pagina non vede mai il token. La pagina interroga `sessions()` una volta al secondo e disegna un elenco. Permetti una sola istanza dell'app. Non inventare opzioni di Electron: controlla la documentazione di Electron per `protocol.handle`, `safeStorage` e `requestSingleInstanceLock`.

### Cosa controllare nella risposta di Claude

1. Le tre preferenze web sono impostate esattamente come richiesto, e il preload usa `contextBridge.exposeInMainWorld`, non un'assegnazione globale.
2. Il preload espone solo chiamate con nome. Non deve esporre `ipcRenderer` stesso.
3. Il gestore dello schema rifiuta i percorsi che escono da `renderer/`, compresi i segmenti `..`.
4. Il token viene letto nel processo principale e non compare in nessun file sotto `renderer/`.
5. Il processo principale convalida l'argomento di ogni chiamata, non solo la pagina.
6. Un secondo avvio esce, e l'app non va in crash quando `hub.json` manca.

Se la risposta espone una funzione generica "invoca qualsiasi canale", chiedi che venga sostituita con chiamate fisse.

### Come l'ha chiesta l'autore

Questa è registrata. La finestra viene dall'idea del concept in `docs/project/PROJECT.md` (id `dzdprx`, segnata come fatta):

> "Ventana del concepto: al centro el mapa mental de narsil-check con toda su funcionalidad; alrededor Brief, Files, Ideas, Plan, Next steps y Warnings; un cuadro de imagen conceptual o diagrama de flujo según el tipo de proyecto; y el chat con su cuadro de texto como en la app."

In italiano: la finestra del concept: al centro, la mappa mentale di narsil-check con tutta la sua funzionalità; intorno Brief, Files, Ideas, Plan, Next steps e Warnings; un riquadro con un'immagine concettuale o un diagramma di flusso a seconda del tipo di progetto; e la chat con la sua casella di testo come nell'app.

Il passo 4 del piano la mette in ordine: "Ventana Electron con el diseño del concepto: mapa mental portado de narsil-check al centro; paneles Brief, Files, Ideas, Plan, Next steps, Warnings y Concepto/diagrama alrededor; chat abajo" (una finestra Electron con il disegno del concept: la mappa mentale portata da narsil-check al centro; pannelli Brief, Files, Ideas, Plan, Next steps, Warnings e Concept/diagramma intorno; la chat sotto).

Il log dei task `odd/tasks/window.md` registra la scelta dell'autore su come rispondere a un permesso, come sua specifica S3:

> "Mostrarlos con botones (Recomendado)"

In italiano: mostrarli con dei pulsanti (consigliato). Quell'opzione, con le parole del log, era: la finestra mostra ogni permesso, intero, e ogni domanda con le sue opzioni, e rispondi con un clic lì. La voce L1 del log registra l'autore che inizia il passo con "Paso 4" ("Passo 4").

Due cose sono cambiate dopo, e il README mostra lo stato successivo: l'attesa di 30 secondi in quell'opzione non c'è più (la mod aspetta senza limite finché la finestra è aperta, dal commit `c246f4b`, 2026-12-06), e l'ipotesi "solo tema scuro" è diventata chiara di giorno e scura di notte, con l'idea `saqezp` in `PROJECT.md`: "Ventana clara de día y oscura de noche, como todos los Narsil (claro de 6:00 a 18:00 por el reloj del PC)" (finestra chiara di giorno e scura di notte, come tutte le Narsil, chiara dalle 6:00 alle 18:00 secondo l'orologio del PC).

#### Ricostruzione dalla cronologia dei commit

La finestra è arrivata in una sola pull request di più commit (2026-12-03), secondo `git log -- app/`: `c704f41` "feat(app): reach the hub from the main process and beat while the window is open", `008f509` "feat(window): port narsil-check's mind map drawing and board", `ee6a73e` "feat(window): lay out the concept around the live map and chat" e `9a436bc` "feat(window): answer permissions and questions with a click". Il suo rafforzamento è seguito: `3f5c14b` (lo schema proprio della pagina) e `5d443e4` (2026-12-13), "fix: take a reply or a message for a session only with the window's own key".

## Codice di riferimento

Citato così com'è da [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). L'uscita della pagina, da `app/preload.cjs`:

```js
const { contextBridge, ipcRenderer, webUtils } = require('electron')

const call = name => (...args) => ipcRenderer.invoke(`hub:${name}`, ...args)

contextBridge.exposeInMainWorld('mastermind', {
  sessions: call('sessions'),
  events: call('events'),
  chat: call('chat'),
  asks: call('asks'),
  prompt: call('prompt'),
  decide: call('decide'),
  reply: call('reply'),
  ...
```

Come la mod chiede alla finestra di mostrare una conversazione, da `hooks/window.ts`:

```ts
export async function showWindow($: EngineInterface): Promise<Shown> {
  const sessionId = await hostSessionId($)
  if (sessionId && (await ensureHub($).catch(() => false))) {
    await hubFetch($, '/focus', { method: 'POST', body: { sessionId } })
  }
  if (await isWindowOpen($)) return 'open'
  return (await openWindow($).catch(() => false)) ? 'opening' : 'closed'
}
```

E la regola dell'istanza unica della finestra, da `app/main.cjs`:

```js
if (!app.requestSingleInstanceLock()) app.quit()
```

## Errori comuni e come testarlo

- **Disattivare l'isolamento per semplificare la pagina.** Senza `sandbox` e `contextIsolation`, una pagina che mostra il testo di Claude potrebbe raggiungere Node. Tieni stretto il preload.
- **Mettere il token nella pagina.** Leggilo nel processo principale, invialo da lì.
- **Caricare la pagina da `file:`.** Il suo `'self'` è l'intero disco. Usa uno schema tuo.
- **Aprire una seconda copia.** Due finestre risponderebbero entrambe ai permessi. Prendi il blocco di istanza unica.
- **Credere che la finestra debba restare aperta perché il lavoro continui.** Non è così. Finché è chiusa, permessi e domande vanno al prompt abituale, e le sessioni continuano a girare.
- **Avviarla senza che Electron sia installato accanto alla mod.** `openWindow` restituisce false senza `app\node_modules\electron\dist\electron.exe`. Esegui `npm install` in `app/`.

Per testare: la finestra ha una suite propria, `node --test --test-timeout=8000 app/test/*.test.mjs`. Copre, tra l'altro, `app/test/hub-client.test.mjs` per il client dell'hub e `app/test/daylight.test.mjs` per la regola chiaro e scuro. Per un controllo rapido a occhio, apri la finestra e guarda lo stato dell'hub in alto: dice se la finestra raggiunge l'hub. `MASTERMIND_THEME=dark` mostra lo schema notturno di giorno.

## Per andare oltre

- `app/main.cjs` documenta `MASTERMIND_SCREENSHOT=<file.png>`: la finestra si disegna, salva l'immagine e si chiude, dopo `MASTERMIND_SCREENSHOT_DELAY_MS` (default 3000). È un modo comodo di testare il layout senza guardarlo.
- Leggi `app/renderer/app.js` per vedere come la pagina decide quale sessione mostrare: si apre su quella che ha più bisogno di te e cambia solo quando ne scegli un'altra o lo chiedi a voce.
- La [guida successiva](/it/mods/mastermind/mind-map/) prende il centro della finestra: la mappa e le sue stazioni.
