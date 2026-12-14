---
title: I resoconti di sessione
description: "Cosa dice ogni sessione di Claude Code all'hub, con che frequenza, come si ricava lo stato dai turni e perché dalla sessione escono solo etichette brevi."
route: mastermind
order: 3
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/register.tsx
  - repo: mastermind
    path: hooks/hub.ts
  - repo: mastermind
    path: hooks/boss/register.ts
  - repo: mastermind
    path: hooks/map/classify.ts
  - repo: mastermind
    path: hub/registry.mjs
  - repo: mastermind
    path: hooks/register.test.tsx
  - repo: mastermind
    path: hub/server.test.mjs
  - repo: mastermind
    path: odd/tasks/mod-bridge.md
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: hooks/label.ts
  - repo: mastermind
    path: app/renderer/app.js
---

## Cosa fa

Ogni conversazione di Claude Code che ha la mod riferisce di sé all'[hub](/it/mods/mastermind/the-hub/). Il resoconto è ciò che fa comparire la conversazione nell'elenco della finestra, con uno stato, un nome, quanto è pieno il suo contesto e cosa sta aspettando. Senza di esso la finestra non avrebbe niente da mostrare.

Un resoconto dice, in breve: chi è questa sessione, dove gira, se sta lavorando, ha finito, ti aspetta, è ferma o è in errore, e, quando sono noti, i fatti in più che legge il pannello Avvisi (limiti di utilizzo, controlli delle pull request, un branch indietro, i passi del piano).

Il README dà il ritmo: la mod "reports the session every 5 seconds and at each turn's start and end" (riferisce la sessione ogni 5 secondi e all'inizio e alla fine di ogni turno). Gli stati sono `working` durante un turno, poi `done`, `error` o `idle`, e `waiting` mentre aspetta te. Il turno di un subagente non conta.

Vedi il risultato nella finestra come la parola di stato su ogni riga di conversazione. Le parole sono in spagnolo, come nella finestra: TRABAJANDO ("al lavoro"), TE NECESITA ("ha bisogno di te"), TERMINADA ("finita"), PARADA ("ferma") ed ERROR.

## Come funziona dentro

### Il resoconto in sé

`report` in `hooks/register.tsx` costruisce un oggetto e lo invia con `POST /sessions` all'hub. Il suo nucleo è:

```ts
const body = {
  sessionId,
  cwd,
  title,
  status: status(),
  mood,
  ...(xp > 0 ? { xp: progressOf(xp) } : {}),
  ...(await warningsFields($)),
}
```

- `sessionId` è l'id della conversazione nell'app desktop di Claude, letto dalla variabile d'ambiente `CLAUDE_CODE_HOST_SESSION_ID`. Il codice accetta solo `local_` seguito da al massimo 64 lettere, cifre o trattini. Fuori dall'app non c'è un id così, quindi la sessione non riferisce e non compare nella finestra.
- `cwd` è la cartella in cui gira, e `title` è l'ultimo nome di quella cartella. La mod rilegge la cartella a ogni battito, dato che l'app avvia una conversazione in una sessione di riserva e poi la sposta nel progetto.
- `status` è uno tra `error`, `waiting`, `working`, `done`, `idle`.
- `mood` e `xp` sono di Narsil; la [guida sui livelli e l'umore](/it/mods/mastermind/narsil-levels-and-mood/) li tratta.
- `warningsFields` aggiunge ciò che è noto: `role` (`orchestrator`), il modello e lo sforzo dell'ultimo passo, i `limits` di utilizzo, `context`, `cache`, lo stato dell'ultimo `report`, `paused`, `running`, un `suggestion`, un `approval` su cui l'app Claude aspetta, `ci`, `branch`, `prs`, i `steps` del piano e le `notes` di Claude stesso. Ognuno viene omesso quando è ignoto.

L'hub non si fida del corpo. Ogni campo facoltativo passa per un controllo in `hub/registry.mjs` (`SESSION_FIELDS`): un campo con la forma sbagliata viene scartato e la sessione tenuta. Uno `status` errato o un id di sessione errato viene rifiutato con `400`.

### Come si ricava lo stato

Non dal motore. Le note della mod in `odd/tasks/mod-bridge.md` spiegano perché: "a test cannot raise `session.state` (only the engine does), so the status comes from `turn.start`, `turn.complete` and the mod's own asks" (un test non può alzare `session.state`, lo fa solo il motore, quindi lo stato viene da `turn.start`, `turn.complete` e dalle richieste della mod stessa). La funzione è breve:

```ts
function status(): Status {
  if (openAsks > 0) return 'waiting'
  if (isTurnRunning || (outcome === 'done' && background > 0)) return 'working'
  return outcome
}
```

Leggila in ordine:

1. **Waiting vince.** Finché un permesso o una domanda di questa sessione è aperto nell'hub, la sessione è `waiting`, qualunque altra cosa sia vera.
2. **Working** mentre un turno è in corso. Anche dopo una risposta che ha lasciato in esecuzione del lavoro in background, finché un turno non finisce senza.
3. Altrimenti ciò a cui è arrivato l'ultimo turno: `outcome`. A `turn.complete` diventa `done` per una risposta, `idle` per un turno interrotto e `error` per qualsiasi altra cosa.

Il turno di un subagente finisce dentro quello della sessione, quindi `turn.complete` per lui ritorna subito e non cambia niente. Il test "a subagent's turn does not change the session's status" (il turno di un subagente non cambia lo stato della sessione) lo fissa.

### Il battito

`BEAT_MS` vale 5000. `$.clock.every(BEAT_MS, ...)` parte a `session.start` e, ogni volta, la mod:

1. rilegge la cartella della sessione e il modello e lo sforzo scelti nella finestra;
2. riferisce;
3. invia i prompt dettati che aspettano nell'hub (la [guida della chat](/it/mods/mastermind/chat-and-prompts/) li tratta);
4. applica le tue approvazioni delle idee, quando ce ne sono;
5. legge il repository (pull request, branch) in background, al massimo ogni due minuti (`REPO_EVERY_MS`), perché `gh` e `git ls-remote` interrogano GitHub.

Tra un battito e l'altro, un resoconto parte anche subito quando qualcosa cambia: un turno inizia o finisce, l'umore di Narsil cambia, o Claude chiama `set_warnings`. Il commento su `setMood` dice "the same one again sends nothing, so streaming text reports once" (lo stesso di nuovo non invia niente, quindi il testo in streaming riferisce una volta sola).

### Quando l'hub non ti conosce

Se l'invio fallisce, la mod chiama `ensureHub` e invia di nuovo. L'hub risponde `201` la prima volta che sente parlare di una sessione e `204` dopo. Un `201` dopo che la sessione era già nota significa che l'hub si è riavviato, o che la finestra ha rimosso la sessione. In entrambi i casi la mod ricostruisce la chat dai messaggi della conversazione stessa (`$.session.messages`), i 200 più recenti, così la chat sopravvive a un riavvio dell'hub.

Una sessione silenziosa da un'ora viene eliminata dall'hub, e anche la finestra può rimuoverne una da sé. Una sessione rimossa ricompare al suo resoconto successivo.

### La riga STATUS

L'accordo di lavoro e il formato dei resoconti che la mod mette nel prompt di sistema di una sessione (ogni conversazione li riceve; l'orchestratore riceve le proprie regole) chiedono a Claude di iniziare un resoconto con una riga `STATUS:`. La mod la legge dalla risposta con una sola espressione regolare, in `hooks/boss/register.ts`:

```ts
const REPORT_STATUS = /^\s*STATUS:\s*(plan|working|needs-decision|blocked|done)\b/m
```

Guarda solo i primi 400 caratteri della risposta (`reportStatus` li ritaglia). Il valore va con il resoconto successivo come `report`, fino al tuo messaggio seguente. È così che il pannello Avvisi può mostrare "una sessione in attesa di una decisione, o bloccata". L'hub accetta solo quelle cinque parole.

### Cosa esce dalla sessione, e cosa no

Questa è la regola sulla privacy, e il README la enuncia chiaramente per la mappa mentale: "the hub gets a station and a short label (a file's name, the description Claude gave a command or an agent, a web address's host), never a command, a file's contents, a search pattern or a query; an MCP tool shows its name only" (l'hub riceve una stazione e un'etichetta breve — il nome di un file, la descrizione che Claude ha dato a un comando o a un agente, l'host di un indirizzo web —, mai un comando, il contenuto di un file, un modello di ricerca o una query; uno strumento MCP mostra solo il suo nome).

La stessa cura vale per il piano: "Only the steps' own short texts leave the session, never a subagent's or a session's brief" (escono dalla sessione solo i testi brevi dei passi, mai il brief di un subagente o di una sessione). Le letture del repository sono `gh pr view`, `gh pr list` e `git ls-remote`, "only read: nothing is fetched or changed" (solo lettura: non si scarica né si cambia niente).

Una cosa esce per intero: ciò che un permesso ti chiede di approvare, perché un sì approva tutto. `permissionSummary` in `hooks/label.ts` tiene fino a 2.000 caratteri, e quando il testo non ci sta, non restituisce niente e "the native prompt then decides, never a voice that heard part of it" (decide allora il prompt nativo, mai una voce che ne ha sentito solo una parte). La [guida sui permessi](/it/mods/mastermind/permissions-and-questions/) ne parla.

## Costruiscila con Claude

L'esercizio: una sessione che riferisce di sé a un server locale, con uno stato calcolato dai suoi stessi turni.

### Un prompt che puoi usare

Il prompt seguente è stato scritto per questa guida come suggerimento. Non è il prompt dell'autore.

> Nella mia mod di Claude Code, aggiungi `hooks/report.ts` che riferisce la sessione a un server locale su `http://127.0.0.1:47291/sessions` con `$.http.fetch`. Tieni quattro variabili di modulo: `isTurnRunning`, `openAsks`, `outcome` (`'done' | 'error' | 'idle'`, che parte da `'idle'`) e l'id di sessione letto da `$.env.get('CLAUDE_CODE_HOST_SESSION_ID')`. Scrivi `status()`: `waiting` se `openAsks > 0`, `working` se un turno è in corso, altrimenti `outcome`. Aggiornale in `turn.start` e `turn.complete`, ignorando i turni in cui `e.agentId` è impostato (subagenti). Riferisci a `session.start`, a ogni inizio e fine di turno, e ogni 5 secondi con `$.clock.every`. Non lasciare mai che una fetch fallita lanci un errore nella sessione. Controlla `plugin-authoring` per i nomi degli hook e la forma degli eventi; non inventarli. Scrivi test con `claude plugin test .` per: lo stato segue i turni, il turno di un subagente non cambia niente, e un hub spento non rompe mai il turno.

### Cosa controllare nella risposta di Claude

1. `status()` è una funzione pura di tre variabili, con l'ordine waiting, working, outcome.
2. I turni dei subagenti vengono ignorati in entrambi gli hook, controllando `e.agentId`.
3. Ogni chiamata al server è avvolta in modo che un server spento si risolva in "non ok", mai in un rifiuto.
4. Il corpo del resoconto porta un nome di cartella e uno stato, non testo di comandi né contenuto di file.
5. L'id di sessione viene validato prima di essere usato: un modello come `^local_[A-Za-z0-9-]{1,64}$`.

Se un controllo fallisce, di' a Claude ciò che vedi: "la sessione resta `working` dopo che un subagente finisce".

### Come l'ha chiesta l'autore

Questa è registrata. Il passo 3 del piano in `docs/project/PROJECT.md`, quello che questa guida tratta, dice:

> "Mod en cada sesión: reporta al hub el estado, las llamadas a herramientas para el mapa, los permisos y las preguntas; recibe del hub las decisiones de tool.check, las respuestas a AskUserQuestion y los prompts dictados."

In italiano: una mod in ogni sessione: riferisce all'hub lo stato, le chiamate agli strumenti per la mappa, i permessi e le domande; riceve dall'hub le decisioni per `tool.check`, le risposte a `AskUserQuestion` e i prompt dettati.

Il log dei task `odd/tasks/mod-bridge.md` la cita come sua specifica S1 e registra l'inizio della sessione come L1: "Vamos con el paso 3" ("Andiamo con il passo 3"). La sua specifica S3 fissa la regola che questa guida spiega: "The mod reports its session (`POST /sessions`) with status `working`, `waiting`, `done`, `error` or `idle`, from `turn.start`, `turn.complete` (subagents' ignored) and its own open asks, plus a heartbeat." (La mod riferisce la sua sessione con stato `working`, `waiting`, `done`, `error` o `idle`, da `turn.start`, `turn.complete` — ignorati quelli dei subagenti — e dalle sue richieste aperte, più un battito.) Quella frase è la lettura che l'agente fa del passo; le parole registrate dell'autore sono il passo stesso.

#### Ricostruzione dalla cronologia dei commit

Da `git log -- hooks/register.tsx` in narsil-mastermind:

- `63ce87c` (2026-12-03) "feat(mod): start the hub and report the session's status".
- `e8dc4ac` (2026-12-03) "feat(mod): report every tool call to the work map".
- `0c6df2e` (2026-12-04) "feat(hub): report what Warnings reads from every session".
- `c35ec8e` (2026-12-07) "feat: report each session's context fill and prompt cache to the hub".
- `d5e92cf` (2026-12-09) "feat: rebuild a conversation's chat from its own messages when the hub has none".

## Codice di riferimento

Citato così com'è da [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Da `hooks/register.tsx`, il ritmo e lo stato:

```ts
const BEAT_MS = 5000
...
function status(): Status {
  if (openAsks > 0) return 'waiting'
  if (isTurnRunning || (outcome === 'done' && background > 0)) return 'working'
  return outcome
}
```

Da `turn.complete` nello stesso file, come un turno finito imposta l'esito e raccoglie la riga STATUS:

```ts
    outcome = e.reason === 'answer' ? 'done' : e.reason === 'aborted' ? 'idle' : 'error'
    ...
    lastReport = e.isAborted ? undefined : reportStatus(e.answer)
```

Da `hub/registry.mjs`, alcuni dei campi che l'hub accetta e come li limita:

```js
const STATUSES = new Set(['error', 'waiting', 'working', 'done', 'idle'])
// What comes first in the list: an error, then what needs you, then what works.
const PRIORITY = { error: 0, waiting: 1, working: 2, done: 3, idle: 4 }
// A session silent this long is dropped: long enough for one the app put to sleep.
const SESSION_FORGET_MS = 60 * 60_000
```

## Errori comuni e come testarlo

- **Ricavare lo stato da una sola fonte.** Waiting dipende dalle richieste, working dai turni e dal lavoro in background, e done o error dall'ultimo turno. Combinali in una sola funzione.
- **Lasciare che il turno di un subagente chiuda il turno della sessione.** Entrambi gli hook devono guardare `agentId`.
- **Riferire solo al battito.** Un turno che inizia e finisce tra due battiti non comparirebbe mai. Riferisci anche ai bordi del turno.
- **Lasciare che un resoconto fallito rompa il turno.** Ogni resoconto è `.catch(() => undefined)`.
- **Inviare tutto.** Un resoconto che portasse comandi o contenuto di file li metterebbe in un server che altri programmi locali possono provare a raggiungere. Invia una stazione e un'etichetta breve.

Per testare, i test della mod coprono ogni regola con il kit di test: "a new session reports itself to the hub as idle, with the stored token", "the status follows the turns: working, then done, error or idle", "a subagent's turn does not change the session's status", "an answer that leaves background work running keeps the session working until a turn ends without any" e "the session beats every 5 seconds". Dal lato dell'hub, "a session reports itself and the list puts what needs you first" e "a malformed Warnings field is dropped and the session kept". Eseguili con `claude plugin test .` e `node --test --test-timeout=8000 hub/server.test.mjs`.

## Per andare oltre

- Confronta l'oggetto `report` con `SESSION_FIELDS` in `hub/registry.mjs` campo per campo. I limiti dell'hub (fino a 12 passi, fino a 10 note, fino a 5 limiti di utilizzo) fanno parte del contratto.
- La [finestra](/it/mods/mastermind/the-window/) è l'altra estremità di questi resoconti: legge l'elenco una volta al secondo (`POLL_MS` in `app/renderer/app.js`) e disegna una riga per ciascuno.
- Per vedere cosa la mod classifica da una chiamata a uno strumento senza inviarlo, leggi `hooks/map/classify.ts`; la [guida della mappa mentale](/it/mods/mastermind/mind-map/) lo usa.
