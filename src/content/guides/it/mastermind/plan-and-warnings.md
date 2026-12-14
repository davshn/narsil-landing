---
title: Piano, Avvisi e Idee
description: 'Come si riempiono i pannelli Piano, Avvisi e Idee: i passi di update_plan, set_warnings, propose_idea, i controlli della CI, le pull request aperte e un branch indietro, letti da git e gh.'
route: mastermind
order: 14
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/work/register.ts
  - repo: mastermind
    path: hooks/work/steps.ts
  - repo: mastermind
    path: hooks/proposals/register.ts
  - repo: mastermind
    path: hooks/boss/repo.ts
  - repo: mastermind
    path: app/renderer/warnings.js
  - repo: mastermind
    path: app/renderer/panels.js
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: odd/tasks/window-panels.md
  - repo: mastermind
    path: docs/decisions/2026-12.md
---

## Cosa fa

Tre pannelli rispondono a tre domande sulla conversazione che stai guardando: cosa sta facendo, cosa dovrei controllare e cosa ha notato che potrei voler tenere.

- **Piano** mostra l'elenco delle attività della conversazione: quanti passi sono fatti, poi ogni passo con il suo stato (fatto, in corso, in attesa) e chi lo esegue: "Principal" ("Principale", la conversazione principale), "Sesión: …" ("Sessione: …", una sessione avviata da essa) o "Subagente: …" (un subagente). Finché la conversazione non ha passi, Piano elenca invece le pull request aperte del suo repository. Quella del branch stesso è segnata "esta rama" ("questo branch") e le bozze "borrador" ("bozza"). Un clic ne apre una nel browser, oppure dici "abre el PR 59" ("apri la PR 59").
- **Avvisi** raccoglie tutto ciò che ha bisogno dei tuoi occhi, il più urgente per primo.
- **Idee** mostra ciò che Claude ha proposto fuori dalla sua attività, con un pulsante per approvare o scartare ciascuna.

Avvisi è costruito da tre fonti, in quest'ordine:

1. Le sessioni. Il freno alla spesa per ogni limite del piano all'80 % o oltre, con quando si azzera. Una sessione in attesa di un permesso o di una domanda, di una decisione (`needs-decision`), o bloccata. I controlli falliti di una pull request. Un branch indietro rispetto al suo branch predefinito.
2. **"Para revisar"** ("Da rivedere"): gli avvisi che Claude tiene per questa conversazione con lo strumento `set_warnings`.
3. **"Vulnerabilidades"** ("Vulnerabilità"): le vulnerabilità note del repository (guida [15](/it/mods/mastermind/vulnerabilities/)).

Idee mostra tre cose. Prima **"Por aprobar"** ("Da approvare"), le idee che la conversazione ha proposto, ciascuna con ✓ per approvare e ✗ per scartare. Poi le idee del record di progetto della cartella (guida [12](/it/mods/mastermind/projects/)). Infine **"En Anduril"** ("In Anduril"), le attività aperte del progetto in Anduril, l'assistente desktop di posta e calendario dell'autore, che tiene una lista di cose da fare chiamata "Pendientes". Un'idea approvata va lì.

Un pannello la cui parte è cambiata brilla per un momento, e un elenco lungo scorre dentro il suo pannello.

## Come funziona dentro

Niente di questo viene letto dalla finestra. La mod di ogni sessione lo raccoglie e lo invia all'hub con il suo resoconto (guida [2](/it/mods/mastermind/the-hub/)), e la finestra disegna ciò che l'hub tiene.

### Piano: seguire update_plan

L'app desktop di Claude ha il proprio strumento per l'elenco delle attività, `mcp__ccd_turn__update_plan`. La mod ne segue le chiamate in `hooks/work/steps.ts`. L'input prende `items` (un nuovo elenco), `done` (le posizioni finite), `start` (una posizione che inizia) e `advance` (finisci il passo in corso e inizia il successivo). `applyPlan` è puro:

```ts
// update_plan takes up to 12 steps; a step's text is a short phrase.
export const STEPS_MAX = 12
export const STEP_TEXT_MAX = 200
```

Chi esegue un passo lo decide ciò che fa la conversazione principale mentre il passo gira. Un passo che una voce dà a una sessione (il suo `session`), o una chiamata `start_session`, segna una sessione. Una chiamata `Agent` segna un subagente. `handOver` lo scrive sul passo in corso. Un passo che un nuovo elenco tiene ancora con il suo testo conserva chi lo eseguiva. L'`update_plan` di un subagente stesso non cambia niente. Dalla sessione escono solo i testi brevi dei passi, mai un brief.

### Avvisi: ciò che una mod può leggere

La mod legge il repository di ogni sessione al massimo ogni due minuti e lo legge soltanto. Non si scarica né si cambia niente. Da `hooks/boss/repo.ts` e dal log dei task:

- La pull request del branch, con `gh pr view`: il suo numero, i nomi dei controlli falliti (fino a 10) e quanti sono in sospeso. Un controllo in sospeso da solo non dice niente.
- Le pull request aperte del repository, con `gh pr list --state open --json number,title,url,isDraft --limit 10`.
- Il branch predefinito, con `git ls-remote --symref origin HEAD`, confrontato con `git rev-list --count` rispetto al branch. Quando i commit non sono mai stati scaricati, il conteggio è ignoto e il pannello dice "no tiene lo último" ("non ha l'ultimo").

Il freno alla spesa non richiede nessuna lettura del repository: ogni sessione invia i limiti del piano, e la finestra tiene la lettura più alta del periodo corrente per ogni limite.

L'hub tiene ogni campo solo nella sua forma e scarta il resto. Per esempio, `steps` sono fino a 12 di `{ text, status, runner, by? }`, `notes` fino a 10 testi di fino a 300 caratteri, e `prs` fino a 10.

### set_warnings: l'elenco di Claude stesso

`set_warnings` è elencato in ogni sessione, e una sezione di ogni prompt di sistema chiede a Claude di tenerlo aggiornato:

```ts
export const NOTES_MAX = 10
export const NOTE_TEXT_MAX = 300
```

Ogni chiamata sostituisce l'intero elenco, quindi Claude lo richiama quando una voce è risolta, e con un elenco vuoto quando non ne resta nessuna. Gli esempi di avviso nel prompt sono un rischio, un controllo fallito o saltato, qualcosa di non verificato, o una decisione per te. L'elenco delle attività e gli avvisi sono tenuti in `$.state`, quindi sopravvivono a un ricaricamento.

### propose_idea: le idee aspettano te

Nell'accordo di lavoro (guida [13](/it/mods/mastermind/orchestrator/)), Claude non salva mai un'idea in Anduril da sé. Chiama `propose_idea` con un `name` (un breve imperativo), una `description` e, solo per la cartella di un altro repository, un `project`. Il codice li limita: `NAME_MAX` è 120, `DESCRIPTION_MAX` 1000 e `PROPOSALS_MAX` 20. Quando ne aspettano già 20, lo strumento dice a Claude di mettere l'idea sotto `IDEAS` nel suo resoconto.

L'idea è conservata in `$.state`, quindi sopravvive a un ricaricamento. Il tuo clic nella finestra non chiama la mod. La raggiunge tramite l'hub: la finestra invia la decisione, e al suo battito successivo la mod legge la coda (`GET /sessions/<id>/decisions`). Un'idea approvata viene salvata con `save_task` di Anduril sotto il progetto, che è il nome della cartella del repository, anche da uno dei suoi worktree. Una scartata viene eliminata. Quando Anduril rifiuta, l'idea resta con il motivo, sotto un nuovo id, così la finestra la mostra di nuovo. La mod legge anche le attività aperte del progetto con `list_tasks` di Anduril, con il repository ogni due minuti e di nuovo dopo un'approvazione. Se non può, il pannello dice che Anduril non ha potuto essere letto.

### Perché una scheda e non un comando

Il flusso di `propose_idea` è stato costruito perché una conversazione non scriva mai da sola nella tua lista di cose da fare. Approvi con un clic o scarti con un altro.

## Costruiscila con Claude

Chiedi a Claude un pannello e il percorso dei dati verso di esso. L'idea che deve azzeccare è che la finestra non legge mai il repository: lo legge la mod, fuori dal battito, in sola lettura e a ritmo lento.

### Un prompt che puoi usare

Il prompt seguente è stato scritto per questa guida come suggerimento. Non è il prompt dell'autore.

> Nella mia mod di Claude Code `my-status`, riferisci lo stato di salute del repository con il resoconto di ogni sessione. Al massimo ogni due minuti, e solo in lettura, esegui `gh pr list --state open --json number,title,url,isDraft --limit 10` e `git rev-list --count` tra `HEAD` e la punta del branch predefinito presa con `git ls-remote --symref origin HEAD`, usando `$.process.run` nella cartella della sessione. Tieni `{ prs, behind }` e aggiungili al resoconto, scartando qualsiasi campo che non sia nella sua forma. Aggiungi uno strumento `set_warnings` con fino a 10 righe brevi, dove ogni chiamata sostituisce l'elenco, tienilo in un atom e aggiungilo anche al resoconto. Aggiungi una sezione del prompt di sistema che chieda a Claude di tenere aggiornato lo strumento. Non eseguire mai `git fetch`. Testa i parser con output di esempio, e testa che il repository venga letto una volta ogni due minuti.

### Cosa controllare nella risposta di Claude

1. Il repository viene letto al massimo ogni due minuti, fuori dal percorso critico del resoconto, con l'orologio atteso.
2. Girano solo comandi di lettura: niente `fetch`, `pull` o `checkout`. Un `gh` che fallisce lascia fuori il campo, non è un errore.
3. Ogni chiamata di `set_warnings` sostituisce l'elenco, lo limita a 10 righe, e l'elenco è conservato così un ricaricamento lo mantiene.
4. L'hub o il resoconto tiene un campo solo nella sua forma, e scarta il resto.
5. Il pannello disegna ogni testo come testo, mai come HTML.

Se un controllo fallisce, di' a Claude ciò che vedi: "il pannello resta rosso dopo che ho corretto il controllo fallito e i controlli passano".

### Come l'ha chiesta l'autore

Questa è registrata. `odd/tasks/window-panels.md` in narsil-mastermind conserva le parole, con i loro refusi.

#### Registrato: Piano e Avvisi

Le specifiche citano l'autore (2026-12-05). Per Piano, S3:

> "en plan me vas a mostrar el listado de tareas que este haciendo la conversacion en esta charla y su estado, ese listado de (actualizamdo main, generando tests, etc) y si esta siendo ejecutado por la conversacion principal, una conversacion sacada de esta o un subagente"

In italiano: in Piano mi mostrerai l'elenco delle attività che la conversazione sta facendo in questa chat e il loro stato, quell'elenco di (aggiornando main, generando test, ecc.) e se è eseguito dalla conversazione principale, da una conversazione tirata fuori da questa o da un subagente.

Per Avvisi, S4:

> "los inconvenientes o cosas a revisar que veas en la tarea que estas haciendo"

In italiano: gli inconvenienti o le cose da rivedere che vedi nell'attività che stai facendo. Le prime parole dell'autore nello stesso log (L1) chiedono anche tutte le vulnerabilità del repository in quella sezione, che la [guida 15](/it/mods/mastermind/vulnerabilities/) tratta.

Il task dell'orchestratore (`odd/tasks/orchestrator.md`, S4) registra l'idea per gli avvisi delle sessioni:

> "Warnings con contenido real: freno de gasto al 80 %, sesiones bloqueadas esperando una decisión, CI fallido y rama atrasada."

In italiano: Avvisi con contenuto reale: freno alla spesa all'80 %, sessioni bloccate in attesa di una decisione, CI fallita e branch indietro.

#### Registrato: Idee che aspettano l'approvazione

`docs/decisions/2026-12.md` (2026-12-10) cita l'autore:

> "en ideas deberian aparecer opciones para que yo apruebe o no con un boton, si yo las apruebo se van a anduril si no se eliminan, en ideas tambien deberia apareer lo que esta en anduril como hasta ahora"

In italiano: in Idee dovrebbero comparire opzioni perché io approvi o no con un pulsante; se le approvo vanno ad Anduril, se no vengono eliminate; in Idee dovrebbe comparire anche ciò che è in Anduril come finora.

#### Ricostruzione dalla cronologia dei commit

- `ab7e334` (2026-12-05) "feat: report the conversation's task list and Claude's warnings". Il suo messaggio: la mod segue `update_plan` e annota chi esegue il passo in corso; `set_warnings` è "listed in every session and asked for in every system prompt".
- `4db2530` (2026-12-05) "feat(app): Ideas and Brief left, live Plan and Warnings right, vulnerabilities in Warnings".
- `955c606` (2026-12-10) "feat: list a repository's open pull requests in Plan and open them by click or voice", letto "at the same two-minute pace as the checks".
- `6fc32c6` (2026-12-10) "feat: approve proposed ideas in the window before they reach Anduril". Le sessioni propongono con `propose_idea` invece di salvare.

## Codice di riferimento

Questi estratti sono citati così come sono da [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT).

Da `hooks/work/register.ts`, lo strumento che Claude chiama per sostituire i suoi avvisi:

```ts
const WARNINGS_TOOL = {
  name: 'set_warnings',
  description:
    "Narsil Mastermind: Replace the warnings the Narsil Mastermind window shows for this conversation: the problems or things to check you notice in the task at hand (a risk, a failing or skipped check, something not verified, a decision the owner should look at). Each one short line in the owner's language. An empty list clears them.",
  inputSchema: {
    type: 'object',
    properties: { warnings: { type: 'array', items: { type: 'string' }, maxItems: NOTES_MAX } },
    required: ['warnings'],
  },
}
```

Da `hooks/proposals/register.ts`, la protezione che mantiene limitate le idee in attesa:

```ts
if (shown.length >= PROPOSALS_MAX)
  return {
    deny: `${PROPOSALS_MAX} ideas already wait for the owner in the window: put this one under IDEAS in your report.`,
  }
```

Sempre da lì, il modo in cui una cartella diventa il nome sotto cui Anduril archivia un'idea, worktree compresi:

```ts
export function projectName(path: string): string {
  const parts = path.replace(/\\/g, '/').split('/').filter(Boolean)
  const claude = parts.lastIndexOf('.claude')
  if (claude > 0 && parts[claude + 1] === 'worktrees') return parts[claude - 1] ?? ''
  const parent = parts[parts.length - 2] ?? ''
  if (parent.length > '-worktrees'.length && parent.endsWith('-worktrees'))
    return parent.slice(0, -'-worktrees'.length)
  return parts[parts.length - 1] ?? ''
}
```

## Errori comuni e come testarlo

- **Leggere il repository a ogni resoconto.** Un resoconto parte ogni cinque secondi. Leggi al massimo ogni due minuti, e non scaricare mai.
- **Attendere male l'orologio.** Il log dei task registra che `$.clock.now()` risolve una promise, e la prima versione la sottraeva senza attenderla, così il limite dei due minuti non teneva mai. Un test l'ha scovato.
- **Attendere lo stato nel resoconto.** Il resoconto della mod legge una copia di modulo dell'elenco, perché attendere lo stato ritardava i resoconti e rompeva i test sui tempi.
- **Fidarsi di qualsiasi forma.** Un campo malformato viene scartato e la sessione tenuta.
- **Contare i controlli in sospeso come un problema.** Quelli in sospeso da soli non dicono niente, avvisano solo quelli falliti.
- **Salvare un'idea senza chiedere.** `propose_idea` aspetta te. Un salvataggio rifiutato conserva l'idea, con il motivo.
- **Disegnare il testo come HTML.** Ogni testo passa per `textContent`.

Per testare, `claude plugin test .` esegue i test della mod, tra cui `hooks/work.test.tsx`, `hooks/proposals.test.tsx` e `hooks/boss/repo.test.ts`. Il disegno della finestra è verificato da `node --test --test-timeout=8000 app/test/*.test.mjs` (`panels` e `warnings` tra gli altri), e i controlli sui campi dell'hub da `node --test --test-timeout=8000 hub/server.test.mjs`. A mano: chiedi a Claude un'attività di tre passi con `update_plan`, poi chiedigli di avvisarti di una cosa con `set_warnings`, e guarda brillare entrambi i pannelli.

## Per andare oltre

- La guida [15](/it/mods/mastermind/vulnerabilities/) tratta la terza fonte di Avvisi.
- La guida [16](/it/mods/mastermind/narsil-levels-and-mood/) tratta i limiti del piano in alto nella finestra.
- Aggiungi una riga ad Avvisi per un deploy fallito, e decidi se debbano saperlo la mod, l'hub o la finestra.
- Fai mostrare al pannello Piano l'ora di inizio di un passo. Quale lato tiene l'orologio?
