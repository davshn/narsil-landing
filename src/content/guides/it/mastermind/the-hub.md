---
title: L'hub
description: "Come funziona l'hub: un server locale su 127.0.0.1 a cui ogni sessione riferisce e da cui la finestra legge, con un token, richieste firmate e un timeout per inattività."
route: mastermind
order: 2
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hub/server.mjs
  - repo: mastermind
    path: hub/registry.mjs
  - repo: mastermind
    path: hooks/hub.ts
  - repo: mastermind
    path: hub/server.test.mjs
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: odd/tasks/mod-bridge.md
---

## Cosa fa

Claude Code esegue ogni conversazione per conto suo. Una conversazione non può vederne un'altra, e una finestra non può entrare dentro una conversazione. Mastermind ha bisogno di entrambe le cose: una finestra che mostri ogni conversazione, e conversazioni che aspettino ciò che decidi in quella finestra. L'hub è il punto d'incontro.

È un piccolo server Node, `hub/server.mjs`, che ascolta su `127.0.0.1` e da nessun'altra parte. Il README dice cosa conserva: "sessions, work-map events, and permissions and questions waiting for a reply" (sessioni, eventi della mappa del lavoro e permessi e domande in attesa di risposta). In concreto:

- le sessioni, ciascuna come la mod l'ha riferita per ultima;
- gli eventi della mappa mentale di ogni sessione (gli ultimi 2.000);
- una chat di fino a 200 voci per sessione;
- i prompt che hai dettato, in coda finché la mod della sessione li prende;
- le richieste (asks), cioè i permessi e le domande che aspettano la tua risposta.

C'è esattamente un hub per computer. Quando la porta è occupata, un secondo hub "exits quietly" (esce in silenzio). Quando nessuno gli parla per un po', si chiude da solo. Non lo avvii né lo fermi mai: lo fa la mod.

Puoi vederlo al lavoro con un solo comando. Scrivi `/mastermind` in una sessione. Risponde "the hub is up at 127.0.0.1:47290" (l'hub è attivo su 127.0.0.1:47290) oppure dice che è spento e ripartirà al battito successivo.

## Come funziona dentro

### Chi lo avvia

L'hub non ha un installer né un servizio. Lo avvia la prima sessione che ne ha bisogno. `ensureHub` in `hooks/hub.ts` controlla `/health`; se l'hub non è attivo e il sistema è Windows, esegue un comando PowerShell che trova `node` e chiama `Start-Process -WindowStyle Hidden`. Il commento sopra `startHub` ne dà il motivo: "a child of `$.process.spawn` dies with the mod" (un figlio di `$.process.spawn` muore con la mod), e l'hub deve sopravvivere alla sessione che lo ha avviato.

Poi interroga `/health` ogni 250 ms per al massimo 5 secondi. Una sessione che non lo raggiunge rinuncia fino al suo battito successivo di 5 secondi, quindi un hub lento ad avviarsi non trattiene mai una sessione.

### La porta e il token

`MASTERMIND_PORT` vale di default `47290`, e `0` ne prende una libera. L'hub stampa `listening <port>` quando è attivo. Il token viene da `MASTERMIND_TOKEN`, impostato da chi lo avvia. Senza token l'hub "answers only /health" (risponde solo a `/health`): il README ne spiega il motivo, "an open hub would let any local program approve a permission" (un hub aperto lascerebbe che qualsiasi programma locale approvi un permesso).

Il token si crea una volta sola. `hubToken` in `hooks/hub.ts` lo tiene nello store della mod, e la prima sessione lo reclama con `ifVersion: 0`, così due sessioni che partono insieme finiscono con lo stesso token, non uno ciascuna.

Appena l'hub ascolta, scrive `hub.json` (`{ port, token, pid }`) così la finestra lo può trovare. Il file va prima su un nome temporaneo e poi viene rinominato, così un lettore non vede mai mezzo file. Vive in `%LOCALAPPDATA%\narsil-mastermind` a meno che `MASTERMIND_STATE_DIR` dica altro, e l'hub lo rimuove all'uscita solo finché il `pid` al suo interno è il proprio. Il ragionamento del README: la cartella è dell'utente, quindi solo lui, e ciò che gira come lui, può leggere il token.

### Perché la mod non invia mai il token

Il solo token sarebbe un rischio. Se l'hub non è in esecuzione, qualsiasi programma locale può prendere la porta 47290 e aspettare che una sessione gli invii il token. Perciò la mod firma:

1. Crea un nuovo nonce di 32 cifre esadecimali per ogni richiesta.
2. Invia `x-mastermind-nonce` e `x-mastermind-sign`, l'HMAC-SHA256 di `request`, il nonce, il metodo, il percorso e il corpo, sotto il token.
3. La risposta dell'hub porta `x-mastermind-proof`, l'HMAC di `response`, il nonce, lo stato e il corpo.
4. La mod accetta la risposta solo quando la prova corrisponde.

Una risposta senza la prova conta come "un hub spento". L'effetto, con le parole del README, è che "a program that holds the hub's port learns no token and cannot answer for the hub" (un programma che tiene la porta dell'hub non impara nessun token e non può rispondere al posto dell'hub), così permessi e domande ripiegano sul prompt abituale invece di essere approvati da un impostore. La finestra è l'unico client che invia ancora il token, alla porta che legge da `hub.json`.

### La chiave propria della finestra

Un token non basta per rispondere a un permesso. `hub.json` è leggibile da una sessione, quindi l'hub chiede un secondo segreto per tutto ciò che può fare solo la finestra: `POST /window`, `/archives`, `/asks/<id>/reply`, e `/prompts`, `/decisions`, `/stop` e `/choice` di una sessione richiedono un'intestazione `x-mastermind-window` con una chiave che la finestra ha registrato tramite `POST /window/key`. Senza di essa rispondono `403`. L'hub conserva solo l'hash della chiave e la dimentica quando si chiude.

Il README è franco sul limite: questo "raises the cost of an attack rather than closing it" (alza il costo di un attacco invece di chiuderlo), dato che un programma che gira come te può ancora decifrare la chiave o registrarne una per primo.

### Piccole regole di protezione

Il server è breve, quindi le regole si leggono facilmente nel codice e nei test:

- Si risponde solo alle richieste indirizzate a `127.0.0.1:<port>` o `localhost:<port>`. Qualsiasi altra riceve `403`. È la difesa contro il DNS rebinding, in cui un sito web punta il proprio nome a 127.0.0.1.
- Un corpo oltre 1 MB viene rifiutato con `413`, inviato dopo che l'hub legge e scarta il resto. Un client che invia più di 8 MB oltre il limite, o per più di 5 secondi, viene tagliato fuori.
- Tutto tranne `/health` richiede il token o una firma. `/health` stesso dice solo che questo è l'hub, un hash della sua cartella e un hash del suo codice, mai un percorso.
- I conteggi hanno un tetto: 50 prompt in coda per sessione, 20 richieste in sospeso per sessione, 10 domande da 10 opzioni ciascuna in una sola richiesta.
- Una sessione silenziosa da un'ora viene eliminata (`SESSION_FORGET_MS`), "long enough for one the app put to sleep" (abbastanza a lungo per una che l'app ha messo a dormire).

### Riavviare quando cambia il codice

Un hub lasciato in esecuzione conserva il suo vecchio codice dopo che aggiorni il plugin. Una volta al minuto ogni sessione confronta l'hash che dà `/health` con un hash di `hub/server.mjs` e `hub/registry.mjs` della cartella del proprio plugin. Se differiscono, e l'hub appartiene a quella stessa cartella, gli viene detto di chiudersi con `POST /quit`, ma solo quando non c'è nessuna richiesta in sospeso, così un permesso che ti aspetta non si perde mai. Il battito successivo avvia il nuovo codice. Un hub di un'altra cartella, come un worktree provato con `--plugin-dir`, viene lasciato stare, così due cartelle non si danno mai il turno.

### L'elenco delle sessioni

L'elenco che restituisce `GET /sessions` mette per prime le sessioni che hanno bisogno di te. Nel codice, `PRIORITY` ordina `error`, poi `waiting`, poi `working`, poi `done`, poi `idle`, e dentro un livello viene prima la più recente. La finestra si apre sulla prima. Ogni resoconto di sessione sostituisce il precedente; la [guida successiva](/it/mods/mastermind/session-reports/) dice cosa contiene.

### Gli endpoint, raggruppati

Il README ha la tabella completa. Per scopo:

| Scopo                 | Richieste                                                                      |
| --------------------- | ------------------------------------------------------------------------------ |
| Attività              | `GET /health`, `POST /quit`                                                    |
| Sessioni              | `POST /sessions`, `GET /sessions`, `DELETE /sessions/<id>`                     |
| Mappa                 | `POST /sessions/<id>/events`, `GET /events?since=<seq>`                        |
| Chat                  | `POST` e `GET /sessions/<id>/chat`, `/chat/spoken`, `/chat/seed`, `/live`      |
| Prompt                | `POST`, `GET`, `DELETE` sotto `/sessions/<id>/prompts`, e `/queue`             |
| Richieste (asks)      | `POST /asks`, `GET /asks`, `GET /asks/<id>?wait=<ms>`, `POST /asks/<id>/reply` |
| Finestra              | `POST /window/key`, `POST /window`, `GET /window`                              |
| Scelte della finestra | `/decisions`, `/stop`, `/choice`, `/archives`                                  |
| Comandi               | `POST` e `GET /sessions/<id>/commands`                                         |

`GET /asks/<id>?wait=<ms>` è quello che rende possibile l'attesa. La mod chiede e poi tiene la richiesta aperta finché la richiesta (ask) si risolve, per al massimo 30 secondi (`MAX_WAIT_MS`); la mod semplicemente richiede a turni quando aspetta più a lungo. È così che un permesso può aspettare senza limite di tempo finché la finestra è aperta.

## Costruiscila con Claude

Lo schema dell'hub merita di essere costruito per conto suo: un minuscolo server locale che rifiuta tutto ciò che non sa verificare. Chiedi a Claude una versione ridotta e giudicala da ciò che rifiuta.

### Un prompt che puoi usare

Il prompt seguente è stato scritto per questa guida come suggerimento. Non è il prompt dell'autore.

> Scrivi `hub/server.mjs`, un server Node senza dipendenze che ascolta solo su `127.0.0.1` (porta da `MY_PORT`, default 47291, `0` per una libera) e stampa `listening <port>`. Tiene le sessioni in memoria: `POST /sessions` prende `{ sessionId, status }` dove `sessionId` corrisponde a `^local_[A-Za-z0-9-]{1,64}$` e `status` è uno tra `error`, `waiting`, `working`, `done`, `idle`; `GET /sessions` le elenca con prima gli errori, poi waiting, working, done, idle. Regole: rispondi a `GET /health` senza token, rifiuta ogni altra richiesta senza un'intestazione `x-my-token` uguale a `MY_TOKEN` (confronta in tempo costante) e rifiutale tutte se non è impostato nessun token; rifiuta qualsiasi intestazione `Host` che non sia `127.0.0.1:<port>` o `localhost:<port>`; rifiuta corpi oltre 1 MB con 413; elimina una sessione silenziosa da un'ora; chiuditi dopo 60 secondi senza una richiesta autorizzata. Aggiungi test con `node --test` che avviano il server sulla porta 0 e verificano ogni regola.

### Cosa controllare nella risposta di Claude

1. Ascolta su `'127.0.0.1'`, non su tutte le interfacce, e l'intestazione `Host` viene controllata.
2. Solo `/health` risponde senza token, e un server avviato senza token rifiuta tutto il resto.
3. Il confronto del token non fa trapelare i tempi: `isSame` dell'autore usa `timingSafeEqual` dopo aver verificato che i due buffer abbiano la stessa lunghezza.
4. Il timer di inattività conta solo le richieste autorizzate, così un estraneo che bussa alla porta non può tenere in vita l'hub.
5. Un secondo server sulla stessa porta esce in silenzio invece di andare in crash con una traccia dello stack.

Se un controllo fallisce, chiedi prima il test: "aggiungi un test che invia `Host: evil.example` e si aspetta 403", poi correggi il codice.

### Come l'ha chiesta l'autore

Questa è registrata. L'idea del progetto in `docs/project/PROJECT.md` (id `sa8v2t`, segnata come fatta) dice:

> "Hub local: un solo proceso por PC (como el servidor de narsil-pet) al que cada conversación reporta por el mod; la ventana Electron lo lee."

In italiano: un hub locale, un solo processo per PC (come il server di narsil-pet) a cui ogni conversazione riferisce tramite la mod; la finestra Electron lo legge. E il passo 2 del piano:

> "Hub local: un proceso por PC en 127.0.0.1, siguiendo el patrón del servidor de narsil-pet; registro de sesiones, eventos, permisos pendientes y preguntas."

In italiano: un hub locale, un processo per PC su 127.0.0.1, seguendo lo schema del server di narsil-pet; un registro di sessioni, eventi, permessi in sospeso e domande.

Il log dei task `odd/tasks/mod-bridge.md` registra la decisione sull'avvio, nella sua voce di log L3 (una nota di un agente, non parole dell'autore): "`$.process.spawn` cannot detach, so the hub starts through PowerShell `Start-Process` from `$.process.run`" (`$.process.spawn` non può staccarsi, quindi l'hub parte tramite `Start-Process` di PowerShell da `$.process.run`).

#### Ricostruzione dalla cronologia dei commit

Il rafforzamento è venuto dopo, come pull request a sé. Da `git log -- hub/ hooks/hub.ts` in narsil-mastermind:

- `2c4e857` (2026-12-03) "feat(hub): track sessions, map events and pending asks": il primo hub.
- `4993317` (2026-12-03) "feat(hub): queue dictated prompts and track the window's beat".
- `f933412` (2026-12-09) "feat: restart the hub when its code on disk changes", poi `9e71bd6` "check the hub's code off the beat and restart it once per version".
- `21bb12d` (2026-12-13) "fix: sign the mod's requests so a program on the hub's port gets no token and approves nothing".
- `9520878` (2026-12-13) "fix(hub): name the hub's folder on /health by a hash, not by its path".
- `ee740b3` (2026-12-13) "fix(hub): read and drop an oversized body before answering 413, so the client gets it".

## Codice di riferimento

Questi estratti sono citati così come sono da [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Prima, il confronto del token e il controllo, da `hub/server.mjs`:

```js
// Compared in constant time, so the answer's timing does not give the secret away.
function isSame(sent, secret) {
  const a = Buffer.from(sent)
  const b = Buffer.from(secret)
  return a.length === b.length && timingSafeEqual(a, b)
}

function hasToken(req) {
  const sent = req.headers['x-mastermind-token']
  return token !== '' && typeof sent === 'string' && isSame(sent, token)
}
```

L'ordine dei controlli nel gestore delle richieste, anch'esso da `hub/server.mjs`:

```js
  if (req.headers.host !== `127.0.0.1:${port}` && req.headers.host !== `localhost:${port}`) return send(403, { error: 'forbidden' })
  ...
    nonce = await signedNonce(req)
    if (req.method === 'GET' && url.pathname === '/health') return send(200, { name: 'narsil-mastermind-hub', ok: true, ...CODE })
    if (nonce === undefined && !hasToken(req)) return send(403, { error: 'forbidden' })
    lastContact = Date.now()
```

Nota che `lastContact` si muove solo dopo che la richiesta è autorizzata, ed è la regola dell'inattività della lista di controllo qui sopra. E la richiesta firmata in `hooks/hub.ts`:

```ts
const headers: Record<string, string> = { 'x-mastermind-nonce': nonce, 'x-mastermind-sign': hmacSha256(token, `request\n${nonce}\n${method}\n${path}\n${body}`) }
...
if (proof !== hmacSha256(token, `response\n${nonce}\n${reply.status}\n${reply.text}`)) return { ok: false, status: 0, text: '' }
```

## Errori comuni e come testarlo

- **Ascoltare su `0.0.0.0` o solo su `localhost`.** Collega l'indirizzo esplicito `127.0.0.1`, e controlla anche l'intestazione `Host`.
- **Inviare il token a una porta che non hai verificato.** Firma invece, e accetta la risposta solo con la prova.
- **Contare le richieste non autorizzate come attività.** Una richiesta vagante terrebbe in vita l'hub per sempre. Il test "requests without the token do not keep the hub alive" (le richieste senza il token non tengono in vita l'hub) lo fissa.
- **Scrivere il file di stato sul posto.** Un lettore può vederne metà. Scrivi un file temporaneo e rinominalo.
- **Cancellare il file di stato di qualcun altro.** L'hub rimuove `hub.json` solo finché il `pid` al suo interno è il proprio.
- **Riavviare l'hub con una richiesta in sospeso.** Il permesso a cui stavi per rispondere andrebbe perso.

Per testare, l'hub ha una suite propria: `node --test --test-timeout=8000 hub/server.test.mjs`. Nomi di test che vale la pena leggere: "everything but /health needs the token", "a request under another host name is turned away", "a signed request needs no token, and its answer proves the hub knows the token", "a body over the size limit is refused and the hub stays up" e "a hub started without a token refuses every protected request". Per un controllo rapido a mano con un hub vero, esegui `/mastermind` e guarda la risposta.

## Per andare oltre

- Leggi `hub/registry.mjs`: è la parte senza nessuna rete, solo le regole su cosa può contenere un resoconto (`SESSION_FIELDS`), ed è per questo che un campo malformato viene scartato e la sessione tenuta.
- Pensa a cosa l'hub non conserva. Gli eventi e la risposta in diretta vivono solo in memoria, quindi un riavvio dell'hub svuota la mappa, e la mod ricostruisce la chat dai messaggi della conversazione stessa quando l'hub risponde a un resoconto con `201`.
- La [guida successiva](/it/mods/mastermind/session-reports/) segue l'altra estremità del filo: cosa dice una sessione all'hub, e con che frequenza.
