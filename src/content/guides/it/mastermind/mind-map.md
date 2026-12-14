---
title: La mappa mentale
description: "Come ogni sessione classifica le proprie chiamate agli strumenti in dieci stazioni e invia all'hub solo una stazione e un'etichetta breve, mai un comando o il contenuto di un file."
route: mastermind
order: 5
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/map/classify.ts
  - repo: mastermind
    path: hooks/map/feed.ts
  - repo: mastermind
    path: hooks/map/stations.ts
  - repo: mastermind
    path: hooks/map/words.ts
  - repo: mastermind
    path: hooks/map/classify.test.ts
  - repo: mastermind
    path: hooks/map/LICENSE-lot-map.txt
  - repo: mastermind
    path: app/renderer/map/board.js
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

Claude può lavorare per minuti e toccare decine di file. La mappa mentale risponde a "cosa sta facendo adesso?" con un'immagine sola invece di un log che scorre. Sta in alto, al centro della finestra, sopra la chat, e disegna la sessione che stai guardando.

Il lavoro di Claude arriva su dieci **stazioni**. La finestra le mostra con nomi in spagnolo:

| Stazione    | Significato | Cosa arriva lì                                                                      |
| ----------- | ----------- | ----------------------------------------------------------------------------------- |
| `Tú`        | Tu          | I tuoi messaggi, le risposte di Claude, domande e file per te.                      |
| `Modelo`    | Modello     | Ogni passo del modello, un cambio di modello, una compattazione del contesto.       |
| `Memoria`   | Memoria     | Server di memoria che nomini tu. Vuota di default.                                  |
| `Archivos`  | File        | Letture, modifiche e ricerche, e comandi di shell che toccano solo file.            |
| `Terminal`  | Terminale   | Qualsiasi altro comando.                                                            |
| `Red`       | Rete        | Download e ricerche sul web, comandi di rete, la maggior parte degli strumenti MCP. |
| `Navegador` | Browser     | Strumenti del browser come Claude in Chrome.                                        |
| `Agentes`   | Agenti      | Subagenti e lavoro in background.                                                   |
| `Skills`    | Skill       | Skill, ricerca di strumenti e catalogo dei plugin.                                  |
| `Hooks`     | Hook        | Un hook che ha rifiutato una chiamata, ha chiesto o ha impiegato un momento.        |

Intorno a esse il README elenca ciò che l'immagine mostra: impulsi lungo i raggi, guasti, subagenti, attività in background, il modello e il suo passo, un anello per quanto è pieno il contesto, e Narsil al centro. La sua sezione si intitola `Mapa mental` ("Mappa mentale"). Narsil stessa è il tema di [i livelli e l'umore di Narsil](/it/mods/mastermind/narsil-levels-and-mood/).

Le voci portano etichette brevi in spagnolo: `mensaje nuevo` ("nuovo messaggio"), `respuesta lista` ("risposta pronta"), `turno interrumpido` ("turno interrotto"), `opus 5.5 · paso 3` (modello e passo), `compactando el contexto` ("compattazione del contesto"), `pidió permiso: Bash` ("ha chiesto il permesso: Bash").

## Come funziona dentro

La mappa non è una funzionalità della sola finestra. La mod in ogni sessione decide cosa significa una chiamata, e la finestra disegna solo ciò che le viene detto. La separazione conta per la privacy, ed è l'idea principale di questa guida.

### La classificazione gira dentro la sessione

`hooks/map/classify.ts` prende il nome e l'input di uno strumento e restituisce una stazione e un'etichetta. Solo quella coppia esce dalla sessione. Il README enuncia la regola: l'hub riceve "a station and a short label (a file's name, the description Claude gave a command or an agent, a web address's host), never a command, a file's contents, a search pattern or a query; an MCP tool shows its name only." (una stazione e un'etichetta breve — il nome di un file, la descrizione che Claude ha dato a un comando o a un agente, l'host di un indirizzo web —, mai un comando, il contenuto di un file, un modello di ricerca o una query; uno strumento MCP mostra solo il suo nome.)

Il codice è un po' più preciso di quella frase in due punti, quindi leggi il codice:

- L'etichetta di un file sono le **ultime due parti** del suo percorso, come `src/app.ts` (`lastTwo`).
- Un comando di shell è etichettato con la `description` che Claude gli ha dato. Senza di essa, l'etichetta è solo il nome del primo comando.

Per un indirizzo web, `hostOf` tiene l'host e scarta tutto il resto: niente login, niente password, niente percorso, niente query. Una password scritta in un link, come `user:pa/ss@host`, viene letta come l'host `host`. L'etichetta viene anche ripulita dai caratteri di controllo e tagliata a 120 caratteri (`clean`).

Un comando di shell va a una stazione in base a ciò che esegue. Il codice guarda attraverso i wrapper (`bash -c "…"`, `eval`, `find -exec`, `docker exec`), e poi:

1. Un comando di rete (`curl`, `gh`, `ssh`, `git push`...) va a `Red`.
2. Una riga fatta solo di comandi su file (`cat`, `grep`, `ls`, `rm`...) va a `Archivos`.
3. Qualsiasi altra cosa va a `Terminal`.

PowerShell ha elenchi di parole propri, perché i suoi comandi hanno altri nomi.

### Le operazioni che l'hub riceve

La mod trasforma ogni evento in un'**operazione sulla lavagna** (board) e la invia all'hub come `POST /sessions/<id>/events`. Il README le elenca: `begin`, `finish`, `background`, `settle`, `skill`, `clear-faults`, `agent-done`, `turn-end` e `reset`. Alcuni esempi da `hooks/map/feed.ts`:

- Una chiamata a uno strumento apre una voce con `begin`. Quando torna la sua risposta la voce si chiude con `finish` come `ok`, `err` o `block`.
- Una chiamata che ha avviato un'attività in background (la sua risposta porta un id di attività) resta aperta sotto `background`. Quando arriva la notifica dell'attività, `settle` la chiude. Una notifica non viene mai contata come un tuo messaggio.
- Un tuo nuovo messaggio invia `clear-faults`, così ciò che è andato storto sulla strada verso l'ultima risposta viene dimenticato, poi `begin` su `Tú` con `mensaje nuevo`.
- Un turno finito scrive `respuesta lista` su `Tú`, o `turno interrumpido` come errore quando è stato fermato, e invia `turn-end`. Le chiamate che non hanno mai risposto si chiudono, e così le attività in background vecchie di un'ora.
- Un passo del modello scrive `<model> · paso <n>`, e un cambio di modello compare come un passaggio tipo `opus 5.5 → sonnet 5.5`. Quando un passo finisce, la mod legge la percentuale del contesto dal consumo della sessione e la invia con `finish`: è l'anello.
- Un hook che ha rifiutato una chiamata scrive `detuvo <tool>` ("ha fermato <tool>") su `Hooks` come blocco. Un hook che ha chiesto scrive `pidió permiso: <tool>`. Un hook che ha impiegato 400 ms o più scrive `comprobación antes de <tool>` ("controllo prima di <tool>"). Le parole stesse del rifiuto restano indietro, perché potrebbero ripetere l'intero comando.

Le operazioni passano per una coda che invia una alla volta, così il `finish` di uno strumento veloce non arriva mai all'hub prima del suo `begin`. Al massimo 200 restano in attesa. Il codice enuncia un'altra regola: il feed "never waits on the hub or alters an input, a result or a decision" (non aspetta mai l'hub né altera un input, un risultato o una decisione). La mappa non trattiene mai uno strumento.

### Cosa conserva l'hub e cosa disegna la finestra

L'hub conserva solo i campi propri della lavagna (`tool`, `id`, `station`, `label`, `from`, `status`, `agentId`, `task`, `mark`, `uncounted`, `model`, `step`, `context`), e scarta quelli malformati. Tiene gli ultimi 2000 eventi solo in memoria. La finestra li legge ogni secondo e li applica con `app/renderer/map/board.js`, una lavagna per sessione. La lavagna tiene le 80 voci più recenti, fino a 16 in più per attività in background ancora in corso, e 12 subagenti, e chiude un'attività in background dopo un'ora. Il disegno è una semplice stringa SVG. Un test fissa che un'etichetta non diventi mai markup.

Se l'hub si riavvia, numera di nuovo i suoi eventi da 1, e la finestra ricomincia le lavagne. Una sessione nuova o ricaricata invia prima `reset`.

### Riconoscimenti

La mappa è un porting di [lot-map](https://github.com/alexeyw/lot-map), MIT, Copyright (c) 2026 Aleksei Volodin. L'avviso viaggia con il codice in `hooks/map/LICENSE-lot-map.txt` e `app/renderer/map/LICENSE-lot-map.txt`, e i file che ne portano il codice lo dicono nelle loro intestazioni. Se riusi l'idea, conserva quell'avviso.

## Costruiscila con Claude

Chiedi a Claude l'unica idea che conta: classifica nella sessione, invia solo una stazione e un'etichetta. Non chiedere "una vista in diretta della sessione" in generale, o potrebbe inviare l'input dello strumento alla finestra e filtrarlo lì.

### Un prompt che puoi usare

Il prompt seguente è stato scritto per questa guida come suggerimento. Non è il prompt dell'autore.

> Nel mio plugin di Claude Code `my-map`, aggiungi una funzione `classify(tool, input)` che restituisce `{ station, label }` per una chiamata a uno strumento, con le stazioni `you`, `files`, `shell`, `web` e `agents`. Read, Edit e Write vanno a `files` e l'etichetta sono le ultime due parti del percorso. Bash va a `shell` e l'etichetta è la `description` che gli è stata data, altrimenti la prima parola del comando; un comando che inizia con `curl` o `gh` va a `web`. WebFetch va a `web` e l'etichetta è solo l'host, mai un login, un percorso o una query. Qualsiasi strumento MCP va a `web` con solo il suo nome. Poi, in un hook `tool.call`, invia `{ kind: 'begin', id, station, label }` al mio server locale senza attenderlo, e `{ kind: 'finish', id, status }` quando la chiamata risponde. Prima di scrivere qualsiasi cosa, controlla la skill `plugin-authoring` per l'API esatta degli hook; non inventare chiamate. Scrivi test che dimostrino che un'etichetta non contiene mai il testo del comando, una password in un URL o un modello di ricerca.

### Cosa controllare nella risposta di Claude

1. La classificazione gira nell'hook, nella sessione. Il server riceve `station` e `label`, mai `input`.
2. Un'etichetta ricavata da un percorso è il nome del file o le sue ultime due parti, non il percorso intero.
3. L'etichetta di un URL è solo l'host. Prova `https://user@example.com/a?q=1` e leggi il risultato.
4. L'etichetta di una shell viene dalla `description`, non dal testo del comando.
5. L'invio non viene atteso: un server lento o morto non può ritardare una chiamata a uno strumento. Controlla che `begin` e `finish` passino per una sola coda così `finish` non supera mai `begin`.
6. L'hook restituisce la chiamata invariata. La mappa non deve mai alterare un input, un risultato o una decisione.

Se un controllo fallisce, di' ciò che vedi: "l'etichetta di una chiamata Bash mostra tutto il comando".

### Come l'ha chiesta l'autore

Questa è registrata. `docs/project/PROJECT.md` in narsil-mastermind conserva l'idea che descrive la finestra, con il suo id `dzdprx`:

> "Ventana del concepto: al centro el mapa mental de narsil-check con toda su funcionalidad; alrededor Brief, Files, Ideas, Plan, Next steps y Warnings; un cuadro de imagen conceptual o diagrama de flujo según el tipo de proyecto; y el chat con su cuadro de texto como en la app."

In italiano: finestra del concept: al centro, la mappa mentale di narsil-check con tutta la sua funzionalità; intorno Brief, Files, Ideas, Plan, Next steps e Warnings; un'immagine concettuale o un diagramma di flusso a seconda del tipo di progetto; e la chat con la sua casella di testo come nell'app.

Il passo del piano che ne deriva, il passo 4 nello stesso file:

> "Ventana Electron con el diseño del concepto: mapa mental portado de narsil-check al centro; paneles Brief, Files, Ideas, Plan, Next steps, Warnings y Concepto/diagrama alrededor; chat abajo."

In italiano: finestra Electron con il disegno del concept: mappa mentale portata da narsil-check al centro; pannelli Brief, Files, Ideas, Plan, Next steps, Warnings e Concept/diagramma intorno; chat sotto.

`odd/tasks/window.md` registra che il proprietario ha iniziato questo passo con il messaggio `"Paso 4"` ("Passo 4"). La sua specifica S4 è scritta dall'agente, non dall'autore. Dice che la mappa mantiene il suo comportamento completo "with the classification run inside the mod: the hub receives the station and the safe label only, never a command, a file's contents, a pattern, a query or a full URL" (con la classificazione eseguita dentro la mod: l'hub riceve solo la stazione e l'etichetta sicura, mai un comando, il contenuto di un file, un modello, una query o un URL completo). È la decisione che questa guida spiega.

#### Ricostruzione dalla cronologia dei commit

Da `git log -- hooks/map app/renderer/map` in narsil-mastermind, tutti del 2026-12-03:

- `33248a6` "feat(mod): classify the work in the session and send the mind map's board operations". La classificazione e il feed.
- `008f509` "feat(window): port narsil-check's mind map drawing and board". Il disegno nella finestra.
- `ee6a73e` "feat(window): lay out the concept around the live map and chat". Il layout intorno.

## Codice di riferimento

Sono brevi estratti citati così come sono da [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT), la cui mappa è un porting di lot-map (MIT). La tua versione può essere diversa ed essere comunque giusta.

Da `hooks/map/classify.ts`, i casi che decidono una stazione e un'etichetta:

```ts
    case 'WebFetch':
      return { station: 'web', label: hostOf(str(input.url)) }
    case 'WebSearch':
      return { station: 'web', label: t.webSearch }
    case 'Agent':
      return { station: 'agents', label: str(input.description) || t.subagent }
```

Dallo stesso file, l'etichetta della shell, e il ripiego per qualsiasi strumento che non conosce:

```ts
const label = description.trim() || base(lines[0]?.[0] ?? 'shell')
```

```ts
if (mcp === null) return { station: 'shell', label: tool }
```

Da `hooks/map/feed.ts`, la coda che mantiene le operazioni in ordine:

```ts
const PENDING_MAX = 200
const pending: MapOp[] = []
```

```ts
function post($: EngineInterface, op: MapOp): void {
  if (!target) return
  pending.push(op)
  if (pending.length > PENDING_MAX) pending.shift()
  if (!isDraining) void drain($).catch(() => undefined)
}
```

## Errori comuni e come testarlo

Vengono dal codice e dai suoi test:

- **Inviare l'input e filtrare dopo.** Una volta che un comando raggiunge l'hub, può essere registrato o letto da qualsiasi cosa legga l'hub. Classifica dove vive il testo.
- **Un'etichetta di URL che conserva il percorso.** Un percorso può contenere un token. Tieni solo l'host, e leggilo con la regola che una password può contenere `/`, `?` o `#`.
- **Etichettare un comando con il suo testo.** Usa la descrizione che Claude gli ha dato, o il nome del comando.
- **Fidarsi del testo di rifiuto di un hook.** Può ripetere il comando. La mappa scrive solo `detuvo <tool>`.
- **Attendere l'invio.** Una mappa che aspetta l'hub rallenta ogni strumento.
- **Lasciare che `finish` superi `begin`.** Invia da una sola coda, una alla volta.
- **Dimenticare di ricominciare.** Una sessione ricaricata o un hub riavviato invia `reset`, altrimenti le vecchie voci restano.

Per testare, `claude plugin test .` esegue `hooks/map/classify.test.ts`. "every kind of call lands on its station" (ogni tipo di chiamata arriva alla sua stazione) verifica l'instradamento, "a command behind a wrapper or inside another is the command it runs" (un comando dietro un wrapper o dentro un altro è il comando che esegue) i wrapper, e "labels never carry what was written, searched or a password" (le etichette non portano mai ciò che è stato scritto, cercato o una password) la regola della privacy. In `hooks/register.test.tsx`, "your message and the answer show on the map and in the chat" e "a call a settings hook refused shows the hook stopping it, and closes as blocked" verificano il feed. Poi apri una sessione con il plugin, chiedi a Claude di leggere un file ed eseguire `ls`, e guarda le voci comparire su `Archivos`.

## Per andare oltre

- Il lato della finestra della storia è in [la finestra](/it/mods/mastermind/the-window/). L'hub che trasporta le operazioni è in [l'hub](/it/mods/mastermind/the-hub/).
- La mappa è solo la parte superiore del centro della finestra. La chat sotto è in [chat e prompt](/it/mods/mastermind/chat-and-prompts/).
- La stessa finestra elenca anche le vulnerabilità note della cartella che stai guardando: [vulnerabilità](/it/mods/mastermind/vulnerabilities/).
- Nomina i tuoi server di memoria in `MapSetup` e la stazione `Memoria` smette di essere vuota. Il tipo di configurazione esiste in `hooks/map/stations.ts`, ma la mod lo distribuisce con ogni elenco vuoto.
