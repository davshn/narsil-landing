---
title: La fenêtre
description: 'Comment est construite la fenêtre de Narsil Mastermind : une application Electron qui lit le hub, montre chaque conversation, garde la page isolée et s’ouvre sur l’écran où vous travaillez.'
route: mastermind
order: 4
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: app/main.cjs
  - repo: mastermind
    path: app/preload.cjs
  - repo: mastermind
    path: app/hub-client.cjs
  - repo: mastermind
    path: app/page-protocol.cjs
  - repo: mastermind
    path: app/daylight.cjs
  - repo: mastermind
    path: app/renderer/app.js
  - repo: mastermind
    path: hooks/window.ts
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: odd/tasks/window.md
---

## Ce que ça fait

La fenêtre est l’endroit où vous voyez et décidez. C’est une application Electron, dans `app/`, et c’est la seule partie de Mastermind qui a un écran. Une seule fenêtre montre toutes les conversations que le hub connaît, avec en avant celle qui a le plus besoin de vous.

Le README en donne la disposition. La carte mentale en direct d’une session se trouve en haut du centre. Autour, les panneaux : Brief et Ideas à gauche, Conversaciones (« Conversations »), Plan et Warnings à droite. Le chat occupe le reste du centre. Au-dessus de la carte, une carte (une fiche) apparaît pour chaque autorisation ou question qui vous attend. En haut se trouvent les limites du forfait, le niveau de Narsil et l’état du hub. La fenêtre n’a pas de barre Fichier, Édition ou Affichage : le code appelle `Menu.setApplicationMenu(null)`.

Vous avez rarement à l’ouvrir. Une conversation de l’application Claude l’ouvre au démarrage, et de nouveau à votre premier message, quand elle est fermée et qu’Electron est installé à côté du mod. La fenêtre ne s’exécute qu’une fois : un second démarrage « quits at once » (quitte aussitôt) (`app.requestSingleInstanceLock()` dans `app/main.cjs`).

Chacun des guides suivants prend une de ses pièces : la [carte mentale](/fr/mods/mastermind/mind-map/), le [chat et les prompts](/fr/mods/mastermind/chat-and-prompts/), les [fiches](/fr/mods/mastermind/permissions-and-questions/), les [panneaux du plan et des avertissements](/fr/mods/mastermind/plan-and-warnings/), les [projets](/fr/mods/mastermind/projects/) et la [voix](/fr/mods/mastermind/the-ear/). Ce guide traite de la fenêtre en tant que programme : ce sur quoi elle tourne, ce qu’elle peut faire et où elle s’ouvre.

## Comment ça marche à l’intérieur

### Elle ne parle qu’au hub

La fenêtre ne touche jamais une session Claude Code. Tout ce qu’elle montre vient du [hub](/fr/mods/mastermind/the-hub/), et tout ce que vous décidez repasse par le hub : le mod de chaque session le lit à son prochain battement.

La page interroge régulièrement : `app/renderer/app.js` fixe `POLL_MS = 1000` pour la ronde des sessions et de la carte, et `ASK_POLL_MS = 250` pour les demandes, « so a permission is read as soon as it arrives » (pour qu’une autorisation soit lue dès qu’elle arrive). La fenêtre bat aussi au hub toutes les 3 secondes (`BEAT_MS` dans `app/main.cjs`), ce qui permet au hub de savoir que la fenêtre est ouverte. Le hub la compte comme ouverte pendant 10 secondes après le dernier battement.

### Deux mondes : la page et le processus principal

Electron divise une application en un processus principal, qui a Node et le système d’exploitation, et une page, qui est une page web. La fenêtre garde tout ce qui est sensible dans le processus principal :

- Le **processus principal** lit `hub.json`, détient le jeton et la clé de la fenêtre, fait tourner le terminal et le navigateur, copie les pièces jointes, lit la fiche du projet et ouvre les liens.
- La **page** (`app/renderer/`) dessine et n’a aucun moyen de faire autre chose que de demander au processus principal, par une courte liste d’appels nommés.

La page est créée isolée (sandbox), avec l’isolation de contexte activée et l’intégration de Node désactivée. C’est `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false` dans `app/main.cjs`. Le preload, `app/preload.cjs`, est la seule issue de la page. Son en-tête le dit : « the page's only way out: the sixteen calls of bridge.cjs, by name, and the voice » (la seule issue de la page : les seize appels de bridge.cjs, par leur nom, et la voix). La page ne détient jamais le jeton, la clé Gemini ni la clé Fish Audio ; l’en-tête ajoute « the token, the Gemini and Fish Audio keys and every check stay in the main process » (le jeton, les clés Gemini et Fish Audio et chaque vérification restent dans le processus principal).

Chaque appel tient en une ligne dans le preload :

```js
const call =
  (name) =>
  (...args) =>
    ipcRenderer.invoke(`hub:${name}`, ...args)
```

et le processus principal vérifie chaque appel avant de le transmettre. Le README énumère ce que cela signifie en pratique : une réponse est exactement un « allow », un « deny » avec une raison facultative, ou des réponses textuelles ; `project` ne prend qu’un identifiant de session, jamais un chemin ; le dossier d’une session n’est utilisé que si c’est un dossier de cette machine, avec son lecteur, « never a network share, to whose server Windows would send your credentials » (jamais un partage réseau, au serveur duquel Windows enverrait vos identifiants).

### Une page servie depuis son propre schéma

Une première version chargeait la page depuis `file:`. Cela laissait le `script-src 'self'` de la page prendre n’importe quel script du disque. `app/page-protocol.cjs` corrige cela : la page est servie sous `mastermind://app/`, et le gestionnaire ne donne que les fichiers de `app/renderer` et de xterm, selon le type de fichier. Le commentaire du fichier en donne la raison : « under this scheme 'self' is only what is served here » (sous ce schéma, « self » n’est que ce qui est servi ici). Le commit est `3f5c14b` (2026-12-13), "fix(app): serve the window's page from a scheme of its own, not from file:".

### Comment la fenêtre trouve le hub

`app/hub-client.cjs` lit `hub.json`, le fichier que le hub écrit avec son port et son jeton, à chaque requête. Un hub qui a redémarré avec un nouveau port ou un nouveau jeton est retrouvé sans redémarrer la fenêtre. Le client envoie le jeton dans `x-mastermind-token` et, quand il en a une, la clé de la fenêtre dans `x-mastermind-window`. Le README ajoute que la fenêtre « sends the token to a new port only after it answered `/health` as the hub » (n’envoie le jeton à un nouveau port qu’après que celui-ci a répondu à `/health` en tant que hub).

La fenêtre fabrique sa clé une fois et la garde chiffrée pour votre utilisateur Windows, avec le `safeStorage` d’Electron, dans un fichier nommé `window-key`. Là où le système ne peut pas chiffrer, la clé n’est pas enregistrée et dure autant que la fenêtre. Si un autre programme a enregistré une clé le premier, la fenêtre le dit et ne peut que lire jusqu’à ce que le hub redémarre.

### Où elle s’ouvre

La fenêtre s’ouvre agrandie sur l’écran où se trouve l’application de bureau Claude. `app/claude-screen.ps1` lit où se trouve la fenêtre de Claude, en pixels physiques, et la fenêtre s’ouvre sur l’écran le plus proche. Si Claude est réduit ou fermé, ou si le localisateur met plus de 4 secondes, elle s’ouvre sur l’écran sous la souris. La fenêtre a sa propre entrée dans la barre des tâches, fixée avec `app.setAppUserModelId('narsil-mastermind')`, de sorte que Windows montre le visage de Narsil comme icône et non celle d’Electron.

### Claire le jour, sombre la nuit

De 6:00 à 18:00 selon l’horloge du PC, la fenêtre est claire, et le reste de la journée sombre. `app/daylight.cjs` tient en quelques lignes :

```js
/** Day runs from 6:00 until 18:00. */
const isDay = (hour) => hour >= 6 && hour < 18
```

Il règle `nativeTheme.themeSource` et revérifie chaque minute, de sorte que les styles, la carte et Narsil suivent. Le commentaire du fichier dit que la règle est celle de narsil-skin, et que les deux doivent changer ensemble « or the Narsils stop switching as one » (sinon les Narsil cessent de basculer ensemble). `MASTERMIND_THEME=light` ou `dark` fige un seul thème, pour les captures d’écran.

### Comment le mod la fait apparaître

C’est le mod, et non l’utilisateur, qui démarre la fenêtre. `hooks/window.ts` a trois petites fonctions :

- `isWindowOpen` interroge le `GET /window` du hub, qui dit si la fenêtre a battu récemment.
- `openWindow` démarre Electron par le `Start-Process` de PowerShell, depuis `app\node_modules\electron\dist\electron.exe` sous le dossier du plugin, et ne fait rien si ce fichier n’existe pas ou si le système n’est pas Windows.
- `showWindow` demande au hub de mettre cette conversation au premier plan (`POST /focus`), puis démarre la fenêtre si elle est fermée. Une fenêtre ouverte passe devant sur cette conversation, et une fenêtre fermée s’ouvre dessus.

Le mode idée et le mode orchestrateur appellent `showWindow`, ce qui explique que `/idea` et `/orquestar` fassent apparaître la fenêtre.

## Le construire avec Claude

L’exercice : une fenêtre Electron qui lit un serveur local par un preload verrouillé. C’est le modèle qui compte ici, plus que n’importe quel panneau.

### Un prompt à utiliser

Le prompt suivant a été écrit pour ce guide à titre de suggestion. Ce n’est pas le prompt de l’auteur ou de l’autrice.

> Dans un dossier `app/` de mon projet, crée une petite application Electron (CommonJS, `main.cjs`, `preload.cjs`, `renderer/index.html`, `renderer/app.js`). La fenêtre doit utiliser `sandbox: true`, `contextIsolation: true` et `nodeIntegration: false`, et n’avoir aucun menu. La page ne doit pas se charger depuis `file:` : sers `renderer/` sous un schéma personnalisé `myapp://app/` avec un gestionnaire qui ne renvoie que des fichiers à l’intérieur de `renderer/`, selon l’extension. La page reçoit exactement deux appels du preload : `sessions()` et `reply(id, decision)`, chacun par `ipcRenderer.invoke`, et le processus principal valide que `decision` vaut `'allow'` ou `'deny'` avant toute autre chose. Le processus principal lit `hub.json` (`{ port, token }`) dans `%LOCALAPPDATA%\my-hub` à chaque requête et parle à `http://127.0.0.1:<port>` ; la page ne voit jamais le jeton. La page interroge `sessions()` une fois par seconde et dessine une liste. N’autorise qu’une seule instance de l’application. N’invente pas d’options Electron : consulte la documentation d’Electron pour `protocol.handle`, `safeStorage` et `requestSingleInstanceLock`.

### Ce qu’il faut vérifier dans la réponse de Claude

1. Les trois préférences web sont réglées exactement comme demandé, et le preload utilise `contextBridge.exposeInMainWorld`, pas une affectation globale.
2. Le preload n’expose que des appels nommés. Il ne doit pas exposer `ipcRenderer` lui-même.
3. Le gestionnaire du schéma refuse les chemins qui sortent de `renderer/`, y compris les segments `..`.
4. Le jeton est lu dans le processus principal et n’apparaît dans aucun fichier sous `renderer/`.
5. Le processus principal valide l’argument de chaque appel, pas seulement la page.
6. Un second lancement quitte, et l’application ne plante pas quand `hub.json` est absent.

Si la réponse expose une fonction générique « invoque n’importe quel canal », demandez qu’elle soit remplacée par des appels fixes.

### Comment l’auteur l’a demandé

Celle-ci est consignée. La fenêtre vient de l’idée de concept dans `docs/project/PROJECT.md` (id `dzdprx`, marquée faite) :

> "Ventana del concepto: al centro el mapa mental de narsil-check con toda su funcionalidad; alrededor Brief, Files, Ideas, Plan, Next steps y Warnings; un cuadro de imagen conceptual o diagrama de flujo según el tipo de proyecto; y el chat con su cuadro de texto como en la app."

Traduction en français : la fenêtre du concept : au centre, la carte mentale de narsil-check avec toute sa fonctionnalité ; autour, Brief, Files, Ideas, Plan, Next steps et Warnings ; un cadre d’image conceptuelle ou de diagramme de flux selon le type de projet ; et le chat avec sa zone de texte comme dans l’application.

L’étape 4 du plan la met en ordre : « Ventana Electron con el diseño del concepto: mapa mental portado de narsil-check al centro; paneles Brief, Files, Ideas, Plan, Next steps, Warnings y Concepto/diagrama alrededor; chat abajo » (une fenêtre Electron avec le design du concept : la carte mentale portée depuis narsil-check au centre ; les panneaux Brief, Files, Ideas, Plan, Next steps, Warnings et Concept/diagramme autour ; le chat en bas).

Le journal de tâches `odd/tasks/window.md` consigne le choix de l’auteur ou de l’autrice sur la façon de répondre à une autorisation, comme sa spec S3 :

> "Mostrarlos con botones (Recomendado)"

Traduction en français : les montrer avec des boutons (recommandé). Cette option, dans les mots du journal, était : la fenêtre montre chaque autorisation en entier, et chaque question avec ses options, et vous répondez d’un clic à cet endroit. L’entrée L1 du journal consigne que l’auteur ou l’autrice commence l’étape par « Paso 4 » (« Étape 4 »).

Deux choses ont changé ensuite, et le README montre l’état ultérieur : l’attente de 30 secondes de cette option a disparu (le mod attend sans limite tant que la fenêtre est ouverte, depuis le commit `c246f4b`, 2026-12-06), et l’hypothèse du « thème sombre uniquement » est devenue claire le jour et sombre la nuit, avec l’idée `saqezp` dans `PROJECT.md` : « Ventana clara de día y oscura de noche, como todos los Narsil (claro de 6:00 a 18:00 por el reloj del PC) » (fenêtre claire le jour et sombre la nuit, comme tous les Narsil, claire de 6:00 à 18:00 selon l’horloge du PC).

#### Reconstitution à partir de l’historique des commits

La fenêtre est arrivée dans une pull request de plusieurs commits (2026-12-03), d’après `git log -- app/` : `c704f41` "feat(app): reach the hub from the main process and beat while the window is open", `008f509` "feat(window): port narsil-check's mind map drawing and board", `ee6a73e` "feat(window): lay out the concept around the live map and chat" et `9a436bc` "feat(window): answer permissions and questions with a click". Son durcissement a suivi : `3f5c14b` (le schéma propre à la page) et `5d443e4` (2026-12-13), "fix: take a reply or a message for a session only with the window's own key".

## Code de référence

Cité tel quel depuis [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). L’issue de la page, depuis `app/preload.cjs` :

```js
const { contextBridge, ipcRenderer, webUtils } = require('electron')

const call = name => (...args) => ipcRenderer.invoke(`hub:${name}`, ...args)

contextBridge.exposeInMainWorld('mastermind', {
  sessions: call('sessions'),
  events: call('events'),
  chat: call('chat'),
  asks: call('asks'),
  prompt: call('prompt'),
  decide: call('decide'),
  reply: call('reply'),
  ...
```

Comment le mod demande à la fenêtre de montrer une conversation, depuis `hooks/window.ts` :

```ts
export async function showWindow($: EngineInterface): Promise<Shown> {
  const sessionId = await hostSessionId($)
  if (sessionId && (await ensureHub($).catch(() => false))) {
    await hubFetch($, '/focus', { method: 'POST', body: { sessionId } })
  }
  if (await isWindowOpen($)) return 'open'
  return (await openWindow($).catch(() => false)) ? 'opening' : 'closed'
}
```

Et la règle d’instance unique de la fenêtre, depuis `app/main.cjs` :

```js
if (!app.requestSingleInstanceLock()) app.quit()
```

## Erreurs fréquentes et comment tester

- **Désactiver l’isolation pour simplifier la page.** Sans `sandbox` et `contextIsolation`, une page qui affiche le texte de Claude pourrait atteindre Node. Gardez le preload étroit.
- **Mettre le jeton dans la page.** Lisez-le dans le processus principal, envoyez-le depuis là.
- **Charger la page depuis `file:`.** Son `'self'` est tout le disque. Utilisez un schéma à vous.
- **Ouvrir une seconde copie.** Deux fenêtres répondraient toutes deux aux autorisations. Prenez le verrou d’instance unique.
- **Croire que la fenêtre doit rester ouverte pour que le travail continue.** Ce n’est pas le cas. Tant qu’elle est fermée, les autorisations et les questions vont à l’invite habituelle, et les sessions continuent de tourner.
- **La démarrer sans que le mod soit installé à côté d’Electron.** `openWindow` retourne false sans `app\node_modules\electron\dist\electron.exe`. Lancez `npm install` dans `app/`.

Pour tester : la fenêtre a sa propre suite, `node --test --test-timeout=8000 app/test/*.test.mjs`. Elle couvre, entre autres, `app/test/hub-client.test.mjs` pour le client du hub et `app/test/daylight.test.mjs` pour la règle claire et sombre. Pour une vérification rapide à l’œil, ouvrez la fenêtre et regardez l’état du hub en haut : il dit si la fenêtre atteint le hub. `MASTERMIND_THEME=dark` montre le thème de nuit en plein jour.

## Pour aller plus loin

- `app/main.cjs` documente `MASTERMIND_SCREENSHOT=<file.png>` : la fenêtre se dessine, enregistre l’image et quitte, après `MASTERMIND_SCREENSHOT_DELAY_MS` (3000 par défaut). C’est un moyen pratique de tester la disposition sans la regarder.
- Lisez `app/renderer/app.js` pour voir comment la page décide quelle session montrer : elle s’ouvre sur celle qui a le plus besoin de vous et ne change que lorsque vous en choisissez une autre ou la demandez par la voix.
- Le [guide suivant](/fr/mods/mastermind/mind-map/) prend le centre de la fenêtre : la carte et ses stations.
