---
title: Progetti con il facilitatore
description: 'Come /idea e project_mode trasformano Claude in un facilitatore che costruisce brief, idee, piano e prossimi passi una domanda alla volta, e come la chiusura li invia alla lista di Anduril.'
route: mastermind
order: 12
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/idea/register.ts
  - repo: mastermind
    path: hooks/idea/record.ts
  - repo: mastermind
    path: app/project.cjs
  - repo: mastermind
    path: app/renderer/panels.js
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: odd/tasks/idea-port.md
---

## Cosa fa

Un progetto di solito inizia come un mucchio sparso di pensieri. Il facilitatore trasforma il mucchio in un record: quale problema risolvi, cosa vuoi, quali idee tieni, il piano e cosa fare dopo. Claude fa le domande e scrive. Tu rispondi.

Scrivi `/idea my-shelf` in una cartella e la sessione entra nella modalità facilitatore. Da lì in poi Claude dà forma al progetto con te, una domanda alla volta, in quattro fasi:

1. **Il brief:** il problema, l'obiettivo, il pubblico e i vincoli.
2. **Le idee:** proposte e raccolte, poi scelte o scartate.
3. **Un piano** di passi ordinati, costruito dalle idee scelte.
4. **I prossimi passi:** le poche azioni concrete che vengono subito dopo questa conversazione.

Il record vive nella cartella della sessione, in `docs/project/`:

- `project.json`: il record stesso, che scrivono gli strumenti.
- `PROJECT.md`: una copia leggibile.
- `concept.<ext>`: l'immagine del concept, quando c'è.

I comandi, come li elenca il README:

| Comando                   | Cosa fa                                                                  |
| ------------------------- | ------------------------------------------------------------------------ |
| `/idea <name>`            | Avvia un progetto in questa cartella e attiva la modalità.               |
| `/idea`                   | Riprende il progetto della cartella.                                     |
| `/idea imagen`            | Chiede a Claude di creare l'immagine del concept.                        |
| `/idea cerrar`            | Esce dalla modalità. Rifiuta finché mancano il piano o i prossimi passi. |
| `/idea cerrar forzar`     | Esce dalla modalità anche senza di essi.                                 |
| `/idea cerrar sin enviar` | Esce dalla modalità senza inviare niente ad Anduril.                     |

`imagen` significa "immagine", `cerrar` "chiudere", `forzar` "forzare" e `sin enviar` "senza inviare". Lo strumento `project_mode` è sempre elencato, quindi puoi anche dirlo con parole tue, digitato o dettato: "abre el modo idea para Estantería" ("apri la modalità idea per Estantería").

**Anduril** è l'assistente desktop di posta e calendario dell'autore, e tiene una lista di cose da fare chiamata **Pendientes** ("in sospeso"). Chiudere un progetto vi invia le sue attività, come attività di un progetto con lo stesso nome: prima i prossimi passi, poi i passi del piano, poi le idee aperte e scelte. Le idee scartate non vengono inviate, e ogni voce va una volta sola. Senza Anduril le attività aspettano la chiusura successiva.

Nella finestra (guida [4](/it/mods/mastermind/the-window/)), i pannelli **Brief** e **Idee** a sinistra mostrano il record in diretta. Aprire un progetto apre la finestra quando è chiusa ed Electron è installato accanto alla mod.

## Come funziona dentro

La mod divide il lavoro in due file. `hooks/idea/record.ts` è puro: la forma del record, la copia in Markdown, ciò che invia la chiusura e il prompt del facilitatore. `hooks/idea/register.ts` possiede il lato del motore: gli strumenti, il comando e lo stato.

### La modalità vive nello stato della sessione

La modalità è un atom, quindi sopravvive a un ricaricamento della mod. Il codice scrive il plugin e la chiave come letterali, perché il motore elenca lo stato di un modulo a partire da essi:

```ts
const session = atom(
  { plugin: 'narsil-mastermind', key: 'idea' } as const,
  { isActive: false, project: null } as IdeaSession,
  { shape: 'idea-1' },
)
```

Il commento sopra spiega l'etichetta `shape`: cambiala quando cambiano i campi, e il motore rifiuta ciò che una versione precedente aveva salvato.

### Il facilitatore è una sezione del prompt di sistema

Finché la modalità è attiva, `facilitator(project)` aggiunge una sezione al prompt di sistema di Claude. Contiene le regole della conversazione e il record attuale. Le regole, citate da `record.ts`:

- "Be proactive: propose concrete ideas, alternatives and tradeoffs without waiting to be asked." (Sii proattivo: proponi idee concrete, alternative e compromessi senza aspettare di essere interpellato.)
- "Ask exactly one question at a time, then stop and wait for the answer." (Fai esattamente una domanda alla volta, poi fermati e aspetta la risposta.)
- "Before saving, say in one or two lines what you will save; save once the person agrees." (Prima di salvare, di' in una o due righe cosa salverai; salva quando la persona è d'accordo.)
- Le quattro fasi, e "Do not write product code in this mode unless the person explicitly asks for it." (Non scrivere codice di prodotto in questa modalità a meno che la persona lo chieda esplicitamente.)

Il prompt dice anche di scrivere il record in spagnolo, dato che il suo piano, i prossimi passi e le idee diventano attività di Anduril. Il commit `90bcea5` (2026-12-10) "feat: write ideas and Anduril tasks in Spanish" ha reso esplicita quella regola.

### Gli strumenti che scrivono il record

`project_mode` è sempre elencato. Finché la modalità è attiva, Claude ha anche `save_brief`, `save_plan`, `add_idea`, `set_idea_status`, `set_next_steps`, `attach_file`, `save_concept_image` e `get_project`. Claude non modifica mai `docs/project/` a mano: il prompt dice che il record si tiene "only through the Narsil Mastermind project tools" (solo tramite gli strumenti di progetto di Narsil Mastermind).

Le opzioni di `project_mode` sono `action` (`open` o `close`), `name`, `force` e `sendToAnduril`. `force: true` chiude senza un piano e senza prossimi passi, e `sendToAnduril: false` chiude senza inviare.

### Le scritture si danno il turno

Ogni modifica legge l'intero record, lo modifica e lo riscrive. Due chiamate insieme si sovrascriverebbero a vicenda. Il codice le mette in una coda, e una protezione fa fallire rumorosamente qualsiasi scrittura fuori da essa:

```ts
async function saveProject(io: Io, project: Project): Promise<Project> {
  // A new write path outside the queue is easy to add: this makes the tests catch it.
  if (!isQueued) throw new Error('project record writes must run through serialized()')
```

### Cosa invia la chiusura

`tasksFor(project)` costruisce l'elenco, dalle più azionabili: prossimi passi, passi del piano in ordine, poi ogni idea che non è scartata. Ogni attività ha una chiave (un'idea con il suo id, un passo con il suo testo) conservata in `sentToAnduril`, così una nuova chiusura invia solo ciò che è nuovo. La descrizione dell'attività nomina il progetto, per esempio `Paso 2 de 5 del plan del proyecto "my-shelf" (Narsil Mastermind).`. Ogni attività viene salvata con lo strumento `save_task` di Anduril, il cui campo progetto è il nome del progetto.

Se Anduril risponde con un rifiuto, il progetto lo dice e una nuova chiusura invia il resto. La chiusura rifiuta anche finché `missingToClose(project)` non è vuoto, ed è per questo che Claude abbozza un piano e dei prossimi passi quando vuoi fermarti prima.

### La finestra legge il record, mai un percorso dalla pagina

`app/project.cjs` legge `<folder>/docs/project/project.json` per la sessione che la finestra mostra. La pagina non invia mai un percorso. Il processo principale prende la cartella che l'hub riferisce per quella sessione, legge al massimo 1 MB e passa solo i campi che i pannelli disegnano. L'immagine del concept viene letta solo quando sta davvero dentro `docs/project/`, seguendo i link, come png, jpg o webp di al massimo 10 MB. Una cartella di sessione che sia una condivisione di rete viene rifiutata, così Windows non invia mai le tue credenziali al server di una condivisione.

### Il facilitatore prende il posto di un pannello nel browser

Mastermind mostra il record nei pannelli della finestra, non in un pannello nel browser. La finestra non mostra più il piano, i prossimi passi, i file né l'immagine del concept, ma `/idea` li tiene comunque nel record. Un progetto chiuso lascia la finestra finché `/idea` non lo riapre (commit `d46ea16`).

## Costruiscila con Claude

Chiedi a Claude una piccola modalità facilitatore con un record su disco. L'idea che deve azzeccare è che ogni scrittura passi per una sola coda e che uno strumento rifiuti di chiudere un progetto senza il suo piano.

### Un prompt che puoi usare

Il prompt seguente è stato scritto per questa guida come suggerimento. Non è il prompt dell'autore.

> Nella mia mod di Claude Code `my-facilitator`, aggiungi un facilitatore di progetti. `/start <name>` attiva una modalità e la tiene in un atom con un'etichetta `shape`. Finché è attiva, aggiungi al prompt di sistema (`prompt.compose`) una sezione che dice a Claude di fare una domanda alla volta e di lavorare in quattro fasi: brief, idee, piano, prossimi passi. Registra gli strumenti `save_brief`, `save_plan`, `add_idea`, `set_next_steps` e `get_project`, che tengono `docs/project/project.json` con `$.fs`. Fai passare ogni scrittura per una sola coda di promise e lancia un errore se una scrittura gira fuori da essa. Scrivi anche un `PROJECT.md` leggibile dopo ogni modifica. Aggiungi uno strumento `project_mode` con `action: open | close`; la chiusura deve rifiutare finché il piano o i prossimi passi sono vuoti, a meno che `force` sia true. Controlla ogni API con i tipi di plugin-authoring e aggiungi test con `claude-code/testing`.

### Cosa controllare nella risposta di Claude

1. La modalità è conservata in un atom, così un ricaricamento la mantiene, e il record è un file JSON con un campo `version`.
2. Due chiamate a strumenti insieme non perdono una scrittura: tutte le scritture passano per una sola coda.
3. Gli strumenti che scrivono il record sono elencati solo finché la modalità è attiva; `project_mode` è sempre elencato.
4. Chiudere senza un piano o senza prossimi passi viene rifiutato, con le parti mancanti nominate, e `force` lo scavalca.
5. La chiusura invia ogni attività una volta: le chiavi inviate sono conservate nel record.

Se un controllo fallisce, di' a Claude ciò che vedi: "ho chiamato `set_idea_status` e `add_idea` insieme e un'idea è sparita".

### Come l'ha chiesta l'autore

Questa è registrata. `odd/tasks/idea-port.md` in narsil-mastermind conserva le parole dell'autore come specifiche.

#### Registrato: il passo e l'obiettivo

Il piano del progetto stesso, in `docs/project/PROJECT.md`, passo 5, sposta nella mod gli strumenti del facilitatore e il record `docs/project/` e fa sì che la finestra sostituisca il pannello del browser. Il log dei task (`idea-port.md`) registra che l'autore ha iniziato il lavoro con il messaggio registrato come L1 (2026-12-03):

> "Ya mergee, continúa con el paso 5"

In italiano: ho già fatto il merge, continua con il passo 5.

#### Registrato: il layout della finestra

La successiva modifica del layout è registrata in `odd/tasks/window-panels.md`, specifica S1 (2026-12-05): "vamos a eliminar files, y concepto no los veo muy utiles, vamos a pasar el brief a ese lado izquierdo, asi que al lado izquierdo va a quedar ideas y brief". In italiano: eliminiamo Files e Concept, non li trovo molto utili; spostiamo il brief su quel lato sinistro, così sul lato sinistro restano idee e brief.

#### Ricostruzione dalla cronologia dei commit

Da `git log` in narsil-mastermind:

- `c55ca9e` (2026-12-03) "feat(mod): port narsil-idea's project facilitator". Gli strumenti, `project_mode`, `/idea`, il prompt e la chiusura verso Anduril, in `hooks/idea/`.
- `ac53323` e `703a4bb` (2026-12-03) leggono il record della cartella della sessione mostrata, e solo da dentro di essa. Un verificatore indipendente ha trovato che un link in `docs/project` faceva leggere alla finestra il record di un'altra cartella; è stato corretto.
- `fc3dfe3` (2026-12-03) disegna i pannelli dal record.
- `52bd929` (2026-12-05) mette Brief sopra Idee a sinistra.
- `6fc32c6` (2026-12-10) aggiunge `propose_idea`, trattato nella guida [14](/it/mods/mastermind/plan-and-warnings/).
- `d46ea16` (2026-12-10) "fix: hide closed projects in the window until they open again".

Un dettaglio dal log dei task: il porting ha corretto un bug dell'originale. `set_idea_status` controllava lo stato con `in`, quindi una parola come `toString` passava. Ora controlla le chiavi proprie.

## Codice di riferimento

Questi estratti sono citati così come sono da [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). I commenti nei file restano come li ha scritti l'autore.

Da `hooks/idea/record.ts`, cosa manca prima che un progetto possa chiudersi:

```ts
export const missingToClose = (project: Project): string[] => [
  ...(project.plan.length === 0 ? ['a plan'] : []),
  ...(project.nextSteps.length === 0 ? ['next steps'] : []),
]
```

Sempre da `record.ts`, l'inizio di ciò che la chiusura consegna ad Anduril (il ramo delle idee è tagliato qui):

```ts
export function tasksFor(project: Project): OutgoingTask[] {
  const of = `del proyecto "${project.name}" (Narsil Mastermind).`
  return [
    ...project.nextSteps.map(step => ({ key: `next:${step}`, kind: 'next step' as const, name: step, description: `Siguiente paso ${of}` })),
```

Da `hooks/idea/register.ts`, la protezione della coda mostrata sopra, e l'input di `project_mode`:

```ts
properties: { action: { type: 'string', enum: ['open', 'close'] }, name: { type: 'string' }, force: { type: 'boolean' }, sendToAnduril: { type: 'boolean' } },
```

La forma del record è `{ version: 1, name, createdAt, updatedAt, brief, plan, ideas, nextSteps, files, concept }`, da `emptyProject`. Un'idea ha uno stato tra `open`, `chosen` o `discarded`, disegnato in `PROJECT.md` come `○`, `✓` e `✗`.

## Errori comuni e come testarlo

Vengono dal codice e dal log dei task:

- **Scrivere fuori dalla coda.** Due chiamate insieme si sovrascrivono. Tieni una sola coda, e fai lanciare un errore a una scrittura fuori da essa.
- **Lasciare che Claude modifichi il record a mano.** I pannelli leggono `project.json`. Di' nel prompt che lo scrivono solo gli strumenti.
- **Fidarsi di un percorso dalla pagina.** La finestra non chiede mai un percorso; chiede una sessione. Testa che un percorso inviato dalla pagina non legga niente.
- **Seguire un link fuori dalla cartella.** Una giunzione in `docs/project` può puntare a un altro progetto. Controlla il percorso reale del record e dell'immagine.
- **Controllare uno stato con `in`.** Lascia passare nomi ereditati come `toString`. Controlla le chiavi proprie.
- **Chiudere senza un piano.** Il facilitatore non ha finito finché il piano e i prossimi passi non sono salvati. Rifiuta, e lascia che `force` sia esplicito.
- **Inviare due volte la stessa attività.** Tieni le chiavi di ciò che è stato inviato, nel record.

Per testare, `claude plugin test .` esegue i test della mod, tra cui `hooks/idea.test.tsx` (17 test quando il facilitatore è stato portato). Il lato della finestra si esegue con `node --test --test-timeout=8000 app/test/*.test.mjs`, dove `app/test/project.test.mjs` e `bridge.test.mjs` contengono le sonde del verificatore indipendente. Provalo a mano: `/idea my-shelf` in una cartella vuota, rispondi a due domande, poi guarda `docs/project/PROJECT.md`.

## Per andare oltre

- La guida successiva, [13](/it/mods/mastermind/orchestrator/), riguarda come dirigere il lavoro da una sola conversazione. Anche le sue idee finiscono in Anduril, tramite il passo di approvazione nella guida [14](/it/mods/mastermind/plan-and-warnings/).
- Aggiungi una fase al facilitatore, per esempio i rischi, e guarda cosa dovrebbe chiedere `missingToClose`.
- Fai in modo che la finestra mostri di nuovo il piano e i prossimi passi.
- Invia le attività del progetto a un'altra lista di cose da fare. L'unico posto che conosce Anduril è `sendToAnduril` in `register.ts`.
