---
title: L'orchestratore
description: "Come /orquestar fa dirigere a una conversazione il lavoro tra i tuoi repository con un accordo di lavoro, un formato di resoconto, lo strumento plan_usage e un freno alla spesa all'80 % dei limiti."
route: mastermind
order: 13
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/boss/rules.ts
  - repo: mastermind
    path: hooks/boss/register.ts
  - repo: mastermind
    path: hooks/boss/repo.ts
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/decisions/2026-12.md
  - repo: mastermind
    path: odd/tasks/orchestrator.md
---

## Cosa fa

Quando lavori su più repository, la parte difficile non è il codice. È ricordare quale attività sta dove, cosa ti aspetta e cosa non deve succedere senza di te. L'orchestratore è una conversazione che tiene tutto questo.

Scrivi `/orquestar` ("orchestra") in una conversazione qualsiasi e diventa l'orchestratore. Dirigi il lavoro tra i repository della tua cartella dei progetti, soprattutto a voce attraverso la finestra (guida [11](/it/mods/mastermind/approving-by-voice/)). L'orchestratore fa il lavoro da sé, nel repository di cui parla ogni attività e nel suo worktree. Avvia subagenti solo quando servono: parti indipendenti di un piano approvato che possono girare insieme, o letture abbastanza ampie da riempire la conversazione. Non apre mai un'altra conversazione.

| Comando            | Cosa fa                                     |
| ------------------ | ------------------------------------------- |
| `/orquestar`       | Fa di questa conversazione l'orchestratore. |
| `/orquestar salir` | Esce dalla modalità.                        |

`salir` significa "uscire". Lo strumento `orchestrator_mode` (`action`: `open` o `close`) è sempre elencato, quindi puoi chiederlo con parole tue. La modalità è conservata nello stato della sessione, quindi sopravvive a un ricaricamento. Aprirla porta la finestra su questa conversazione.

Con la modalità arrivano tre cose:

- **Le regole.** Il prompt di sistema le porta parola per parola, con il brief dei subagenti e il formato dei resoconti.
- **L'accordo di lavoro.** Ogni attività lo segue: prima il piano, un branch e un worktree, controlli prima di ogni push, e niente viene inviato, aperto come pull request o fuso senza di te.
- **`plan_usage`.** Uno strumento che dice quanto di ogni limite del piano è usato, quando si azzera e se il freno alla spesa si applica.

Le regole sono scritte per la configurazione dell'autore. Nominano `E:\Proyectos` come cartella che contiene i repository e scrivono nel testo le decisioni permanenti del proprietario. Usa la guida per imparare la forma, poi cambia quelle righe per la tua macchina.

## Come funziona dentro

Tutte le regole vivono in un solo file, `hooks/boss/rules.ts`. `hooks/boss/register.ts` attiva e disattiva la modalità e consegna il testo. `hooks/boss/repo.ts` legge il repository di ogni sessione per Avvisi (guida [14](/it/mods/mastermind/plan-and-warnings/)).

### Un accordo, tre canali

Le stesse nove regole raggiungono ogni conversazione, con piccole differenze su chi approva e dove vanno le idee. Il tipo nel codice è `Channel = 'orchestrator' | 'direct' | 'lead'`:

- **`lead`:** l'orchestratore stesso, che lavora direttamente per te in qualsiasi repository.
- **`orchestrator`:** una sessione di progetto avviata dall'orchestratore, il cui primo prompt inizia con `# Brief:`. Riceve l'accordo e il formato dei resoconti nel suo prompt di sistema.
- **`direct`:** qualsiasi conversazione apri tu. Riceve lo stesso accordo: approvi il suo piano nella conversazione, e lavora nel proprio worktree solo quando ne ha uno.

Così le regole restano in un solo posto. Le nove regole, in breve:

1. **Prima il piano.** Riferisci l'opinione e il piano con `STATUS: plan` e non cambiare niente finché non approvi.
2. **Git.** Mai commit su `main`. Lavora su un branch da un `main` aggiornato, nel suo worktree, con Conventional Commits e i controlli del progetto prima di ogni push. Un'attività, un branch, una pull request normale.
3. **Revisione di gentle-ai.** Hai approvato in anticipo la revisione indipendente per ogni candidato, quindi la sessione esegue subito la sua invocazione `granted`. Il push, la pull request e il merge seguono comunque la regola 4.
4. **Aspetta te prima di** fare push o aprire la pull request, cancellare ciò che non si può ricostruire, o cambiare qualcosa fuori dall'attività.
5. **Mai** aggiungere etichette alle pull request, fare merge, o toccare un repository di cui l'attività non parla.
6. **Gli artefatti** (codice, commenti, commit, pull request, documenti) sono in inglese. Le idee e le attività di Anduril sono in spagnolo.
7. **Idee e correzioni** notate fuori dall'attività vanno a te con `propose_idea`, e nel resoconto sotto `IDEAS`. Non agire su di esse.
8. **Quando hai finito,** torna su `main`.
9. **Pausa e ripresa** su richiesta: finisci il passo, riferisci `STATUS: blocked` e continua da `NEXT` più tardi.

### Il formato del resoconto

Ogni turno finisce con questo resoconto, e le sue prime due righe devono avere senso da sole, perché la finestra le legge ad alta voce per prime:

```
STATUS: plan | working | needs-decision | blocked | done
DECISION: <one question for the owner with its options, or "none">
SUMMARY: <two or three lines: what is true now>
DETAILS: <plan, changes, checks run with their results, branch and pull request>
IDEAS: <ideas or corrections outside this task, or "none">
NEXT: <what you do once the owner answers, or "nothing">
```

La finestra trasforma un resoconto in parlato con la decisione per prima (guida [10](/it/mods/mastermind/reading-aloud/)), e Avvisi mostra le sessioni il cui ultimo resoconto dice `needs-decision` o `blocked`.

### I subagenti ricevono le regole nel loro brief

Un subagente non riceve il prompt di sistema della mod. Perciò l'orchestratore incolla le regole dei subagenti in ogni brief, per intero: fai solo la tua parte, mai push né merge, esegui i controlli e riferisci ciascuno con il suo risultato, non cancellare mai ciò che non si può ricostruire, e quando la parte sembra sbagliata, fermati con `STATUS: needs-decision`. Il brief cita anche la richiesta del proprietario parola per parola e le regole del `CLAUDE.md` del progetto. L'orchestratore ne esegue al massimo quattro insieme, mai due nello stesso worktree, e controlla ogni diff ed esegue da sé i controlli prima di credere a un resoconto.

### Il freno alla spesa

`BRAKE_PERCENT` vale 80. Con `plan_usage` l'orchestratore legge i limiti di 5 ore e settimanale del piano a ogni resoconto e prima di avviare un subagente. Quando un limite qualsiasi raggiunge l'80 %, non avvia nessun nuovo subagente, finisce il passo in corso e riferisce `STATUS: blocked`, dicendoti quando il limite si azzera. `usageText` costruisce la risposta:

```ts
const verdict =
  braking.length > 0
    ? `The spending brake applies (${braking.map((limit) => LIMIT_NAMES[limit.kind] ?? limit.kind).join(' and ')} at or past ${BRAKE_PERCENT} %): start no new subagent, finish the step in progress and pause.`
    : `Every limit is under ${BRAKE_PERCENT} %.`
```

Il motore dà i limiti tramite `$.session.usage()` (`five_hour` e `seven_day`, con `percentUsed` e `resetsAt`). Su un piano senza limiti, `plan_usage` dice che non ne sono ancora noti. Il motore risponde a una registrazione di strumento con il solo strumento, quindi `plan_usage` resta elencato dopo la chiusura della modalità e lì rifiuta.

### Come la modalità raggiunge il prompt

Il motore accetta un solo hook `prompt.compose` senza corrispondenza per mod, quindi la sezione del facilitatore e quella dell'orchestratore passano per un solo hook, ciascuna protetta dalla propria modalità. Un test fissa insieme entrambe le sezioni. Un prompt dell'utente che inizia con `# Brief:` fa di una sessione una sessione di progetto.

### Le decisioni vivono in file

`docs/decisions/` contiene una riga datata per ogni decisione del proprietario su come funziona l'orchestratore, un file per mese. Le regole dicono all'orchestratore di aggiungere una riga solo per le decisioni sull'orchestratore stesso, e di proporla per l'accordo quando correggi qualcosa che dovrebbe valere per ogni attività.

## Costruiscila con Claude

Chiedi a Claude una modalità che cambi il prompt di sistema e offra uno strumento. L'idea che deve azzeccare è che le regole vengano da un'unica fonte, consegnata tramite un solo hook.

### Un prompt che puoi usare

Il prompt seguente è stato scritto per questa guida come suggerimento. Non è il prompt dell'autore.

> Nella mia mod di Claude Code `my-boss`, aggiungi una modalità orchestratore. `/orchestrate` la attiva e `/orchestrate leave` la disattiva; tieni la modalità in un atom. Metti le regole in un solo file, `rules.ts`, come una stringa con un accordo di lavoro (prima il piano, un branch per attività, niente inviato o fuso senza di me) e un formato di resoconto che chiuda ogni turno con `STATUS`, `DECISION`, `SUMMARY`, `DETAILS`, `IDEAS`, `NEXT`. Aggiungi quel testo al prompt di sistema tramite `prompt.compose` solo finché la modalità è attiva. Registra uno strumento `plan_usage` che legge `$.session.usage()` e dice, per i limiti di 5 ore e settimanale, quanto è usato e se qualcuno è all'80 % o più; rifiuta lo strumento fuori dalla modalità. Controlla ogni API con i tipi di plugin-authoring e testa che la sezione compaia solo finché la modalità è attiva.

### Cosa controllare nella risposta di Claude

1. Le regole sono una costante in un file, e la sezione viene aggiunta da `prompt.compose` solo finché la modalità è attiva.
2. La modalità sopravvive a un ricaricamento perché è conservata in un atom.
3. `plan_usage` restituisce la percentuale usata per ogni limite e dice se il freno dell'80 % si applica, con la parola "reset" quando sa quando.
4. Una sessione che non ha attivato la modalità non riceve nessun testo dell'orchestratore.
5. Il formato del resoconto è citato nelle regole, non riassunto.

Se un controllo fallisce, di' a Claude ciò che vedi: "le regole dell'orchestratore compaiono anche in una conversazione in cui non ho mai scritto il comando".

### Come l'ha chiesta l'autore

Questa è registrata. `docs/decisions/` e `odd/tasks/orchestrator.md` in narsil-mastermind conservano le parole.

#### Registrato: l'obiettivo e le decisioni

L'obiettivo del progetto in `docs/project/PROJECT.md` lo nomina: orchestrare con sessioni per progetto, un accordo di lavoro, resoconti, un freno alla spesa, pausa e ripresa, decisioni e Anduril.

Il log dei task (`orchestrator.md`, L1, 2026-12-04) registra l'ordine che ha avviato il passo: "Ya mergee, continúa con el paso 6" (ho già fatto il merge, continua con il passo 6). La sua S5 registra la scelta dell'autore su come attivare la modalità, "Modo con comando (Recomendado)" (modalità con comando, consigliata): un comando `/orquestar` e uno strumento `orchestrator_mode` "para pedirlo con palabras o por voz" (per chiederlo con le parole o a voce).

La decisione del 2026-12-10 ha cambiato come funziona l'orchestratore. L'autore ha scritto:

> "la otra opcion es hacer las tareas que requieran orquestacion en la conversacion principal y solo sugagentes cuando sea necesario (nunca abrir conversaciones nuevas ya que es un complique y no puedo manejarlo por voz)"

In italiano: l'altra opzione è fare le attività che richiedono orchestrazione nella conversazione principale e usare subagenti solo quando serve (mai aprire nuove conversazioni, dato che è una complicazione e non posso gestirla a voce). La stessa voce registra "asegurate que las reglas de mastermind se cumplan, no son opcionales" (assicurati che le regole di mastermind vengano rispettate, non sono facoltative).

Il freno alla spesa era un'idea adottata il 2026-11-27, registrata in `docs/decisions/2026-11.md`: "a spending brake at 80 % of the plan limits with written checkpoints" (un freno alla spesa all'80 % dei limiti del piano con punti di controllo scritti).

#### Ricostruzione dalla cronologia dei commit

- `e91db3e` (2026-12-04) "feat(mod): orchestrate with narsil-boss's rules from any session". La modalità, le regole e `plan_usage`.
- `0c6df2e` e `4d34c7a` (2026-12-04) riferiscono ciò che legge Avvisi da ogni sessione e lo disegnano.
- `f234a29` (2026-12-05) "feat(boss): give every conversation the working agreement and the report format".
- `6ca0837` (2026-12-10) "feat(orchestrator): work in its own conversation with subagents, never new sessions". Il suo messaggio ne dà il motivo: sotto Remote Control l'app Claude rifiuta di avviare una sessione in un'altra cartella, e il proprietario non può seguire altre conversazioni a voce.

## Codice di riferimento

Questi estratti sono citati così come sono da [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT).

Da `hooks/boss/rules.ts`, le costanti che segnano una sessione di progetto e il freno:

```ts
export const BRIEF_MARK = '# Brief:'

/** The 80 % of the spending brake, on any plan limit. */
export const BRAKE_PERCENT = 80
```

I tre canali:

```ts
type Channel = 'orchestrator' | 'direct' | 'lead'
```

La prima regola dell'accordo, come la costruisce il modello, con `approves` che cambia per canale:

```ts
1. **Plan first.** Before changing anything, report your opinion and plan, with \`STATUS: plan\`. Cover the approach, the files, the risks, and anything in the request that looks wrong or conflicts with the code. ${approves} If the plan changes materially later, stop and report again.
```

## Errori comuni e come testarlo

- **Aprire altre conversazioni.** Sotto Remote Control l'app lo rifiuta, e non puoi seguirle a voce. Fai il lavoro nella conversazione propria dell'orchestratore.
- **Due scrittori in un worktree.** Le regole lo vietano. Dai a ogni subagente il suo.
- **Credere a un resoconto.** L'orchestratore legge il diff ed esegue da sé i controlli prima di dirti che un'attività è finita.
- **Avviare un subagente oltre il freno.** Leggi `plan_usage` prima di avviarne uno, non dopo.
- **Subagenti senza le regole.** Un subagente non vede mai il prompt di sistema. Cita le regole nel suo brief.
- **Regole diverse in due posti.** Una sessione di progetto, una sessione diretta e l'orchestratore condividono un solo testo costruito da `agreementRules`. Una copia in un `CLAUDE.md` si allontana.
- **Lasciare i tuoi percorsi.** `E:\Proyectos` è quello dell'autore. Cambialo prima di condividere le regole.

Per testare, `claude plugin test .` esegue `hooks/boss.test.tsx` (la modalità, le sezioni, `plan_usage`, il brief) e `hooks/boss/repo.test.ts` (i parser che leggono `gh` e `git`). Durante il passo dell'orchestratore, il log ha contato 79 test della mod superati. Provalo a mano: scrivi `/orquestar`, chiedi una piccola attività e controlla che la prima risposta sia un resoconto che inizia con `STATUS: plan` e che non cambi niente prima che tu approvi.

## Per andare oltre

- Leggi la guida successiva, [14](/it/mods/mastermind/plan-and-warnings/), per ciò che i pannelli mostrano sulle sessioni che l'orchestratore dirige, e dove le sue idee aspettano la tua approvazione.
- Metti il freno alla spesa a una percentuale diversa e guarda quali test e testi devono cambiare.
- Aggiungi una regola tua all'accordo e annota il perché in `docs/decisions/`, con la data e le tue parole, come fa l'autore.
- Confronta con la guida [12](/it/mods/mastermind/projects/): il facilitatore dà forma a cosa costruire, l'orchestratore dirige come viene costruito.
