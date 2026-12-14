---
title: La lecture à voix haute
description: 'Comment la fenêtre lit à voix haute réponses, rapports, avertissements et une fiche de rattrapage avec Fish Audio, d’abord avec un modèle gratuit puis avec un modèle payant.'
route: mastermind
order: 10
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: app/voice/speech.cjs
  - repo: mastermind
    path: app/renderer/speech.js
  - repo: mastermind
    path: app/renderer/briefing.js
  - repo: mastermind
    path: app/presence.cjs
  - repo: mastermind
    path: hooks/speak.ts
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: odd/tasks/voice-output.md
  - repo: mastermind
    path: docs/project/PROJECT.md
---

## Ce que ça fait

La fenêtre vous répond à voix haute. Elle lit avec une seule voix de Fish Audio, donc tout sonne pareil. Ce qu’elle lit :

- **Les nouvelles réponses de la session montrée**, sous la forme d’un court résumé parlé d’une à trois phrases, sans titres, chemins, noms de fichiers ni code.
- **Un rapport** (une réponse au format de rapport, voir le guide 13) avec la décision en premier : qui c’est et comment il va, puis la décision qu’il attend de vous, puis le résumé.
- **Un nouvel avertissement**, une seule fois : le frein de dépense, une session qui vous attend, une CI en échec, une branche en retard (guide 14).
- **Une autre session qui se termine ou échoue**, en quelques mots, pendant que vous en regardez une autre.
- **Une autorisation ou une question qui vous attend**, avant tout le reste (guide 11).
- **« Mientras no estabas… »** (« Pendant que vous n’étiez pas là… »), une fiche qui dit ce qui a changé quand vous revenez.

Le bouton du haut-parleur à côté du microphone coupe tout cela et arrête ce qui est en train d’être lu. Il reste coupé d’un redémarrage à l’autre. Appuyer sur le microphone, ou dire « Narsil » une fois la fenêtre silencieuse, arrête aussi la lecture et ouvre une dictée (guide 9).

La lecture demande une clé d’API Fish Audio. Le guide [clés et confidentialité](/fr/mods/mastermind/keys-and-privacy/) traite de son autorisation, de l’endroit où elle vit et de la façon de la révoquer. Sans elle, la première lecture le dit et rien n’est lu.

## Comment ça marche à l’intérieur

### Deux modèles, un secours

`app/voice/speech.cjs` envoie chaque morceau de texte à la synthèse vocale de Fish Audio (`POST https://api.fish.audio/v1/tts`), avec la clé comme jeton porteur et le modèle dans un en-tête, et reçoit un MP3 en retour. La page ne détient jamais la clé.

Le modèle gratuit, `s3-pro-free` (usage raisonnable), lit en premier. Quand il refuse avec un 429 ou un 402, le modèle payant, `s3-pro` (environ 15 USD par million de caractères, comme le dit le README), lit ce morceau et continue de lire pendant une heure. Ensuite, on réessaie le gratuit. Si le modèle payant échoue aussi, le morceau suivant redemande au gratuit. La note sous le chat dit quand le changement a lieu : `El modelo gratis de Fish Audio no respondió: leo con el de pago.` (« Le modèle gratuit de Fish Audio n’a pas répondu : je lis avec le payant. ») et `Fish Audio vuelve a leer con el modelo gratis.` (« Fish Audio relit avec le modèle gratuit. »).

La voix est l’une de la bibliothèque de Fish Audio, choisie par l’identifiant de son adresse (`fish.audio/m/<id>`, 32 caractères), dans `MASTERMIND_TTS_VOICE` ou `fish-voice.txt`. Sans identifiant, Fish Audio choisit la sienne.

### Des morceaux de 300 caractères

La page découpe une lecture aux fins de phrases en morceaux d’au plus 300 caractères, et récupère le suivant pendant qu’un joue, deux au plus à la fois. La taille est un choix mesuré. Le message du commit dit que le modèle gratuit mettait plus de 30 secondes pour des morceaux proches de 1 200 caractères, donc la fenêtre les a abandonnés ; à 300 caractères, un morceau prend de 6 à 11 secondes et dure de 15 à 29 secondes de parole, de sorte que le suivant est prêt avant la fin du courant. Une phrase se termine à ses marques suivies d’un espace, donc `README.md` n’est pas lu comme « README. md ».

### Le résumé : Haiku, un appel par tour

Lue en entier, une réponse apporte à la voix ses titres, ses chemins et ses listes. Après chaque tour de la conversation principale, tant que la fenêtre est ouverte, le mod demande donc à Haiku un résumé (`hooks/speak.ts`). Son instruction dit de répondre en une à trois courtes phrases dans la langue de la réponse, avec ce qui a été fait ou trouvé et toute question que la réponse vous pose, gardée comme question. Il ne doit utiliser ni titres, ni listes, ni Markdown, ni code, ni chemins, ni noms de fichiers, ni liens, ni identifiants, et répondre `NONE` quand il n’y a rien qui vaille la peine d’être dit.

C’est un appel par tour et il est compté dans le coût de la session. La fenêtre l’attend jusqu’à 20 secondes. Sans lui, parce que Haiku a échoué ou est lent, elle lit les deux premières phrases de la réponse, sans titres, chemins ni noms de fichiers.

### Les rapports, la décision d’abord

Un rapport n’est pas résumé. La fenêtre lit ses propres lignes : le nom de la session et son état (`necesita una decisión`, `terminó`…), puis `DECISION` sauf si c’est « none », puis `SUMMARY`, et rien d’autre. Par exemple, dans la vérification de bout en bout du journal de tâches : `e2e necesita una decisión. ¿Sigo con el paso 9? (Sí / No). El paso 8 está listo.` (« e2e a besoin d’une décision. Je continue avec l’étape 9 ? (Oui / Non). L’étape 8 est prête. ») Mettre la décision en premier vous permet d’arrêter d’écouter au bout d’une phrase.

### Ce qui n’est pas lu

Ce qui est déjà là quand la fenêtre s’ouvre, ou quand vous changez de session, n’est pas lu comme une nouvelle. Un chat qu’une session reconstruit (quand elle démarre, reprend ou se recharge, ou que le hub redémarre) non plus, car il est déjà ancien. Choisir une session dans Conversaciones, ou par la voix, lit exprès sa dernière réponse. Les blocs de code, les tableaux, les adresses de liens et les longs chemins sont sautés.

### Les autres sessions et les avertissements

Pendant que vous regardez une session, la fenêtre dit quand une autre se termine (`pet terminó.`) ou échoue (`pet tiene un error.`). Une session qui attend une autorisation, une question ou une décision est lue depuis Warnings : `pet espera una decisión.` Les avertissements sont lus quand ils apparaissent, une seule fois.

### « Mientras no estabas… »

Quand vous revenez à l’ordinateur, après 15 minutes sans l’utiliser, un verrouillage ou une mise en veille (`app/presence.cjs`), ou quand vous ouvrez la fenêtre, une fiche au-dessus de la carte dit ce qui a changé depuis votre départ, et la fenêtre la lit. Elle est construite à partir de simples modèles dans `app/renderer/briefing.js`, sans modèle de langage, dans cet ordre : ce qui vous attend, les sessions qui ont terminé, quitté le hub, échoué ou ouvert, les pull requests dont la CI échoue, celles dont la CI a réussi et qui attendent votre revue, puis les limites. Pendant que vous êtes là, la fenêtre note les sessions chaque minute et compare avec la note du moment de votre départ. Quand rien n’a changé, il n’y a pas de fiche. La fiche se ferme avec `Entendido` (« Compris »).

### La fenêtre ne s’entend pas elle-même

Pendant que la fenêtre lit, et pendant 3 secondes après, « Narsil » n’ouvre aucune dictée (guide 8), de sorte que sa propre voix ne peut pas en ouvrir une. Une lecture ne dit jamais « Confirmo ». Pendant qu’une demande attend « Confirmo » ou sa réponse, le reste de la lecture attend.

## Le construire avec Claude

Demandez à Claude un haut-parleur avec un secours. Ce qui compte, ce sont la file, la taille des morceaux et la clé qui reste hors de la page.

### Un prompt à utiliser

Le prompt suivant a été écrit pour ce guide à titre de suggestion. Ce n’est pas le prompt de l’auteur ou de l’autrice.

> Dans mon application Electron, ajoute un `speech.cjs` pour le processus principal avec une fonction `say(text)` que la page peut appeler. Elle envoie le texte à `https://api.fish.audio/v1/tts` avec `authorization: Bearer <key>` et un en-tête `model`, corps `{ text, format: "mp3", reference_id? }`, et renvoie l’audio en base64. Lis la clé dans `FISH_API_KEY`, sinon la première ligne de `fish-key.txt`, à chaque appel. Utilise d’abord le modèle `s3-pro-free` ; quand il répond 402 ou 429, utilise `s3-pro` pour ce morceau et pendant une heure, puis réessaie le gratuit. Refuse les redirections, pour que la clé n’en suive jamais une. N’autorise que deux requêtes à la fois au plus. Ne mets jamais la clé dans une erreur. Dans la page, une file découpe une lecture aux fins de phrases en morceaux d’au plus 300 caractères et récupère le suivant pendant qu’un joue. Teste le secours avec un faux serveur sur 127.0.0.1 qui répond 429.

### Ce qu’il faut vérifier dans la réponse de Claude

1. La clé est lue dans le processus principal et n’apparaît nulle part dans la page, dans une erreur ou dans un journal.
2. Seuls 402 et 429 passent au modèle payant, et le choix du modèle payant dure une heure.
3. Les requêtes refusent les redirections, parce qu’une redirection emporterait l’en-tête de la clé vers un autre hôte.
4. Les morceaux sont courts, et le suivant est récupéré pendant qu’un joue.
5. Un faux point d’accès n’est accepté que sur `127.0.0.1` ou `localhost`.

Si une vérification échoue, dites à Claude ce que vous voyez : « une longue réponse est lue avec de longs blancs entre les phrases ».

### Comment l’auteur l’a demandé

Celle-ci est consignée. `docs/project/PROJECT.md` cite l’idée :

> "Voz de salida: lee en voz alta qué se va a aprobar y el resumen de cada reporte, con la decisión primero."

Traduction en français : la voix de sortie lit à voix haute ce qui va être approuvé et le résumé de chaque rapport, avec la décision en premier.

Le même fichier montre la décision qui a changé le moteur. Une première idée, maintenant barrée, était « Voz de salida solo con Google (Gemini), para que todo suene parejo » (« Voix de sortie uniquement avec Google (Gemini), pour que tout sonne pareil »). Elle a été remplacée par :

> "Voz de salida con Fish Audio: el modelo gratis s3-pro-free primero y el de pago s3-pro como respaldo durante una hora; lee en fragmentos de hasta 300 caracteres (PR #13 y #14)."

Traduction en français : voix de sortie avec Fish Audio : le modèle gratuit d’abord et le payant en secours pendant une heure ; elle lit par morceaux de 300 caractères au plus. Le dossier ne donne pas de raison au-delà de l’entrée, donc la raison vient du commit.

Pour la fiche de rattrapage, l’entrée dit : « Informe al abrir la ventana ("mientras no estabas…"): qué sesiones terminaron, cuáles esperan una decisión, qué PR tienen la CI fallando o esperan revisión, y en qué van los límites. Armado con plantillas sobre datos del hub y de gh, sin modelo; se lee en voz alta con la decisión primero. » En français : un bilan à l’ouverture de la fenêtre : quelles sessions ont terminé, lesquelles attendent une décision, quelles pull requests ont une CI en échec ou attendent une revue, et où en sont les limites ; construit avec des modèles sur les données du hub et de `gh`, sans modèle de langage ; lu à voix haute avec la décision en premier.

#### Reconstitution à partir de l’historique des commits

Le résumé par Haiku n’a pas de demande consignée. D’après `git log` dans narsil-mastermind :

- `b8eab16` (2026-12-04) "feat(app): read aloud with Fish Audio, free model first and the paid one as fallback". Son message : "Gemini TTS ran out of its free daily quota."
- `2ff5ba3` (2026-12-04) "fix(app): read in pieces of 300 characters and wait up to a minute for Fish Audio".
- `6e73de5` "fix(voice): read a Haiku summary of each answer and never a rebuilt chat". Son message dit qu’un chat reconstruit recevait des heures fraîches dans le hub, si bien que la fenêtre relisait d’anciennes réponses.
- `0f0045b` "fix(app): keep the Fish Audio key out of the terminal's shell".

## Code de référence

Cité tel quel depuis [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Les deux modèles dans `app/voice/speech.cjs` :

```js
const FREE_MODEL = 's3-pro-free'
const PAID_MODEL = 's3-pro'
// Refusals of the free model that the paid one may not have: fair use spent (429) or no credit for it (402).
const FREE_REFUSALS = new Set([402, 429])
const PAID_RETRY_MS = 60 * 60 * 1000
```

La requête, avec sa règle sur les redirections :

```js
response = await fetch(endpoint, {
  method: 'POST',
  headers: { 'content-type': 'application/json', authorization: `Bearer ${key}`, model },
  body: JSON.stringify({ text, format: 'mp3', ...(voice ? { reference_id: voice } : {}) }),
  // Never follow a redirect: the key's header would go with it.
  redirect: 'error',
  signal: controller.signal,
})
```

Ce que l’on dit à Haiku, dans `hooks/speak.ts` :

```ts
const SYSTEM = [
  "You turn a coding assistant's answer into what a voice reads aloud to its user.",
  'Reply with one to three short sentences in the language of the answer: what was done or found, and any question',
  'the answer asks the user, kept as a question.',
  'No headings, lists, Markdown, code, file paths, file names, links or identifiers: say what they are about instead.',
  'Reply NONE when there is nothing worth saying.',
].join(' ')
```

## Erreurs fréquentes et comment tester

- **Lire la réponse en entier.** Les titres, les chemins et les listes sont du bruit pour une voix. Résumez, et sautez le code.
- **Des morceaux trop longs.** Un long morceau ralentit le modèle gratuit, et la fenêtre l’abandonne. Gardez-les courts.
- **Suivre une redirection avec l’en-tête de la clé.** Cela fait fuir la clé vers un autre hôte. Refusez les redirections.
- **Lire de vieilles nouvelles.** Un chat que le hub reconstruit reçoit des heures fraîches. Marquez les entrées reconstruites et ne les lisez jamais.
- **Laisser la voix ouvrir le microphone.** Ignorez le mot d’éveil pendant la lecture, et un instant après.
- **Ne pas dire quel modèle lit.** Le payant coûte de l’argent. La note sous le chat dit quand il démarre.
- **Envoyer un texte que vous ne vouliez pas envoyer.** Ce que la fenêtre lit quitte votre ordinateur sous forme de texte. Un haut-parleur coupé n’envoie rien.

Pour tester, `node --test --test-timeout=8000 app/test/*.test.mjs` dans narsil-mastermind. Dans `speech.test.mjs`, « when the free model refuses (429 or 402), the paid one reads it, and keeps reading for a while before the free one is tried again » (quand le modèle gratuit refuse (429 ou 402), le payant le lit, et continue de lire un moment avant que le gratuit soit réessayé) couvre le secours, et « at most two pieces are fetched at once » (au plus deux morceaux sont récupérés à la fois) la file. Dans `speech-page.test.mjs`, « a report is read as who and how it is, then the decision, then the summary » (un rapport est lu comme qui il est et comment il va, puis la décision, puis le résumé) couvre l’ordre, et « the reader never reads entries a session rebuilt, which are already old » (le lecteur ne lit jamais les entrées qu’une session a reconstruites, qui sont déjà anciennes) les vieilles nouvelles. `briefing.test.mjs` couvre la fiche de rattrapage.

## Pour aller plus loin

- Essayez votre propre identifiant de voix dans `fish-voice.txt` et écoutez un rapport avec elle.
- Coupez le haut-parleur et regardez ce que la fenêtre montre encore sous le chat.
- Lisez l’[approbation par la voix](/fr/mods/mastermind/approving-by-voice/) pour ce que la fenêtre lit avant de vous demander de confirmer.
- Lisez le [plan et les avertissements](/fr/mods/mastermind/plan-and-warnings/) pour les avertissements qu’elle lit.
