---
title: Le hub
description: 'Comment fonctionne le hub : un serveur local sur 127.0.0.1 auquel chaque session fait son rapport et que la fenêtre lit, avec un jeton, des requêtes signées et un délai d’inactivité.'
route: mastermind
order: 2
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hub/server.mjs
  - repo: mastermind
    path: hub/registry.mjs
  - repo: mastermind
    path: hooks/hub.ts
  - repo: mastermind
    path: hub/server.test.mjs
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: odd/tasks/mod-bridge.md
---

## Ce que ça fait

Claude Code exécute chaque conversation de son côté. Une conversation ne peut pas voir une autre conversation, et une fenêtre ne peut pas entrer dans une conversation. Mastermind a besoin des deux : une fenêtre qui montre toutes les conversations, et des conversations qui attendent ce que vous décidez dans cette fenêtre. Le hub est le point de rencontre.

C’est un petit serveur Node, `hub/server.mjs`, qui écoute sur `127.0.0.1` et nulle part ailleurs. Le README dit ce qu’il garde : « sessions, work-map events, and permissions and questions waiting for a reply » (les sessions, les événements de la carte de travail, et les autorisations et questions en attente de réponse). Concrètement :

- les sessions, chacune telle que son mod l’a rapportée en dernier ;
- les événements de la carte mentale de chaque session (les 2 000 plus récents) ;
- un chat de 200 entrées au plus par session ;
- les prompts que vous avez dictés, mis en file jusqu’à ce que le mod de la session les prenne ;
- les demandes (« asks »), c’est-à-dire les autorisations et les questions qui attendent votre réponse.

Il y a exactement un hub par ordinateur. Quand le port est pris, un second hub « sort discrètement ». Quand personne ne lui a parlé depuis un moment, il s’arrête de lui-même. Vous ne le démarrez ni ne l’arrêtez jamais : c’est le mod qui le fait.

Vous pouvez le voir fonctionner avec une seule commande. Tapez `/mastermind` dans une session. Il répond « the hub is up at 127.0.0.1:47290 » ou dit qu’il est arrêté et qu’il redémarrera au prochain battement.

## Comment ça marche à l’intérieur

### Qui le démarre

Le hub n’a ni installateur ni service. La première session qui en a besoin le démarre. `ensureHub` dans `hooks/hub.ts` interroge `/health` ; si le hub n’est pas lancé et que le système est Windows, il exécute une commande PowerShell qui trouve `node` et appelle `Start-Process -WindowStyle Hidden`. Le commentaire au-dessus de `startHub` en donne la raison : « a child of `$.process.spawn` dies with the mod » (un enfant de `$.process.spawn` meurt avec le mod), et le hub doit survivre à la session qui l’a démarré.

Il interroge ensuite `/health` toutes les 250 ms pendant 5 secondes au plus. Une session qui ne l’atteint pas abandonne jusqu’à son prochain battement de 5 secondes, de sorte qu’un hub lent à démarrer ne retient jamais une session.

### Le port et le jeton

`MASTERMIND_PORT` vaut `47290` par défaut, et `0` prend un port libre. Le hub affiche `listening <port>` une fois lancé. Le jeton vient de `MASTERMIND_TOKEN`, défini par celui qui le démarre. Sans jeton, le hub « répond seulement à /health » : le README en explique la raison, « an open hub would let any local program approve a permission » (un hub ouvert laisserait n’importe quel programme local approuver une autorisation).

Le jeton est créé une seule fois. `hubToken` dans `hooks/hub.ts` le garde dans le magasin du mod, et la première session le réclame avec `ifVersion: 0`, de sorte que deux sessions qui démarrent en même temps finissent avec le même jeton, et non un chacune.

Dès que le hub écoute, il écrit `hub.json` (`{ port, token, pid }`) pour que la fenêtre puisse le trouver. Le fichier est d’abord écrit sous un nom temporaire puis renommé, si bien qu’un lecteur ne voit jamais un demi-fichier. Il se trouve dans `%LOCALAPPDATA%\narsil-mastermind` sauf si `MASTERMIND_STATE_DIR` dit autre chose, et le hub le supprime à sa sortie seulement tant que le `pid` qu’il contient est le sien. Le raisonnement du README : le dossier appartient à l’utilisateur, donc seul lui, et ce qui s’exécute sous son compte, peut lire le jeton.

### Pourquoi le mod n’envoie jamais le jeton

Le jeton seul serait un risque. Si le hub n’est pas lancé, n’importe quel programme local peut prendre le port 47290 et attendre qu’une session lui envoie le jeton. Le mod signe donc au lieu de l’envoyer :

1. Il fabrique un nouveau nonce de 32 chiffres hexadécimaux pour chaque requête.
2. Il envoie `x-mastermind-nonce` et `x-mastermind-sign`, le HMAC-SHA256 de `request`, du nonce, de la méthode, du chemin et du corps, sous le jeton.
3. La réponse du hub porte `x-mastermind-proof`, le HMAC de `response`, du nonce, du statut et du corps.
4. Le mod n’accepte la réponse que si la preuve correspond.

Une réponse sans la preuve compte comme « un hub arrêté ». L’effet, dans les mots du README, est qu’« a program that holds the hub's port learns no token and cannot answer for the hub » (un programme qui tient le port du hub n’apprend aucun jeton et ne peut pas répondre à la place du hub), de sorte que les autorisations et les questions retombent sur l’invite habituelle au lieu d’être approuvées par un imposteur. La fenêtre est le seul client qui envoie encore le jeton, au port qu’elle lit dans `hub.json`.

### La clé propre à la fenêtre

Un jeton ne suffit pas pour répondre à une autorisation. `hub.json` est lisible par une session, donc le hub exige un second secret pour tout ce que seule la fenêtre peut faire : `POST /window`, `/archives`, `/asks/<id>/reply`, et les `/prompts`, `/decisions`, `/stop` et `/choice` d’une session demandent un en-tête `x-mastermind-window` avec une clé que la fenêtre a enregistrée par `POST /window/key`. Sans lui, elles répondent `403`. Le hub ne garde que le hachage de la clé et l’oublie quand il s’arrête.

Le README est franc sur la limite : cela « raises the cost of an attack rather than closing it » (augmente le coût d’une attaque plutôt que de la fermer), puisqu’un programme qui s’exécute sous votre compte peut encore déchiffrer la clé ou en enregistrer une le premier.

### De petites règles de durcissement

Le serveur est court, donc les règles se lisent facilement dans le code et dans les tests :

- Seules les requêtes adressées à `127.0.0.1:<port>` ou `localhost:<port>` reçoivent une réponse. Tout le reste reçoit `403`. C’est la défense contre le DNS rebinding, où un site web fait pointer son propre nom vers 127.0.0.1.
- Un corps de plus de 1 Mo est refusé avec `413`, envoyé après que le hub a lu et jeté le reste. Un client qui envoie plus de 8 Mo au-delà de la limite, ou pendant plus de 5 secondes, est coupé.
- Tout sauf `/health` demande le jeton ou une signature. `/health` lui-même dit seulement que c’est le hub, un hachage de son dossier et un hachage de son code, jamais un chemin.
- Les quantités sont plafonnées : 50 prompts en file par session, 20 demandes en attente par session, 10 questions de 10 options chacune dans une même demande.
- Une session silencieuse depuis une heure est abandonnée (`SESSION_FORGET_MS`), « long enough for one the app put to sleep » (assez long pour une session que l’application a mise en sommeil).

### Redémarrer quand le code change

Un hub laissé en marche garde son ancien code après que vous avez mis à jour le plugin. Une fois par minute, chaque session compare le hachage que donne `/health` avec un hachage de `hub/server.mjs` et `hub/registry.mjs` dans le dossier de son propre plugin. S’ils diffèrent, et que le hub appartient à ce même dossier, on lui dit de s’arrêter avec `POST /quit`, mais seulement quand aucune demande n’est en attente, de sorte qu’une autorisation qui vous attend n’est jamais perdue. Le battement suivant démarre le nouveau code. Un hub venant d’un autre dossier, comme un worktree essayé avec `--plugin-dir`, est laissé tranquille pour que deux dossiers ne se relaient jamais.

### La liste des sessions

La liste que renvoie `GET /sessions` met en premier ce qui a besoin de vous. Dans le code, `PRIORITY` classe `error`, puis `waiting`, puis `working`, puis `done`, puis `idle`, et le plus récent passe d’abord à l’intérieur d’un rang. La fenêtre s’ouvre sur la première. Chaque rapport de session remplace le précédent ; le [guide suivant](/fr/mods/mastermind/session-reports/) dit ce qu’il contient.

### Les points d’accès, regroupés

Le README donne le tableau complet. Par fonction :

| Fonction            | Requêtes                                                                       |
| ------------------- | ------------------------------------------------------------------------------ |
| Vie du processus    | `GET /health`, `POST /quit`                                                    |
| Sessions            | `POST /sessions`, `GET /sessions`, `DELETE /sessions/<id>`                     |
| Carte               | `POST /sessions/<id>/events`, `GET /events?since=<seq>`                        |
| Chat                | `POST` et `GET /sessions/<id>/chat`, `/chat/spoken`, `/chat/seed`, `/live`     |
| Prompts             | `POST`, `GET`, `DELETE` sous `/sessions/<id>/prompts`, et `/queue`             |
| Demandes            | `POST /asks`, `GET /asks`, `GET /asks/<id>?wait=<ms>`, `POST /asks/<id>/reply` |
| Fenêtre             | `POST /window/key`, `POST /window`, `GET /window`                              |
| Choix de la fenêtre | `/decisions`, `/stop`, `/choice`, `/archives`                                  |
| Commandes           | `POST` et `GET /sessions/<id>/commands`                                        |

`GET /asks/<id>?wait=<ms>` est celle qui rend l’attente possible. Le mod pose la demande puis garde la requête ouverte jusqu’à ce que la demande soit réglée, 30 secondes au plus (`MAX_WAIT_MS`) ; le mod redemande simplement par tours quand il attend plus longtemps. C’est ainsi qu’une autorisation peut attendre sans limite de temps tant que la fenêtre est ouverte.

## Le construire avec Claude

Le modèle du hub mérite d’être construit pour lui-même : un minuscule serveur local qui refuse tout ce qu’il ne peut pas vérifier. Demandez à Claude une version réduite et jugez-la sur ce qu’elle refuse.

### Un prompt à utiliser

Le prompt suivant a été écrit pour ce guide à titre de suggestion. Ce n’est pas le prompt de l’auteur ou de l’autrice.

> Écris `hub/server.mjs`, un serveur Node sans dépendances qui écoute uniquement sur `127.0.0.1` (port pris dans `MY_PORT`, 47291 par défaut, `0` pour un port libre) et affiche `listening <port>`. Il garde des sessions en mémoire : `POST /sessions` prend `{ sessionId, status }` où `sessionId` correspond à `^local_[A-Za-z0-9-]{1,64}$` et `status` vaut `error`, `waiting`, `working`, `done` ou `idle` ; `GET /sessions` les liste avec les erreurs d’abord, puis waiting, working, done, idle. Règles : réponds à `GET /health` sans jeton, refuse toute autre requête sans un en-tête `x-my-token` égal à `MY_TOKEN` (comparaison en temps constant) et refuse-les toutes si aucun jeton n’est défini ; refuse tout en-tête `Host` qui n’est pas `127.0.0.1:<port>` ou `localhost:<port>` ; refuse les corps de plus de 1 Mo avec 413 ; abandonne une session silencieuse depuis une heure ; quitte après 60 secondes sans requête autorisée. Ajoute des tests avec `node --test` qui démarrent le serveur sur le port 0 et vérifient chaque règle.

### Ce qu’il faut vérifier dans la réponse de Claude

1. Il écoute sur `'127.0.0.1'`, pas sur toutes les interfaces, et l’en-tête `Host` est vérifié.
2. Seul `/health` répond sans jeton, et un serveur démarré sans jeton refuse tout le reste.
3. La comparaison du jeton ne laisse pas fuir le temps : le `isSame` de l’auteur ou de l’autrice utilise `timingSafeEqual` après avoir vérifié que les deux tampons ont la même longueur.
4. Le minuteur d’inactivité ne compte que les requêtes autorisées, de sorte qu’un inconnu qui sonde le port ne peut pas garder le hub en vie.
5. Un second serveur sur le même port sort discrètement au lieu de planter avec une trace de pile.

Si une vérification échoue, demandez d’abord le test : « ajoute un test qui envoie `Host: evil.example` et attend un 403 », puis corrigez le code.

### Comment l’auteur l’a demandé

Celle-ci est consignée. L’idée de projet dans `docs/project/PROJECT.md` (id `sa8v2t`, marquée faite) dit :

> "Hub local: un solo proceso por PC (como el servidor de narsil-pet) al que cada conversación reporta por el mod; la ventana Electron lo lee."

Traduction en français : un hub local, un seul processus par PC (comme le serveur de narsil-pet) auquel chaque conversation fait son rapport par le mod ; la fenêtre Electron le lit. Et l’étape 2 du plan :

> "Hub local: un proceso por PC en 127.0.0.1, siguiendo el patrón del servidor de narsil-pet; registro de sesiones, eventos, permisos pendientes y preguntas."

Traduction en français : un hub local, un processus par PC sur 127.0.0.1, sur le modèle du serveur de narsil-pet ; un registre des sessions, des événements, des autorisations en attente et des questions.

Le journal de tâches `odd/tasks/mod-bridge.md` consigne la décision sur le démarrage, dans son entrée de journal L3 (une note de l’agent, pas les mots de l’auteur ou de l’autrice) : « `$.process.spawn` cannot detach, so the hub starts through PowerShell `Start-Process` from `$.process.run` » (`$.process.spawn` ne peut pas se détacher, donc le hub démarre par `Start-Process` de PowerShell depuis `$.process.run`).

#### Reconstitution à partir de l’historique des commits

Le durcissement est venu plus tard, dans des pull requests à part. D’après `git log -- hub/ hooks/hub.ts` dans narsil-mastermind :

- `2c4e857` (2026-12-03) "feat(hub): track sessions, map events and pending asks" : le premier hub.
- `4993317` (2026-12-03) "feat(hub): queue dictated prompts and track the window's beat".
- `f933412` (2026-12-09) "feat: restart the hub when its code on disk changes", puis `9e71bd6` "check the hub's code off the beat and restart it once per version".
- `21bb12d` (2026-12-13) "fix: sign the mod's requests so a program on the hub's port gets no token and approves nothing".
- `9520878` (2026-12-13) "fix(hub): name the hub's folder on /health by a hash, not by its path".
- `ee740b3` (2026-12-13) "fix(hub): read and drop an oversized body before answering 413, so the client gets it".

## Code de référence

Ces extraits sont cités tels quels depuis [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). D’abord, la comparaison du jeton et sa vérification, depuis `hub/server.mjs` :

```js
// Compared in constant time, so the answer's timing does not give the secret away.
function isSame(sent, secret) {
  const a = Buffer.from(sent)
  const b = Buffer.from(secret)
  return a.length === b.length && timingSafeEqual(a, b)
}

function hasToken(req) {
  const sent = req.headers['x-mastermind-token']
  return token !== '' && typeof sent === 'string' && isSame(sent, token)
}
```

L’ordre des vérifications dans le gestionnaire de requêtes, également depuis `hub/server.mjs` :

```js
  if (req.headers.host !== `127.0.0.1:${port}` && req.headers.host !== `localhost:${port}`) return send(403, { error: 'forbidden' })
  ...
    nonce = await signedNonce(req)
    if (req.method === 'GET' && url.pathname === '/health') return send(200, { name: 'narsil-mastermind-hub', ok: true, ...CODE })
    if (nonce === undefined && !hasToken(req)) return send(403, { error: 'forbidden' })
    lastContact = Date.now()
```

Remarquez que `lastContact` ne bouge qu’une fois la requête autorisée, ce qui est la règle d’inactivité de la liste de vérifications ci-dessus. Et la requête signée dans `hooks/hub.ts` :

```ts
const headers: Record<string, string> = { 'x-mastermind-nonce': nonce, 'x-mastermind-sign': hmacSha256(token, `request\n${nonce}\n${method}\n${path}\n${body}`) }
...
if (proof !== hmacSha256(token, `response\n${nonce}\n${reply.status}\n${reply.text}`)) return { ok: false, status: 0, text: '' }
```

## Erreurs fréquentes et comment tester

- **Écouter sur `0.0.0.0` ou seulement sur `localhost`.** Liez l’adresse explicite `127.0.0.1`, et vérifiez aussi l’en-tête `Host`.
- **Envoyer le jeton à un port que vous n’avez pas vérifié.** Signez plutôt, et n’acceptez la réponse qu’avec la preuve.
- **Compter les requêtes non autorisées comme de l’activité.** Une requête égarée garderait le hub en vie pour toujours. Le test « requests without the token do not keep the hub alive » (les requêtes sans le jeton ne gardent pas le hub en vie) le fixe.
- **Écrire le fichier d’état sur place.** Un lecteur peut en voir la moitié. Écrivez un fichier temporaire puis renommez-le.
- **Supprimer le fichier d’état de quelqu’un d’autre.** Le hub ne supprime `hub.json` que tant que le `pid` qu’il contient est le sien.
- **Redémarrer le hub avec une demande en attente.** L’autorisation à laquelle vous alliez répondre serait perdue.

Pour tester, le hub a sa propre suite : `node --test --test-timeout=8000 hub/server.test.mjs`. Noms de tests qui valent la peine d’être lus : « everything but /health needs the token », « a request under another host name is turned away », « a signed request needs no token, and its answer proves the hub knows the token », « a body over the size limit is refused and the hub stays up » et « a hub started without a token refuses every protected request ». Pour une vérification rapide à la main avec un vrai hub, lancez `/mastermind` et regardez la réponse.

## Pour aller plus loin

- Lisez `hub/registry.mjs` : c’est la partie sans réseau du tout, juste les règles de ce qu’un rapport peut contenir (`SESSION_FIELDS`), ce qui explique qu’un champ mal formé soit écarté et que la session soit gardée.
- Réfléchissez à ce que le hub ne garde pas. Les événements et la réponse en direct ne vivent qu’en mémoire, donc un redémarrage du hub vide la carte, et le mod reconstruit le chat à partir des propres messages de la conversation quand le hub répond à un rapport par `201`.
- Le [guide suivant](/fr/mods/mastermind/session-reports/) suit l’autre bout du fil : ce qu’une session dit au hub, et à quelle fréquence.
