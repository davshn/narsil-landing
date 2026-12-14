---
title: Permessi e domande
description: "Come la mod aspetta la risposta della finestra ai permessi e alle domande di Claude senza limite di tempo finché la finestra è aperta, ripiega sul prompt abituale e tiene l'hub fuori portata."
route: mastermind
order: 7
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/register.tsx
  - repo: mastermind
    path: hooks/hub-guard.ts
  - repo: mastermind
    path: hooks/attachments.ts
  - repo: mastermind
    path: hooks/label.ts
  - repo: mastermind
    path: hooks/attachments.test.ts
  - repo: mastermind
    path: hooks/register.test.tsx
  - repo: mastermind
    path: app/renderer/asks.js
  - repo: mastermind
    path: app/renderer/cards.js
  - repo: mastermind
    path: hub/server.mjs
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: odd/tasks/mod-bridge.md
  - repo: mastermind
    path: odd/tasks/window.md
---

## Cosa fa

Claude Code ti chiede delle cose. Un permesso: "posso eseguire questo comando?" Una domanda: "quale opzione vuoi?" Normalmente ognuno ti aspetta nel terminale o nell'app Claude, e devi esserci.

Con Narsil Mastermind, finché la sua finestra è aperta, ogni permesso e ogni domanda di ogni sessione compare anche come una **scheda** sopra la mappa mentale. Una scheda di permesso mostra la sessione, lo strumento e tutto ciò che stai approvando, con `Permitir` ("Consenti") e `Denegar` ("Nega"). Una scheda di domanda mostra ogni domanda con le sue opzioni e un campo per un'altra risposta, e `Responder` ("Rispondi") diventa disponibile quando ogni domanda ha una risposta. Entrambe le schede dicono `sin límite` ("senza limite"): la sessione aspetta finché la finestra è aperta.

Tre cose da sapere:

- Puoi rispondere dalla scheda, senza limite di tempo. Può rispondere anche la voce, ed è [approvare a voce](/it/mods/mastermind/approving-by-voice/). Questa guida riguarda il lato che aspetta.
- Se la finestra si chiude, la sessione smette di aspettare e compare il prompt abituale di Claude. Con la finestra chiusa fin dall'inizio, il prompt abituale compare subito.
- Alcune chiamate non vengono mai offerte alla finestra: quelle che toccano l'hub stesso.

## Come funziona dentro

Aspetta la mod. La finestra risponde soltanto attraverso l'hub ([l'hub](/it/mods/mastermind/the-hub/)). Un permesso si decide nell'hook `classic.PermissionRequest`, una domanda in `tool.call`.

### Il permesso, passo per passo

L'hook scatta quando Claude Code sta per chiederti qualcosa, dopo che le sue regole e la sua modalità sono state applicate. L'ordine dei controlli della mod in `hooks/register.tsx` è:

1. **Un file allegato dalla finestra.** Un `Read` di un file nella cartella degli allegati è consentito senza chiedere. Vedi la regola degli allegati più sotto.
2. **Il riepilogo.** `permissionSummary` costruisce ciò che approveresti: per un solo comando di shell, il comando; per qualsiasi altra cosa, il nome dello strumento e tutto l'input come JSON. Se non sta in 2000 caratteri, non c'è riepilogo. Decide il prompt abituale, mai una finestra o una voce che ne ha visto una parte. Il commento dice perché: "a yes approves all of the input, so all of it is shown" (un sì approva tutto l'input, quindi se ne mostra tutto).
3. **Lo strumento delle domande.** `AskUserQuestion` ha un proprio permesso, che resta al prompt di Claude. Le sue risposte si chiedono in `tool.call`, quindi un consenso della finestra qui lo approverebbe senza risposta.
4. **La guardia dell'hub.** Una chiamata che nomina i file o la porta dell'hub stesso va al prompt abituale. Vedi sotto.
5. **L'attesa.** Solo ora gira `askByVoice`. Il nome è vecchio: serve la scheda e la voce allo stesso modo.

### L'attesa

`askByVoice` chiede all'hub se la finestra è aperta (`GET /window`). La finestra batte ogni 3 secondi, e l'hub la considera aperta per 10 secondi dopo il suo ultimo battito. Se non è aperta, la risposta è `undefined` e compare il prompt abituale.

Se è aperta, la mod invia la richiesta (ask) (`POST /asks`, con `openEnded: true`, che dice alla finestra che non c'è conto alla rovescia) e interroga l'hub a **turni di 25 secondi** (`GET /asks/<id>?wait=25000`, dato che l'hub risponde al massimo in 30 secondi). Tra un turno e l'altro controlla che la finestra sia ancora aperta e che il turno sia ancora in corso. Il ciclo si ferma quando succede una di queste cose:

- La richiesta riceve risposta.
- La finestra si chiude.
- Il turno finisce.

Qualunque cosa succeda, la richiesta viene ritirata con `DELETE /asks/<id>` in un `finally`. Mentre aspetta, la sessione riferisce `waiting`, quindi la riga della conversazione nella finestra dice `TE NECESITA` ("ha bisogno di te").

### Cosa conta come risposta

Decide solo una risposta semplice. Per un permesso la risposta deve essere esattamente `allow` o `deny`. Un rifiuto porta un motivo; se la risposta non ne ha, riceve `Denied by voice in Narsil Mastermind.` (negato a voce in Narsil Mastermind), e il Denegar della finestra invia `Denied from the Narsil Mastermind window.` (negato dalla finestra di Narsil Mastermind). Qualsiasi altra cosa, come una risposta di un'altra forma, un hub spento o lento, è `undefined`, e compare il prompt abituale. Un fallimento non diventa mai un consenso.

Per una domanda, le risposte devono coprire **ogni** domanda posta, ognuna con del testo, e nient'altro. La risposta torna come risultato dello strumento, `{ result: { questions, answers } }`, e la finestra di dialogo del motore non si apre mai. Una risposta a una domanda che nessuno ha posto, o una che ne lascia fuori una, apre il dialogo abituale.

### Cosa permette l'hub di rispondere

L'hub risponde a un permesso solo per una richiesta che porta la chiave della finestra (`POST /asks/<id>/reply`). Il solo token, che ogni sessione possiede, non risponde a niente e non mette in coda niente. Le mod firmano le loro richieste, e l'hub si dimostra nelle sue risposte, così un programma che ha preso la porta dell'hub mentre nessun hub girava non impara nessun token e non può rispondere al posto dell'hub. Una risposta senza la prova conta come un hub spento, e compare il prompt abituale.

Sono segreti locali, e nessuna guida qui ti chiede di digitarne uno:

- **Il token** si crea una volta, si conserva nello store della mod, e l'hub lo scrive in `hub.json` nella sua cartella di stato (`%LOCALAPPDATA%\narsil-mastermind` di default). Non lascia mai il computer. Il README non descrive un comando di rotazione.
- **La chiave della finestra** viene creata una volta dalla finestra e conservata cifrata per il tuo utente Windows (`window-key` nella cartella dati della finestra stessa). L'hub conserva solo il suo hash e la dimentica quando si chiude.
- Le chiavi dei servizi vocali sono un'altra faccenda: [chiavi e privacy](/it/mods/mastermind/keys-and-privacy/).

### La guardia dell'hub

`hooks/hub-guard.ts` esiste per un solo motivo. Con il token in `hub.json`, una sessione potrebbe chiedere all'hub i suoi stessi permessi. Quindi una chiamata il cui input nomina una qualsiasi di queste cose viene chiesta dal prompt di Claude stesso, mai tramite la finestra o la voce:

- `hub.json`.
- Lo store delle mod (`.claude\plugins\store`, dove si conserva il token).
- Un file nella cartella di stato dell'hub che non sia un allegato.
- La porta dell'hub su questo computer: `127.0.0.1:47290`, `localhost:47290` o `[::1]:47290`.

Il README dichiara il limite: la guardia "reads the input as written, so a path or address put together by a script is not seen." (legge l'input come scritto, quindi un percorso o un indirizzo composto da uno script non viene visto.) È una barriera contro il caso semplice, non contro uno script che costruisce il percorso.

### La regola degli allegati

I file che alleghi nella chat sono copie in una sola cartella. `hooks/attachments.ts` lascia che Claude faccia `Read` di un file lì senza chiedere, solo quando tutto questo è vero:

- Sta direttamente nella cartella degli allegati, non sotto né accanto.
- Il suo nome è solo lettere, cifre, punti, trattini e trattini bassi, come li scrive la finestra.
- Il percorso ha un'unità, nessun `..`, nessun flusso e nessun prefisso `\\?\`.
- Non è un nome di dispositivo Windows come `CON`, `NUL` o `COM1`.

Qualsiasi altro strumento su quella cartella, o qualsiasi altro file, viene chiesto come al solito. Il README ammette un limite: il controllo legge il percorso come scritto e non segue i link, quindi un link che qualcuno ha creato in quella cartella verrebbe letto anch'esso. Crearne uno è a sua volta un comando che Claude chiede.

## Costruiscila con Claude

Chiedi a Claude l'attesa, non un nuovo sistema di permessi. La parte difficile sono i percorsi di fallimento: ognuno deve finire nel prompt abituale.

### Un prompt che puoi usare

Il prompt seguente è stato scritto per questa guida come suggerimento. Non è il prompt dell'autore.

> Nel mio plugin di Claude Code `my-approvals`, nell'hook `classic.PermissionRequest`, chiedi al mio server locale se la mia finestra è aperta. Se lo è, invia il permesso (nome dello strumento e tutto l'input come testo, solo se è sotto i 2000 caratteri) e aspetta la risposta a turni di 25 secondi, senza limite di tempo complessivo, finché la finestra è ancora aperta e il turno è ancora in corso. Restituisci `{ decision: { behavior: 'allow' } }` solo quando la risposta è esattamente `allow`, e un rifiuto con un motivo solo quando è esattamente `deny`. In ogni altro caso, compreso un server fallito o lento, restituisci `next(e)` così compare il prompt di Claude stesso. Ritira sempre la richiesta alla fine. Salta la finestra per qualsiasi chiamata il cui input menzioni la porta del server stesso o il suo file di stato. Prima di scrivere qualsiasi cosa, controlla la skill `plugin-authoring` per l'API esatta degli hook; non inventare chiamate. Test: finestra chiusa, finestra che si chiude durante l'attesa, una risposta che non è né allow né deny, un server spento e un comando da 3000 caratteri.

### Cosa controllare nella risposta di Claude

1. L'hook restituisce un consenso solo per un `allow` letterale dal server. Tutto il resto restituisce `next(e)`.
2. Con la finestra chiusa, niente aspetta: il prompt abituale compare subito.
3. L'attesa ha turni più brevi del tetto del server, e controlla tra un turno e l'altro che la finestra sia aperta e il turno ancora in corso.
4. La richiesta viene ritirata in ogni percorso, compresi gli errori.
5. Un comando troppo lungo per essere mostrato per intero non viene mai offerto alla finestra.
6. Una chiamata che nomina la porta o il file del server stesso va al prompt abituale.
7. Per le domande, una risposta che ne lascia fuori una viene rifiutata.

Se un controllo fallisce, di' a Claude ciò che vedi: "una finestra chiusa lascia il permesso in attesa per 30 secondi".

### Come l'ha chiesta l'autore

Questa è registrata. `odd/tasks/mod-bridge.md` in narsil-mastermind conserva la decisione dell'autore nella sua specifica S5 e nel suo log L2. La prima versione era un'attesa con limite di tempo. L'opzione che l'autore ha scelto, come la cita il log dei task, dice:

> "Si la ventana está abierta, espera tu respuesta por voz hasta 30 s y después muestra el aviso nativo para que hagas clic. Sin ventana, muestra el aviso nativo de inmediato."

In italiano: se la finestra è aperta, aspetta la tua risposta a voce fino a 30 s e poi mostra il prompt nativo così puoi fare clic. Senza finestra, mostra subito il prompt nativo. La voce di log L2 (2026-12-04) registra la scelta come `"Si la 1"` ("Sì, la prima").

`odd/tasks/window.md` registra la scelta per le schede (L3, 2026-12-04): `"Mostrarlos con botones (Recomendado)"` ("Mostrarli con dei pulsanti (consigliato)"). I due vincoli dietro il lato vocale vengono dal brief in `docs/project/PROJECT.md`: "Aprobar por voz exige una palabra de confirmación distinta y leer en voz alta qué se aprueba." ("Approvare a voce richiede una parola di conferma distinta e leggere ad alta voce cosa si approva.") e "Ignora el audio de fondo." ("Ignora l'audio di fondo.")

#### Ricostruzione dalla cronologia dei commit

La regola dell'assenza di limite non è registrata come richiesta. È arrivata in due commit:

- `1d78e25` (2026-12-04) "feat: let questions wait for a spoken answer with no time limit". Il suo messaggio: "While the window is open, a session waits for the answer to Claude's question as long as it takes, asking the hub in 25 s rounds; it stops when the window closes or the turn ends."
- `c246f4b` (2026-12-06) "feat: let a permission wait for the window's card with no time limit".

La guardia è venuta dopo, come `06bb397` (2026-12-13) "fix(mod): ask calls on the hub's own files or port natively, never through the window". Le richieste firmate e la chiave della finestra sono arrivate lo stesso giorno: `21bb12d` (2026-12-13) "sign the mod's requests so a program on the hub's port gets no token and approves nothing" e `5d443e4` (2026-12-13) "take a reply or a message for a session only with the window's own key".

La regola degli allegati è `0213d73` (2026-12-07), e `8af071c` ha aggiunto "refuse device names".

## Codice di riferimento

Questi estratti sono citati così come sono da [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). La tua versione può essere diversa ed essere comunque giusta.

Da `hooks/register.tsx`, i turni dell'attesa:

```ts
for (;;) {
  const waited = await hubFetch($, `/asks/${id}?wait=${ASK_ROUND_MS}`, {
    timeoutMs: ASK_ROUND_MS + 5000,
  })
  state = waited.ok ? parse(waited.text) : undefined
  if (state?.status !== 'pending') break
  await $.clock.sleep(ROUND_PAUSE_MS).catch(() => undefined)
  if (turnsEnded !== turn || !(await isWindowOpen($))) break
}
```

Dallo stesso file, decide solo un consenso o un rifiuto letterale:

```ts
function permissionDecision(reply: Record<string, unknown>): Decision | undefined {
  if (reply.decision === 'allow') return { decision: { behavior: 'allow' } }
  if (reply.decision !== 'deny') return undefined
```

E l'ordine dell'hook, da `classic.PermissionRequest`:

```ts
if (summary === undefined || e.tool_name === 'AskUserQuestion') return next(e)
if (await namesHub($, e.tool_input).catch(() => true)) return next(e)
const voice = await askByVoice(
  $,
  { kind: 'permission', tool: e.tool_name, summary },
  permissionDecision,
).catch(() => undefined)
return voice ?? next(e)
```

Nota il `.catch(() => true)` sulla guardia: quando il controllo stesso fallisce, la chiamata viene trattata come se toccasse l'hub.

## Errori comuni e come testarlo

Vengono dal codice, dai suoi test e dalle scoperte del log dei task:

- **Tagliare un comando lungo.** Il log dei task registra un bug trovato dal suo verificatore indipendente: un comando oltre 2000 caratteri veniva tagliato in silenzio, "so a spoken yes approved what nobody heard" (così un sì detto a voce approvava ciò che nessuno aveva sentito). Ora non c'è riepilogo e decide il prompt abituale.
- **Aspettare con la finestra chiusa.** Controlla prima la finestra. Altrimenti una finestra chiusa ritarda ogni prompt.
- **Un'attesa che non finisce mai.** Controlla tra un turno e l'altro che la finestra sia aperta e il turno ancora in corso.
- **Trattare "non allow" come "deny".** Qualsiasi cosa che non sia una risposta letterale deve cadere nel prompt abituale.
- **Lasciare la richiesta nell'hub.** Ritirala in un `finally`.
- **Una domanda risposta a metà.** Richiedi una risposta per ogni domanda.
- **Aprire una via per rispondere ai tuoi stessi permessi.** Tieni le chiamate sui file e sulla porta dell'hub fuori dalla portata della finestra, e sappi che uno script può comunque costruire un percorso.

Per testare, `claude plugin test .` esegue `hooks/register.test.tsx` e `hooks/attachments.test.ts`. Leggi questi nomi: "a permission waits for its reply as long as the window is open, with no time limit", "a permission still unanswered when the window closes withdraws the ask and shows the native prompt", "a reply that is neither allow nor deny shows the native prompt", "with the window closed, the native prompt shows at once and no ask opens", "a permission too long to show whole goes to the native prompt, never to the voice", "a question still unanswered when the turn ends is withdrawn", "a program that took the hub's port gets no token, approves no permission and dictates no prompt" e "nothing outside the folder, below it, or reached by a trick counts as attached". Il log dei task dice anche cosa non è stato verificato in una sessione vera: se il prompt abituale resta nascosto durante l'attesa.

## Per andare oltre

- Approvare un permesso dicendo `Confirmo`, e cosa fa sì che l'audio di fondo non approvi niente: [approvare a voce](/it/mods/mastermind/approving-by-voice/).
- Alcuni prompt sono schede proprie dell'app Claude, come avviare una sessione in un'altra cartella. Gli hook non le vedono, quindi non vengono mai approvate a voce né dalla finestra. [La finestra](/it/mods/mastermind/the-window/) mostra cosa aspetta la sessione.
- Le chiavi dei servizi vocali e cosa lascia il computer: [chiavi e privacy](/it/mods/mastermind/keys-and-privacy/).
- La chat che sta accanto alle schede: [chat e prompt](/it/mods/mastermind/chat-and-prompts/).
