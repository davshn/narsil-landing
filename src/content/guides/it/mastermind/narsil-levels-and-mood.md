---
title: Livelli, umori e conversazioni di Narsil
description: "Come Narsil cresce con l'XP in cinque stadi, recita ogni strumento con un umore, e come Conversaciones mostra stato, contesto, cache del prompt di ogni sessione e i limiti del piano."
route: mastermind
order: 16
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/xp.ts
  - repo: mastermind
    path: hooks/mood.ts
  - repo: mastermind
    path: hooks/usage.ts
  - repo: mastermind
    path: app/renderer/level.js
  - repo: mastermind
    path: app/renderer/limits.js
  - repo: mastermind
    path: app/renderer/conversations.js
  - repo: mastermind
    path: app/renderer/narsil/sprite.js
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: odd/tasks/narsil-moods.md
---

## Cosa fa

Narsil è il serpente marino al centro della mappa mentale della finestra (guida [5](/it/mods/mastermind/mind-map/)). Non è una decorazione. Mostra, a colpo d'occhio, cosa sta facendo la conversazione che guardi, e quanto lavoro ha visto portare a termine. I suoi livelli, i suoi umori e il suo sprite fanno parte di Mastermind, che li conta nella mod di ogni sessione.

**Cresce.** Ogni sessione guadagna esperienza (XP) per le stesse tre cose:

| Cosa                                  | XP  |
| ------------------------------------- | --- |
| Un turno che finisce con una risposta | 10  |
| Un'esecuzione di test che passa       | 5   |
| Un subagente che finisce              | 3   |

Un turno che lascia lavoro in background in corso non ne guadagna. Il livello N richiede N × 100 XP: il livello 1 ne richiede 100 per arrivare al livello 2, il livello 2 ne richiede altri 200, e così via. I suoi cinque stadi iniziano ai livelli 1, 5, 10, 20 e 35, cioè a un totale di 0, 1.000, 4.500, 19.000 e 59.500 XP. L'XP è conservato nello store della mod, condiviso da ogni sessione, quindi una nuova conversazione non parte da zero. In alto nella finestra leggi, per esempio, "⭐ Nivel 5 · 100/500 XP" ("Livello 5"): il più alto che una sessione riferisce. Quando sale di livello, festeggia per 6 secondi ("NIVEL 3"), e per 9 quando raggiunge un nuovo stadio ("¡ETAPA 2!").

**Recita l'umore.** Ogni strumento ha il suo umore, e lo sprite lo recita: legge quando Claude legge, cerca per Grep, Glob e il web, scrive per Edit e Write, esegue per Bash, pensa mentre il modello pensa, e così via. Quando uno strumento fallisce si spaventa, e quando un turno finisce con una risposta festeggia.

**L'elenco delle conversazioni.** Il pannello **Conversaciones** ("Conversazioni") della colonna destra elenca ogni conversazione che l'hub conosce (guida [2](/it/mods/mastermind/the-hub/)). Ogni riga dice:

- il suo stato a parole: `TRABAJANDO` (al lavoro), `TE NECESITA` (ha bisogno di te), `TERMINADA` (finita), `PARADA` (ferma) o `ERROR`;
- il suo nome, che è quello del suo repository, e "orquestadora" ("orchestratrice") per l'orchestratore (guida [13](/it/mods/mastermind/orchestrator/));
- quanto è piena la sua finestra di contesto, come barra e percentuale, ambra dal 60 % e rossa dall'85 %, con i suoi token al passaggio del mouse ("82k / 200k");
- quanto dura la sua cache del prompt: "🧊 42 min", poi "🧊 fría" ("fredda").

**I limiti del piano** stanno in alto, accanto allo stato dell'hub: "5 h: 19 % · se reinicia 02:10" e "Semanal: 56 % · se reinicia lun, 23:00" ("si azzera lunedì, 23:00"), ciascuno come un chip riempito quanto è usato, ambra all'80 %.

## Come funziona dentro

I moduli in `hooks/` sono funzioni pure su valori semplici. `hooks/register.tsx` possiede lo store, gli eventi e l'orologio, e invia i risultati all'hub con ogni resoconto. La finestra ricontrolla ogni numero prima che arrivi al suo disegno.

### XP e livelli

L'intera regola sta in `hooks/xp.ts`. Tiene una sola chiave nello store, `xp`, un numero intero. `levelOf` sale lungo i livelli:

```ts
export function levelOf(xp: number): Level {
  let level = 1
  let left = Math.max(0, Math.floor(xp))
  while (left >= level * PER_LEVEL) {
    left -= level * PER_LEVEL
    level += 1
  }
  return { level, into: left, needed: level * PER_LEVEL }
}
```

`progressOf(xp)` restituisce il totale, il livello, quanto vi si è dentro, quanto serve e lo stadio. Senza ancora XP, nel resoconto non va niente. Un valore conservato di qualsiasi versione viene letto da `xpOf`, che restituisce un numero intero o zero.

### Quali comandi contano come test

Un'esecuzione di test che passa è un comando `Bash` o `PowerShell` il cui testo corrisponde a un elenco, e che non è fallito. L'elenco include il runner di Node stesso: `npm test`, `pnpm test`, `yarn test`, `go test`, `cargo test`, `node --test`, `claude plugin test`, `pytest`, `vitest`, `jest` e altri. Il controllo `isTestCommand` è un'espressione regolare con un confine di parola attorno al nome di ogni runner, applicata al testo del comando. L'esecuzione conta solo quando lo strumento non ha restituito un errore.

### Umori: una tabella e una funzione per la fine

`hooks/mood.ts` ha dodici umori: `greeting`, `idle`, `thinking`, `talking`, `reading`, `searching`, `writing`, `running`, `asking`, `scared`, `celebrating` e `failed`. Una tabella associa ogni strumento a un umore, e tutto ciò che è sconosciuto è `running`:

```ts
export function toolMood(tool: string): Mood {
  return ASKING_TOOLS.has(tool) ? 'asking' : (MOOD_BY_TOOL[tool] ?? 'running')
}
```

La mod segue gli eventi della sessione e riferisce l'umore appena cambia: `greeting` quando la sessione parte, `thinking` quando inizia un turno e mentre il modello pensa, `talking` mentre scorre la risposta della conversazione principale, l'umore proprio dello strumento a ogni chiamata, `asking` per una domanda, un piano o un permesso, e `scared` quando uno strumento fallisce. Gli strumenti dell'elenco di attività non cambiano niente, e nemmeno le chiamate di altre mod. Contano solo le chiamate della conversazione principale, non quelle di un subagente.

La fine del turno è una funzione a parte:

```ts
export function endMood(
  reason: string,
  { isAsked, background }: { isAsked: boolean; background: number },
): Mood {
  if (reason === 'answer') return isAsked ? 'asking' : background > 0 ? 'running' : 'celebrating'
  return reason === 'aborted' ? 'idle' : 'failed'
}
```

Una risposta festeggia, a meno che ti lasci una domanda (`asking`) o giri ancora lavoro in background (`running`). Un turno fermato è `idle` e qualsiasi altra fine è `failed`. In `register.tsx` l'XP del turno si paga solo quando l'umore con cui finisce non è `running`, ed è per questo che un turno con lavoro ancora in corso non ne guadagna.

### Contesto e cache

`hooks/usage.ts` costruisce i due campi di una riga. `contextField` tiene la percentuale, i token e la dimensione della finestra quando l'ultima risposta li ha detti, arrotondati e limitati tra 0 e 100. `cacheField` conserva quando la cache diventa fredda, come `endsAt`, dall'ora dell'ultima richiesta di un turno finito. Quanto dura dipende dal tuo account:

```ts
export const CACHE_MINUTES_PLAN = 60
export const CACHE_MINUTES_KEY = 5
```

Un piano con limiti di frequenza è un abbonamento, quindi la cache dura un'ora. Quella di una chiave API dura cinque minuti. Una conversazione al lavoro non mostra la cache, dato che il suo turno la riscrive. Una conversazione iniziata prima che la mod riferisse il suo contesto mostra "Contexto: —".

### Lo sprite e l'elenco nella finestra

Lo sprite è `app/renderer/narsil/sprite.js`. È disegnato in uno shadow root, separato dagli stili della pagina, e di nuovo solo quando cambiano il suo umore, il suo stadio o una celebrazione, così le sue animazioni continuano a girare. Ha una posa animata per ogni stato (`hola`, `parada`, `trabajando`, `necesita`, `terminado`, `error`) nel tema chiaro e in quello scuro, in cinque stadi. I clic la attraversano e arrivano alla mappa.

`app/renderer/conversations.js` mette ogni conversazione nel posto che ha ottenuto quando è entrata la prima volta, così un cambio di stato o della sessione mostrata non ne sposta nessuna; una nuova va per ultima, e la finestra mantiene l'ordine quando si riapre. Quella mostrata è incorniciata e segnata "aquí" ("qui"). Un clic mostra quella conversazione. La sua freccia la apre nell'app Claude. La sua ✕ chiede prima, poi la toglie dall'elenco e la archivia nell'app.

`app/renderer/limits.js` prende i limiti di ogni sessione e tiene, per ogni tipo, la lettura più alta del periodo corrente. Le sessioni leggono i limiti un po' sfasate, e una lettura di un periodo che si è già azzerato non vale. `app/renderer/level.js` controlla che la forma dell'XP sia di numeri interi entro i limiti, e tiene il totale più alto tra le sessioni.

## Costruiscila con Claude

Chiedi a Claude un piccolo sistema di esperienza con un modulo puro. L'idea che deve azzeccare è che le regole siano funzioni pure e che il codice del motore si limiti ad alimentarle.

### Un prompt che puoi usare

Il prompt seguente è stato scritto per questa guida come suggerimento. Non è il prompt dell'autore.

> Nella mia mod di Claude Code `my-pet`, aggiungi l'esperienza. Metti le regole in un modulo puro `xp.ts` senza import dal motore: 10 XP per un turno che finisce con `answer`, 5 per un comando Bash che corrisponde a un elenco di runner di test e non fallisce, e 3 per un subagente che finisce. Il livello N richiede N × 100 XP per arrivare al livello N+1; scrivi `levelOf(xp)` che restituisce `{ level, into, needed }` e `stageOf(level)` con cinque stadi che iniziano ai livelli 1, 5, 10, 20 e 35. Tieni il totale nello store della mod sotto una sola chiave, `xp`, leggilo con una funzione che restituisce 0 per qualsiasi cosa che non sia un numero finito positivo, e aggiungilo al resoconto della sessione. Un turno che finisce con lavoro in background ancora in corso non guadagna niente. Testa `levelOf` ai confini (99, 100, 299, 300 XP) e `stageOf` a 4, 5, 34 e 35.

### Cosa controllare nella risposta di Claude

1. `xp.ts` non importa niente dal motore, quindi un test unitario non ha bisogno di mock.
2. Il totale è conservato in una sola chiave e letto tramite una funzione che rifiuta i valori che non sono numeri finiti positivi.
3. `levelOf(100)` è il livello 2 con 0 dentro e `levelOf(299)` è il livello 2 con 199 dentro.
4. Lo stadio cambia esattamente ai livelli 5, 10, 20 e 35.
5. Conta come esecuzione di test che passa solo un risultato di Bash che non è fallito.

Se un controllo fallisce, di' a Claude ciò che vedi: "ho raggiunto 100 XP e la barra dice ancora livello 1".

### Come l'ha chiesta l'autore

Questa è registrata. `odd/tasks/narsil-moods.md` in narsil-mastermind conserva le parole.

#### Registrato: portare tutta lei

La specifica S1 cita l'autore (2026-12-07):

> "deberias traer todo, y actuar de acuerdo a lo que hace la conversacion, con las reglas de narsil pet"

In italiano: dovresti portare tutto, e agire in base a ciò che fa la conversazione, con le regole di narsil-pet. Quando è stato mostrato il piano, l'autore ha chiesto che il lavoro andasse in un'altra pull request: "en otro pr, el 40 ya lo mergee" (in un'altra PR, la 40 l'ho già fusa, quella dei livelli). Il piano approvato è in S2 dello stesso file: le regole degli umori nella mod di ogni sessione, inviate all'hub solo quando l'umore cambia, e lo sprite disegnato in uno shadow root.

Lo stesso log (S3) dice che un turno che finisce con lavoro in background ancora in corso non guadagna XP.

#### Ricostruzione dalla cronologia dei commit

- `6fb16ab` (2026-12-07) "feat: bring Narsil's levels from narsil-pet to Mastermind". Il suo messaggio: ogni sessione guadagna XP (10 per turno con risposta, 5 per esecuzione di test che passa, 3 per subagente finito), lo tiene nello store della mod e lo riferisce. La finestra mostra il livello e festeggia un nuovo livello o stadio.
- `3c26ce4` (2026-12-07) "feat: report Narsil's mood under narsil-pet's rules". Ogni sessione segue ciò che fa Claude e riferisce l'umore quando cambia.
- `c35ec8e` e `f03325a` (2026-12-07) riferiscono all'hub il riempimento del contesto e la cache del prompt di ogni sessione ed elencano ogni conversazione con il suo stato, contesto e cache.
- `0cac797` (2026-12-04) "feat(app): show the plan's 5-hour and weekly limits at the top". Il suo messaggio dice che per ogni limite vale la lettura più alta del periodo corrente.
- `acc1c02` (2026-12-13) "fix(app): check the shape of Narsil's experience before it reaches her drawing". È per questo che `level.js` ricontrolla i numeri.

## Codice di riferimento

Questi estratti sono citati così come sono da [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT).

Da `hooks/xp.ts`, i tre guadagni e gli stadi:

```ts
export const XP_GAIN = {
  turn: 10,
  tests: 5,
  agent: 3,
} as const

// Narsil grows up in stages: the first level of each, from the hatchling (stage 1) to the grown serpent (stage 5).
export const STAGE_FROM = [1, 5, 10, 20, 35] as const

export function stageOf(level: number): number {
  return STAGE_FROM.filter((from) => level >= from).length || 1
}
```

Da `hooks/mood.ts`, gli strumenti le cui chiamate non sono lavoro per lei:

```ts
// The main conversation's task list: keeping it is no work she acts out.
const QUIET_TOOLS = new Set([
  'TodoWrite',
  'TaskCreate',
  'TaskUpdate',
  'mcp__ccd_turn__update_plan',
  'mcp__ccd_turn__wrap_up',
])
```

Da `hooks/usage.ts`, quando la cache diventa fredda:

```ts
export function cacheField(requestAt: number, minutes: number): CacheField {
  return { endsAt: requestAt + minutes * 60_000, minutes }
}
```

Da `app/renderer/level.js`, il testo in alto nella finestra:

```js
export const levelText = (xp) => `⭐ Nivel ${xp.level} · ${xp.into}/${xp.needed} XP`
```

## Errori comuni e come testarlo

- **Mettere le regole nell'hook.** XP, livelli e umori sono puri in `xp.ts` e `mood.ts`. L'hook si limita ad alimentarli.
- **Pagare un turno con lavoro in corso.** Un turno che si ferma con attività in background ancora in corso non è finito. Mostra `running` e non guadagna niente.
- **Lasciare che i subagenti la muovano.** Solo le chiamate della conversazione principale fissano il suo umore. Le chiamate di un subagente la farebbero saltare da una parte all'altra.
- **Contare come lavoro le chiamate dell'elenco di attività dell'app.** Stanno nell'elenco silenzioso.
- **Fidarsi di un numero conservato.** Il valore di qualsiasi versione passa per `xpOf`. La finestra ricontrolla la forma prima di disegnare.
- **Confondere la durata della cache.** La cache di un abbonamento dura un'ora e quella di una chiave API cinque minuti. Una conversazione al lavoro non ne mostra.
- **Spostare le righe a ogni cambio.** Una riga tiene il posto che ha ottenuto quando è entrata la prima volta.

Per testare, `claude plugin test .` esegue `hooks/xp.test.ts`, `hooks/mood.test.ts` e `hooks/usage.test.ts`. Il lato della finestra si esegue con `node --test --test-timeout=8000 app/test/*.test.mjs`. Provalo a mano: chiedi a Claude di leggere un file e guardala recitare `reading`, poi esegui i tuoi test e vedi l'XP crescere di 5 quando passano.

## Per andare oltre

- L'arte dello sprite viene da `tools/port-narsil-sprite.mjs` e `tools/narsil-loop.mjs`, che trasformano video di 8 secondi in piccoli loop. Gli stadi 1 e 2 hanno i loop più nitidi dell'autore stesso.
- Aggiungi un sesto guadagno, per esempio una pull request fusa, e decidi da dove viene il suo evento.
- Confronta la barra del contesto con l'anello del contesto sulla mappa mentale (guida [5](/it/mods/mastermind/mind-map/)): quale dei due dovrebbe avvisarti per primo?
- La guida [17](/it/mods/mastermind/keys-and-privacy/) chiude il percorso con le chiavi e ciò che lascia il tuo computer.
