---
title: L’orchestrateur
description: 'Comment /orquestar fait qu’une conversation dirige le travail entre vos dépôts avec un accord de travail, un format de rapport, plan_usage et un frein de dépense à 80 % des limites.'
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

## Ce que ça fait

Quand vous travaillez sur plusieurs dépôts, le plus difficile n’est pas le code. C’est de se souvenir de quelle tâche est où, de ce qui vous attend et de ce qui ne doit pas arriver sans vous. L’orchestrateur est une conversation qui tient tout cela.

Tapez `/orquestar` (« orchestrer ») dans n’importe quelle conversation et elle devient l’orchestrateur. Vous dirigez le travail à travers les dépôts de votre dossier de projets, surtout par la voix via la fenêtre (guide [11](/fr/mods/mastermind/approving-by-voice/)). L’orchestrateur fait le travail lui-même, dans le dépôt dont parle chaque tâche et dans son propre worktree. Il ne démarre des sous-agents que lorsqu’ils sont nécessaires : des morceaux indépendants d’un plan approuvé qui peuvent s’exécuter en même temps, ou une lecture assez large pour remplir la conversation. Il n’ouvre jamais une autre conversation.

| Commande           | Ce qu’elle fait                             |
| ------------------ | ------------------------------------------- |
| `/orquestar`       | Fait de cette conversation l’orchestrateur. |
| `/orquestar salir` | Quitte le mode.                             |

`salir` veut dire « quitter ». L’outil `orchestrator_mode` (`action` : `open` ou `close`) est toujours listé, donc vous pouvez le demander avec vos propres mots. Le mode est gardé dans l’état de la session, donc il survit à un rechargement. L’ouvrir amène la fenêtre sur cette conversation.

Trois choses viennent avec le mode :

- **Les règles.** Le prompt système les porte mot pour mot, avec le cahier des sous-agents et le format de rapport.
- **L’accord de travail.** Chaque tâche le suit : d’abord le plan, une branche et un worktree, des vérifications avant chaque push, et rien de poussé, ouvert en pull request ou fusionné sans vous.
- **`plan_usage`.** Un outil qui dit quelle part de chaque limite du forfait est utilisée, quand elle se réinitialise, et si le frein de dépense s’applique.

Les règles sont écrites pour la configuration de l’auteur ou de l’autrice. Elles nomment `E:\Proyectos` comme dossier qui contient les dépôts et écrivent dans le texte les décisions permanentes du propriétaire. Servez-vous du guide pour apprendre la forme, puis changez ces lignes pour votre machine.

## Comment ça marche à l’intérieur

Toutes les règles vivent dans un seul fichier, `hooks/boss/rules.ts`. `hooks/boss/register.ts` active et désactive le mode et livre le texte. `hooks/boss/repo.ts` lit le dépôt de chaque session pour Warnings (guide [14](/fr/mods/mastermind/plan-and-warnings/)).

### Un accord, trois canaux

Les mêmes neuf règles arrivent à chaque conversation, avec de petites différences sur qui approuve et où vont les idées. Le type du code est `Channel = 'orchestrator' | 'direct' | 'lead'` :

- **`lead` :** l’orchestrateur lui-même, qui travaille directement pour vous dans n’importe quel dépôt.
- **`orchestrator` :** une session de projet que l’orchestrateur a démarrée, dont le premier prompt commence par `# Brief:`. Elle reçoit l’accord et le format de rapport dans son prompt système.
- **`direct` :** toute conversation que vous ouvrez vous-même. Elle reçoit le même accord : vous approuvez son plan dans la conversation, et elle ne travaille dans son propre worktree que si elle en a un.

Les règles restent donc en un seul endroit. Les neuf règles, en bref :

1. **D’abord le plan.** Rapportez l’avis et le plan avec `STATUS: plan` et ne changez rien tant que vous n’avez pas approuvé.
2. **Git.** Ne jamais committer sur `main`. Travailler sur une branche issue d’un `main` à jour, dans son propre worktree, avec des Conventional Commits et les vérifications du projet avant chaque push. Une tâche, une branche, une pull request ordinaire.
3. **Revue gentle-ai.** Vous avez approuvé à l’avance la revue indépendante pour chaque candidat, donc la session lance aussitôt son invocation `granted`. Pousser, la pull request et la fusion suivent toujours la règle 4.
4. **Vous attendre avant** de pousser ou d’ouvrir la pull request, de supprimer ce qui ne peut pas être reconstruit, ou de changer quelque chose en dehors de la tâche.
5. **Jamais** ajouter d’étiquettes de pull request, fusionner, ni toucher un dépôt dont la tâche ne parle pas.
6. **Les artefacts** (code, commentaires, commits, pull requests, docs) sont en anglais. Les idées et les tâches Anduril sont en espagnol.
7. **Les idées et corrections** remarquées en dehors de la tâche vous reviennent avec `propose_idea`, et dans le rapport sous `IDEAS`. N’agissez pas dessus.
8. **Une fois terminé,** revenir à `main`.
9. **Pause et reprise** à la demande : terminer l’étape, rapporter `STATUS: blocked`, et continuer depuis `NEXT` plus tard.

### Le format de rapport

Chaque tour se termine par ce rapport, et ses deux premières lignes doivent avoir du sens seules, parce que la fenêtre les lit à voix haute en premier :

```
STATUS: plan | working | needs-decision | blocked | done
DECISION: <one question for the owner with its options, or "none">
SUMMARY: <two or three lines: what is true now>
DETAILS: <plan, changes, checks run with their results, branch and pull request>
IDEAS: <ideas or corrections outside this task, or "none">
NEXT: <what you do once the owner answers, or "nothing">
```

La fenêtre transforme un rapport en parole avec la décision en premier (guide [10](/fr/mods/mastermind/reading-aloud/)), et Warnings montre les sessions dont le dernier rapport dit `needs-decision` ou `blocked`.

### Les sous-agents reçoivent les règles dans leur cahier

Un sous-agent ne reçoit pas le prompt système du mod. L’orchestrateur colle donc les règles des sous-agents dans chaque cahier, en entier : ne faire que votre morceau, ne jamais pousser ni fusionner, lancer les vérifications et rapporter chacune avec son résultat, ne jamais supprimer ce qui ne peut pas être reconstruit, et quand le morceau paraît mauvais, s’arrêter avec `STATUS: needs-decision`. Le cahier cite aussi la demande du propriétaire mot pour mot et les propres règles `CLAUDE.md` du projet. L’orchestrateur en lance quatre au plus à la fois, jamais deux dans le même worktree, et vérifie chaque diff et lance lui-même les vérifications avant de croire un rapport.

### Le frein de dépense

`BRAKE_PERCENT` vaut 80. Avec `plan_usage`, l’orchestrateur lit les limites de 5 heures et hebdomadaire du forfait à chaque rapport et avant de démarrer un sous-agent. Quand une limite atteint 80 %, il ne démarre plus de sous-agent, termine l’étape en cours et rapporte `STATUS: blocked`, en vous disant quand la limite se réinitialise. `usageText` construit la réponse :

```ts
const verdict =
  braking.length > 0
    ? `The spending brake applies (${braking.map((limit) => LIMIT_NAMES[limit.kind] ?? limit.kind).join(' and ')} at or past ${BRAKE_PERCENT} %): start no new subagent, finish the step in progress and pause.`
    : `Every limit is under ${BRAKE_PERCENT} %.`
```

Le moteur donne les limites par `$.session.usage()` (`five_hour` et `seven_day`, avec `percentUsed` et `resetsAt`). Sur un forfait sans limites, `plan_usage` dit qu’aucune n’est connue pour l’instant. Le moteur répond à un enregistrement d’outil avec l’outil seul, donc `plan_usage` reste listé après la fermeture du mode et y refuse.

### Comment le mode atteint le prompt

Le moteur prend un seul hook `prompt.compose` sans correspondance par mod, donc la section du facilitateur et celle de l’orchestrateur passent par un seul hook, chacune gardée par son propre mode. Un test fixe les deux sections ensemble. Un prompt utilisateur qui commence par `# Brief:` fait d’une session une session de projet.

### Les décisions vivent dans des fichiers

`docs/decisions/` contient une ligne datée par décision du propriétaire sur le fonctionnement de l’orchestrateur, un fichier par mois. Les règles disent à l’orchestrateur de n’ajouter une ligne que pour les décisions sur l’orchestrateur lui-même, et de la proposer pour l’accord quand vous corrigez quelque chose qui devrait valoir pour chaque tâche.

## Le construire avec Claude

Demandez à Claude un mode qui change le prompt système et offre un outil. L’idée qu’il doit saisir : les règles viennent d’une source unique, livrée par un seul hook.

### Un prompt à utiliser

Le prompt suivant a été écrit pour ce guide à titre de suggestion. Ce n’est pas le prompt de l’auteur ou de l’autrice.

> Dans mon mod Claude Code `my-boss`, ajoute un mode orchestrateur. `/orchestrate` l’active et `/orchestrate leave` le désactive ; garde le mode dans un atome. Mets les règles dans un seul fichier, `rules.ts`, sous forme de chaîne avec un accord de travail (d’abord le plan, une branche par tâche, rien de poussé ni de fusionné sans moi) et un format de rapport qui termine chaque tour par `STATUS`, `DECISION`, `SUMMARY`, `DETAILS`, `IDEAS`, `NEXT`. Ajoute ce texte au prompt système par `prompt.compose` seulement tant que le mode est actif. Enregistre un outil `plan_usage` qui lit `$.session.usage()` et dit, pour les limites de 5 heures et hebdomadaire, quelle part est utilisée et si l’une est à 80 % ou plus ; refuse l’outil hors du mode. Vérifie chaque API avec les types de plugin-authoring et teste que la section n’apparaît que tant que le mode est actif.

### Ce qu’il faut vérifier dans la réponse de Claude

1. Les règles sont une seule constante dans un seul fichier, et la section est ajoutée par `prompt.compose` seulement tant que le mode est actif.
2. Le mode survit à un rechargement parce qu’il est stocké dans un atome.
3. `plan_usage` renvoie le pourcentage utilisé pour chaque limite et dit si le frein de 80 % s’applique, avec le mot « reset » quand il sait quand.
4. Une session qui n’a pas activé le mode ne reçoit aucun texte d’orchestrateur.
5. Le format de rapport est cité dans les règles, pas résumé.

Si une vérification échoue, dites à Claude ce que vous voyez : « les règles de l’orchestrateur apparaissent aussi dans une conversation où je n’ai jamais tapé la commande ».

### Comment l’auteur l’a demandé

Celle-ci est consignée. `docs/decisions/` et `odd/tasks/orchestrator.md` dans narsil-mastermind gardent les mots.

#### Consigné : l’objectif et les décisions

L’objectif du projet dans `docs/project/PROJECT.md` le nomme : orchestrer avec des sessions par projet, un accord de travail, des rapports, un frein de dépense, pause et reprise, décisions et Anduril.

Le journal de tâches (`orchestrator.md`, L1, 2026-12-04) consigne l’ordre qui a lancé l’étape : « Ya mergee, continúa con el paso 6 » (j’ai déjà fusionné, continue avec l’étape 6). Sa S5 consigne le choix de l’auteur ou de l’autrice sur la façon d’activer le mode, « Modo con comando (Recomendado) » : une commande `/orquestar` et un outil `orchestrator_mode` « para pedirlo con palabras o por voz » (pour le demander avec des mots ou par la voix).

La décision du 2026-12-10 a changé le fonctionnement de l’orchestrateur. L’auteur ou l’autrice a écrit :

> "la otra opcion es hacer las tareas que requieran orquestacion en la conversacion principal y solo sugagentes cuando sea necesario (nunca abrir conversaciones nuevas ya que es un complique y no puedo manejarlo por voz)"

Traduction en français : l’autre option est de faire les tâches qui demandent de l’orchestration dans la conversation principale et de n’utiliser des sous-agents que quand c’est nécessaire (ne jamais ouvrir de nouvelles conversations, car c’est une complication et je ne peux pas la gérer par la voix). La même entrée consigne « asegurate que las reglas de mastermind se cumplan, no son opcionales » (assure-toi que les règles de Mastermind sont respectées, elles ne sont pas facultatives).

Le frein de dépense était une idée adoptée le 2026-11-27, consignée dans `docs/decisions/2026-11.md` : « a spending brake at 80 % of the plan limits with written checkpoints » (un frein de dépense à 80 % des limites du forfait avec des points de contrôle écrits).

#### Reconstitution à partir de l’historique des commits

- `e91db3e` (2026-12-04) "feat(mod): orchestrate with narsil-boss's rules from any session". Le mode, les règles et `plan_usage`.
- `0c6df2e` et `4d34c7a` (2026-12-04) rapportent ce que lit Warnings depuis chaque session et le dessinent.
- `f234a29` (2026-12-05) "feat(boss): give every conversation the working agreement and the report format".
- `6ca0837` (2026-12-10) "feat(orchestrator): work in its own conversation with subagents, never new sessions". Son message en donne la raison : sous Remote Control, l’application Claude refuse de démarrer une session dans un autre dossier, et le propriétaire ne peut pas suivre d’autres conversations par la voix.

## Code de référence

Ces extraits sont cités tels quels depuis [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT).

Depuis `hooks/boss/rules.ts`, les constantes qui marquent une session de projet et le frein :

```ts
export const BRIEF_MARK = '# Brief:'

/** The 80 % of the spending brake, on any plan limit. */
export const BRAKE_PERCENT = 80
```

Les trois canaux :

```ts
type Channel = 'orchestrator' | 'direct' | 'lead'
```

La première règle de l’accord, telle que le modèle la construit, avec `approves` qui change selon le canal :

```ts
1. **Plan first.** Before changing anything, report your opinion and plan, with \`STATUS: plan\`. Cover the approach, the files, the risks, and anything in the request that looks wrong or conflicts with the code. ${approves} If the plan changes materially later, stop and report again.
```

## Erreurs fréquentes et comment tester

- **Ouvrir d’autres conversations.** Sous Remote Control, l’application le refuse, et vous ne pouvez pas la suivre par la voix. Faites le travail dans la propre conversation de l’orchestrateur.
- **Deux auteurs dans un worktree.** Les règles l’interdisent. Donnez à chaque sous-agent le sien.
- **Croire un rapport.** L’orchestrateur lit le diff et lance lui-même les vérifications avant de vous dire qu’une tâche est terminée.
- **Démarrer un sous-agent au-delà du frein.** Lisez `plan_usage` avant d’en démarrer un, pas après.
- **Des sous-agents sans les règles.** Un sous-agent ne voit jamais le prompt système. Citez les règles dans son cahier.
- **Des règles qui diffèrent en deux endroits.** Une session de projet, une session directe et l’orchestrateur partagent un seul texte construit par `agreementRules`. Une copie dans un `CLAUDE.md` dérive.
- **Laisser vos propres chemins.** `E:\Proyectos` est celui de l’auteur ou de l’autrice. Changez-le avant de partager les règles.

Pour tester, `claude plugin test .` lance `hooks/boss.test.tsx` (le mode, les sections, `plan_usage`, le cahier) et `hooks/boss/repo.test.ts` (les analyseurs qui lisent `gh` et `git`). Pendant l’étape de l’orchestrateur, le journal comptait 79 tests du mod réussis. Essayez à la main : tapez `/orquestar`, demandez une petite tâche, et vérifiez que la première réponse est un rapport qui commence par `STATUS: plan` et que rien ne change avant que vous approuviez.

## Pour aller plus loin

- Lisez le guide suivant, [14](/fr/mods/mastermind/plan-and-warnings/), pour ce que montrent les panneaux sur les sessions que dirige l’orchestrateur, et l’endroit où ses idées attendent votre approbation.
- Mettez le frein de dépense à un autre pourcentage et voyez quels tests et quels textes doivent changer.
- Ajoutez une règle à vous à l’accord et notez pourquoi dans `docs/decisions/`, avec la date et vos mots, comme le fait l’auteur ou l’autrice.
- Comparez avec le guide [12](/fr/mods/mastermind/projects/) : le facilitateur façonne ce qu’il faut construire, l’orchestrateur dirige la façon dont cela se construit.
