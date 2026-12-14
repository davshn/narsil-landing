---
title: Le chat et les prompts
description: 'Comment le chat de la fenêtre est reconstruit depuis la conversation, comment vos prompts tapés ou dictés atteignent la session, et la réponse en direct, les commandes slash et Detener.'
route: mastermind
order: 6
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/chat.ts
  - repo: mastermind
    path: hooks/register.tsx
  - repo: mastermind
    path: hooks/suggest.ts
  - repo: mastermind
    path: hooks/chat.test.ts
  - repo: mastermind
    path: app/attachments.cjs
  - repo: mastermind
    path: app/renderer/view.js
  - repo: mastermind
    path: app/renderer/attachments.js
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

Sous [la carte mentale](/fr/mods/mastermind/mind-map/), la fenêtre a un chat. Il montre la conversation que vous avez choisie dans la liste des conversations : vos messages tels que vous les avez écrits, et les réponses de Claude telles que les lit Markdown (titres, gras, code, listes, citations, tableaux). Sa zone envoie un prompt à cette conversation, et vous n’avez pas besoin que l’application Claude soit au premier plan pour cela.

Ce que vous pouvez faire depuis le chat :

- **Écrire un prompt.** Entrée envoie, Maj+Entrée passe à la ligne, et la zone grandit jusqu’à environ huit lignes. Le prompt arrive dans la session comme si vous l’aviez tapé dans Claude.
- **Regarder la réponse s’écrire.** Pendant qu’un tour s’exécute, une dernière bulle pâle avec un curseur montre le texte que Claude est en train d’écrire. Elle disparaît quand la réponse arrive dans le chat.
- **Voir votre file.** Un message qui attend encore apparaît comme une bulle pâle marquée `En cola` (« En file »). Un crayon le reprend dans la zone pour le modifier, et une croix l’annule.
- **Lancer une commande slash.** Tapez `/` au début et la fenêtre liste jusqu’à huit commandes correspondantes au-dessus de la zone.
- **Arrêter et reprendre.** Un carré rouge arrête le tour en cours. Ensuite, un bouton lecture envoie `Continúa donde lo dejaste.` (« Continue là où tu t’étais arrêté. »), et la session affiche `detenida` (« arrêtée »).
- **Accepter une suggestion.** Quand la zone est vide, une estimation de votre prochain message s’y affiche en pâle. La flèche droite ou Tab la met dans la zone.
- **Joindre des fichiers.** Un bouton trombone, le glisser-déposer ou le collage.
- **Copier.** Un bouton sur chaque message le copie tel qu’il est écrit, et un autre sur chaque bloc de code copie le code seul.

Dicter un prompt par la voix emprunte le même chemin que le taper. Cette partie se trouve dans la [dictée](/fr/mods/mastermind/dictation/).

## Comment ça marche à l’intérieur

La fenêtre ne parle jamais à Claude. Le chat est une vue de ce que le mod de chaque session rapporte au hub, et la zone ne fait qu’ajouter à une file que le mod lit. Voir [le hub](/fr/mods/mastermind/the-hub/) pour le serveur et [la fenêtre](/fr/mods/mastermind/the-window/) pour l’application.

### Le chat est reconstruit à partir de la conversation

Le hub garde le chat en mémoire. Quand il redémarre, ou quand vous démarrez une session qui tournait avant, cette mémoire est vide. Le mod le reconstruit donc à partir de la conversation elle-même. `hooks/chat.ts` est pur : il prend les messages de la session (lus avec `$.session.messages`) et renvoie les entrées.

- Chacun de vos messages compte, et **la dernière réponse de chaque tour** aussi.
- Les résultats d’outils, les notifications de tâches, les rappels système, le résumé d’une conversation précédente et les lignes de commande sont laissés de côté. Un texte qui commence par `<` n’est pas un message de vous.
- Un tour encore en cours n’a pas encore de réponse.
- Les 200 plus récents sont gardés, et tout le corps doit tenir sous la limite de requête du hub, donc les entrées les plus anciennes sont écartées jusqu’à ce qu’il tienne.

La reconstruction s’exécute quand le mod se charge (une conversation démarrée, reprise ou rechargée) et chaque fois que le hub répond à un rapport par `201`, ce qui signifie « je ne connaissais pas cette session ». Elle remplace ce que le hub détenait. Ensuite, les nouvelles entrées arrivent en direct : votre message au début d’un tour et la réponse de Claude à sa fin. Ce que le hub oublie, comme les actions de Claude entre deux messages, ne revient pas avec une reconstruction.

### Vos prompts passent par une file

La zone envoie le texte à `POST /sessions/<id>/prompts`. Le hub met en file jusqu’à 50 par session et en refuse davantage avec `429`. Cet appel demande la clé propre à la fenêtre, donc rien d’autre que la fenêtre ne peut mettre un prompt en file (voir [autorisations et questions](/fr/mods/mastermind/permissions-and-questions/)).

Le mod lit la file à chaque battement (toutes les 5 secondes) et soumet chaque prompt, dans l’ordre, avec `$.prompt.submit` et `asUser: true`, de sorte que Claude le traite comme votre propre message. Quand la session est au repos, chacun démarre un tour. Pendant qu’un tour de la conversation principale s’exécute, une seconde vérification chaque seconde laisse un message entrer dans ce tour après les appels d’outils en cours (`wait: false`), comme le fait un message tapé en plein tour dans l’application. Le tour d’un sous-agent à lui seul n’en prend aucun. Un message qui entre dans un tour en cours apparaît dans le chat au moment où il entre, et pas une seconde fois s’il démarre ensuite un tour à lui.

Tant que des prompts attendent dans le hub, la fenêtre les montre après le chat sous la forme `En cola`. Le crayon et la croix appellent le `DELETE /sessions/<id>/prompts/<promptId>` du hub. Une fois que le mod a pris un message, il ne peut plus être repris depuis la fenêtre.

### La réponse en direct

Pendant qu’un tour de la conversation principale s’exécute, le mod envoie le texte que Claude est en train d’écrire à `POST /sessions/<id>/live` toutes les demi-secondes. La fenêtre le lit deux fois par seconde. Le hub ne le garde qu’en mémoire, et l’efface quand la réponse arrive dans le chat. La voix ne lit toujours que la réponse terminée.

### Les commandes slash

Avec son premier rapport, le mod envoie les commandes slash de la session, depuis `$.command.list()`. Un message de la fenêtre qui commence par une barre oblique et nomme l’une d’elles est exécuté avec `$.command.run`. Il ne va pas à Claude. Sa ligne apparaît dans le chat, et en dessous ce que la commande a affiché. Un message envoyé pendant qu’un tour s’exécute attend dans le hub la fin du tour. Un nom que la session n’a pas reçoit une réponse dans le chat : `No hay ningún comando /x en esta sesión.` (« Il n’y a aucune commande /x dans cette session. »).

### Le prompt suggéré

Après chaque tour de la conversation principale, tant que la fenêtre est ouverte, le mod demande à Haiku une courte ligne avec votre prochain message probable, à partir de votre dernier message et de la réponse de Claude. L’application Claude obtient sa propre estimation du moteur sur un canal qu’aucun hook n’entend, donc c’est **une requête Haiku de plus par tour, comptée dans le coût de la session**. Une estimation qui échoue, ou qui arrive après qu’un autre tour a démarré, est écartée. Si le moteur en propose une par `prompt.suggest`, c’est celle-là qui est prise.

### Detener et Reanudar

Pendant que le tour de la conversation principale s’exécute, le rapport dit `running`, et le mod demande au hub chaque seconde si le Detener de la fenêtre a été pressé. Si c’est le cas, il termine le tour avec `$.turn.abort`. Un tour arrêté ainsi, ou avec Échap, laisse la session `paused` jusqu’à son prochain tour, donc la fenêtre propose Reanudar (« Reprendre »).

### Les pièces jointes

Un mod ne peut pas mettre les octets d’un fichier dans un prompt. Le processus principal de la fenêtre copie donc chaque fichier dans un dossier de pièces jointes sous un nom simple, et le message liste les chemins après votre texte : `Adjuntos (ábrelos con Read): …` (« Pièces jointes (ouvrez-les avec Read) »). Claude les ouvre avec `Read`, qui affiche les images et les PDF.

- Jusqu’à 10 fichiers par message. Un fichier de plus de 30 Mo, un dossier, ou une image collée qui n’est pas en PNG, JPEG, GIF ou WebP n’est pas joint, et une note sous le chat dit pourquoi.
- Les copies jointes depuis plus de 7 jours sont supprimées à l’ouverture de la fenêtre et avant chaque nouvelle copie.
- Le dossier est le dossier d’état du hub plus `attachments` (`%LOCALAPPDATA%\narsil-mastermind\attachments` par défaut).
- Le mod laisse Claude lire ce dossier, et rien d’autre autour, sans demander. La règle exacte se trouve dans [autorisations et questions](/fr/mods/mastermind/permissions-and-questions/).

## Le construire avec Claude

Demandez à Claude le chat dans l’ordre où il fonctionne vraiment : la vue est une copie, la file est la vérité. Si Claude laisse la fenêtre parler directement à la session, vous perdez à la fois la sécurité et l’ordre.

### Un prompt à utiliser

Le prompt suivant a été écrit pour ce guide à titre de suggestion. Ce n’est pas le prompt de l’auteur ou de l’autrice.

> Dans mon plugin Claude Code `my-chat`, ajoute un chat qu’une fenêtre locale séparée peut lire et écrire par un petit serveur local. Dans un hook `turn.start`, envoie `{ from: 'you', text }`, et dans `turn.complete`, envoie `{ from: 'claude', text: lastAnswer }`, les deux sans les attendre. Toutes les 5 secondes, prends les prompts en file du serveur, le plus ancien d’abord, et soumets chacun avec `$.prompt.submit({ text, asUser: true })` ; si un tour s’exécute, passe `wait: false` pour qu’il entre dans ce tour. Ajoute une fonction `chatFromMessages` dans son propre fichier qui reconstruit le chat à partir de `$.session.messages` : garde vos messages et la dernière réponse de chaque tour, écarte les résultats d’outils, les rappels et les notifications, et garde les 200 plus récents. Appelle-la quand le plugin se charge. Avant d’écrire quoi que ce soit, consulte la skill `plugin-authoring` pour le hook exact et les appels `$.prompt`, `$.session` et `$.turn` ; n’en invente aucun. Teste `chatFromMessages` avec une conversation qui a des résultats d’outils et un tour en cours.

### Ce qu’il faut vérifier dans la réponse de Claude

1. La fenêtre n’appelle jamais Claude. Elle envoie au serveur et le mod soumet.
2. Le mod soumet avec `asUser: true`, et avec `wait: false` seulement pendant que son propre tour s’exécute.
3. La reconstruction garde vos messages et la dernière réponse de chaque tour, et laisse de côté les résultats d’outils et les rappels.
4. Un tour encore en cours n’a pas encore de réponse dans le chat reconstruit.
5. La file a une limite et un moyen de reprendre un message.
6. Un prompt tapé pendant qu’un tour s’exécute ne démarre pas un second tour par-dessus.

Si une vérification échoue, dites à Claude ce que vous voyez : « le chat reconstruit montre chaque résultat d’outil comme un message ».

### Comment l’auteur l’a demandé

Le chat fait partie du design que `docs/project/PROJECT.md` consigne dans l’idée `dzdprx`. Ses derniers mots :

> "y el chat con su cuadro de texto como en la app."

Traduction en français : et le chat avec sa zone de texte comme dans l’application.

Les fonctions ultérieures du chat ne sont consignées qu’à un seul endroit : les pièces jointes. Le même fichier garde l’idée `3sbj0k` :

> "Adjuntos desde Mastermind: 📎, arrastrar y pegar en el chat, y por voz «agrega un pantallazo de Chrome» o «agrega el archivo informe de Descargas». Cada archivo se copia a una carpeta propia y su ruta va con el mensaje; Claude solo puede leer esa carpeta sin preguntar."

Traduction en français : des pièces jointes depuis Mastermind : le trombone, le glisser-déposer et le collage dans le chat, et par la voix « ajoute une capture d’écran de Chrome » ou « ajoute le fichier rapport de Téléchargements ». Chaque fichier est copié dans un dossier à lui et son chemin accompagne le message ; Claude ne peut lire que ce dossier sans demander.

Et l’étape 12 du plan dans le même fichier ordonne le travail : « primero 📎, arrastrar y pegar en el chat de la ventana (...); después pantallazos y archivos por voz » (d’abord le trombone, le glisser-déposer et le collage ; ensuite les captures d’écran et les fichiers par la voix).

Le journal dans `odd/tasks/window.md` a une spec pour le chat, S6, mais c’est l’agent qui l’a écrite, donc elle n’est pas citée ici comme celle de l’auteur ou de l’autrice.

#### Reconstitution à partir de l’historique des commits

Les autres fonctions n’ont pas de demande consignée, seulement des commits dans narsil-mastermind :

- `d5e92cf` (2026-12-09) "feat: rebuild a conversation's chat from its own messages when the hub has none", et `2d0d401` "fix: rebuild a conversation's chat whenever the mod loads". Le message du second dit pourquoi : "A conversation the hub already knew never got its chat rebuilt".
- `5f12803` (2026-12-10) "feat: stop and resume a conversation from the window".
- `c66ef9f` (2026-12-11) "feat: offer the Claude app's suggested prompt in the window's chat", puis `d4566c0` (2026-12-13) "feat: guess your next message with Haiku after each turn, for the window's chat box".
- Le 2026-12-12 : `40adc1d` "send the window's messages into the running turn", `7041eda` "show Claude's reply in the window's chat as it is written", `e63335d` "show Claude's actions in the window's chat, and keep a longer history", `120f727` "run the session's slash commands from the window", et `3dec3d8` "show the messages waiting in the hub in the window's chat, to edit or cancel them".
- `0213d73` (2026-12-07) "feat: attach files to a message from the window".

## Code de référence

Ces extraits sont cités tels quels depuis [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Votre propre version peut différer et être juste.

Depuis `hooks/chat.ts`, ce que garde la reconstruction :

```ts
export function chatFromMessages(messages: readonly Message[], options: { isTurnRunning?: boolean } = {}): ChatEntry[] {
  const chat: ChatEntry[] = []
  let answer: string | undefined
  const closeTurn = () => {
    if (answer !== undefined) chat.push({ from: 'claude', text: answer })
    answer = undefined
  }
```

Depuis `hooks/register.tsx`, comment un prompt en file entre, dans un tour en cours ou comme un nouveau :

```ts
if (!isInTurn) {
  await $.prompt.submit({ text, asUser: true })
  continue
}
await $.prompt.submit({ text, asUser: true, wait: false })
chatMidTurn($, text)
```

Et le Detener, qui ne termine le tour que s’il est celui de la session elle-même :

```ts
if (!held || typeof held !== 'object' || (held as { stop?: unknown }).stop !== true) return
if (mainTurn === turnId) await $.turn.abort({ turnId })
```

## Erreurs fréquentes et comment tester

Elles viennent du code et des tests du mod :

- **Montrer un résultat d’outil comme un message.** La reconstruction doit écarter les résultats, les rappels et les notifications de tâches. Testez-la avec une conversation qui a les trois.
- **Ne reconstruire qu’une fois.** Une conversation que le hub connaissait déjà n’a jamais retrouvé son chat. Reconstruisez quand le mod se charge et quand le hub dit qu’il ne connaît pas la session.
- **Démarrer un second tour.** Pendant qu’un tour s’exécute, un message doit y entrer, pas mettre en file un nouveau tour derrière. Un message qui entre puis démarre aussi son propre tour doit apparaître une seule fois.
- **Un germe trop gros pour le hub.** Écartez les entrées les plus anciennes jusqu’à ce que le corps tienne, comme le fait `fitting`.
- **Cacher le coût de l’estimation.** Le prompt suggéré est une requête de modèle de plus par tour. Dites-le.
- **Lire une pièce jointe de n’importe où.** La fenêtre copie les fichiers dans un seul dossier sous des noms simples. Ne laissez passer aucun chemin extérieur.

Pour tester, `claude plugin test .` lance `hooks/chat.test.ts` : « the chat is each of your messages and the turn's last answer, as the window shows it » (le chat est chacun de vos messages et la dernière réponse du tour, tels que la fenêtre les montre), « a task notification, a summary of an earlier conversation and a command line are no message of yours » (une notification de tâche, un résumé d’une conversation précédente et une ligne de commande ne sont pas un message de vous) et « a turn still running has no answer yet, and the newest 200 are kept » (un tour encore en cours n’a pas encore de réponse, et les 200 plus récents sont gardés). `hooks/register.test.tsx` contient « dictated prompts are submitted in order, as your own words, at the next beat » (les prompts dictés sont soumis dans l’ordre, comme vos propres mots, au prochain battement), « while a turn runs, a message from the window enters it within a second and shows in the chat » (pendant qu’un tour s’exécute, un message de la fenêtre y entre en moins d’une seconde et apparaît dans le chat) et « a stop from the window ends the running turn within a second, and the session reports it stopped until its next turn » (un arrêt depuis la fenêtre termine le tour en cours en moins d’une seconde, et la session se rapporte arrêtée jusqu’à son prochain tour).

## Pour aller plus loin

- Le guide suivant couvre l’autre chose à laquelle la fenêtre répond pour vous : [les autorisations et les questions](/fr/mods/mastermind/permissions-and-questions/).
- Votre voix peut écrire dans la même zone : [la dictée](/fr/mods/mastermind/dictation/), et la fenêtre qui relit les réponses : [la lecture à voix haute](/fr/mods/mastermind/reading-aloud/).
- Une session peut garder une liste d’étapes et d’avertissements à côté du chat : [le plan et les avertissements](/fr/mods/mastermind/plan-and-warnings/).
- Les actions entre deux messages apparaissent comme une seule ligne dans le chat : fermée, combien il y en a et la dernière, avec ✓, ✗, ⊘ ou … pour une encore en cours. L’ouvrir liste chaque action, et celle d’un sous-agent est marquée `Agente:`.
