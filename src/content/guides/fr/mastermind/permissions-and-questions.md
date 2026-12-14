---
title: Autorisations et questions
description: 'Comment le mod attend la réponse de la fenêtre aux autorisations et questions de Claude sans limite de temps, retombe sur l’invite habituelle et garde le hub hors de portée.'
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

## Ce que ça fait

Claude Code vous pose des questions. Une autorisation : « puis-je exécuter cette commande ? » Une question : « quelle option voulez-vous ? » Normalement, chacune vous attend dans le terminal ou dans l’application Claude, et vous devez être là.

Avec Narsil Mastermind, tant que sa fenêtre est ouverte, chaque autorisation et chaque question de chaque session apparaît aussi sous forme de **fiche** au-dessus de la carte mentale. Une fiche d’autorisation montre la session, l’outil et la totalité de ce que vous approuvez, avec `Permitir` (« Autoriser ») et `Denegar` (« Refuser »). Une fiche de question montre chaque question avec ses options et un champ pour une autre réponse, et `Responder` (« Répondre ») devient disponible une fois que chaque question a une réponse. Les deux fiches disent `sin límite` (« sans limite ») : la session attend aussi longtemps que la fenêtre est ouverte.

Trois choses à savoir :

- Vous pouvez répondre depuis la fiche, sans limite de temps. La voix peut aussi répondre, ce qui est l’[approbation par la voix](/fr/mods/mastermind/approving-by-voice/). Ce guide traite du côté qui attend.
- Si la fenêtre se ferme, la session cesse d’attendre et l’invite habituelle de Claude s’affiche. Avec la fenêtre fermée dès le départ, l’invite habituelle s’affiche aussitôt.
- Certains appels ne sont jamais proposés à la fenêtre : ceux qui touchent le hub lui-même.

## Comment ça marche à l’intérieur

C’est le mod qui attend. La fenêtre ne fait que répondre par le hub ([le hub](/fr/mods/mastermind/the-hub/)). Une autorisation se décide dans le hook `classic.PermissionRequest`, une question dans `tool.call`.

### L’autorisation, pas à pas

Le hook se déclenche quand Claude Code est sur le point de vous demander, après l’application de ses règles et de son mode. L’ordre des vérifications du mod dans `hooks/register.tsx` est :

1. **Un fichier que la fenêtre a joint.** Un `Read` d’un fichier du dossier des pièces jointes est autorisé sans demander. Voir la règle des pièces jointes plus bas.
2. **Le résumé.** `permissionSummary` construit ce que vous approuveriez : pour une commande shell seule, la commande ; pour tout le reste, le nom de l’outil et l’entrée entière en JSON. Si cela ne tient pas en 2000 caractères, il n’y a pas de résumé. L’invite habituelle décide, jamais une fenêtre ni une voix qui n’en aurait vu qu’une partie. Le commentaire dit pourquoi : « a yes approves all of the input, so all of it is shown » (un oui approuve toute l’entrée, donc toute l’entrée est montrée).
3. **L’outil de question.** `AskUserQuestion` a sa propre autorisation, qui reste à l’invite de Claude. Ses réponses sont demandées dans `tool.call`, donc un « autoriser » de la fenêtre ici l’approuverait sans réponse.
4. **La garde du hub.** Un appel qui nomme les propres fichiers ou le port du hub va à l’invite habituelle. Voir plus bas.
5. **L’attente.** Seulement maintenant, `askByVoice` s’exécute. Le nom est ancien : il sert la fiche et la voix de la même façon.

### L’attente

`askByVoice` demande au hub si la fenêtre est ouverte (`GET /window`). La fenêtre bat toutes les 3 secondes, et le hub la compte ouverte pendant 10 secondes après son dernier battement. Si elle n’est pas ouverte, la réponse est `undefined` et l’invite habituelle s’affiche.

Si elle est ouverte, le mod envoie la demande (`POST /asks`, avec `openEnded: true`, qui dit à la fenêtre qu’il n’y a pas de compte à rebours) et interroge le hub par **tours de 25 secondes** (`GET /asks/<id>?wait=25000`, puisque le hub répond au plus en 30 secondes). Entre deux tours, il vérifie que la fenêtre est toujours ouverte et que le tour s’exécute toujours. La boucle s’arrête quand l’un de ces cas se produit :

- La demande reçoit une réponse.
- La fenêtre se ferme.
- Le tour se termine.

Quoi qu’il arrive, la demande est retirée avec `DELETE /asks/<id>` dans un `finally`. Pendant qu’elle attend, la session rapporte `waiting`, donc la ligne de la conversation dans la fenêtre affiche `TE NECESITA` (« a besoin de vous »).

### Ce qui compte comme une réponse

Seule une réponse simple décide. Pour une autorisation, la réponse doit être exactement `allow` ou `deny`. Un refus porte une raison ; si la réponse n’en a pas, elle reçoit `Denied by voice in Narsil Mastermind.`, et le propre Denegar de la fenêtre envoie `Denied from the Narsil Mastermind window.`. Tout le reste, comme une réponse d’une autre forme, un hub arrêté ou un hub lent, est `undefined`, et l’invite habituelle s’affiche. Un échec ne devient jamais un « autoriser ».

Pour une question, les réponses doivent couvrir **chaque** question posée, chacune avec du texte, et rien d’autre. La réponse revient comme résultat de l’outil, `{ result: { questions, answers } }`, et la boîte de dialogue du moteur ne s’ouvre jamais. Une réponse à une question que personne n’a posée, ou qui en omet une, ouvre la boîte de dialogue habituelle.

### Ce que le hub laisse répondre

Le hub ne répond à une autorisation que pour une requête qui porte la clé de la fenêtre (`POST /asks/<id>/reply`). Le jeton seul, que détient chaque session, ne répond à rien et ne met rien en file. Les mods signent leurs requêtes, et le hub se prouve dans ses réponses, de sorte qu’un programme qui a pris le port du hub alors qu’aucun hub ne tournait n’apprend aucun jeton et ne peut pas répondre à la place du hub. Une réponse sans la preuve compte comme un hub arrêté, et l’invite habituelle s’affiche.

Ce sont des secrets locaux, et aucun guide ici ne vous demande d’en taper un :

- **Le jeton** est fabriqué une fois, gardé dans le magasin du mod, et écrit par le hub dans `hub.json` dans son dossier d’état (`%LOCALAPPDATA%\narsil-mastermind` par défaut). Il ne quitte jamais l’ordinateur. Le README ne décrit pas de commande de rotation.
- **La clé de la fenêtre** est fabriquée une fois par la fenêtre et gardée chiffrée pour votre utilisateur Windows (`window-key` dans le propre dossier de données de la fenêtre). Le hub n’en garde que le hachage et l’oublie quand il s’arrête.
- Les clés des services vocaux sont une autre affaire : [clés et confidentialité](/fr/mods/mastermind/keys-and-privacy/).

### La garde du hub

`hooks/hub-guard.ts` existe pour une seule raison. Avec le jeton dans `hub.json`, une session pourrait demander au hub ses propres autorisations. Un appel dont l’entrée nomme l’un de ces éléments est donc demandé par l’invite propre de Claude, jamais par la fenêtre ni par la voix :

- `hub.json`.
- Le magasin des mods (`.claude\plugins\store`, où le jeton est gardé).
- Un fichier du dossier d’état du hub autre qu’une pièce jointe.
- Le port du hub sur cet ordinateur : `127.0.0.1:47290`, `localhost:47290` ou `[::1]:47290`.

Le README énonce la limite : la garde « reads the input as written, so a path or address put together by a script is not seen » (lit l’entrée telle qu’elle est écrite, donc un chemin ou une adresse assemblés par un script ne sont pas vus). C’est une barrière contre le cas simple, pas contre un script qui construit le chemin.

### La règle des pièces jointes

Les fichiers que vous joignez dans le chat sont des copies dans un seul dossier. `hooks/attachments.ts` laisse Claude faire un `Read` d’un fichier de ce dossier sans demander, seulement si tout ceci est vrai :

- Il est directement dans le dossier des pièces jointes, pas en dessous ni à côté.
- Son nom n’est fait que de lettres, de chiffres, de points, de tirets et de tirets bas, comme la fenêtre les écrit.
- Le chemin a un lecteur, pas de `..`, pas de flux et pas de préfixe `\\?\`.
- Ce n’est pas un nom de périphérique Windows tel que `CON`, `NUL` ou `COM1`.

Tout autre outil sur ce dossier, ou tout autre fichier, est demandé comme d’habitude. Le README admet une limite : la vérification lit le chemin tel qu’il est écrit et ne suit pas les liens, donc un lien que quelqu’un aurait fait dans ce dossier serait lu aussi. En faire un est déjà une commande que Claude demande.

## Le construire avec Claude

Demandez à Claude l’attente, pas un nouveau système d’autorisations. Le plus difficile, ce sont les chemins d’échec : chacun doit se terminer sur l’invite habituelle.

### Un prompt à utiliser

Le prompt suivant a été écrit pour ce guide à titre de suggestion. Ce n’est pas le prompt de l’auteur ou de l’autrice.

> Dans mon plugin Claude Code `my-approvals`, dans le hook `classic.PermissionRequest`, demande à mon serveur local si ma fenêtre est ouverte. Si elle l’est, envoie l’autorisation (nom de l’outil et toute l’entrée en texte, seulement si elle fait moins de 2000 caractères) et attends la réponse par tours de 25 secondes, sans limite de temps globale, tant que la fenêtre est toujours ouverte et que le tour s’exécute toujours. Renvoie `{ decision: { behavior: 'allow' } }` seulement quand la réponse est exactement `allow`, et un refus avec une raison seulement quand elle est exactement `deny`. Dans tous les autres cas, y compris un serveur en échec ou lent, renvoie `next(e)` pour que l’invite propre de Claude s’affiche. Retire toujours la demande à la fin. Saute la fenêtre pour tout appel dont l’entrée mentionne le port propre du serveur ou son fichier d’état. Avant d’écrire quoi que ce soit, consulte la skill `plugin-authoring` pour l’API exacte des hooks ; n’invente aucun appel. Tests : fenêtre fermée, fenêtre qui se ferme en pleine attente, une réponse qui n’est ni allow ni deny, un serveur arrêté, et une commande de 3000 caractères.

### Ce qu’il faut vérifier dans la réponse de Claude

1. Le hook ne renvoie un « autoriser » que pour un `allow` littéral venant du serveur. Tout le reste renvoie `next(e)`.
2. Avec la fenêtre fermée, rien n’attend : l’invite habituelle s’affiche aussitôt.
3. L’attente a des tours plus courts que le plafond du serveur, et vérifie entre les tours que la fenêtre est ouverte et que le tour s’exécute toujours.
4. La demande est retirée dans tous les chemins, erreurs comprises.
5. Une commande trop longue pour être montrée en entier n’est jamais proposée à la fenêtre.
6. Un appel qui nomme le port ou le fichier propres du serveur va à l’invite habituelle.
7. Pour les questions, une réponse qui en omet une est refusée.

Si une vérification échoue, dites à Claude ce que vous voyez : « une fenêtre fermée laisse l’autorisation attendre 30 secondes ».

### Comment l’auteur l’a demandé

Celle-ci est consignée. `odd/tasks/mod-bridge.md` dans narsil-mastermind garde la décision de l’auteur ou de l’autrice dans sa spec S5 et son entrée de journal L2. La première version était une attente limitée dans le temps. L’option que l’auteur ou l’autrice a choisie, telle que le journal de tâches la cite, dit :

> "Si la ventana está abierta, espera tu respuesta por voz hasta 30 s y después muestra el aviso nativo para que hagas clic. Sin ventana, muestra el aviso nativo de inmediato."

Traduction en français : si la fenêtre est ouverte, il attend votre réponse vocale jusqu’à 30 s puis affiche l’invite native pour que vous cliquiez. Sans fenêtre, il affiche l’invite native aussitôt. L’entrée de journal L2 (2026-12-04) consigne le choix comme `"Si la 1"` (« Oui, la première »).

`odd/tasks/window.md` consigne le choix pour les fiches (L3, 2026-12-04) : `"Mostrarlos con botones (Recomendado)"` (« Les montrer avec des boutons (recommandé) »). Les deux contraintes derrière le côté vocal viennent du cahier dans `docs/project/PROJECT.md` : « Aprobar por voz exige una palabra de confirmación distinta y leer en voz alta qué se aprueba. » (« Approuver par la voix exige un mot de confirmation distinct et de lire à voix haute ce qui est approuvé. ») et « Ignora el audio de fondo. » (« Ignore l’audio de fond. »)

#### Reconstitution à partir de l’historique des commits

La règle « sans limite » n’est pas consignée comme une demande. Elle est arrivée en deux commits :

- `1d78e25` (2026-12-04) "feat: let questions wait for a spoken answer with no time limit". Son message : "While the window is open, a session waits for the answer to Claude's question as long as it takes, asking the hub in 25 s rounds; it stops when the window closes or the turn ends."
- `c246f4b` (2026-12-06) "feat: let a permission wait for the window's card with no time limit".

La garde est venue plus tard, avec `06bb397` (2026-12-13) "fix(mod): ask calls on the hub's own files or port natively, never through the window". Les requêtes signées et la clé de la fenêtre sont venues le même jour : `21bb12d` (2026-12-13) "sign the mod's requests so a program on the hub's port gets no token and approves nothing" et `5d443e4` (2026-12-13) "take a reply or a message for a session only with the window's own key".

La règle des pièces jointes est `0213d73` (2026-12-07), et `8af071c` a ajouté "refuse device names".

## Code de référence

Ces extraits sont cités tels quels depuis [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Votre propre version peut différer et être juste.

Depuis `hooks/register.tsx`, les tours de l’attente :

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

Depuis le même fichier, seul un allow ou un deny littéral décide :

```ts
function permissionDecision(reply: Record<string, unknown>): Decision | undefined {
  if (reply.decision === 'allow') return { decision: { behavior: 'allow' } }
  if (reply.decision !== 'deny') return undefined
```

Et l’ordre du hook, depuis `classic.PermissionRequest` :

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

Remarquez le `.catch(() => true)` sur la garde : quand la vérification elle-même échoue, l’appel est traité comme touchant le hub.

## Erreurs fréquentes et comment tester

Elles viennent du code, de ses tests et des propres constatations du journal de tâches :

- **Couper une commande longue.** Le journal de tâches consigne un bogue trouvé par son vérificateur indépendant : une commande de plus de 2000 caractères était coupée en silence, « so a spoken yes approved what nobody heard » (de sorte qu’un oui prononcé approuvait ce que personne n’avait entendu). Maintenant il n’y a pas de résumé et l’invite habituelle décide.
- **Attendre avec la fenêtre fermée.** Vérifiez d’abord la fenêtre. Sinon, une fenêtre fermée retarde chaque invite.
- **Une attente qui ne finit jamais.** Vérifiez entre les tours que la fenêtre est ouverte et que le tour s’exécute toujours.
- **Traiter « pas allow » comme « deny ».** Tout ce qui n’est pas une réponse littérale doit retomber sur l’invite habituelle.
- **Laisser la demande dans le hub.** Retirez-la dans un `finally`.
- **Une question à moitié répondue.** Exigez une réponse pour chaque question.
- **Ouvrir un moyen de répondre à vos propres autorisations.** Gardez les appels sur les propres fichiers et le port du hub hors de portée de la fenêtre, et sachez qu’un script peut encore construire un chemin.

Pour tester, `claude plugin test .` lance `hooks/register.test.tsx` et `hooks/attachments.test.ts`. Lisez ces noms : « a permission waits for its reply as long as the window is open, with no time limit » (une autorisation attend sa réponse tant que la fenêtre est ouverte, sans limite de temps), « a permission still unanswered when the window closes withdraws the ask and shows the native prompt » (une autorisation encore sans réponse quand la fenêtre se ferme retire la demande et affiche l’invite native), « a reply that is neither allow nor deny shows the native prompt » (une réponse qui n’est ni allow ni deny affiche l’invite native), « with the window closed, the native prompt shows at once and no ask opens » (fenêtre fermée, l’invite native s’affiche aussitôt et aucune demande ne s’ouvre), « a permission too long to show whole goes to the native prompt, never to the voice » (une autorisation trop longue pour être montrée en entier va à l’invite native, jamais à la voix), « a question still unanswered when the turn ends is withdrawn » (une question encore sans réponse à la fin du tour est retirée), « a program that took the hub's port gets no token, approves no permission and dictates no prompt » (un programme qui a pris le port du hub n’obtient aucun jeton, n’approuve aucune autorisation et ne dicte aucun prompt) et « nothing outside the folder, below it, or reached by a trick counts as attached » (rien en dehors du dossier, en dessous, ou atteint par une astuce ne compte comme joint). Le journal de tâches dit aussi ce qui n’a pas été vérifié dans une vraie session : si l’invite habituelle reste cachée pendant l’attente.

## Pour aller plus loin

- Approuver une autorisation en disant `Confirmo`, et ce qui fait que l’audio de fond n’approuve rien : [l’approbation par la voix](/fr/mods/mastermind/approving-by-voice/).
- Certaines invites sont les propres fiches de l’application Claude, comme démarrer une session dans un autre dossier. Les hooks ne peuvent pas les voir, donc elles ne sont jamais approuvées par la voix ni par la fenêtre. [La fenêtre](/fr/mods/mastermind/the-window/) montre ce que la session attend.
- Les clés des services vocaux et ce qui quitte l’ordinateur : [clés et confidentialité](/fr/mods/mastermind/keys-and-privacy/).
- Le chat qui se trouve à côté des fiches : [le chat et les prompts](/fr/mods/mastermind/chat-and-prompts/).
