---
title: Clés et confidentialité
description: 'Les clés de Narsil Mastermind (jeton du hub, clé de la fenêtre, clés Gemini et Fish Audio), où chacune est gardée, comment la révoquer, et ce qui quitte votre ordinateur ou jamais.'
route: mastermind
order: 17
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hub/server.mjs
  - repo: mastermind
    path: hooks/hmac.ts
  - repo: mastermind
    path: hooks/hub-guard.ts
  - repo: mastermind
    path: app/window-key.cjs
  - repo: mastermind
    path: app/voice/gemini.cjs
  - repo: mastermind
    path: app/voice/speech.cjs
  - repo: mastermind
    path: app/terminal.cjs
  - repo: mastermind
    path: hooks/speak.ts
  - repo: mastermind
    path: hooks/suggest.ts
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/project/PROJECT.md
---

## Ce que ça fait

Un assistant vocal qui peut approuver des autorisations est un programme auquel il faut faire confiance, donc ce guide liste chaque secret qu’il utilise et chaque octet qui quitte votre ordinateur. Il y a quatre secrets et quatre sortes de trafic.

**Les quatre secrets**

| Secret                   | Ce qu’il protège                                     | Qui le fabrique       |
| ------------------------ | ---------------------------------------------------- | --------------------- |
| Le jeton du hub          | Le hub, qui écoute uniquement sur `127.0.0.1`        | Le mod, une fois      |
| La clé de la fenêtre     | Les réponses aux autorisations et les prompts dictés | La fenêtre, une fois  |
| Une clé d’API Gemini     | La dictée                                            | Vous, chez Google     |
| Une clé d’API Fish Audio | La lecture à voix haute                              | Vous, chez Fish Audio |

Narsil Mastermind n’utilise aucune clé d’API Anthropic. Claude Code continue de fonctionner avec votre abonnement Claude, comme toujours.

**Ce qui quitte l’ordinateur**

- **L’audio de votre microphone** va à Gemini seulement pendant qu’une dictée est ouverte : de « Narsil » ou du bouton du microphone jusqu’à la fin de la dictée. Rien n’est envoyé tant que vous ne dictez pas.
- **Du texte vers Fish Audio** part quand la fenêtre lit à voix haute, sauf si le haut-parleur est coupé : un court résumé d’une réponse, un rapport, un avertissement, ou une autorisation ou une question qu’on vous lit.
- **Des noms et des versions de paquets** vont à OSV.dev quand la fenêtre vérifie les vulnérabilités d’un dossier (guide [15](/fr/mods/mastermind/vulnerabilities/)). Aucune clé n’est nécessaire.
- **Des requêtes Haiku** vont à Anthropic, par votre propre session : un prochain message suggéré et un résumé parlé, un de chaque par tour, comptés dans le coût de la session.

**Ce qui ne quitte jamais l’ordinateur, ou ne fonctionne jamais**

- L’approbation ne dépend pas du cloud. « Confirmo » est entendu par le moteur de reconnaissance propre à Windows sur votre ordinateur.
- Le jeton du hub ne va jamais au port dans une requête.
- La carte mentale reçoit un court libellé et une station, jamais une commande, le contenu d’un fichier, un motif de recherche ou une requête.
- Aucune des deux clés n’est jamais envoyée à un autre hôte, et aucune n’est mise dans la page.

## Comment ça marche à l’intérieur

### Le jeton du hub et les requêtes signées

La première session qui démarre le hub fabrique un jeton et le garde dans le magasin du mod, de sorte que chaque session utilise le même. Le hub écrit `hub.json` avec son port et son jeton dans le dossier du hub (`MASTERMIND_STATE_DIR`, par défaut `%LOCALAPPDATA%\narsil-mastermind`), qui appartient à votre utilisateur Windows.

Une session n’envoie jamais le jeton. Un autre programme local pourrait avoir pris le port pendant qu’aucun hub ne tournait, et il apprendrait le jeton dès la première requête. Le mod signe donc chaque requête à la place. L’en-tête `x-mastermind-sign` contient un HMAC-SHA256, sous le jeton, de `request\n<nonce>\n<method>\n<path and query>\n<body>`, avec un nouveau nonce de 32 chiffres à chaque fois. Le hub répond avec `x-mastermind-proof`, un HMAC de sa propre réponse, et le mod n’accepte une réponse que si elle porte cette preuve. Une réponse sans elle compte comme un hub arrêté, donc les autorisations vont à l’invite habituelle. Le commit `21bb12d` (2026-12-13) a fait le changement : "sign the mod's requests so a program on the hub's port gets no token and approves nothing". `hooks/hmac.ts` contient le HMAC en code simple, de sorte que la signature ne prend aucun tour de la boucle d’événements.

Le hub ne répond aussi qu’aux requêtes adressées à `127.0.0.1:<port>` ou `localhost:<port>`, contre le DNS rebinding, et refuse un corps de plus de 1 Mo.

### Pourquoi le jeton ne suffit pas

Chaque session lit le jeton, parce qu’il est dans `hub.json` et dans le magasin. S’il suffisait, une session pourrait répondre à sa propre autorisation. Les réponses et les prompts dictés demandent donc un second secret, la **clé de la fenêtre** : un en-tête `x-mastermind-window`. La fenêtre la fabrique une fois, 32 octets aléatoires sous forme de 64 chiffres hexadécimaux, et la garde chiffrée pour votre utilisateur Windows avec le `safeStorage` d’Electron, dans un fichier appelé `window-key` de son propre dossier de données. Là où le système ne peut pas chiffrer, la clé n’est pas enregistrée et dure autant que la fenêtre. Le hub ne garde que le hachage de la clé, et l’oublie quand il s’arrête.

Le README dit ce que cela vaut : cela « raises the cost of an attack rather than closing it » (augmente le coût d’une attaque plutôt que de la fermer). Un programme qui s’exécute sous votre compte peut encore déchiffrer la clé, ou en enregistrer une avant que la fenêtre ne s’ouvre.

### Le mod se tient à l’écart des fichiers du hub

`hooks/hub-guard.ts` demande à l’invite propre de Claude, jamais à la fenêtre ni à la voix, tout appel dont l’entrée nomme `hub.json`, le magasin des mods (`.claude\plugins\store`, où le jeton est gardé), un autre fichier du dossier du hub ou le port du hub. Il lit l’entrée telle qu’elle est écrite, donc un chemin ou une adresse assemblés par un script ne sont pas vus. Les fichiers du hub sont le seul endroit où « approuver par la voix » s’arrête.

### La clé Gemini

La dictée demande une clé d’API Gemini. Le processus principal de la fenêtre (jamais la page) la lit à chaque dictée, depuis l’un de deux endroits :

- la variable d’environnement `GEMINI_API_KEY` ;
- la première ligne de `gemini-key.txt` dans le dossier du hub.

Comme elle est lue à chaque fois, l’ajouter n’exige aucun redémarrage. Sans clé, « Narsil » dit qu’elle manque et rien n’est envoyé. La clé va à Google par un WebSocket et nulle part ailleurs : `MASTERMIND_GEMINI_ENDPOINT` n’accepte que `ws://127.0.0.1:<port>` ou `ws://localhost:<port>`, pour des vérifications sur votre propre machine, et toute autre valeur est ignorée. Un message d’erreur cache la clé. L’audio n’est envoyé qu’entre le début d’une dictée et sa fin, et une dictée est abandonnée après 10 secondes sans parole et se termine à une minute.

### La clé Fish Audio

La lecture à voix haute demande une clé d’API Fish Audio : `FISH_API_KEY`, ou la première ligne de `fish-key.txt` dans le même dossier. La voix est l’une de la bibliothèque de Fish Audio, nommée par l’identifiant de 32 caractères de son adresse, dans `MASTERMIND_TTS_VOICE` ou `fish-voice.txt`. La fenêtre envoie le texte à `https://api.fish.audio/v1/tts` avec la clé dans un en-tête porteur, et ne suit jamais une redirection, parce que l’en-tête la suivrait. Elle lit d’abord avec un modèle gratuit, `s3-pro-free`, et quand celui-ci refuse (usage raisonnable épuisé ou pas de crédit), elle utilise le payant, `s3-pro`, pendant une heure. La note sous le chat dit quand le modèle payant démarre.

### Garder les clés à l’écart de ce qui s’exécute dans votre shell

Le terminal de la fenêtre démarre PowerShell pour vous. Son environnement est filtré, de sorte que `GEMINI_API_KEY`, `FISH_API_KEY` et chaque réglage `MASTERMIND_*` en restent absents. Un programme que vous lancez là ne voit jamais les clés. La recherche de fichiers de la voix ne trouve jamais un fichier caché, un magasin de clés (`.pem`, `.key`, `.keystore`, `.tfvars`, `id_rsa`), `hub.json`, ni un fichier dont le nom dit key, token, password, credential ou secret, donc un « agrega el archivo » (« ajoute le fichier ») prononcé ne peut pas en joindre un.

### Quel texte va à Fish Audio, exactement

- Un court résumé parlé de chaque réponse, que Haiku écrit sans titres, chemins, noms de fichiers ni code. Sans lui, les deux premières phrases de la réponse.
- La décision et le résumé d’un rapport.
- Un nouvel avertissement, une seule fois.
- Une autorisation ou une question pendant qu’elle vous attend : qui demande, pour quel outil et ce qu’il fait (« e2e pide permiso para Bash: npm test. ¿Lo apruebas? »). Une autorisation dont le détail dépasse 400 caractères n’est pas lue ; elle reste sur sa fiche.

Une courte commande atteint donc bien Fish Audio quand la fenêtre la lit. Coupez le haut-parleur si c’est trop. Tout reste sur la fiche.

### Les requêtes Haiku

Après chaque tour, le mod demande à Haiku deux courtes choses : une estimation de votre prochain message (à partir de votre dernier message et de la réponse de Claude, chacun coupé à sa fin) et un résumé parlé de la réponse (les 4 000 premiers et les 2 000 derniers caractères d’une réponse quand elle est longue). Les deux sont un appel par tour, fait par votre propre session Claude Code, et compté dans le coût de la session. Ils ne s’exécutent que tant que la fenêtre est ouverte.

### Comment révoquer chaque secret

- **Le jeton du hub :** il est fabriqué une fois et gardé dans le magasin du mod. Le README ne documente aucune rotation. Une façon raisonnable, que ce guide n’a pas testée : arrêter le processus du hub, supprimer le jeton du magasin, et démarrer une nouvelle session pour que le mod en fabrique un autre.
- **La clé de la fenêtre :** supprimez le fichier `window-key` dans le dossier de données de la fenêtre. La fenêtre en fabrique une nouvelle. Le hub garde la première qu’on lui a donnée jusqu’à ce qu’il s’arrête, donc arrêtez aussi le hub.
- **La clé Gemini :** supprimez-la chez Google, dans la page où vous l’avez créée (les clés d’API de Google AI Studio), puis retirez `GEMINI_API_KEY` et `gemini-key.txt`. Supprimer seulement le fichier laisse la clé vivante chez Google.
- **La clé Fish Audio :** supprimez-la dans la page des clés d’API de votre compte Fish Audio, puis retirez `FISH_API_KEY` et `fish-key.txt`.

### La permission minimale

Le code n’a pas besoin de plus qu’une clé pour l’usage unique de chaque service : une clé Gemini qui atteint le WebSocket de Gemini Live (le modèle `gemini-3.5-transcribe-live` par défaut) et une clé Fish Audio qui peut appeler la synthèse vocale. Fabriquez chaque clé seulement pour ce mod, ne réutilisez jamais une clé d’un autre projet, et restreignez-la à la seule API là où votre fournisseur vous laisse restreindre une clé. Le niveau gratuit suffit pour commencer. La note de l’auteur ou de l’autrice sur le niveau Gemini, dans `docs/project/PROJECT.md` : passer au niveau payant « se hace en Google activando la facturación » (se fait chez Google en activant la facturation), et l’application ne sait pas ni ne montre à quel niveau vous êtes.

## Le construire avec Claude

Demandez à Claude un petit programme qui lit un secret à deux endroits et ne l’envoie qu’à un seul hôte. L’idée qu’il doit saisir : le secret n’atteint jamais la page, un journal ni un autre hôte.

### Un prompt à utiliser

Le prompt suivant a été écrit pour ce guide à titre de suggestion. Ce n’est pas le prompt de l’auteur ou de l’autrice.

> Dans le processus principal de mon application Electron, ajoute une fonction `readSetting` qui renvoie une clé d’API depuis une variable d’environnement `EXAMPLE_API_KEY`, ou sinon la première ligne de `example-key.txt` dans un dossier d’état (retire un BOM et ne prends que la première ligne), et seulement quand elle correspond à `^[A-Za-z0-9._-]{20,200}$`. Lis-la à chaque requête, pas au démarrage. Appelle `https://api.example.com/v1/speak` avec elle dans un en-tête `Bearer` et `redirect: 'error'`. Accepte un point d’accès de remplacement par `EXAMPLE_ENDPOINT` seulement quand c’est `http://127.0.0.1:<port>` ou `http://localhost:<port>`. Ne passe jamais la clé à la page par le preload, et filtre `EXAMPLE_API_KEY` hors de tout shell que l’application démarre. Ajoute des tests pour le fichier, l’environnement, une clé mal formée, un remplacement distant et une redirection.

### Ce qu’il faut vérifier dans la réponse de Claude

1. La clé est lue dans le processus principal, à chaque appel, et aucune fonction du preload ne la renvoie.
2. Une clé qui ne correspond pas à la forme est traitée comme absente, jamais envoyée.
3. `redirect: 'error'` est réglé, de sorte que l’en-tête ne suit jamais une redirection.
4. Le remplacement du point d’accès rejette tous les hôtes sauf les locaux.
5. Le nom de la clé est filtré hors de l’environnement d’un shell enfant, et le fichier de la clé est dans `.gitignore`.

Si une vérification échoue, dites à Claude ce que vous voyez : « une URL distante dans la variable du point d’accès a été acceptée et la clé y irait ».

### Comment l’auteur l’a demandé

Celle-ci est consignée en partie. `docs/project/PROJECT.md` et les journaux d’`odd/tasks/` gardent les mots de l’auteur ou de l’autrice sur les clés.

#### Consigné : la contrainte et le niveau

Les contraintes du projet dans `docs/project/PROJECT.md` :

> "Claude Code usa la suscripción, sin API key de Anthropic; el dictado usa una clave de la Gemini API y la lectura una de Fish Audio."

Traduction en français : Claude Code utilise l’abonnement, sans clé d’API Anthropic ; la dictée utilise une clé de l’API Gemini et la lecture une de Fish Audio. La même liste demande « Aprobar por voz exige una palabra de confirmación distinta y leer en voz alta qué se aprueba » (approuver par la voix exige un mot de confirmation distinct et de lire à voix haute ce qui est approuvé) et « Ignora el audio de fondo » (ignore l’audio de fond).

L’idée pour le niveau, telle que `PROJECT.md` la garde :

> "Gemini API empieza en el nivel gratuito; pasar al pago se hace en Google activando la facturación. La app no sabe ni muestra en qué nivel está."

Traduction en français : l’API Gemini commence au niveau gratuit ; passer au payant se fait chez Google en activant la facturation ; l’application ne sait pas ni ne montre à quel niveau elle est. Le journal de l’entrée vocale (`odd/tasks/voice-input.md`, S3) répète la première contrainte, et ses hypothèses disent que la clé est lue par le processus principal, et « Without a key, the window says so and nothing is sent. » (Sans clé, la fenêtre le dit et rien n’est envoyé.)

#### Consigné : pourquoi la fenêtre a une clé

Le message du commit `5d443e4` (2026-12-13) dit pourquoi : "The hub's token is every session's and sits in hub.json, so a session that read it could answer its own permissions. The window now registers a key of its own, kept encrypted for the user, and the hub refuses the window's routes without it. The mod's guard also covers the mods' store, where the token is kept."

#### Reconstitution à partir de l’historique des commits

- `dc04745` (2026-12-04) "fix(app): accept Google's AQ. API keys and keep key files out of git".
- `1e24b78` (2026-12-04) "fix(app): never follow a redirect with the Gemini key".
- `b8eab16` (2026-12-04) "feat(app): read aloud with Fish Audio, free model first and the paid one as fallback".
- `618e458` et `0f0045b` (2026-12-12) gardent les secrets de la fenêtre, puis la clé Fish Audio, hors du shell du terminal.
- `21bb12d` et `5d443e4` (2026-12-13) signent les requêtes du mod, puis ajoutent la clé de la fenêtre.
- `d4566c0` et `6e73de5` (2026-12-13, 2026-12-14) ajoutent les deux requêtes Haiku de chaque tour.

## Code de référence

Ces extraits sont cités tels quels depuis [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT).

Depuis `app/voice/speech.cjs`, comment un réglage est lu, l’environnement d’abord puis un fichier :

```js
function readSetting({ env, stateDir, name, file, shape }) {
  const fromEnv = env[name]?.trim()
  if (fromEnv && shape.test(fromEnv)) return fromEnv
  const fromFile = firstLine(stateDir, file)
  return fromFile && shape.test(fromFile) ? fromFile : undefined
}
```

Depuis le même fichier, la requête qui ne suit jamais une redirection :

```js
headers: { 'content-type': 'application/json', authorization: `Bearer ${key}`, model },
body: JSON.stringify({ text, format: 'mp3', ...(voice ? { reference_id: voice } : {}) }),
// Never follow a redirect: the key's header would go with it.
redirect: 'error',
```

Depuis le même fichier, le seul remplacement que le point d’accès accepte :

```js
const LOCAL_ENDPOINT = /^http:\/\/(127\.0\.0\.1|localhost):\d{1,5}(\/[^?#\s@]*)?$/
```

Depuis `app/terminal.cjs`, les secrets tenus hors du shell :

```js
const shellEnv = (env) =>
  Object.fromEntries(
    Object.entries(env).filter(([key]) => !/^(GEMINI_API_KEY|FISH_API_KEY|MASTERMIND_)/i.test(key)),
  )
```

Les fichiers de clés figurent dans le `.gitignore` du dépôt sous les noms `gemini-key.txt` et `fish-key.txt`.

## Erreurs fréquentes et comment tester

- **Mettre une clé dans la page.** La page s’exécute isolée et n’atteint la voix que par des appels du preload. Donnez-lui de l’audio et du texte, jamais la clé.
- **Suivre une redirection avec un en-tête.** `redirect: 'error'` ne coûte rien et ferme la faille.
- **Accepter n’importe quel point d’accès venant de l’environnement.** Un remplacement qui prend une URL distante y envoie la clé. N’acceptez que `127.0.0.1` et `localhost`.
- **Démarrer un shell enfant avec tout l’environnement.** Filtrez les secrets.
- **Utiliser le jeton comme preuve d’une personne.** Chaque session le lit. Les réponses aux autorisations demandent une clé que seule la fenêtre détient.
- **Commiter des fichiers de clés.** `gemini-key.txt` et `fish-key.txt` sont dans le `.gitignore` du dépôt. Gardez vos propres fichiers de clés hors de git de la même façon.
- **Croire que supprimer un fichier révoque une clé.** Révoquez-la d’abord chez le fournisseur.

Pour tester, `node --test --test-timeout=8000 hub/server.test.mjs` lance les vérifications de signature et de clé du hub, et `node --test --test-timeout=8000 app/test/*.test.mjs` lance les tests de la clé de la fenêtre, de la parole, de Gemini et du terminal. Le côté du mod se lance avec `claude plugin test .`, qui couvre `hooks/hmac.test.ts`. Les tests de la fenêtre comprennent `app/test/window-key.test.mjs`, `gemini.test.mjs` et `speech.test.mjs`. À la main : avec le haut-parleur coupé et aucune clé définie, demandez quelque chose. Rien ne doit partir hormis le propre trafic de Claude, et « Narsil » doit dire que la clé Gemini manque.

## Pour aller plus loin

- Le guide [9](/fr/mods/mastermind/dictation/) et le guide [10](/fr/mods/mastermind/reading-aloud/) sont les deux fonctions qui utilisent les clés.
- Le guide [11](/fr/mods/mastermind/approving-by-voice/) explique pourquoi un « Confirmo » isolé n’approuve que ce qui vient d’être lu.
- Déplacez les clés des fichiers vers le magasin d’identifiants de Windows. Quelle partie de la fenêtre les lirait ?
- Mettez les requêtes Haiku derrière un interrupteur pour les personnes qui ne veulent pas un appel de plus par tour.
