---
title: Les rapports de session
description: 'Ce que chaque session Claude Code dit au hub, à quelle fréquence, comment son état se déduit des tours, et pourquoi seuls de courts libellés quittent la session.'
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

## Ce que ça fait

Chaque conversation Claude Code qui a le mod se rapporte au [hub](/fr/mods/mastermind/the-hub/). Le rapport est ce qui fait apparaître la conversation dans la liste de la fenêtre, avec un état, un nom, le niveau de remplissage de son contexte et ce qu’elle attend. Sans lui, la fenêtre n’aurait rien à montrer.

Un rapport dit, en bref : qui est cette session, où elle s’exécute, si elle travaille, est terminée, vous attend, est au repos ou en erreur, et, quand ils sont connus, les faits supplémentaires que lit le panneau des avertissements (limites d’utilisation, vérifications des pull requests, une branche en retard, les étapes du plan).

Le README donne le rythme : le mod « reports the session every 5 seconds and at each turn's start and end » (rapporte la session toutes les 5 secondes, et au début et à la fin de chaque tour). Les états sont `working` pendant un tour, puis `done`, `error` ou `idle`, et `waiting` pendant qu’elle vous attend. Le tour d’un sous-agent ne compte pas.

Vous voyez le résultat dans la fenêtre sous la forme du mot d’état de chaque ligne de conversation. Les mots sont en espagnol, comme dans la fenêtre : TRABAJANDO (« au travail »), TE NECESITA (« a besoin de vous »), TERMINADA (« terminée »), PARADA (« arrêtée ») et ERROR.

## Comment ça marche à l’intérieur

### Le rapport lui-même

`report` dans `hooks/register.tsx` construit un objet et l’envoie par `POST /sessions` au hub. Son cœur est :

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

- `sessionId` est l’identifiant de la conversation dans l’application de bureau Claude, lu dans la variable d’environnement `CLAUDE_CODE_HOST_SESSION_ID`. Le code n’accepte que `local_` suivi d’au plus 64 lettres, chiffres ou tirets. Hors de l’application, un tel identifiant n’existe pas, donc la session ne se rapporte pas et n’apparaît pas dans la fenêtre.
- `cwd` est le dossier où elle s’exécute, et `title` est le dernier nom de ce dossier. Le mod relit le dossier à chaque battement, puisque l’application démarre une conversation dans une session de réserve puis la déplace vers le projet.
- `status` est l’un de `error`, `waiting`, `working`, `done`, `idle`.
- `mood` et `xp` sont ceux de Narsil ; le [guide des niveaux et de l’humeur](/fr/mods/mastermind/narsil-levels-and-mood/) les couvre.
- `warningsFields` ajoute ce qui est connu : `role` (`orchestrator`), le modèle et l’effort de la dernière étape, les `limits` d’utilisation, `context`, `cache`, l’état du dernier `report`, `paused`, `running`, une `suggestion`, une `approval` qu’attend l’application Claude, `ci`, `branch`, `prs`, les `steps` du plan et les propres `notes` de Claude. Chacun est omis quand il est inconnu.

Le hub ne fait pas confiance au corps. Chaque champ facultatif passe par une vérification dans `hub/registry.mjs` (`SESSION_FIELDS`) : un champ de mauvaise forme est écarté et la session est gardée. Un `status` ou un identifiant de session invalide est refusé avec `400`.

### Comment l’état est déduit

Pas depuis le moteur. Les propres notes du mod dans `odd/tasks/mod-bridge.md` en expliquent la raison : « a test cannot raise `session.state` (only the engine does), so the status comes from `turn.start`, `turn.complete` and the mod's own asks » (un test ne peut pas faire monter `session.state`, seul le moteur le fait, donc l’état vient de `turn.start`, de `turn.complete` et des propres demandes du mod). La fonction est courte :

```ts
function status(): Status {
  if (openAsks > 0) return 'waiting'
  if (isTurnRunning || (outcome === 'done' && background > 0)) return 'working'
  return outcome
}
```

Lisez-la dans l’ordre :

1. **L’attente l’emporte.** Tant qu’une autorisation ou une question de cette session est ouverte dans le hub, la session est `waiting`, quoi qu’il en soit du reste.
2. **Au travail** pendant qu’un tour s’exécute. Aussi après une réponse qui a laissé un travail d’arrière-plan en cours, jusqu’à ce qu’un tour se termine sans aucun.
3. Sinon, ce à quoi le dernier tour a abouti : `outcome`. À `turn.complete`, il devient `done` pour une réponse, `idle` pour un tour interrompu et `error` pour tout le reste.

Le tour d’un sous-agent se termine à l’intérieur de celui de la session, donc `turn.complete` retourne tôt pour lui et ne change rien. Le test « a subagent's turn does not change the session's status » (le tour d’un sous-agent ne change pas l’état de la session) le fixe.

### Le battement

`BEAT_MS` vaut 5000. `$.clock.every(BEAT_MS, ...)` démarre à `session.start` et, à chaque fois, le mod :

1. relit le dossier de la session ainsi que le modèle et l’effort choisis dans la fenêtre ;
2. fait son rapport ;
3. soumet les prompts dictés qui attendent dans le hub (le [guide du chat](/fr/mods/mastermind/chat-and-prompts/) en parle) ;
4. applique vos approbations d’idées, quand il y en a ;
5. lit le dépôt (pull requests, branche) en arrière-plan, au plus toutes les deux minutes (`REPO_EVERY_MS`), parce que `gh` et `git ls-remote` interrogent GitHub.

Entre deux battements, un rapport part aussi tout de suite quand quelque chose change : un tour commence ou se termine, l’humeur de Narsil change, ou Claude appelle `set_warnings`. Le commentaire sur `setMood` dit « the same one again sends nothing, so streaming text reports once » (la même humeur de nouveau n’envoie rien, donc le texte en flux ne fait qu’un rapport).

### Quand le hub ne vous connaît pas

Si l’envoi échoue, le mod appelle `ensureHub` et renvoie. Le hub répond `201` la première fois qu’il entend parler d’une session et `204` ensuite. Un `201` alors que la session était déjà connue veut dire que le hub a redémarré, ou que la fenêtre a retiré la session. Dans les deux cas, le mod reconstruit le chat à partir des propres messages de la conversation (`$.session.messages`), les 200 plus récents, de sorte que le chat survit à un redémarrage du hub.

Une session silencieuse depuis une heure est abandonnée par le hub, et la fenêtre peut aussi en retirer une elle-même. Une session retirée réapparaît à son prochain rapport.

### La ligne STATUS

L’accord de travail et le format de rapport que le mod place dans le prompt système d’une session (chaque conversation les reçoit ; l’orchestrateur a ses propres règles) demandent à Claude de commencer un rapport par une ligne `STATUS:`. Le mod la lit dans la réponse avec une seule expression régulière, dans `hooks/boss/register.ts` :

```ts
const REPORT_STATUS = /^\s*STATUS:\s*(plan|working|needs-decision|blocked|done)\b/m
```

Il ne regarde que les 400 premiers caractères de la réponse (`reportStatus` les découpe). La valeur part avec le rapport suivant sous le nom `report`, jusqu’à votre prochain message. C’est ainsi que le panneau des avertissements peut montrer « une session qui attend une décision, ou bloquée ». Le hub n’accepte que ces cinq mots.

### Ce qui quitte la session, et ce qui ne la quitte pas

C’est la règle de confidentialité, et le README l’énonce clairement pour la carte mentale : « the hub gets a station and a short label (a file's name, the description Claude gave a command or an agent, a web address's host), never a command, a file's contents, a search pattern or a query; an MCP tool shows its name only » (le hub reçoit une station et un court libellé : le nom d’un fichier, la description que Claude a donnée à une commande ou à un agent, l’hôte d’une adresse web ; jamais une commande, le contenu d’un fichier, un motif de recherche ou une requête ; un outil MCP ne montre que son nom).

Le même soin s’applique au plan : « Only the steps' own short texts leave the session, never a subagent's or a session's brief » (seuls les courts textes propres aux étapes quittent la session, jamais le cahier d’un sous-agent ou d’une session). Les lectures du dépôt sont `gh pr view`, `gh pr list` et `git ls-remote`, « only read: nothing is fetched or changed » (en lecture seule : rien n’est récupéré ni modifié).

Une chose quitte bien la session en entier : ce qu’une autorisation vous demande d’approuver, parce qu’un oui approuve tout. `permissionSummary` dans `hooks/label.ts` garde jusqu’à 2 000 caractères, et quand le texte n’y tient pas, il ne renvoie rien et « the native prompt then decides, never a voice that heard part of it » (c’est l’invite native qui décide alors, jamais une voix qui n’en a entendu qu’une partie). Le [guide des autorisations](/fr/mods/mastermind/permissions-and-questions/) y revient en détail.

## Le construire avec Claude

L’exercice : une session qui se rapporte à un serveur local, avec un état calculé à partir de ses propres tours.

### Un prompt à utiliser

Le prompt suivant a été écrit pour ce guide à titre de suggestion. Ce n’est pas le prompt de l’auteur ou de l’autrice.

> Dans mon mod Claude Code, ajoute `hooks/report.ts` qui rapporte la session à un serveur local à `http://127.0.0.1:47291/sessions` avec `$.http.fetch`. Garde quatre variables de module : `isTurnRunning`, `openAsks`, `outcome` (`'done' | 'error' | 'idle'`, valant `'idle'` au départ) et l’identifiant de session lu avec `$.env.get('CLAUDE_CODE_HOST_SESSION_ID')`. Écris `status()` : `waiting` si `openAsks > 0`, `working` si un tour s’exécute, sinon `outcome`. Mets-les à jour dans `turn.start` et `turn.complete`, en ignorant les tours où `e.agentId` est défini (sous-agents). Fais un rapport à `session.start`, au début et à la fin de chaque tour, et toutes les 5 secondes avec `$.clock.every`. Ne laisse jamais un fetch échoué lancer une exception dans la session. Consulte `plugin-authoring` pour les noms des hooks et la forme des événements ; ne les invente pas. Écris des tests avec `claude plugin test .` pour : l’état suit les tours, le tour d’un sous-agent ne change rien, et un hub arrêté ne casse jamais le tour.

### Ce qu’il faut vérifier dans la réponse de Claude

1. `status()` est une fonction pure de trois variables, avec l’ordre waiting, working, outcome.
2. Les tours de sous-agents sont ignorés dans les deux hooks, en vérifiant `e.agentId`.
3. Chaque appel au serveur est enveloppé de façon qu’un serveur arrêté se résolve en « pas ok », jamais en rejet.
4. Le corps du rapport porte un nom de dossier et un état, pas du texte de commande ni du contenu de fichiers.
5. L’identifiant de session est validé avant d’être utilisé : un motif comme `^local_[A-Za-z0-9-]{1,64}$`.

Si une vérification échoue, dites à Claude ce que vous voyez : « la session reste `working` après la fin d’un sous-agent ».

### Comment l’auteur l’a demandé

Celle-ci est consignée. L’étape 3 du plan dans `docs/project/PROJECT.md`, celle que ce guide couvre, dit :

> "Mod en cada sesión: reporta al hub el estado, las llamadas a herramientas para el mapa, los permisos y las preguntas; recibe del hub las decisiones de tool.check, las respuestas a AskUserQuestion y los prompts dictados."

Traduction en français : un mod dans chaque session : il rapporte au hub l’état, les appels d’outils pour la carte, les autorisations et les questions ; il reçoit du hub les décisions pour `tool.check`, les réponses à `AskUserQuestion` et les prompts dictés.

Le journal de tâches `odd/tasks/mod-bridge.md` la cite comme sa spec S1 et consigne le début de la session comme L1 : « Vamos con el paso 3 » (« Allons-y avec l’étape 3 »). Sa spec S3 fixe la règle que ce guide explique : « The mod reports its session (`POST /sessions`) with status `working`, `waiting`, `done`, `error` or `idle`, from `turn.start`, `turn.complete` (subagents' ignored) and its own open asks, plus a heartbeat. » (Le mod rapporte sa session par `POST /sessions` avec l’état `working`, `waiting`, `done`, `error` ou `idle`, d’après `turn.start`, `turn.complete` (ceux des sous-agents ignorés) et ses propres demandes ouvertes, plus un battement.) Cette phrase est la lecture de l’étape par l’agent ; les mots consignés de l’auteur ou de l’autrice sont l’étape elle-même.

#### Reconstitution à partir de l’historique des commits

D’après `git log -- hooks/register.tsx` dans narsil-mastermind :

- `63ce87c` (2026-12-03) "feat(mod): start the hub and report the session's status".
- `e8dc4ac` (2026-12-03) "feat(mod): report every tool call to the work map".
- `0c6df2e` (2026-12-04) "feat(hub): report what Warnings reads from every session".
- `c35ec8e` (2026-12-07) "feat: report each session's context fill and prompt cache to the hub".
- `d5e92cf` (2026-12-09) "feat: rebuild a conversation's chat from its own messages when the hub has none".

## Code de référence

Cité tel quel depuis [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Depuis `hooks/register.tsx`, le rythme et l’état :

```ts
const BEAT_MS = 5000
...
function status(): Status {
  if (openAsks > 0) return 'waiting'
  if (isTurnRunning || (outcome === 'done' && background > 0)) return 'working'
  return outcome
}
```

Depuis `turn.complete` dans le même fichier, comment un tour terminé fixe le résultat et récupère la ligne STATUS :

```ts
    outcome = e.reason === 'answer' ? 'done' : e.reason === 'aborted' ? 'idle' : 'error'
    ...
    lastReport = e.isAborted ? undefined : reportStatus(e.answer)
```

Depuis `hub/registry.mjs`, quelques-uns des champs que le hub accepte et la façon dont il les limite :

```js
const STATUSES = new Set(['error', 'waiting', 'working', 'done', 'idle'])
// What comes first in the list: an error, then what needs you, then what works.
const PRIORITY = { error: 0, waiting: 1, working: 2, done: 3, idle: 4 }
// A session silent this long is dropped: long enough for one the app put to sleep.
const SESSION_FORGET_MS = 60 * 60_000
```

## Erreurs fréquentes et comment tester

- **Prendre l’état d’une seule source.** L’attente dépend des demandes, le travail des tours et du travail d’arrière-plan, et terminé ou erreur du dernier tour. Combinez-les dans une seule fonction.
- **Laisser le tour d’un sous-agent terminer le tour de la session.** Les deux hooks doivent regarder `agentId`.
- **Ne rapporter qu’au battement.** Un tour qui commence et se termine entre deux battements ne s’afficherait jamais. Rapportez aussi aux bords du tour.
- **Laisser un rapport échoué casser le tour.** Chaque rapport est `.catch(() => undefined)`.
- **Tout envoyer.** Un rapport qui porterait des commandes ou du contenu de fichiers les mettrait dans un serveur que d’autres programmes locaux peuvent essayer d’atteindre. Envoyez une station et un court libellé.

Pour tester, les tests du mod couvrent chaque règle avec le kit de test : « a new session reports itself to the hub as idle, with the stored token », « the status follows the turns: working, then done, error or idle », « a subagent's turn does not change the session's status », « an answer that leaves background work running keeps the session working until a turn ends without any » et « the session beats every 5 seconds ». Côté hub : « a session reports itself and the list puts what needs you first » et « a malformed Warnings field is dropped and the session kept ». Lancez-les avec `claude plugin test .` et `node --test --test-timeout=8000 hub/server.test.mjs`.

## Pour aller plus loin

- Comparez l’objet `report` avec `SESSION_FIELDS` dans `hub/registry.mjs` champ par champ. Les limites du hub (jusqu’à 12 étapes, jusqu’à 10 notes, jusqu’à 5 limites d’utilisation) font partie du contrat.
- La [fenêtre](/fr/mods/mastermind/the-window/) est l’autre bout de ces rapports : elle lit la liste une fois par seconde (`POLL_MS` dans `app/renderer/app.js`) et dessine une ligne pour chacune.
- Pour voir ce que le mod classe à partir d’un appel d’outil sans l’envoyer, lisez `hooks/map/classify.ts` ; le [guide de la carte mentale](/fr/mods/mastermind/mind-map/) s’en sert.
