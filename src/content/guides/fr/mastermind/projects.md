---
title: Les projets avec le facilitateur
description: 'Comment /idea et project_mode font de Claude un facilitateur de projet : brief, idées, plan et prochaines étapes, une question à la fois, envoyés à la liste d’Anduril à la clôture.'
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

## Ce que ça fait

Un projet commence souvent comme un tas de pensées en vrac. Le facilitateur transforme le tas en une fiche : quel problème vous résolvez, ce que vous voulez, quelles idées vous gardez, le plan, et ce qu’il faut faire ensuite. Claude pose les questions et écrit. Vous répondez.

Tapez `/idea my-shelf` dans un dossier et la session entre dans le mode facilitateur. À partir de là, Claude façonne le projet avec vous, une question à la fois, en quatre étapes :

1. **Le cahier :** le problème, l’objectif, le public et les contraintes.
2. **Les idées :** proposées et recueillies, puis choisies ou écartées.
3. **Un plan** d’étapes ordonnées, construit à partir des idées choisies.
4. **Les prochaines étapes :** les quelques actions concrètes qui viennent juste après cette conversation.

La fiche vit dans le dossier de la session, dans `docs/project/` :

- `project.json` : la fiche elle-même, que les outils écrivent.
- `PROJECT.md` : une copie lisible de celle-ci.
- `concept.<ext>` : l’image de concept, quand il y en a une.

Les commandes, comme le README les liste :

| Commande                  | Ce qu’elle fait                                                                 |
| ------------------------- | ------------------------------------------------------------------------------- |
| `/idea <name>`            | Démarre un projet dans ce dossier et active le mode.                            |
| `/idea`                   | Reprend le projet du dossier.                                                   |
| `/idea imagen`            | Demande à Claude de faire l’image de concept.                                   |
| `/idea cerrar`            | Quitte le mode. Elle refuse tant que le plan ou les prochaines étapes manquent. |
| `/idea cerrar forzar`     | Quitte le mode même sans eux.                                                   |
| `/idea cerrar sin enviar` | Quitte le mode sans rien envoyer à Anduril.                                     |

`imagen` veut dire « image », `cerrar` « fermer », `forzar` « forcer » et `sin enviar` « sans envoyer ». L’outil `project_mode` est toujours listé, donc vous pouvez aussi le dire avec vos propres mots, tapés ou dictés : « abre el modo idea para Estantería » (« ouvre le mode idée pour Estantería »).

**Anduril** est l’assistant de courrier et de calendrier de bureau de l’auteur ou de l’autrice, et il garde une liste de tâches appelée **Pendientes** (« en attente »). Clore un projet y envoie ses tâches, comme tâches d’un projet du même nom : d’abord les prochaines étapes, puis les étapes du plan, puis les idées ouvertes et choisies. Les idées écartées ne sont pas envoyées, et chaque élément part une seule fois. Sans Anduril, les tâches attendent la prochaine clôture.

Dans la fenêtre (guide [4](/fr/mods/mastermind/the-window/)), les panneaux **Brief** et **Ideas** à gauche montrent la fiche en direct. Ouvrir un projet ouvre la fenêtre quand elle est fermée et qu’Electron est installé à côté du mod.

## Comment ça marche à l’intérieur

Le mod répartit le travail en deux fichiers. `hooks/idea/record.ts` est pur : la forme de la fiche, la copie en Markdown, ce que la clôture envoie et le prompt du facilitateur. `hooks/idea/register.ts` possède le côté moteur : les outils, la commande et l’état.

### Le mode vit dans l’état de la session

Le mode est un atome, donc il survit à un rechargement du mod. Le code écrit le plugin et la clé en littéraux, parce que le moteur liste l’état d’un module à partir d’eux :

```ts
const session = atom(
  { plugin: 'narsil-mastermind', key: 'idea' } as const,
  { isActive: false, project: null } as IdeaSession,
  { shape: 'idea-1' },
)
```

Le commentaire au-dessus explique l’étiquette `shape` : changez-la quand les champs changent, et le moteur refuse ce qu’une version précédente avait stocké.

### Le facilitateur est une section du prompt système

Tant que le mode est actif, `facilitator(project)` ajoute une section au prompt système de Claude. Elle contient les règles de la conversation et la fiche actuelle. Les règles, citées depuis `record.ts` :

- « Be proactive: propose concrete ideas, alternatives and tradeoffs without waiting to be asked. » (Sois proactif : propose des idées concrètes, des alternatives et des compromis sans attendre qu’on te le demande.)
- « Ask exactly one question at a time, then stop and wait for the answer. » (Pose exactement une question à la fois, puis arrête-toi et attends la réponse.)
- « Before saving, say in one or two lines what you will save; save once the person agrees. » (Avant d’enregistrer, dis en une ou deux lignes ce que tu vas enregistrer ; enregistre une fois que la personne est d’accord.)
- Les quatre étapes, et « Do not write product code in this mode unless the person explicitly asks for it. » (N’écris pas de code de produit dans ce mode à moins que la personne ne le demande explicitement.)

Le prompt dit aussi d’écrire la fiche en espagnol, puisque son plan, ses prochaines étapes et ses idées deviennent des tâches Anduril. Le commit `90bcea5` (2026-12-10) "feat: write ideas and Anduril tasks in Spanish" a rendu cette règle explicite.

### Les outils qui écrivent la fiche

`project_mode` est toujours listé. Tant que le mode est actif, Claude a aussi `save_brief`, `save_plan`, `add_idea`, `set_idea_status`, `set_next_steps`, `attach_file`, `save_concept_image` et `get_project`. Claude ne modifie jamais `docs/project/` à la main : le prompt dit que la fiche est tenue « only through the Narsil Mastermind project tools » (uniquement par les outils de projet de Narsil Mastermind).

Les options de `project_mode` sont `action` (`open` ou `close`), `name`, `force` et `sendToAnduril`. `force: true` ferme sans plan ni prochaines étapes, et `sendToAnduril: false` ferme sans envoyer.

### Les écritures passent chacune leur tour

Chaque changement lit toute la fiche, la modifie et la réécrit. Deux appels à la fois écriraient chacun par-dessus l’autre. Le code les met dans une file, et une garde fait échouer bruyamment toute écriture en dehors d’elle :

```ts
async function saveProject(io: Io, project: Project): Promise<Project> {
  // A new write path outside the queue is easy to add: this makes the tests catch it.
  if (!isQueued) throw new Error('project record writes must run through serialized()')
```

### Ce qu’envoie la clôture

`tasksFor(project)` construit la liste, les plus actionnables d’abord : les prochaines étapes, les étapes du plan dans l’ordre, puis chaque idée qui n’est pas écartée. Chaque tâche a une clé (une idée par son identifiant, une étape par son texte) stockée dans `sentToAnduril`, de sorte que clore de nouveau n’envoie que ce qui est nouveau. La description de la tâche nomme le projet, par exemple `Paso 2 de 5 del plan del proyecto "my-shelf" (Narsil Mastermind).`. Chaque tâche est enregistrée avec l’outil `save_task` d’Anduril, dont le champ de projet est le nom du projet.

Si Anduril répond par un refus, le projet le dit et clore de nouveau envoie le reste. La clôture refuse aussi tant que `missingToClose(project)` n’est pas vide, ce qui explique que Claude esquisse un plan et des prochaines étapes quand vous voulez vous arrêter plus tôt.

### La fenêtre lit la fiche, jamais un chemin venant de la page

`app/project.cjs` lit `<folder>/docs/project/project.json` pour la session que montre la fenêtre. La page n’envoie jamais de chemin. Le processus principal prend le dossier que le hub rapporte pour cette session, lit 1 Mo au plus, et ne transmet que les champs que dessinent les panneaux. L’image de concept n’est lue que si elle se trouve réellement à l’intérieur de `docs/project/`, liens suivis, en png, jpg ou webp de 10 Mo au plus. Un dossier de session qui est un partage réseau est refusé, de sorte que Windows n’envoie jamais vos identifiants au serveur d’un partage.

### Le facilitateur prend la place d’un tableau de bord dans le navigateur

Mastermind montre la fiche dans les panneaux de la fenêtre, pas dans un tableau de bord de navigateur. La fenêtre ne montre plus le plan, les prochaines étapes, les fichiers ni l’image de concept, mais `/idea` les garde toujours dans la fiche. Un projet clos quitte la fenêtre jusqu’à ce que `/idea` le rouvre (commit `d46ea16`).

## Le construire avec Claude

Demandez à Claude un petit mode facilitateur avec une fiche sur disque. L’idée qu’il doit saisir : chaque écriture passe par une seule file, et un outil refuse de clore un projet sans son plan.

### Un prompt à utiliser

Le prompt suivant a été écrit pour ce guide à titre de suggestion. Ce n’est pas le prompt de l’auteur ou de l’autrice.

> Dans mon mod Claude Code `my-facilitator`, ajoute un facilitateur de projet. `/start <name>` active un mode et le garde dans un atome avec une étiquette `shape`. Tant qu’il est actif, ajoute au prompt système (`prompt.compose`) une section qui dit à Claude de poser une question à la fois et de travailler en quatre étapes : cahier, idées, plan, prochaines étapes. Enregistre les outils `save_brief`, `save_plan`, `add_idea`, `set_next_steps` et `get_project`, qui tiennent `docs/project/project.json` avec `$.fs`. Fais passer chaque écriture par une seule file de promesses et lance une exception si une écriture s’exécute en dehors d’elle. Écris aussi un `PROJECT.md` lisible après chaque changement. Ajoute un outil `project_mode` avec `action: open | close` ; la clôture doit refuser tant que le plan ou les prochaines étapes sont vides, sauf si `force` est vrai. Vérifie chaque API avec les types de plugin-authoring et ajoute des tests avec `claude-code/testing`.

### Ce qu’il faut vérifier dans la réponse de Claude

1. Le mode est stocké dans un atome, donc un rechargement le garde, et la fiche est un fichier JSON avec un champ `version`.
2. Deux appels d’outil à la fois ne perdent pas d’écriture : toutes les écritures passent par une seule file.
3. Les outils qui écrivent la fiche ne sont listés que tant que le mode est actif ; `project_mode` est toujours listé.
4. Clore sans plan ni prochaines étapes est refusé, avec les parties manquantes nommées, et `force` passe outre.
5. La clôture envoie chaque tâche une seule fois : les clés envoyées sont stockées dans la fiche.

Si une vérification échoue, dites à Claude ce que vous voyez : « j’ai appelé `set_idea_status` et `add_idea` ensemble et une idée a disparu ».

### Comment l’auteur l’a demandé

Celle-ci est consignée. `odd/tasks/idea-port.md` dans narsil-mastermind garde les mots de l’auteur ou de l’autrice comme specs.

#### Consigné : l’étape et l’objectif

Le propre plan du projet, dans `docs/project/PROJECT.md`, étape 5, déplace les outils du facilitateur et la fiche `docs/project/` dans le mod et fait remplacer le panneau du navigateur par la fenêtre. Le journal de tâches (`idea-port.md`) consigne que l’auteur ou l’autrice a lancé le travail avec le message consigné comme L1 (2026-12-03) :

> "Ya mergee, continúa con el paso 5"

Traduction en français : j’ai déjà fusionné, continue avec l’étape 5.

#### Consigné : la disposition de la fenêtre

Le changement de disposition ultérieur est consigné dans `odd/tasks/window-panels.md`, spec S1 (2026-12-05) : « vamos a eliminar files, y concepto no los veo muy utiles, vamos a pasar el brief a ese lado izquierdo, asi que al lado izquierdo va a quedar ideas y brief ». En français : nous allons supprimer Files et Concept, je ne les trouve pas très utiles ; nous déplaçons le brief sur ce côté gauche, donc le côté gauche contiendra Ideas et Brief.

#### Reconstitution à partir de l’historique des commits

D’après `git log` dans narsil-mastermind :

- `c55ca9e` (2026-12-03) "feat(mod): port narsil-idea's project facilitator". Les outils, `project_mode`, `/idea`, le prompt et la clôture vers Anduril, dans `hooks/idea/`.
- `ac53323` et `703a4bb` (2026-12-03) lisent la fiche du dossier de la session montrée, et seulement depuis l’intérieur de celui-ci. Un vérificateur indépendant a trouvé qu’un lien à `docs/project` faisait lire à la fenêtre la fiche d’un autre dossier ; cela a été corrigé.
- `fc3dfe3` (2026-12-03) dessine les panneaux à partir de la fiche.
- `52bd929` (2026-12-05) met Brief au-dessus de Ideas à gauche.
- `6fc32c6` (2026-12-10) ajoute `propose_idea`, traité dans le guide [14](/fr/mods/mastermind/plan-and-warnings/).
- `d46ea16` (2026-12-10) "fix: hide closed projects in the window until they open again".

Un détail du journal de tâches : le portage a corrigé un bogue de l’original. `set_idea_status` vérifiait le statut avec `in`, de sorte qu’un mot comme `toString` passait. Il vérifie maintenant les clés propres.

## Code de référence

Ces extraits sont cités tels quels depuis [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Les commentaires dans les fichiers restent tels que l’auteur ou l’autrice les a écrits.

Depuis `hooks/idea/record.ts`, ce qui manque avant qu’un projet puisse se clore :

```ts
export const missingToClose = (project: Project): string[] => [
  ...(project.plan.length === 0 ? ['a plan'] : []),
  ...(project.nextSteps.length === 0 ? ['next steps'] : []),
]
```

Toujours depuis `record.ts`, le début de ce que la clôture remet à Anduril (la branche des idées est coupée ici) :

```ts
export function tasksFor(project: Project): OutgoingTask[] {
  const of = `del proyecto "${project.name}" (Narsil Mastermind).`
  return [
    ...project.nextSteps.map(step => ({ key: `next:${step}`, kind: 'next step' as const, name: step, description: `Siguiente paso ${of}` })),
```

Depuis `hooks/idea/register.ts`, la garde de la file montrée plus haut, et l’entrée de `project_mode` :

```ts
properties: { action: { type: 'string', enum: ['open', 'close'] }, name: { type: 'string' }, force: { type: 'boolean' }, sendToAnduril: { type: 'boolean' } },
```

La forme de la fiche est `{ version: 1, name, createdAt, updatedAt, brief, plan, ideas, nextSteps, files, concept }`, d’après `emptyProject`. Une idée a un statut `open`, `chosen` ou `discarded`, dessiné dans `PROJECT.md` comme `○`, `✓` et `✗`.

## Erreurs fréquentes et comment tester

Elles viennent du code et du journal de tâches :

- **Écrire en dehors de la file.** Deux appels à la fois s’écrasent mutuellement. Gardez une seule file, et faites échouer toute écriture en dehors d’elle.
- **Laisser Claude modifier la fiche à la main.** Les panneaux lisent `project.json`. Dites dans le prompt que seuls les outils l’écrivent.
- **Se fier à un chemin venant de la page.** La fenêtre ne demande jamais de chemin ; elle demande une session. Testez qu’un chemin envoyé par la page ne lit rien.
- **Suivre un lien hors du dossier.** Une jonction à `docs/project` peut pointer vers un autre projet. Vérifiez le vrai chemin de la fiche et de l’image.
- **Vérifier un statut avec `in`.** Cela laisse passer des noms hérités comme `toString`. Vérifiez les clés propres.
- **Clore sans plan.** Le facilitateur n’a pas fini tant que le plan et les prochaines étapes ne sont pas enregistrés. Refusez, et que `force` soit explicite.
- **Envoyer deux fois la même tâche.** Gardez les clés de ce qui a été envoyé, dans la fiche.

Pour tester, `claude plugin test .` lance les tests du mod, dont `hooks/idea.test.tsx` (17 tests au moment du portage du facilitateur). Le côté de la fenêtre se lance avec `node --test --test-timeout=8000 app/test/*.test.mjs`, où `app/test/project.test.mjs` et `bridge.test.mjs` contiennent les sondes du vérificateur indépendant. Essayez à la main : `/idea my-shelf` dans un dossier vide, répondez à deux questions, puis regardez `docs/project/PROJECT.md`.

## Pour aller plus loin

- Le guide suivant, [13](/fr/mods/mastermind/orchestrator/), parle de diriger le travail depuis une seule conversation. Ses idées finissent aussi dans Anduril, par l’étape d’approbation du guide [14](/fr/mods/mastermind/plan-and-warnings/).
- Ajoutez une étape au facilitateur, par exemple les risques, et voyez ce que `missingToClose` devrait demander.
- Laissez la fenêtre montrer de nouveau le plan et les prochaines étapes.
- Envoyez les tâches du projet vers une autre liste de tâches. Le seul endroit qui connaît Anduril est `sendToAnduril` dans `register.ts`.
