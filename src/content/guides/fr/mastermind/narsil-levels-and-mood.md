---
title: Les niveaux, l’humeur et les conversations de Narsil
description: 'Comment Narsil grandit avec l’XP en cinq étapes, joue chaque outil avec une humeur, et comment Conversaciones montre l’état, le contexte, le cache et les limites de chaque session.'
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

## Ce que ça fait

Narsil est le serpent de mer au cœur de la carte mentale de la fenêtre (guide [5](/fr/mods/mastermind/mind-map/)). Ce n’est pas de la décoration. Elle montre, d’un coup d’œil, ce que fait la conversation que vous regardez, et combien de travail elle a mené à bien. Ses niveaux, ses humeurs et son sprite font partie de Mastermind, qui les compte dans le mod de chaque session.

**Elle grandit.** Chaque session gagne de l’expérience (XP) pour les trois mêmes choses :

| Quoi                                   | XP  |
| -------------------------------------- | --- |
| Un tour qui se termine par une réponse | 10  |
| Une exécution de tests réussie         | 5   |
| Un sous-agent qui termine              | 3   |

Un tour qui laisse un travail d’arrière-plan en cours n’en rapporte aucune. Le niveau N demande N × 100 XP : le niveau 1 demande 100 pour atteindre le niveau 2, le niveau 2 en demande 200 de plus, et ainsi de suite. Ses cinq étapes commencent aux niveaux 1, 5, 10, 20 et 35, ce qui fait un total de 0, 1 000, 4 500, 19 000 et 59 500 XP. L’XP est gardée dans le magasin du mod, partagé par chaque session, donc une nouvelle conversation ne repart pas de zéro. En haut de la fenêtre, vous lisez par exemple « ⭐ Nivel 5 · 100/500 XP » (« Niveau 5 ») : le plus haut qu’une session rapporte. Quand elle monte de niveau, elle fait la fête pendant 6 secondes (« NIVEL 3 »), et pendant 9 quand elle atteint une nouvelle étape (« ¡ETAPA 2! »).

**Elle joue l’humeur.** Chaque outil a sa propre humeur, et le sprite la joue : lire quand Claude lit, chercher pour Grep, Glob et le web, écrire pour Edit et Write, exécuter pour Bash, réfléchir pendant que le modèle réfléchit, et ainsi de suite. Quand un outil échoue, elle a peur, et quand un tour se termine par une réponse, elle fait la fête.

**La liste des conversations.** Le panneau **Conversaciones** de la colonne de droite liste chaque conversation que le hub connaît (guide [2](/fr/mods/mastermind/the-hub/)). Chaque ligne dit :

- son état en mots : `TRABAJANDO` (au travail), `TE NECESITA` (a besoin de vous), `TERMINADA` (terminée), `PARADA` (arrêtée) ou `ERROR` ;
- son nom, qui est celui de son dépôt, et « orquestadora » pour l’orchestrateur (guide [13](/fr/mods/mastermind/orchestrator/)) ;
- à quel point sa fenêtre de contexte est pleine, sous forme de barre et de pourcentage, ambre à partir de 60 % et rouge à partir de 85 %, avec ses jetons au survol (« 82k / 200k ») ;
- combien de temps dure son cache de prompt : « 🧊 42 min », puis « 🧊 fría » (« froid »).

**Les limites du forfait** se trouvent en haut, à côté de l’état du hub : « 5 h: 19 % · se reinicia 02:10 » et « Semanal: 56 % · se reinicia lun, 23:00 » (« se réinitialise lundi, 23:00 »), chacune sous forme de pastille remplie à hauteur de son utilisation, ambre à 80 %.

## Comment ça marche à l’intérieur

Les modules de `hooks/` sont des fonctions pures sur des valeurs simples. `hooks/register.tsx` possède le magasin, les événements et l’horloge, et envoie les résultats au hub avec chaque rapport. La fenêtre revérifie chaque nombre avant qu’il n’atteigne son dessin.

### L’XP et les niveaux

Toute la règle tient dans `hooks/xp.ts`. Il garde une seule clé dans le magasin, `xp`, un nombre entier. `levelOf` monte les niveaux :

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

`progressOf(xp)` renvoie le total, le niveau, jusqu’où l’on y est, ce qu’il demande et l’étape. Sans XP encore, rien n’entre dans le rapport. Une valeur stockée de n’importe quelle version est lue par `xpOf`, qui renvoie un nombre entier ou zéro.

### Quelles commandes comptent comme des tests

Une exécution de tests réussie est une commande `Bash` ou `PowerShell` dont le texte correspond à une liste, et qui n’a pas échoué. La liste comprend l’exécuteur propre à Node : `npm test`, `pnpm test`, `yarn test`, `go test`, `cargo test`, `node --test`, `claude plugin test`, `pytest`, `vitest`, `jest` et d’autres. La vérification `isTestCommand` est une expression régulière avec une limite de mot autour du nom de chaque exécuteur, appliquée au texte de la commande. L’exécution ne compte que si l’outil n’a pas renvoyé d’erreur.

### Les humeurs : une table et une fonction pour la fin

`hooks/mood.ts` a douze humeurs : `greeting`, `idle`, `thinking`, `talking`, `reading`, `searching`, `writing`, `running`, `asking`, `scared`, `celebrating` et `failed`. Une table associe chaque outil à une humeur, et tout ce qui est inconnu est `running` :

```ts
export function toolMood(tool: string): Mood {
  return ASKING_TOOLS.has(tool) ? 'asking' : (MOOD_BY_TOOL[tool] ?? 'running')
}
```

Le mod suit les événements de la session et rapporte l’humeur dès qu’elle change : `greeting` au démarrage de la session, `thinking` quand un tour commence et pendant que le modèle réfléchit, `talking` pendant que la réponse de la conversation principale arrive en flux, l’humeur propre de l’outil à chaque appel d’outil, `asking` pour une question, un plan ou une autorisation, et `scared` quand un outil échoue. Les outils de liste de tâches ne changent rien, ni les appels des autres mods. Seuls comptent les appels de la conversation principale, pas ceux d’un sous-agent.

La fin du tour est une fonction à part :

```ts
export function endMood(
  reason: string,
  { isAsked, background }: { isAsked: boolean; background: number },
): Mood {
  if (reason === 'answer') return isAsked ? 'asking' : background > 0 ? 'running' : 'celebrating'
  return reason === 'aborted' ? 'idle' : 'failed'
}
```

Une réponse fait la fête, sauf si elle vous laisse une question (`asking`) ou si un travail d’arrière-plan tourne encore (`running`). Un tour arrêté est `idle` et toute autre fin est `failed`. Dans `register.tsx`, l’XP du tour n’est payée que lorsque l’humeur avec laquelle il se termine n’est pas `running`, ce qui explique qu’un tour avec un travail encore en cours n’en rapporte aucune.

### Le contexte et le cache

`hooks/usage.ts` construit les deux champs d’une ligne. `contextField` garde le pourcentage, les jetons et la taille de la fenêtre quand la dernière réponse les a donnés, arrondis et bornés entre 0 et 100. `cacheField` stocke le moment où le cache devient froid, sous la forme `endsAt`, à partir de l’heure de la dernière requête d’un tour terminé. Sa durée dépend de votre compte :

```ts
export const CACHE_MINUTES_PLAN = 60
export const CACHE_MINUTES_KEY = 5
```

Un forfait avec des limites de débit est un abonnement, donc le cache dure une heure. Celui d’une clé d’API dure cinq minutes. Une conversation au travail ne montre aucun cache, puisque son tour l’écrit de nouveau. Une conversation démarrée avant que le mod ne rapporte son contexte montre « Contexto: — ».

### Le sprite et la liste dans la fenêtre

Le sprite est `app/renderer/narsil/sprite.js`. Il est dessiné dans une racine fantôme (shadow root), à l’écart des styles de la page, et redessiné seulement quand son humeur, son étape ou une fête change, pour que ses animations continuent de tourner. Elle a une pose animée pour chaque état (`hola`, `parada`, `trabajando`, `necesita`, `terminado`, `error`) dans les thèmes clair et sombre, cinq étapes de chacune. Les clics la traversent jusqu’à la carte.

`app/renderer/conversations.js` met chaque conversation à la place qu’elle a reçue en arrivant, donc un changement d’état ou de session montrée n’en déplace aucune ; une nouvelle va en dernier, et la fenêtre garde l’ordre quand elle se rouvre. Celle qui est montrée est encadrée et marquée « aquí » (« ici »). Un clic montre cette conversation. Sa flèche l’ouvre dans l’application Claude. Son ✕ demande d’abord, puis la retire de la liste et l’archive dans l’application.

`app/renderer/limits.js` prend les limites de chaque session et garde, pour chaque sorte, la plus haute mesure de la période en cours. Les sessions lisent les limites un peu à l’écart les unes des autres, et la mesure d’une période déjà réinitialisée ne tient pas. `app/renderer/level.js` vérifie que la forme de l’XP est faite de nombres entiers dans les bornes, et garde le plus haut total de n’importe quelle session.

## Le construire avec Claude

Demandez à Claude un petit système d’expérience avec un module pur. L’idée qu’il doit saisir : les règles sont des fonctions pures et le code du moteur ne fait que les alimenter.

### Un prompt à utiliser

Le prompt suivant a été écrit pour ce guide à titre de suggestion. Ce n’est pas le prompt de l’auteur ou de l’autrice.

> Dans mon mod Claude Code `my-pet`, ajoute de l’expérience. Mets les règles dans un module pur `xp.ts` sans aucun import du moteur : 10 XP pour un tour qui se termine par `answer`, 5 pour une commande Bash qui correspond à une liste d’exécuteurs de tests et n’échoue pas, et 3 pour un sous-agent qui termine. Le niveau N demande N × 100 XP pour atteindre le niveau N+1 ; écris `levelOf(xp)` qui renvoie `{ level, into, needed }` et `stageOf(level)` avec cinq étapes qui commencent aux niveaux 1, 5, 10, 20 et 35. Garde le total dans le magasin du mod sous une seule clé, `xp`, lis-le avec une fonction qui renvoie 0 pour tout ce qui n’est pas un nombre fini positif, et ajoute-le au rapport de la session. Un tour qui se termine avec un travail d’arrière-plan encore en cours ne rapporte rien. Teste `levelOf` aux limites (99, 100, 299, 300 XP) et `stageOf` à 4, 5, 34 et 35.

### Ce qu’il faut vérifier dans la réponse de Claude

1. `xp.ts` n’importe rien du moteur, donc un test unitaire n’a besoin d’aucune simulation.
2. Le total est stocké dans une seule clé et lu par une fonction qui rejette les valeurs qui ne sont pas des nombres finis positifs.
3. `levelOf(100)` est le niveau 2 avec 0 dedans et `levelOf(299)` est le niveau 2 avec 199 dedans.
4. L’étape change exactement aux niveaux 5, 10, 20 et 35.
5. Seul un résultat Bash qui n’a pas échoué compte comme une exécution de tests réussie.

Si une vérification échoue, dites à Claude ce que vous voyez : « j’ai atteint 100 XP et la barre dit encore niveau 1 ».

### Comment l’auteur l’a demandé

Celle-ci est consignée. `odd/tasks/narsil-moods.md` dans narsil-mastermind garde les mots.

#### Consigné : apporter toute elle

La spec S1 cite l’auteur ou l’autrice (2026-12-07) :

> "deberias traer todo, y actuar de acuerdo a lo que hace la conversacion, con las reglas de narsil pet"

Traduction en français : tu devrais tout apporter, et agir d’après ce que fait la conversation, avec les règles de narsil-pet. Quand le plan a été montré, l’auteur ou l’autrice a demandé que le travail aille dans une autre pull request : « en otro pr, el 40 ya lo mergee » (dans une autre PR, j’ai déjà fusionné la 40, celle des niveaux). Le plan approuvé est dans la S2 du même fichier : les règles d’humeur dans le mod de chaque session, envoyées au hub seulement quand l’humeur change, et le sprite dessiné dans une racine fantôme.

Le même journal (S3) dit qu’un tour qui se termine avec un travail d’arrière-plan encore en cours ne rapporte aucune XP.

#### Reconstitution à partir de l’historique des commits

- `6fb16ab` (2026-12-07) "feat: bring Narsil's levels from narsil-pet to Mastermind". Son message : chaque session gagne de l’XP (10 par tour répondu, 5 par exécution de tests réussie, 3 par sous-agent terminé), la garde dans le magasin du mod et la rapporte. La fenêtre montre le niveau et fait la fête pour un nouveau niveau ou une nouvelle étape.
- `3c26ce4` (2026-12-07) "feat: report Narsil's mood under narsil-pet's rules". Chaque session suit ce que fait Claude et rapporte l’humeur quand elle change.
- `c35ec8e` et `f03325a` (2026-12-07) rapportent au hub le remplissage du contexte et le cache de prompt de chaque session et listent chaque conversation avec son état, son contexte et son cache.
- `0cac797` (2026-12-04) "feat(app): show the plan's 5-hour and weekly limits at the top". Son message dit que pour chaque limite, la plus haute mesure de la période en cours l’emporte.
- `acc1c02` (2026-12-13) "fix(app): check the shape of Narsil's experience before it reaches her drawing". C’est pourquoi `level.js` revérifie les nombres.

## Code de référence

Ces extraits sont cités tels quels depuis [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT).

Depuis `hooks/xp.ts`, les trois gains et les étapes :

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

Depuis `hooks/mood.ts`, les outils dont les appels ne sont pas du travail pour elle :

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

Depuis `hooks/usage.ts`, le moment où le cache devient froid :

```ts
export function cacheField(requestAt: number, minutes: number): CacheField {
  return { endsAt: requestAt + minutes * 60_000, minutes }
}
```

Depuis `app/renderer/level.js`, le texte en haut de la fenêtre :

```js
export const levelText = (xp) => `⭐ Nivel ${xp.level} · ${xp.into}/${xp.needed} XP`
```

## Erreurs fréquentes et comment tester

- **Mettre les règles dans le hook.** L’XP, les niveaux et les humeurs sont purs dans `xp.ts` et `mood.ts`. Le hook ne fait que les alimenter.
- **Payer un tour avec un travail en cours.** Un tour qui s’arrête avec des tâches d’arrière-plan encore en cours n’est pas terminé. Il affiche `running` et ne rapporte rien.
- **Laisser les sous-agents la faire bouger.** Seuls les appels de la conversation principale fixent son humeur. Les appels d’un sous-agent la feraient sauter dans tous les sens.
- **Compter comme du travail les appels de liste de tâches de l’application.** Ils sont dans la liste silencieuse.
- **Se fier à un nombre stocké.** La valeur de n’importe quelle version passe par `xpOf`. La fenêtre revérifie la forme avant de dessiner.
- **Mélanger la durée du cache.** Le cache d’un abonnement dure une heure et celui d’une clé d’API cinq minutes. Une conversation au travail n’en montre aucun.
- **Déplacer les lignes à chaque changement.** Une ligne garde la place qu’elle a reçue en arrivant.

Pour tester, `claude plugin test .` lance `hooks/xp.test.ts`, `hooks/mood.test.ts` et `hooks/usage.test.ts`. Le côté de la fenêtre se lance avec `node --test --test-timeout=8000 app/test/*.test.mjs`. Essayez à la main : demandez à Claude de lire un fichier et regardez-la jouer `reading`, puis lancez vos tests et voyez l’XP croître de 5 quand ils réussissent.

## Pour aller plus loin

- L’art du sprite vient de `tools/port-narsil-sprite.mjs` et `tools/narsil-loop.mjs`, qui transforment des vidéos de 8 secondes en petites boucles. Les étapes 1 et 2 ont les propres boucles, plus nettes, de l’auteur ou de l’autrice.
- Ajoutez un sixième gain, par exemple une pull request fusionnée, et décidez d’où vient son événement.
- Comparez la barre de contexte avec l’anneau de contexte de la carte mentale (guide [5](/fr/mods/mastermind/mind-map/)) : lequel des deux devrait vous avertir en premier ?
- Le guide [17](/fr/mods/mastermind/keys-and-privacy/) clôt le parcours avec les clés et ce qui quitte votre ordinateur.
