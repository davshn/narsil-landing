---
title: Vulnerabilità con OSV.dev
description: 'Come la finestra controlla la cartella che stai guardando su OSV.dev, elenca le vulnerabilità note in Avvisi, e quali dati dei pacchetti lasciano il tuo computer.'
route: mastermind
order: 15
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: app/vulns/osv.cjs
  - repo: mastermind
    path: app/vulns/audit.cjs
  - repo: mastermind
    path: app/vulns/watch.cjs
  - repo: mastermind
    path: app/vulns/adapter.cjs
  - repo: mastermind
    path: app/vulns/ecosystems/index.cjs
  - repo: mastermind
    path: app/renderer/panels.js
  - repo: mastermind
    path: app/bridge.cjs
  - repo: mastermind
    path: app/main.cjs
  - repo: mastermind
    path: app/test/vulns-osv.test.mjs
  - repo: mastermind
    path: app/test/vulns-audit.test.mjs
  - repo: mastermind
    path: app/test/vulns-watch.test.mjs
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: odd/tasks/window-panels.md
---

## Cosa fa

Ogni ecosistema ha il suo strumento di audit: `npm audit`, `pip-audit`, `cargo-audit`, `govulncheck`. Narsil Mastermind chiede a un posto solo. La finestra legge i pacchetti installati nella cartella della conversazione che stai guardando e interroga [OSV.dev](https://osv.dev), il database aperto che raccoglie gli avvisi di GitHub, PyPI, Go, crates.io, RubyGems e altri. Non servono chiavi né account.

Il risultato è un elenco in fondo al pannello **Avvisi**, dopo gli allarmi e dopo `Para revisar` ("Da rivedere"), che contiene gli avvisi che Claude stesso tiene:

```text
Vulnerabilidades · 2
left-pad-ish 1.0.2 (indirecta) · GHSA-xxxx-xxxx-xxxx · alta: Prototype pollution in parse(). Se corrige en 1.0.3.
yaml-example 6.0.1 · PYSEC-0000-00 · moderada: Unsafe load. Sin versión que la corrija.
```

I nomi dei pacchetti e gli identificatori qui sopra sono inventati. `Vulnerabilidades · 2` ("Vulnerabilità") conta gli avvisi, non i pacchetti. Ogni riga dice: il pacchetto e la versione, `(indirecta)` ("indiretta") quando lo installa solo una dipendenza, l'id dell'avviso, la sua gravità (`crítica`, `alta`, `moderada`, `baja`, oppure `sin severidad` quando non ce n'è), un riassunto di una riga, e `Se corrige en <version>.` ("Corretta nella versione") oppure `Sin versión que la corrija.` ("Nessuna versione la corregge."). Prima le peggiori.

Quando OSV non è raggiungibile, la sezione lo dice: `No se pudieron revisar: OSV responded <status>` ("Non si sono potuti controllare").

L'audit gira nel processo principale della finestra e mostra un solo elenco. Il resto della finestra è in [la finestra](/it/mods/mastermind/the-window/), e il pannello in cui vive è in [piano e avvisi](/it/mods/mastermind/plan-and-warnings/).

## Come funziona dentro

L'audit gira nel **processo principale della finestra**, non nella mod. Usa il `fetch` di Node, legge i file della cartella dal disco e li elenca con `git`. La pagina non raggiunge mai OSV: chiede il risultato con una sola chiamata del preload (`audit`), che prende solo un id di sessione e dà la cartella che l'hub ha riferito per quella sessione.

### Quale cartella, e quando

`app/vulns/watch.cjs` risponde alla pagina, che chiede ogni secondo:

- La prima volta che si mostra una cartella, parte un audit, e la pagina vede `scanning`.
- L'ultimo risultato viene dato subito. Un nuovo audit parte solo quando l'ultimo ha più di **15 minuti**, e mai due alla volta per una cartella.
- Una cartella viene usata solo se è su questa macchina, con un'unità: mai una condivisione di rete, al cui server Windows invierebbe le tue credenziali.

### Su quali pacchetti si chiede

`app/vulns/audit.cjs` trova gli ecosistemi che una cartella usa ed elenca i pacchetti. Gli adattatori, in ordine, sono npm, PyPI, Go, Cargo, Pub, Maven (e Gradle), NuGet, RubyGems, SwiftPM e GitHub Actions. Dove un adattatore legge un lockfile, elenca **ogni pacchetto installato**, tuo e delle tue dipendenze. Il README nomina `package-lock.json` per npm, e `uv.lock` e `poetry.lock` per PyPI. Dove non c'è un lockfile, come in Maven e NuGet, si usano le versioni dichiarate.

Due scelte, entrambe registrate in `odd/tasks/window-panels.md`:

- L'audit non si ferma alla radice. Questo repository tiene il suo `package.json` in `app/`, quindi la finestra legge anche **ogni cartella sotto la radice** che git elenca con un manifesto proprio, come un workspace. Lascia fuori `node_modules`, `vendor` e le fixture dei test. Un pacchetto installato in due cartelle viene interrogato una volta, ed è diretto se è diretto in una delle due.
- Il wrapper di Gradle è lasciato fuori: OSV non ha un ecosistema per esso, e il commento nel codice dice "one unknown name fails the whole batch" (un nome sconosciuto fa fallire l'intero batch).

I file sono elencati con `git ls-files`, eseguito con `core.fsmonitor=false`. La configurazione di un repository può nominare un programma come suo monitor dei file, e l'audit non deve eseguirlo. Non si scrive niente nel repository.

### Una sola interrogazione a batch

L'endpoint batch di OSV prende molte domande in un solo POST. `batchBody` lo costruisce, una interrogazione per pacchetto con il suo nome, il suo ecosistema come lo scrive OSV (`npm`, `PyPI`, `Go`, `crates.io`, `Pub`, `Maven`, `NuGet`, `RubyGems`, `SwiftURL`, `GitHub Actions`) e la sua versione. Un pacchetto Swift è nominato con il suo URL senza schema.

Il batch va a blocchi da 500, e ogni richiesta ha 30 secondi per rispondere. Il batch restituisce solo id e le loro date `modified`, quindi per ogni pacchetto con riscontri l'audit scarica `https://api.osv.dev/v1/vulns/<id>`, otto alla volta.

### La cache degli avvisi

Gli avvisi sono conservati finché OSV dice che non sono cambiati: l'audit ne scarica uno di nuovo solo se la sua data `modified` è diversa. La cache è una **`Map` in memoria** del processo della finestra. Vive finché la finestra è aperta.

### Gravità, correzione e gemelli

Queste parti sono funzioni pure in `app/vulns/osv.cjs`:

- **Gravità.** `severityOf` legge per prima la parola dell'avviso stesso (`CRITICAL`, `HIGH`, `MODERATE`, `LOW`, dove `medium` si legge come moderata). Solo senza di essa calcola un punteggio base CVSS v3.0 o v3.1 dal vettore con le formule di FIRST, e lo mappa sulle fasce 9, 7 e 4. Un vettore CVSS 4.0 viene saltato, e un avviso che ha solo quello è `sin severidad`.
- **La correzione.** `fixedFor` raccoglie le versioni `fixed` dell'avviso per questo pacchetto, tiene quelle sopra la versione installata, e prende la più bassa.
- **I gemelli.** Lo stesso problema Python esiste spesso come avviso GitHub (`GHSA-…`) e come avviso PyPA (`PYSEC-…`) che si fanno alias a vicenda. `mergeVulns` li conta una volta, tiene quello GHSA per la sua valutazione, e riempie ciò che manca a quello tenuto.

### Cosa viene inviato a OSV.dev, a parole semplici

Due tipi di richiesta lasciano il tuo computer:

- **Il batch**: un POST a `api.osv.dev/v1/querybatch` con nome, ecosistema e versione di ogni pacchetto. Quello è l'intero corpo.
- **I dettagli**: un GET a `api.osv.dev/v1/vulns/<id>` per ogni avviso che il batch ha nominato e che la cache non ha.

Non si invia nessun contenuto di file, nessun percorso, nessun nome di repository e nessun codice. Il README lo dice in una riga: "no key, but the package names and versions do leave the PC" (nessuna chiave, ma i nomi e le versioni dei pacchetti lasciano il PC). Un elenco di nomi e versioni non è niente:

- Descrive il tuo stack, fino ai pacchetti transitivi e alle loro versioni esatte.
- I nomi possono essere privati. Un pacchetto interno come `@acme/billing-core` ha lasciato la macchina, anche se OSV non lo conosce.
- Come ogni richiesta web, OSV vede l'indirizzo da cui arriva.

Niente richiede una chiave, quindi qui non c'è niente da conservare né da revocare. L'audit gira per la cartella mostrata, quindi se i nomi dei pacchetti sono riservati in un progetto, non mostrare nella finestra la conversazione di quella cartella. Il README non descrive un interruttore per spegnere l'audit.

## Costruiscila con Claude

Chiedi a Claude l'audit come un nucleo puro e un guscio sottile. Il guscio legge i file e scarica. Il nucleo costruisce il corpo e legge le risposte, così i test non hanno bisogno della rete.

### Un prompt che puoi usare

Il prompt seguente è stato scritto per questa guida come suggerimento. Non è il prompt dell'autore.

> Nella mia app Electron `my-window`, aggiungi un audit delle vulnerabilità nel processo principale, in `vulns/`. Un modulo puro costruisce il corpo del batch di OSV da un elenco di `{ name, version, ecosystem }` per npm e PyPI e legge la risposta, e scarica `https://api.osv.dev/v1/vulns/<id>` per ogni id. Leggi i pacchetti da `package-lock.json` (ogni voce sotto `packages`, segnando come indiretti quelli che non sono in `package.json`). Invia il batch a `https://api.osv.dev/v1/querybatch` a blocchi da 500. Valuta ogni avviso prima da `database_specific.severity`; se manca, calcola il punteggio base CVSS v3.1 dal suo vettore e usa le fasce 9, 7, 4. Unisci gli avvisi che si fanno alias a vicenda, tenendo quello GHSA, e mostra la versione `fixed` più bassa sopra quella installata. Tieni gli avvisi in una `Map` e scarica di nuovo un avviso solo quando il suo `modified` cambia. Controlla una cartella quando viene mostrata la prima volta e di nuovo dopo 15 minuti, mai due alla volta. La pagina non deve chiamare OSV: esponi solo una chiamata `audit(sessionId)`. Usa solo pacchetti inventati nei test. Testa la funzione CVSS con punteggi pubblicati, e il batch con un `fetch` simulato.

### Cosa controllare nella risposta di Claude

1. L'audit gira nel processo principale. La pagina non ha nessun percorso di rete verso OSV.
2. Si interroga ogni pacchetto installato, non solo quelli dichiarati, e quelli indiretti sono segnati.
3. Il batch va a `https://api.osv.dev/v1/querybatch` a blocchi da 500, mai una richiesta per pacchetto.
4. La gravità è prima la parola dell'avviso stesso, e solo dopo il punteggio CVSS.
5. Gli avvisi gemelli contano una volta, e la correzione è la versione `fixed` più bassa sopra quella installata.
6. Si controlla che la cartella sia locale, e git gira senza il monitor dei file del repository.
7. Puoi dire esattamente cosa lascia la macchina: nomi, ecosistemi e versioni.

Se un controllo fallisce, di' a Claude ciò che vedi: "lo stesso problema Python compare due volte, una come GHSA e una come PYSEC".

### Come l'ha chiesta l'autore

Questa è registrata. `odd/tasks/window-panels.md` in narsil-mastermind conserva il messaggio dell'autore del 2026-12-05 come voce di log L1. La parte su questa funzione dice:

> "en la seccion de warnings me vas a poner todas las vulnerabilidades del repositorio como las busca narsil-check"

In italiano: nella sezione degli avvisi mi metterai tutte le vulnerabilità del repository, come le cerca narsil-check.

La voce di log L2 registra la risposta quando è stato mostrato il piano, che stabilisce quanto portare:

> "si adelante pero importa todo el modulo de vulnerabilidades de una vez"

In italiano: sì, vai avanti, ma importa tutto il modulo delle vulnerabilità in una volta. (Il resto di quel messaggio riguarda cosa fare quando il lavoro finisce e non appartiene a questa funzione.) La specifica S5 dello stesso file cita entrambe e dichiara cosa significano: "port narsil-check's OSV.dev audit with every ecosystem it reads, into the window's main process, for the shown session's folder." (porta l'audit OSV.dev di narsil-check con ogni ecosistema che legge, nel processo principale della finestra, per la cartella della sessione mostrata.) S5 è la formulazione dell'agente, non dell'autore.

La voce di log L3 (una nota dell'agente) registra due risultati del porting: dieci ecosistemi con 41 test, e la scelta di leggere anche le cartelle sotto la radice, dato che questo repository tiene il suo `package.json` in `app/`.

#### Ricostruzione dalla cronologia dei commit

- `1f897b8` (2026-12-05) "feat(vulns): port narsil-check's OSV.dev vulnerability audit, every ecosystem". Controlla anche le cartelle sotto la radice che git elenca con un manifesto (`app/package.json`), saltando `node_modules`, `vendor` e le fixture.
- `4db2530` (2026-12-05) "feat(app): Ideas and Brief left, live Plan and Warnings right, vulnerabilities in Warnings". Ha messo l'elenco nel pannello.
- `1f72a95` (2026-12-13) "fix(app): list a session's files with git without the repository's file monitor". La regola `core.fsmonitor=false`.
- `4ff3052` (2026-12-13) "fix(app): use a session's folder only when it is on this machine". La regola della cartella locale.

## Codice di riferimento

Questi estratti sono citati così come sono da [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). La tua versione può essere diversa e comunque giusta.

Da `app/vulns/osv.cjs`, la dimensione del batch e l'unico ecosistema che OSV non conosce:

```js
const OSV_BATCH = 'https://api.osv.dev/v1/querybatch'
const OSV_VULN = 'https://api.osv.dev/v1/vulns/'
// OSV takes at most 1000 queries per batch.
const BATCH_SIZE = 500
```

```js
  // OSV has no such ecosystem, and one unknown name fails the whole batch.
  'gradle-wrapper': '',
```

Dallo stesso file, come si uniscono i gemelli:

```js
const names = new Set([v.id, ...v.aliases])
const twin = out.find((o) => names.has(o.id) || o.aliases.some((a) => names.has(a)))
```

Da `app/vulns/audit.cjs`, la cache che salta un avviso invariato:

```js
const key = `osv:${id}`
const cached = await cache.get(key)
if (cached && cached.modified === modified) return cached.advisory
```

E da `app/vulns/watch.cjs`, l'intervallo:

```js
const EVERY_MS = 15 * 60 * 1000
```

## Errori comuni e come testarlo

Vengono dal codice e dai suoi test:

- **Una richiesta per pacchetto.** Un lockfile ha centinaia di pacchetti. Falli in batch.
- **Un nome di ecosistema sconosciuto nel batch.** Fa fallire l'intero batch. Lascia fuori ciò che OSV non conosce.
- **Solo i pacchetti dichiarati.** La maggior parte degli avvisi riguarda quelli transitivi. Leggi il lockfile dove c'è.
- **Fidarsi di un punteggio salvato.** Gli avvisi spesso portano solo un vettore. Calcola il punteggio e testalo con punteggi pubblicati.
- **Contare due volte i gemelli.** GHSA e PYSEC si fanno alias a vicenda. Unisci per alias.
- **"Corretta in" come primo evento `fixed`.** Un avviso può avere più intervalli. Prendi il più basso sopra ciò che è installato.
- **Eseguire il monitor dei file di un repository.** Elencare i file con `git` semplice può eseguire un programma che il repository nomina. Spegni `core.fsmonitor`.
- **Controllare un percorso di rete.** Windows invierebbe le tue credenziali al suo server. Controlla che la cartella sia locale.
- **Dimenticare cosa rivela la richiesta.** I nomi dei pacchetti possono essere privati. Di' cosa viene inviato.

Per testare, `node --test --test-timeout=8000 app/test/*.test.mjs` esegue i test dell'audit. In `vulns-osv.test.mjs`, "severityOf prefers the advisory own rating, in GitHub words or in the affected entries", "the severity bands are 9 critical, 7 high, 4 moderate, above 0 low" e "mergeVulns counts one issue under two ids once, keeps the GHSA, fills what it lacks and sorts worst first". In `vulns-audit.test.mjs`, "more than 500 packages go in chunks of 500, each answer matched to its own package", "a second audit reuses the cached advisories while OSV says they have not changed, and fetches the one that did", "a failed batch is an error with the reason, whether OSV answers badly or the request fails" e "listing a repository's files runs no program its own configuration names as a file monitor". In `vulns-watch.test.mjs`, "a result older than the interval is shown while a new audit runs, and replaced when it ends".

## Per andare oltre

- Valuta anche i vettori `CVSS:4.0/`. La sua formula è diversa e più lunga, e un test con punteggi pubblicati è essenziale.
- Lascia che la persona escluda dal batch gli scope privati, o spenga l'audit per una cartella. Il README non descrive nessuna delle due.
- Tieni la cache degli avvisi su disco, così un riavvio della finestra non li scarica tutti di nuovo.
- Il pannello che mostra l'elenco, e gli avvisi di Claude stesso sopra di esso: [piano e avvisi](/it/mods/mastermind/plan-and-warnings/).
- Le altre cose che lasciano il tuo computer, e quale chiave serve a ciascuna: [chiavi e privacy](/it/mods/mastermind/keys-and-privacy/).
