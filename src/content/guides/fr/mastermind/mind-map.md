---
title: La carte mentale
description: 'Comment chaque session classe ses appels d’outils en dix stations et n’envoie au hub qu’une station et un court libellé, jamais une commande ni un fichier, pour que la fenêtre les dessine.'
route: mastermind
order: 5
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/map/classify.ts
  - repo: mastermind
    path: hooks/map/feed.ts
  - repo: mastermind
    path: hooks/map/stations.ts
  - repo: mastermind
    path: hooks/map/words.ts
  - repo: mastermind
    path: hooks/map/classify.test.ts
  - repo: mastermind
    path: hooks/map/LICENSE-lot-map.txt
  - repo: mastermind
    path: app/renderer/map/board.js
  - repo: mastermind
    path: hub/server.mjs
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: odd/tasks/window.md
---

## Ce que ça fait

Claude peut travailler pendant des minutes et toucher des dizaines de fichiers. La carte mentale répond à « que fait-il en ce moment ? » avec une image au lieu d’un journal qui défile. Elle se trouve en haut du centre de la fenêtre, au-dessus du chat, et dessine la session que vous regardez.

Le travail de Claude se pose sur dix **stations**. La fenêtre les montre avec des noms espagnols :

| Station     | Sens       | Ce qui s’y pose                                                                             |
| ----------- | ---------- | ------------------------------------------------------------------------------------------- |
| `Tú`        | Vous       | Vos messages, les réponses de Claude, les questions et les fichiers pour vous.              |
| `Modelo`    | Modèle     | Chaque étape du modèle, un changement de modèle, une compaction du contexte.                |
| `Memoria`   | Mémoire    | Les serveurs de mémoire que vous nommez. Vide par défaut.                                   |
| `Archivos`  | Fichiers   | Lectures, modifications et recherches, et commandes shell qui ne touchent que des fichiers. |
| `Terminal`  | Terminal   | Toute autre commande.                                                                       |
| `Red`       | Réseau     | Récupérations et recherches web, commandes réseau, la plupart des outils MCP.               |
| `Navegador` | Navigateur | Les outils de navigateur comme Claude in Chrome.                                            |
| `Agentes`   | Agents     | Les sous-agents et le travail d’arrière-plan.                                               |
| `Skills`    | Skills     | Les skills, la recherche d’outils et le catalogue de plugins.                               |
| `Hooks`     | Hooks      | Un hook qui a refusé un appel, a posé une question ou a pris un moment.                     |

Autour d’elles, le README liste ce que montre l’image : des impulsions le long des rayons, des fautes, des sous-agents, des tâches d’arrière-plan, le modèle et son étape, un anneau pour le remplissage du contexte, et Narsil au cœur. Sa section s’intitule `Mapa mental` (« Carte mentale »). Narsil elle-même est le sujet des [niveaux et de l’humeur de Narsil](/fr/mods/mastermind/narsil-levels-and-mood/).

Les entrées portent de courts libellés en espagnol : `mensaje nuevo` (« nouveau message »), `respuesta lista` (« réponse prête »), `turno interrumpido` (« tour interrompu »), `opus 5.5 · paso 3` (modèle et étape), `compactando el contexto` (« compaction du contexte »), `pidió permiso: Bash` (« a demandé l’autorisation : Bash »).

## Comment ça marche à l’intérieur

La carte n’est pas une fonction de la seule fenêtre. Le mod de chaque session décide de ce que signifie un appel, et la fenêtre ne fait que dessiner ce qu’on lui dit. Cette séparation compte pour la confidentialité, et c’est l’idée principale de ce guide.

### La classification s’exécute dans la session

`hooks/map/classify.ts` prend le nom et l’entrée d’un outil et renvoie une station et un libellé. Seule cette paire quitte la session. Le README énonce la règle : le hub reçoit « a station and a short label (a file's name, the description Claude gave a command or an agent, a web address's host), never a command, a file's contents, a search pattern or a query; an MCP tool shows its name only » (une station et un court libellé : le nom d’un fichier, la description que Claude a donnée à une commande ou à un agent, l’hôte d’une adresse web ; jamais une commande, le contenu d’un fichier, un motif de recherche ou une requête ; un outil MCP ne montre que son nom).

Le code est un peu plus exact que cette phrase à deux endroits, donc lisez le code :

- Le libellé d’un fichier est constitué des **deux dernières parties** de son chemin, comme `src/app.ts` (`lastTwo`).
- Une commande shell est étiquetée avec la `description` que Claude lui a donnée. Sans description, le libellé n’est que le nom de la première commande.

Pour une adresse web, `hostOf` garde l’hôte et jette tout le reste : ni identifiant, ni mot de passe, ni chemin, ni requête. Un mot de passe écrit dans un lien, comme `user:pa/ss@host`, est lu comme l’hôte `host`. Le libellé est aussi nettoyé des caractères de contrôle et coupé à 120 caractères (`clean`).

Une commande shell va vers une station selon ce qu’elle exécute. Le code regarde à travers les enveloppes (`bash -c "…"`, `eval`, `find -exec`, `docker exec`), puis :

1. Une commande réseau (`curl`, `gh`, `ssh`, `git push`...) va à `Red`.
2. Une ligne faite uniquement de commandes sur des fichiers (`cat`, `grep`, `ls`, `rm`...) va à `Archivos`.
3. Tout le reste va à `Terminal`.

PowerShell a ses propres listes de mots, parce que ses commandes ont d’autres noms.

### Les opérations que reçoit le hub

Le mod transforme chaque événement en une **opération de tableau** et l’envoie au hub par `POST /sessions/<id>/events`. Le README les liste : `begin`, `finish`, `background`, `settle`, `skill`, `clear-faults`, `agent-done`, `turn-end` et `reset`. Quelques exemples tirés de `hooks/map/feed.ts` :

- Un appel d’outil ouvre une entrée avec `begin`. Quand sa réponse revient, l’entrée se ferme avec `finish` comme `ok`, `err` ou `block`.
- Un appel qui a lancé une tâche d’arrière-plan (sa réponse porte un identifiant de tâche) reste ouvert sous `background`. Quand la notification de la tâche arrive, `settle` la ferme. Une notification n’est jamais comptée comme un message de vous.
- Un nouveau message de vous envoie `clear-faults`, de sorte que ce qui s’est mal passé en chemin vers la dernière réponse est oublié, puis `begin` sur `Tú` avec `mensaje nuevo`.
- Un tour terminé écrit `respuesta lista` sur `Tú`, ou `turno interrumpido` comme erreur quand il a été arrêté, et envoie `turn-end`. Les appels qui n’ont jamais répondu se ferment, tout comme les tâches d’arrière-plan vieilles d’une heure.
- Une étape du modèle écrit `<model> · paso <n>`, et un changement de modèle apparaît comme un passage tel que `opus 5.5 → sonnet 5.5`. Quand une étape se termine, le mod lit le pourcentage du contexte dans l’utilisation de la session et l’envoie avec `finish` : c’est l’anneau.
- Un hook qui a refusé un appel écrit `detuvo <tool>` (« a arrêté <tool> ») sur `Hooks` comme un blocage. Un hook qui a posé une question écrit `pidió permiso: <tool>`. Un hook qui a pris 400 ms ou plus écrit `comprobación antes de <tool>` (« vérification avant <tool> »). Les propres mots du refus restent en arrière, parce qu’ils peuvent répéter toute la commande.

Les opérations passent par une file qui envoie une à la fois, de sorte que le `finish` d’un outil rapide n’atteint jamais le hub avant son `begin`. 200 au plus attendent. Le code énonce une règle de plus : le flux « never waits on the hub or alters an input, a result or a decision » (n’attend jamais le hub ni ne modifie une entrée, un résultat ou une décision). La carte ne retient jamais un outil.

### Ce que garde le hub et ce que dessine la fenêtre

Le hub ne garde que les propres champs du tableau (`tool`, `id`, `station`, `label`, `from`, `status`, `agentId`, `task`, `mark`, `uncounted`, `model`, `step`, `context`), et jette chacun de ceux qui sont mal formés. Il tient les 2000 événements les plus récents en mémoire seulement. La fenêtre les lit chaque seconde et les applique avec `app/renderer/map/board.js`, un tableau par session. Le tableau garde les 80 entrées les plus récentes, jusqu’à 16 de plus pour les tâches d’arrière-plan encore en cours, et 12 sous-agents, et il ferme une tâche d’arrière-plan au bout d’une heure. Le dessin est une simple chaîne SVG. Un test fixe qu’un libellé ne devient jamais du balisage.

Si le hub redémarre, il numérote de nouveau ses événements à partir de 1, et la fenêtre repart de zéro avec ses tableaux. Une session nouvelle ou rechargée envoie d’abord `reset`.

### Crédit

La carte est un portage de [lot-map](https://github.com/alexeyw/lot-map), MIT, Copyright (c) 2026 Aleksei Volodin. L’avis voyage avec le code dans `hooks/map/LICENSE-lot-map.txt` et `app/renderer/map/LICENSE-lot-map.txt`, et les fichiers qui portent son code le disent dans leurs en-têtes. Si vous réutilisez l’idée, gardez cet avis.

## Le construire avec Claude

Demandez à Claude l’idée qui compte : classer dans la session, n’envoyer qu’une station et un libellé. Ne demandez pas « une vue en direct de la session » en général, sinon il risque d’envoyer l’entrée de l’outil à la fenêtre et de la filtrer là-bas.

### Un prompt à utiliser

Le prompt suivant a été écrit pour ce guide à titre de suggestion. Ce n’est pas le prompt de l’auteur ou de l’autrice.

> Dans mon plugin Claude Code `my-map`, ajoute une fonction `classify(tool, input)` qui renvoie `{ station, label }` pour un appel d’outil, avec les stations `you`, `files`, `shell`, `web` et `agents`. Read, Edit et Write vont à `files` et le libellé est constitué des deux dernières parties du chemin. Bash va à `shell` et le libellé est la `description` qu’il a reçue, sinon le premier mot de la commande ; une commande qui commence par `curl` ou `gh` va à `web`. WebFetch va à `web` et le libellé est seulement l’hôte, jamais un identifiant, un chemin ou une requête. Tout outil MCP va à `web` avec son seul nom. Puis, dans un hook `tool.call`, envoie `{ kind: 'begin', id, station, label }` à mon serveur local sans l’attendre, et `{ kind: 'finish', id, status }` quand l’appel répond. Avant d’écrire quoi que ce soit, consulte la skill `plugin-authoring` pour l’API exacte des hooks ; n’invente aucun appel. Écris des tests qui prouvent qu’un libellé ne contient jamais le texte de la commande, un mot de passe dans une URL ou un motif de recherche.

### Ce qu’il faut vérifier dans la réponse de Claude

1. La classification s’exécute dans le hook, dans la session. Le serveur reçoit `station` et `label`, jamais `input`.
2. Un libellé tiré d’un chemin est le nom du fichier ou ses deux dernières parties, pas le chemin complet.
3. Un libellé d’URL est l’hôte seul. Essayez `https://user@example.com/a?q=1` et lisez le résultat.
4. Un libellé de shell vient de la `description`, pas du texte de la commande.
5. L’envoi n’est pas attendu : un serveur lent ou mort ne peut pas retarder un appel d’outil. Vérifiez que `begin` et `finish` passent par une seule file pour que `finish` ne dépasse jamais `begin`.
6. Le hook renvoie l’appel inchangé. La carte ne doit jamais modifier une entrée, un résultat ou une décision.

Si une vérification échoue, dites ce que vous voyez : « le libellé d’un appel Bash montre toute la commande ».

### Comment l’auteur l’a demandé

Celle-ci est consignée. `docs/project/PROJECT.md` dans narsil-mastermind garde l’idée qui décrit la fenêtre, avec son id `dzdprx` :

> "Ventana del concepto: al centro el mapa mental de narsil-check con toda su funcionalidad; alrededor Brief, Files, Ideas, Plan, Next steps y Warnings; un cuadro de imagen conceptual o diagrama de flujo según el tipo de proyecto; y el chat con su cuadro de texto como en la app."

Traduction en français : la fenêtre du concept : au centre, la carte mentale de narsil-check avec toute sa fonctionnalité ; autour, Brief, Files, Ideas, Plan, Next steps et Warnings ; un cadre d’image conceptuelle ou de diagramme de flux selon le type de projet ; et le chat avec sa zone de texte comme dans l’application.

L’étape du plan qui en découle, l’étape 4 dans le même fichier :

> "Ventana Electron con el diseño del concepto: mapa mental portado de narsil-check al centro; paneles Brief, Files, Ideas, Plan, Next steps, Warnings y Concepto/diagrama alrededor; chat abajo."

Traduction en français : une fenêtre Electron avec le design du concept : la carte mentale portée depuis narsil-check au centre ; les panneaux Brief, Files, Ideas, Plan, Next steps, Warnings et Concept/diagramme autour ; le chat en bas.

`odd/tasks/window.md` consigne que le propriétaire a commencé cette étape avec le message `"Paso 4"` (« Étape 4 »). Sa spec S4 est écrite par l’agent, pas par l’auteur ou l’autrice. Elle dit que la carte garde tout son comportement « with the classification run inside the mod: the hub receives the station and the safe label only, never a command, a file's contents, a pattern, a query or a full URL » (la classification s’exécutant dans le mod : le hub ne reçoit que la station et le libellé sûr, jamais une commande, le contenu d’un fichier, un motif, une requête ou une URL complète). C’est la décision que ce guide explique.

#### Reconstitution à partir de l’historique des commits

D’après `git log -- hooks/map app/renderer/map` dans narsil-mastermind, tous le 2026-12-03 :

- `33248a6` "feat(mod): classify the work in the session and send the mind map's board operations". La classification et le flux.
- `008f509` "feat(window): port narsil-check's mind map drawing and board". Le dessin dans la fenêtre.
- `ee6a73e` "feat(window): lay out the concept around the live map and chat". La disposition autour.

## Code de référence

Ce sont de courts extraits cités tels quels depuis [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT), dont la carte est un portage de lot-map (MIT). Votre propre version peut différer et être juste.

Depuis `hooks/map/classify.ts`, les cas qui décident d’une station et d’un libellé :

```ts
    case 'WebFetch':
      return { station: 'web', label: hostOf(str(input.url)) }
    case 'WebSearch':
      return { station: 'web', label: t.webSearch }
    case 'Agent':
      return { station: 'agents', label: str(input.description) || t.subagent }
```

Depuis le même fichier, le libellé du shell, et le repli pour tout outil qu’il ne connaît pas :

```ts
const label = description.trim() || base(lines[0]?.[0] ?? 'shell')
```

```ts
if (mcp === null) return { station: 'shell', label: tool }
```

Depuis `hooks/map/feed.ts`, la file qui garde les opérations en ordre :

```ts
const PENDING_MAX = 200
const pending: MapOp[] = []
```

```ts
function post($: EngineInterface, op: MapOp): void {
  if (!target) return
  pending.push(op)
  if (pending.length > PENDING_MAX) pending.shift()
  if (!isDraining) void drain($).catch(() => undefined)
}
```

## Erreurs fréquentes et comment tester

Elles viennent du code et de ses tests :

- **Envoyer l’entrée et filtrer plus tard.** Une fois qu’une commande atteint le hub, elle peut être journalisée ou lue par tout ce qui lit le hub. Classez là où vit le texte.
- **Un libellé d’URL qui garde le chemin.** Un chemin peut contenir un jeton. Gardez l’hôte seul, et lisez-le selon la règle qu’un mot de passe peut contenir `/`, `?` ou `#`.
- **Étiqueter une commande avec son texte.** Utilisez la description que Claude lui a donnée, ou le nom de la commande.
- **Se fier au texte de refus d’un hook.** Il peut répéter la commande. La carte n’écrit que `detuvo <tool>`.
- **Attendre l’envoi.** Une carte qui attend le hub ralentit chaque outil.
- **Laisser `finish` dépasser `begin`.** Envoyez depuis une seule file, une à la fois.
- **Oublier de repartir de zéro.** Une session rechargée ou un hub redémarré envoie `reset`, sinon les anciennes entrées restent.

Pour tester, `claude plugin test .` lance `hooks/map/classify.test.ts`. « every kind of call lands on its station » (chaque sorte d’appel tombe sur sa station) vérifie l’acheminement, « a command behind a wrapper or inside another is the command it runs » (une commande derrière une enveloppe ou à l’intérieur d’une autre est la commande qu’elle exécute) les enveloppes, et « labels never carry what was written, searched or a password » (les libellés ne portent jamais ce qui a été écrit, cherché ni un mot de passe) la règle de confidentialité. Dans `hooks/register.test.tsx`, « your message and the answer show on the map and in the chat » (votre message et la réponse apparaissent sur la carte et dans le chat) et « a call a settings hook refused shows the hook stopping it, and closes as blocked » (un appel qu’un hook de réglages a refusé montre le hook qui l’arrête, et se ferme comme bloqué) vérifient le flux. Ouvrez ensuite une session avec le plugin, demandez à Claude de lire un fichier et de lancer `ls`, et regardez les entrées apparaître sur `Archivos`.

## Pour aller plus loin

- Le côté de la fenêtre se trouve dans [la fenêtre](/fr/mods/mastermind/the-window/). Le hub qui transporte les opérations se trouve dans [le hub](/fr/mods/mastermind/the-hub/).
- La carte n’occupe que le haut du centre de la fenêtre. Le chat en dessous se trouve dans [le chat et les prompts](/fr/mods/mastermind/chat-and-prompts/).
- La même fenêtre liste aussi les vulnérabilités connues du dossier que vous regardez : [vulnérabilités](/fr/mods/mastermind/vulnerabilities/).
- Nommez vos propres serveurs de mémoire dans `MapSetup` et la station `Memoria` cesse d’être vide. Le type de réglage existe dans `hooks/map/stations.ts`, mais le mod le livre avec toutes les listes vides.
