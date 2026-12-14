---
title: Cos'è Narsil Mastermind
description: "Le tre parti di Narsil Mastermind (la mod, l'hub e la finestra), come installarlo e quali delle mod precedenti dell'autore sostituisce."
route: mastermind
order: 1
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: .claude-plugin/plugin.json
  - repo: mastermind
    path: .claude-plugin/marketplace.json
  - repo: mastermind
    path: hooks/hooks.json
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: odd/tasks/retire-boss-idea.md
---

## Cosa fa

Narsil Mastermind è un assistente vocale per Claude Code, per una sola persona su Windows. Le prime righe del README dicono a cosa serve: da una sola finestra orchestra il lavoro tra più repository, facilita i progetti e approva i permessi e risponde alle domande di Claude a voce. Tutto il lavoro avviene ancora in Claude Code, con il tuo abbonamento a Claude. Mastermind non aggiunge un modello proprio per il lavoro e non chiede nessuna chiave API di Anthropic.

Ha tre parti, e la tabella della struttura del README dice dove vive ciascuna:

| Parte       | Dove                        | Cosa fa                                                                                                                      |
| ----------- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| La mod      | `.claude-plugin/`, `hooks/` | Gira dentro ogni sessione di Claude Code e la riferisce, aspetta la tua decisione su permessi e domande, invia ciò che dici. |
| L'hub       | `hub/server.mjs`            | Un server locale per computer, solo su `127.0.0.1`. Le mod riferiscono a lui e la finestra legge da lui.                     |
| La finestra | `app/`                      | Un'app Electron: la mappa mentale in diretta, i pannelli, la chat, una scheda per ogni permesso o domanda e la voce.         |

Le guide successive le prendono una per una: [l'hub](/it/mods/mastermind/the-hub/), [i resoconti di sessione](/it/mods/mastermind/session-reports/) (ciò che invia la mod) e [la finestra](/it/mods/mastermind/the-window/). Il resto del percorso copre le funzionalità che stanno sopra: la [mappa mentale](/it/mods/mastermind/mind-map/), la [chat](/it/mods/mastermind/chat-and-prompts/), [permessi e domande](/it/mods/mastermind/permissions-and-questions/), la voce ([l'orecchio](/it/mods/mastermind/the-ear/), la [dettatura](/it/mods/mastermind/dictation/), la [lettura ad alta voce](/it/mods/mastermind/reading-aloud/), [approvare a voce](/it/mods/mastermind/approving-by-voice/)), i [progetti](/it/mods/mastermind/projects/), l'[orchestratore](/it/mods/mastermind/orchestrator/), [piano e avvisi](/it/mods/mastermind/plan-and-warnings/), le [vulnerabilità](/it/mods/mastermind/vulnerabilities/), [i livelli e l'umore di Narsil](/it/mods/mastermind/narsil-levels-and-mood/) e [chiavi e privacy](/it/mods/mastermind/keys-and-privacy/).

### Cosa sostituisce

Mastermind ora porta le funzionalità delle mod precedenti dell'autore, che sono state ritirate. Le regole dell'orchestratore (`/orquestar`) e il facilitatore di progetti (`/idea`) sono nelle guide [orchestratore](/it/mods/mastermind/orchestrator/) e [progetti](/it/mods/mastermind/projects/). La mappa mentale, le vulnerabilità, i livelli di Narsil, l'elenco delle conversazioni e l'ascoltatore della voce sono nelle guide [mappa mentale](/it/mods/mastermind/mind-map/), [vulnerabilità](/it/mods/mastermind/vulnerabilities/), [i livelli e l'umore di Narsil](/it/mods/mastermind/narsil-levels-and-mood/) e [l'orecchio](/it/mods/mastermind/the-ear/).

Se accanto a Mastermind è ancora installata una mod precedente che offre anch'essa `/idea` e `project_mode`, entrambe rispondono agli stessi comandi. Disinstallala.

## Come funziona dentro

### Una sessione, una mod, un hub

Ogni conversazione di Claude Code carica la mod. La mod non disegna niente. Invia all'hub ciò che succede nella sua sessione e applica ciò che l'hub le restituisce. La finestra non parla mai con Claude Code; parla con l'hub. Questa separazione è l'intero progetto:

```text
Claude Code session ──(mod)──▶ hub on 127.0.0.1 ◀── window (Electron)
   many of them                one per computer          one
```

Poiché l'hub è un solo processo per computer, una sola finestra può mostrare tutte le conversazioni insieme, e una conversazione continua a funzionare quando la finestra è chiusa.

### Cosa fa la mod in ogni sessione

Lo elenca il README, e le intestazioni vale la pena leggerle come una mappa delle funzionalità. Ogni sessione:

- avvia l'hub se non è attivo, e riferisce la sessione ogni 5 secondi;
- trasforma ogni chiamata a uno strumento in un'operazione sulla mappa mentale della sessione;
- alimenta la chat con i tuoi messaggi e le risposte di Claude;
- aspetta il tuo sì o no su permessi e domande finché la finestra è aperta;
- invia i prompt che detti, come se li avessi digitati;
- riferisce ciò che legge il pannello Avvisi: i limiti di utilizzo, lo stato del resoconto, i controlli delle pull request.

### Installazione

Il README dà una sola riga, da eseguire in Claude Code, su Windows, con Node.js installato:

```text
/plugin install narsil-mastermind --marketplace davshn/narsil-mastermind
```

Questo ti dà la mod e l'hub. La finestra è un passo a parte: richiede Electron, node-pty e xterm.js, installati una volta accanto alla mod, e poi avviati.

```text
cd app
npm install
npm start
```

Il README aggiunge che se npm lascia fuori il binario di Electron, `node node_modules/electron/install.js` lo scarica. Una conversazione dell'app Claude apre la finestra da sola quando Electron è installato accanto alla mod; la [guida della finestra](/it/mods/mastermind/the-window/) dice quando. Per controllare l'installazione, scrivi `/mastermind` in una sessione: risponde se l'hub è attivo.

### Solo Windows

La mod avvia l'hub tramite PowerShell, la finestra legge lo schermo su cui sta l'app Claude con uno script PowerShell, e la voce usa il riconoscitore vocale di Windows. Il codice lo verifica: `hooks/hub.ts` ritorna senza avviare niente a meno che `OS` dell'ambiente sia `Windows_NT`. La scheda del progetto lo dice con parole sue, come "Solo yo, en mi PC con Windows" ("Solo io, sul mio PC con Windows").

### Chi decide cosa

Il README e la scheda stabiliscono le regole che danno forma a ciò che vedrai nelle altre guide:

- Aprobar por voz "exige una palabra de confirmación distinta y leer en voz alta qué se aprueba": approvare a voce richiede una parola di conferma distinta e che l'app legga ad alta voce cosa si sta approvando.
- L'hub è locale, e rifiuta ogni richiesta senza il suo token.
- L'orchestratore non fa mai push, non apre una pull request né fa merge senza di te.

## Costruiscila con Claude

L'esercizio utile per questa prima guida è lo scheletro: un plugin di Claude Code che si carica in ogni sessione. Chiedi a Claude la versione più piccola della mod, e leggi la risposta confrontandola con i file manifest di Mastermind.

### Un prompt che puoi usare

Il prompt seguente è stato scritto per questa guida come suggerimento. Non è il prompt dell'autore.

> Crea un plugin di Claude Code chiamato `my-assistant` nella cartella `E:\Projects\my-assistant`. Servono `.claude-plugin/plugin.json` (nome, versione, descrizione, autore, licenza MIT), un `.claude-plugin/marketplace.json` che elenchi il plugin con `"source": "./"` e un `hooks/hooks.json` che carichi un solo modulo, `./register.tsx`. Il modulo registra un comando slash `/my-assistant` che risponde con una riga di testo. Prima di scrivere qualsiasi cosa, controlla la skill `plugin-authoring` per l'API esatta di hook e comandi; non inventare chiamate. Poi mostrami come installarlo dal marketplace locale e come eseguire il suo test con `claude plugin test .`.

### Cosa controllare nella risposta di Claude

1. Il manifest del plugin e il file del marketplace sono due file separati, e la voce del marketplace punta alla cartella del plugin con `"source": "./"`.
2. `hooks/hooks.json` elenca i moduli sotto una chiave `modules` e il comando è registrato in `session.start`, non al momento dell'import.
3. La risposta del comando slash torna come `{ text }`, come fa `/mastermind` di Mastermind.
4. Niente ha bisogno di una rete, di una chiave o di un server per questa prima versione.
5. Il comando di installazione nomina un marketplace, come in `--marketplace owner/repo`, e Claude non si inventa flag.

Se qualcosa non va, di' cosa hai visto: "il comando compare due volte nell'elenco", e lascia che Claude lo rintracci.

### Come l'ha chiesta l'autore

Questa è registrata. `docs/project/PROJECT.md` in narsil-mastermind contiene la scheda del progetto che l'autore ha scritto con il facilitatore. Il problema:

> "El trabajo está repartido en tres piezas: narsil-boss orquesta desde una conversación de texto, narsil-idea facilita proyectos desde otro mod, y la voz depende de que la app de Claude esté al frente. No puedo dirigir varias conversaciones ni aprobar permisos sin tocar el mouse."

In italiano: il lavoro è diviso in tre pezzi: narsil-boss orchestra da una conversazione di testo, narsil-idea facilita progetti da un'altra mod, e la voce dipende dal fatto che l'app di Claude sia in primo piano. Non posso dirigere più conversazioni né approvare permessi senza toccare il mouse.

E l'obiettivo:

> "Una sola app de escritorio de asistente de voz que reemplaza a narsil-boss y a narsil-idea: orquesta con las reglas de narsil-boss (...), facilita proyectos con las acciones de narsil-idea (...), escucha siempre, aprueba por voz los permisos y responde las preguntas de Claude. Todo el trabajo sigue ocurriendo en Claude Code con mi suscripción."

In italiano: una sola app desktop di assistente vocale che sostituisce narsil-boss e narsil-idea: orchestra con le regole di narsil-boss, facilita progetti con le azioni di narsil-idea, ascolta sempre, approva a voce i permessi e risponde alle domande di Claude. Tutto il lavoro continua a svolgersi in Claude Code, con il mio abbonamento. I puntini di sospensione segnano gli elenchi tra parentesi che qui sono stati lasciati fuori.

Il piano della scheda ha dieci passi numerati, dal passo 1, "Repo y esqueleto: repo narsil-mastermind con tres partes: el mod, el hub y la app Electron" (il repository e il suo scheletro: la mod, l'hub e l'app Electron), all'ultimo passo, che ritira le mod precedenti.

#### Ricostruzione dalla cronologia dei commit

I primi commit (2026-12-03) mostrano lo scheletro che entra come lo descrive la scheda: `9e8e71c` "chore: initial commit", `a49e294` "feat: add mod, hub and window skeleton" e `9515e24` "chore: add MIT license". L'hub, la mod e la finestra arrivano dopo come pull request separate.

## Codice di riferimento

Questi sono i veri manifest, citati così come sono da [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT).

`.claude-plugin/plugin.json`:

```json
{
  "name": "narsil-mastermind",
  "version": "0.1.0",
  "description": "A voice assistant for Claude Code: orchestrates sessions, facilitates projects and approves by voice from one window",
  "author": { "name": "Davshn" },
  "license": "MIT",
  "types": "./types/index.d.ts"
}
```

`.claude-plugin/marketplace.json`:

```json
{
  "name": "narsil-mastermind",
  "description": "Narsil Mastermind, a voice assistant for Claude Code",
  "owner": { "name": "Davshn" },
  "plugins": [{ "name": "narsil-mastermind", "source": "./" }]
}
```

`hooks/hooks.json`:

```json
{ "modules": ["./register.tsx"] }
```

Tutto ciò che fa la mod pende da quel solo modulo, `hooks/register.tsx`, che a sua volta registra il facilitatore di progetti, l'orchestratore e gli avvisi di Claude stesso. La voce `types` punta a un `types/index.d.ts` locale, così un editor conosce l'API del motore mentre scrivi gli hook.

## Errori comuni e come testarlo

- **Aspettarsi la finestra dopo la riga di installazione.** La riga di installazione dà la mod e l'hub. La finestra richiede una volta `npm install` e `npm start` in `app/`, a meno che una conversazione dell'app Claude non la apra per te.
- **Eseguirlo su un altro sistema.** L'hub e la finestra partono tramite PowerShell; su qualsiasi cosa che non sia Windows la mod non li avvia.
- **Installare le vecchie mod accanto e tenerle entrambe.** Se è ancora installata una mod precedente che offre anch'essa `/idea` e `project_mode`, entrambe rispondono. Disinstallane una.
- **Pensare che la finestra sia dove avviene il lavoro.** Non lo è. Chiuderla non ferma una sessione; significa solo che permessi e domande tornano al prompt abituale di Claude Code.

Per testare: in una sessione di Claude Code scrivi `/mastermind`. Con l'hub attivo risponde "Narsil Mastermind: the hub is up at 127.0.0.1:47290." (l'hub è attivo su 127.0.0.1:47290). Quando è spento dice che riparte al battito successivo. I test della mod si eseguono con `claude plugin test .` nel repository.

## Per andare oltre

- Leggi `docs/project/PROJECT.md` dall'inizio alla fine. È un esempio concreto di scheda di progetto: brief, idee con il loro stato (fatte, scartate, aperte), piano e prossimi passi.
- La guida successiva, [l'hub](/it/mods/mastermind/the-hub/), spiega il processo con cui parla tutto il resto: la sua porta, il suo token e perché rifiuta quasi tutte le richieste.
