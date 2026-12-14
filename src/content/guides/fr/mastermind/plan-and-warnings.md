---
title: Plan, Warnings et Ideas
description: 'Comment se remplissent les panneaux Plan, Warnings et Ideas : étapes de update_plan, set_warnings, propose_idea, vérifications de CI, pull requests ouvertes et branche en retard, lus depuis git et gh.'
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

## Ce que ça fait

Trois panneaux répondent à trois questions sur la conversation que vous regardez : que fait-elle, que dois-je vérifier, et qu’a-t-elle remarqué que je voudrais peut-être garder.

- **Plan** montre la liste de tâches de la conversation : combien d’étapes sont terminées, puis chaque étape avec son état (terminée, en cours, en attente) et qui l’exécute : « Principal » (la conversation principale), « Sesión: … » (une session démarrée depuis elle) ou « Subagente: … » (un sous-agent). Tant que la conversation n’a pas d’étapes, Plan liste à la place les pull requests ouvertes de son dépôt. Celle de la branche est marquée « esta rama » (« cette branche ») et les brouillons « borrador » (« brouillon »). Un clic en ouvre une dans votre navigateur, ou vous dites « abre el PR 59 » (« ouvre la PR 59 »).
- **Warnings** rassemble tout ce qui demande vos yeux, le plus urgent d’abord.
- **Ideas** montre ce que Claude a proposé en dehors de sa tâche, avec un bouton pour approuver ou écarter chacune.

Warnings est construit à partir de trois sources, dans cet ordre :

1. Les sessions. Le frein de dépense pour chaque limite du forfait à 80 % ou plus, avec le moment de sa réinitialisation. Une session qui attend une autorisation ou une question, une décision (`needs-decision`), ou qui est bloquée. Les vérifications en échec d’une pull request. Une branche en retard sur sa branche par défaut.
2. **« Para revisar »** (« à vérifier ») : les avertissements que Claude garde pour cette conversation avec l’outil `set_warnings`.
3. **« Vulnerabilidades »** : les vulnérabilités connues du dépôt (guide [15](/fr/mods/mastermind/vulnerabilities/)).

Ideas montre trois choses. D’abord **« Por aprobar »** (« à approuver »), les idées que la conversation a proposées, chacune avec ✓ pour approuver et ✗ pour écarter. Ensuite les idées de la fiche de projet du dossier (guide [12](/fr/mods/mastermind/projects/)). Enfin **« En Anduril »**, les tâches ouvertes du projet dans Anduril, l’assistant de courrier et de calendrier de bureau de l’auteur ou de l’autrice, qui garde une liste de tâches appelée « Pendientes ». Une idée approuvée y va.

Un panneau dont une partie a changé brille un instant, et une longue liste défile à l’intérieur de son panneau.

## Comment ça marche à l’intérieur

Rien de tout cela n’est lu depuis la fenêtre. Le mod de chaque session le rassemble et l’envoie au hub avec son rapport (guide [2](/fr/mods/mastermind/the-hub/)), et la fenêtre dessine ce que le hub détient.

### Plan : suivre update_plan

L’application de bureau Claude a son propre outil de liste de tâches, `mcp__ccd_turn__update_plan`. Le mod suit ses appels dans `hooks/work/steps.ts`. L’entrée prend `items` (une nouvelle liste), `done` (les positions terminées), `start` (une position qui démarre) et `advance` (terminer l’étape en cours et démarrer la suivante). `applyPlan` est pur :

```ts
// update_plan takes up to 12 steps; a step's text is a short phrase.
export const STEPS_MAX = 12
export const STEP_TEXT_MAX = 200
```

Qui exécute une étape se décide d’après ce que fait la conversation principale pendant que l’étape s’exécute. Une étape qu’un élément confie à une session (son `session`), ou un appel `start_session`, marque une session. Un appel `Agent` marque un sous-agent. `handOver` l’écrit sur l’étape en cours. Une étape qu’une nouvelle liste garde par son texte conserve qui l’a exécutée. Le propre `update_plan` d’un sous-agent ne change rien. Seuls les courts textes des étapes quittent la session, jamais un cahier.

### Warnings : ce qu’un mod peut lire

Le mod lit le dépôt de chaque session au plus toutes les deux minutes et ne fait que le lire. Rien n’est récupéré ni modifié. D’après `hooks/boss/repo.ts` et le journal de tâches :

- La pull request de la branche, avec `gh pr view` : son numéro, les noms des vérifications en échec (jusqu’à 10) et combien sont en attente. Une vérification en attente seule ne dit rien.
- Les pull requests ouvertes du dépôt, avec `gh pr list --state open --json number,title,url,isDraft --limit 10`.
- La branche par défaut, avec `git ls-remote --symref origin HEAD`, comparée avec `git rev-list --count` à la branche. Quand les commits n’ont jamais été récupérés, le compte est inconnu et le panneau dit « no tiene lo último » (« elle n’a pas le dernier »).

Le frein de dépense n’a besoin d’aucune lecture du dépôt : chaque session envoie les limites du forfait, et la fenêtre garde la plus haute mesure de la période en cours pour chaque limite.

Le hub ne garde chaque champ que dans sa forme et jette le reste. Par exemple, `steps` sont jusqu’à 12 de `{ text, status, runner, by? }`, `notes` jusqu’à 10 textes de 300 caractères au plus, et `prs` jusqu’à 10.

### set_warnings : la propre liste de Claude

`set_warnings` est listé dans chaque session, et une section de chaque prompt système demande à Claude de la tenir à jour :

```ts
export const NOTES_MAX = 10
export const NOTE_TEXT_MAX = 300
```

Chaque appel remplace toute la liste, donc Claude l’appelle de nouveau quand l’un est réglé, et avec une liste vide quand il n’en reste plus. Les exemples d’avertissement du prompt sont un risque, une vérification en échec ou sautée, quelque chose de non vérifié, ou une décision pour vous. La liste des tâches et les avertissements sont gardés dans `$.state`, donc ils survivent à un rechargement.

### propose_idea : les idées vous attendent

Dans l’accord de travail (guide [13](/fr/mods/mastermind/orchestrator/)), Claude n’enregistre jamais lui-même une idée dans Anduril. Il appelle `propose_idea` avec un `name` (un court impératif), une `description` et, seulement pour le dossier d’un autre dépôt, un `project`. Le code les limite : `NAME_MAX` vaut 120, `DESCRIPTION_MAX` 1000 et `PROPOSALS_MAX` 20. Quand 20 attendent déjà, l’outil dit à Claude de mettre plutôt l’idée sous `IDEAS` dans son rapport.

L’idée est stockée dans `$.state`, donc elle survit à un rechargement. Votre clic dans la fenêtre n’appelle pas le mod. Il l’atteint par le hub : la fenêtre envoie la décision, et à son prochain battement le mod lit la file (`GET /sessions/<id>/decisions`). Une idée approuvée est enregistrée avec le `save_task` d’Anduril sous le projet, qui est le nom du dossier du dépôt, aussi depuis l’un de ses worktrees. Une idée écartée est abandonnée. Quand Anduril refuse, l’idée reste avec la raison, sous un nouvel identifiant, pour que la fenêtre la montre de nouveau. Le mod lit aussi les tâches ouvertes du projet avec le `list_tasks` d’Anduril, avec le dépôt toutes les deux minutes et de nouveau après une approbation. S’il ne le peut pas, le panneau dit qu’Anduril n’a pas pu être lu.

### Pourquoi une fiche et non une commande

Le parcours `propose_idea` a été construit pour qu’une conversation n’écrive jamais d’elle-même dans votre liste de tâches. Vous approuvez d’un clic ou vous écartez d’un autre.

## Le construire avec Claude

Demandez à Claude un panneau et le chemin des données jusqu’à lui. L’idée qu’il doit saisir : la fenêtre ne lit jamais le dépôt ; c’est le mod qui le lit, hors du battement, en lecture seule et à un rythme lent.

### Un prompt à utiliser

Le prompt suivant a été écrit pour ce guide à titre de suggestion. Ce n’est pas le prompt de l’auteur ou de l’autrice.

> Dans mon mod Claude Code `my-status`, rapporte la santé du dépôt avec le rapport de chaque session. Au plus toutes les deux minutes, et en lecture seule, lance `gh pr list --state open --json number,title,url,isDraft --limit 10` et `git rev-list --count` entre `HEAD` et la pointe de la branche par défaut obtenue avec `git ls-remote --symref origin HEAD`, avec `$.process.run` dans le dossier de la session. Garde `{ prs, behind }` et ajoute-les au rapport, en écartant tout champ qui n’est pas dans sa forme. Ajoute un outil `set_warnings` avec jusqu’à 10 courtes lignes, chaque appel remplaçant la liste, garde-la dans un atome et ajoute-la aussi au rapport. Ajoute une section de prompt système qui demande à Claude de tenir l’outil à jour. Ne lance jamais `git fetch`. Teste les analyseurs avec des sorties d’exemple, et teste que le dépôt n’est lu qu’une fois en deux minutes.

### Ce qu’il faut vérifier dans la réponse de Claude

1. Le dépôt est lu au plus toutes les deux minutes, hors du chemin critique du rapport, avec l’horloge attendue.
2. Seules des commandes de lecture s’exécutent : pas de `fetch`, `pull` ni `checkout`. Un `gh` en échec laisse le champ de côté, pas une erreur.
3. Chaque appel de `set_warnings` remplace la liste, la plafonne à 10 lignes, et la liste est stockée pour qu’un rechargement la garde.
4. Le hub ou le rapport ne garde un champ que dans sa forme, et jette le reste.
5. Le panneau dessine chaque texte comme du texte, jamais comme du HTML.

Si une vérification échoue, dites à Claude ce que vous voyez : « le panneau reste rouge après que j’ai corrigé la vérification en échec et que les vérifications passent ».

### Comment l’auteur l’a demandé

Celle-ci est consignée. `odd/tasks/window-panels.md` dans narsil-mastermind garde les mots, avec leurs fautes de frappe.

#### Consigné : Plan et Warnings

Les specs citent l’auteur ou l’autrice (2026-12-05). Pour Plan, S3 :

> "en plan me vas a mostrar el listado de tareas que este haciendo la conversacion en esta charla y su estado, ese listado de (actualizamdo main, generando tests, etc) y si esta siendo ejecutado por la conversacion principal, una conversacion sacada de esta o un subagente"

Traduction en français : dans Plan, tu me montreras la liste des tâches que la conversation fait dans ce chat et leur état, cette liste de (mise à jour de main, génération de tests, etc.) et si elle est exécutée par la conversation principale, une conversation sortie de celle-ci ou un sous-agent.

Pour Warnings, S4 :

> "los inconvenientes o cosas a revisar que veas en la tarea que estas haciendo"

Traduction en français : les inconvénients ou choses à vérifier que tu vois dans la tâche que tu es en train de faire. Les premiers mots de l’auteur ou de l’autrice dans le même journal (L1) demandent aussi toutes les vulnérabilités du dépôt dans cette section, ce que traite le [guide 15](/fr/mods/mastermind/vulnerabilities/).

La tâche de l’orchestrateur (`odd/tasks/orchestrator.md`, S4) consigne l’idée pour les avertissements des sessions :

> "Warnings con contenido real: freno de gasto al 80 %, sesiones bloqueadas esperando una decisión, CI fallido y rama atrasada."

Traduction en français : des Warnings avec un vrai contenu : frein de dépense à 80 %, sessions bloquées en attente d’une décision, CI en échec et branche en retard.

#### Consigné : des idées qui attendent l’approbation

`docs/decisions/2026-12.md` (2026-12-10) cite l’auteur ou l’autrice :

> "en ideas deberian aparecer opciones para que yo apruebe o no con un boton, si yo las apruebo se van a anduril si no se eliminan, en ideas tambien deberia apareer lo que esta en anduril como hasta ahora"

Traduction en français : dans Ideas devraient apparaître des options que j’approuve ou non avec un bouton ; si je les approuve elles vont dans Anduril, sinon elles sont supprimées ; Ideas devrait aussi montrer ce qui est dans Anduril, comme jusqu’à présent.

#### Reconstitution à partir de l’historique des commits

- `ab7e334` (2026-12-05) "feat: report the conversation's task list and Claude's warnings". Son message : le mod suit `update_plan` et note qui exécute l’étape en cours ; `set_warnings` est "listed in every session and asked for in every system prompt".
- `4db2530` (2026-12-05) "feat(app): Ideas and Brief left, live Plan and Warnings right, vulnerabilities in Warnings".
- `955c606` (2026-12-10) "feat: list a repository's open pull requests in Plan and open them by click or voice", lu "at the same two-minute pace as the checks".
- `6fc32c6` (2026-12-10) "feat: approve proposed ideas in the window before they reach Anduril". Les sessions proposent avec `propose_idea` au lieu d’enregistrer.

## Code de référence

Ces extraits sont cités tels quels depuis [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT).

Depuis `hooks/work/register.ts`, l’outil que Claude appelle pour remplacer ses avertissements :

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

Depuis `hooks/proposals/register.ts`, la garde qui garde les idées en attente bornées :

```ts
if (shown.length >= PROPOSALS_MAX)
  return {
    deny: `${PROPOSALS_MAX} ideas already wait for the owner in the window: put this one under IDEAS in your report.`,
  }
```

Aussi de là, la façon dont un dossier devient le nom sous lequel Anduril classe une idée, worktrees compris :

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

## Erreurs fréquentes et comment tester

- **Lire le dépôt à chaque rapport.** Un rapport part toutes les cinq secondes. Lisez au plus toutes les deux minutes, et ne récupérez jamais.
- **Mal attendre l’horloge.** Le journal de tâches consigne que `$.clock.now()` résout une promesse, et la première version la soustrayait sans l’attendre, de sorte que la limite de deux minutes ne tenait jamais. Un test l’a attrapé.
- **Attendre l’état dans le rapport.** Le rapport du mod lit une copie de module de la liste, parce qu’attendre l’état retardait les rapports et cassait les tests de minutage.
- **Se fier à n’importe quelle forme.** Un champ mal formé est écarté et la session est gardée.
- **Compter les vérifications en attente comme un problème.** Celles en attente seules ne disent rien, seules celles en échec avertissent.
- **Enregistrer une idée sans demander.** `propose_idea` vous attend. Un enregistrement refusé garde l’idée, avec la raison.
- **Dessiner du texte comme du HTML.** Chaque texte passe par `textContent`.

Pour tester, `claude plugin test .` lance les tests du mod, dont `hooks/work.test.tsx`, `hooks/proposals.test.tsx` et `hooks/boss/repo.test.ts`. Le dessin de la fenêtre est vérifié par `node --test --test-timeout=8000 app/test/*.test.mjs` (`panels` et `warnings` entre autres), et les vérifications de champs du hub par `node --test --test-timeout=8000 hub/server.test.mjs`. À la main : demandez à Claude une tâche en trois étapes avec `update_plan`, puis demandez-lui de vous avertir d’une chose avec `set_warnings`, et regardez les deux panneaux briller.

## Pour aller plus loin

- Le guide [15](/fr/mods/mastermind/vulnerabilities/) couvre la troisième source de Warnings.
- Le guide [16](/fr/mods/mastermind/narsil-levels-and-mood/) couvre les limites du forfait en haut de la fenêtre.
- Ajoutez une ligne à Warnings pour un déploiement en échec, et décidez si c’est le mod, le hub ou la fenêtre qui devrait le savoir.
- Laissez le panneau Plan montrer l’heure de début d’une étape. De quel côté se trouve l’horloge ?
