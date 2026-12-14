---
title: L’oreille
description: 'Comment la fenêtre de Narsil Mastermind écoute sur votre propre ordinateur avec la reconnaissance vocale de Windows pour deux mots seulement, Narsil et Confirmo, et comment la couper.'
route: mastermind
order: 8
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: app/voice/listen.ps1
  - repo: mastermind
    path: app/voice/listener.cjs
  - repo: mastermind
    path: app/voice/controller.cjs
  - repo: mastermind
    path: app/voice/muted.cjs
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: odd/tasks/voice-input.md
  - repo: mastermind
    path: docs/project/PROJECT.md
---

## Ce que ça fait

Tant que la fenêtre de Narsil Mastermind est ouverte, elle écoute votre microphone par défaut. Elle ne transcrit pas ce que vous dites. Elle n’attend que deux mots :

- **« Narsil »** ouvre une dictée (le guide 9 en parle).
- **« Confirmo »** (« je confirme ») est le mot de confirmation. Le guide 11 explique comment il approuve une autorisation.

L’écoute est faite par la reconnaissance vocale propre à Windows, sur votre ordinateur. Rien n’est envoyé nulle part pour ces deux mots, et l’approbation ne dépend jamais du cloud. Elle fonctionne quelle que soit la fenêtre au premier plan, donc Claude n’a pas besoin d’avoir le focus.

Le moteur reçoit une liste fermée : les deux mots plus un ensemble de mots espagnols du quotidien (`bueno`, `vale`, `claro`, `gracias`, `hola`…) qui n’ont d’autre rôle que de donner à la conversation ordinaire un autre endroit où se poser. Un moteur à liste ramène chaque phrase à l’élément le plus proche qu’il connaît, donc sans ces leurres une phrase égarée serait souvent entendue comme « Narsil ». Il écoute en espagnol quand Windows a la reconnaissance vocale espagnole installée.

À côté du bouton du microphone se trouve un microphone barré. L’appuyer ferme le microphone lui-même : une dictée en cours est abandonnée, et rien n’est entendu (ni « Narsil », ni « Confirmo ») jusqu’à ce que vous appuyiez de nouveau. Le bouton affiche alors `Micrófono silenciado` (« Microphone coupé »). Le choix est conservé d’un redémarrage à l’autre.

## Comment ça marche à l’intérieur

### Un processus PowerShell séparé

Le processus principal de la fenêtre démarre `app/voice/listen.ps1` en caché et lui parle avec des lignes de JSON. Le script rapporte `ready`, puis des événements `heard` avec le mot, le degré de certitude du moteur et le texte brut ; il envoie aussi un battement `voice` toutes les 200 ms disant si le microphone capte du son. La fenêtre lui envoie des commandes sur son entrée : `stream on`, `stream off` et `quit`.

Le script utilise l’API `Windows.Media.SpeechRecognition` avec des contraintes de liste. Il lit le microphone par le `winmm` de Windows à 16 kHz, 16 bits mono, qui est aussi le format audio que prend Gemini pour une dictée. Cet audio reste sur l’ordinateur jusqu’à ce qu’une dictée commence.

`app/voice/listener.cjs` le supervise : une ligne mal formée est écartée, un script qui meurt est redémarré, et après cinq échecs de suite sans `ready` il abandonne. Si Windows n’a aucune langue de reconnaissance vocale installée (code de sortie 3), il le dit une fois et n’essaie pas de nouveau.

### Trois graphies pour « Narsil », une pour « Confirmo »

Le moteur réécrit chaque mot de la façon dont il a été donné. La liste contient trois graphies du mot d’éveil et les traite toutes comme lui :

| Liste   | Mots                                                                                                                                     |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| wake    | `Narsil`, `Nar sil`, `Narcil`                                                                                                            |
| confirm | `Confirmo`                                                                                                                               |
| other   | les leurres, comme `si`, `no`, `bueno`, et quelques-uns proches de « Confirmo » (`informo`, `conforme`, `confio`, `con firma`, `comino`) |

Un mot entendu dans la troisième liste est écarté. Les leurres proches de « Confirmo » sont là pour que « informo » ou « conforme » ne deviennent pas une approbation.

### Ce qui compte comme dit exprès

Reconnaître le mot ne suffit pas. Le contrôleur (`app/voice/controller.cjs`) regarde aussi la forme du son autour, à partir des battements de 200 ms. Un mot dit exprès est une courte salve de voix après un silence. Une conversation venant d’une vidéo ou de personnes proches est plus longue ou continue.

|                      | « Confirmo »                    | « Narsil »                         |
| -------------------- | ------------------------------- | ---------------------------------- |
| Salve la plus longue | 2 s                             | 3 s                                |
| Silence avant        | au moins 0,6 s                  | au moins 0,6 s                     |
| Entendu dans         | 2,5 s après sa fin              | 3 s après sa fin                   |
| Certitude du moteur  | High ou Medium (pour approuver) | High, Medium ou Low (pas Rejected) |

« Narsil » est plus souple parce qu’il ne fait qu’ouvrir une dictée, et qu’il était difficile à dire correctement. « Confirmo » approuve des choses, donc il reste strict. Le guide 11 traite de la seule limite qu’aucune règle ne corrige : la fenêtre ne peut pas distinguer votre voix de celle d’une autre personne.

### La fenêtre ne s’entend pas elle-même

Le microphone capte aussi la propre voix de la fenêtre par les haut-parleurs. Pendant que la fenêtre lit à voix haute (guide 10), et pendant 3 secondes après, ce qui correspond au délai du moteur, « Narsil » n’ouvre aucune dictée. Le bouton du microphone, lui, le fait toujours. Une lecture ne dit jamais « Confirmo » : une demande qui contient le mot est laissée à sa fiche.

### Couper le micro

`app/voice/muted.cjs` garde la coupure dans le propre dossier de l’application, dans `microphone.json`. Tout ce qui est illisible compte comme non coupé, mais une fenêtre qui s’ouvre coupée ne démarre jamais l’oreille. Pendant la coupure, une demande est lue avec l’endroit où y répondre, `El micrófono está silenciado: apruébalo en su tarjeta.` (« Le microphone est coupé : approuvez-le sur sa fiche. »), et laissée à sa fiche. Le bouton du haut-parleur est une coupure séparée pour ce que la fenêtre lit à voix haute.

### Sans moteur de reconnaissance

Hors de Windows, ou sans langue de reconnaissance vocale installée (Paramètres, Heure et langue, Voix), le bouton dit pourquoi et reste éteint. Si vous réglez `MASTERMIND_VOICE_LANG` sur une langue que Windows n’a pas, l’oreille reste éteinte et le dit. Elle ne retombe jamais sur une autre langue.

### D’où vient l’oreille

L’écouteur est `app/voice/listen.ps1`. Il a une contrainte de liste et un lecteur de microphone, avec deux listes (le mot d’éveil et le mot de confirmation), aucune vérification de la fenêtre au premier plan et aucune touche pressée.

## Le construire avec Claude

Demandez à Claude la plus petite version de cette oreille : un moteur de reconnaissance sur votre machine qui rapporte deux mots, et rien d’autre. L’idée qu’il doit absolument saisir est la liste fermée avec leurres. Un moteur à qui on ne donne que deux mots les entendra partout.

### Un prompt à utiliser

Le prompt suivant a été écrit pour ce guide à titre de suggestion. Ce n’est pas le prompt de l’auteur ou de l’autrice.

> Dans mon application Electron pour Windows, ajoute une oreille : un script PowerShell `listen.ps1` qui utilise `Windows.Media.SpeechRecognition` avec trois listes `SpeechRecognitionListConstraint`, étiquetées `wake` (Narsil, Nar sil, Narcil), `confirm` (Confirmo) et `other` (une quarantaine de mots espagnols du quotidien, plus quelques-uns qui sonnent comme Confirmo). Il choisit une langue de reconnaissance espagnole si Windows en a une, et sort avec le code 3 s’il n’a aucune langue. Il affiche un objet JSON par ligne sur stdout : `ready`, `heard` avec `word` (`wake`, `confirm`) et `confidence`, et rien pour la liste `other`. Un module Node le démarre en caché, analyse les lignes, écarte les lignes mal formées, le redémarre après un échec et abandonne après cinq échecs de suite. Teste le côté Node avec un faux script qui affiche des lignes.

### Ce qu’il faut vérifier dans la réponse de Claude

1. Il y a trois listes, pas deux. Les leurres sont la troisième, et ce qu’elle entend est jeté.
2. Le script sort quand il n’a aucune langue de reconnaissance, et le côté Node ne réessaie pas cela.
3. Le côté Node écarte une ligne qui n’est pas du JSON valide, et une ligne coupée en deux morceaux arrive entière.
4. Rien dans le script n’envoie d’audio nulle part. Le moteur s’exécute sur la machine.
5. `quit` arrête le processus, et un processus qui l’ignore est tué après une courte attente.

Si une vérification échoue, dites à Claude ce que vous voyez : « la conversation ordinaire est entendue comme Narsil, il n’y a pas de liste de mots leurres ».

### Comment l’auteur l’a demandé

Celle-ci est consignée. Son plan, dans `docs/project/PROJECT.md`, liste l’idée que l’auteur ou l’autrice a gardée, en espagnol :

> "Transcripción híbrida: reconocedor local de Windows con gramática cerrada para la palabra de activación y la de confirmación (aprobar nunca depende de la nube), y Gemini Live por API solo para el dictado largo."

Traduction en français : transcription hybride : le moteur de reconnaissance local de Windows avec une grammaire fermée pour le mot d’éveil et celui de confirmation (approuver ne dépend jamais du cloud), et Gemini Live par son API seulement pour la dictée longue.

Le même fichier consigne la contrainte « Ignora el audio de fondo. » (« Ignore l’audio de fond. ») et, plus tard, une correction après qu’une vidéo a réveillé l’oreille :

> "«Narsil» solo como palabra aislada, igual que «Confirmo», para que el audio de fondo no abra dictados."

Traduction en français : « Narsil » seulement comme mot isolé, comme « Confirmo », pour que l’audio de fond n’ouvre pas de dictées.

Le journal de tâches `odd/tasks/voice-input.md` consigne le choix de l’auteur ou de l’autrice entre des options comme « Narsil / Confirmo (Recomendado) » (L3). Le texte de l’option disait : « Activación «Narsil», ya afinada en narsil-pet con sus palabras señuelo; confirmación «Confirmo», distinta y poco común en una charla. » En français : mot d’éveil « Narsil », déjà réglé dans narsil-pet avec ses mots leurres ; confirmation « Confirmo », différente et peu courante dans une conversation. Ce texte a été écrit comme l’une des options proposées, donc c’est le choix qui est consigné, pas la propre phrase de l’auteur ou de l’autrice.

#### Reconstitution à partir de l’historique des commits

D’après `git log` dans narsil-mastermind :

- `c5e2358` (2026-12-04) "fix(app): open a dictation only on Narsil said on its own". Son message : une conversation venant d’une vidéo ou de personnes proches réveillait l’oreille sur « Narsil ».
- `8c19eb9` (2026-12-04) "fix(voice): loosen the Narsil wake word, keep Confirmo strict". La salve du mot d’éveil est devenue plus longue et son seuil de certitude plus bas.
- `4e1c445` (2026-12-09) "feat(app): mute the microphone from the window". Son message : le choix est conservé d’un redémarrage à l’autre, donc une fenêtre qui s’ouvre coupée n’ouvre jamais le microphone.

## Code de référence

Cité tel quel depuis [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Les trois listes dans `app/voice/listen.ps1` :

```powershell
$WakeWords = @('Narsil', 'Nar sil', 'Narcil')
$ConfirmWords = @('Confirmo')
$DecoyWords = @(
  'si', 'no', 'bueno', 'entonces', 'pero', 'ahora', 'vale', 'listo', 'claro',
  ...
  'siempre', 'informo', 'conforme', 'confio', 'con firma', 'comino'
)
```

Les mots dits exprès, dans `app/voice/controller.cjs` :

```js
const CONFIRM_WORD = { wordMaxMs: 2_000, silenceBeforeMs: 600, heardWithinMs: 2_500 }
const WAKE_WORD = { wordMaxMs: 3_000, silenceBeforeMs: 600, heardWithinMs: 3_000 }
const WAKE_CONFIDENCES = new Set(['High', 'Medium', 'Low'])
const TICK_MS = 200
```

La coupure, dans `app/voice/muted.cjs` :

```js
function readMuted(dir) {
  try {
    return JSON.parse(readFileSync(path.join(dir, FILE), 'utf8'))?.muted === true
  } catch {
    return false
  }
}
```

## Erreurs fréquentes et comment tester

Elles viennent du code, de ses tests et de son journal de tâches :

- **Deux listes seulement.** Sans leurres, le moteur ramène la conversation ordinaire à « Narsil ». Donnez-lui un autre endroit où atterrir.
- **Se fier au mot seul.** Un mot entendu dans une vidéo reste un mot. Regardez la salve et le silence qui la précède.
- **L’oreille qui entend la fenêtre.** Une lecture qui dit le mot d’éveil, ou une session dont le nom contient « Narsil », pourrait ouvrir sa propre dictée. La fenêtre ignore le mot pendant qu’elle lit.
- **Retomber sur une autre langue.** Une langue que Windows n’a pas doit laisser l’oreille éteinte, pas se transformer en anglais pendant que l’écran affiche « prêt ».
- **Une coupure qu’on oublie.** Gardez-la sur le disque et lisez-la avant de démarrer l’oreille.
- **Ne pas tester avec un vrai microphone.** Le journal de tâches le dit sans détour : l’écouteur a été lancé contre le moteur de Windows et les mots ne lui ont pas été prononcés. Les leurres et les seuils de salve sont réglés à l’usage, pas prouvés par un test.

Pour tester, `node --test --test-timeout=8000 app/test/*.test.mjs` dans narsil-mastermind lance les tests de la fenêtre. Dans `listener.test.mjs`, « a line split across chunks arrives whole, and malformed lines are dropped » (une ligne coupée en morceaux arrive entière, et les lignes mal formées sont écartées) et « an ear that keeps failing before it is ready gives up » (une oreille qui échoue sans cesse avant d’être prête abandonne) couvrent le superviseur. « a MASTERMIND_VOICE_LANG that is not installed: says so once and does not fall back to another » (un MASTERMIND_VOICE_LANG qui n’est pas installé : le dit une fois et ne retombe pas sur une autre langue) couvre la langue. `muted.test.mjs` couvre « the mute is kept and read back; none kept reads as not muted » (la coupure est gardée et relue ; aucune gardée se lit comme non coupée).

## Pour aller plus loin

- Ajoutez un mot à vous à la liste d’éveil et regardez ce que les leurres lui font.
- Essayez l’oreille avec une vidéo en lecture, et comparez à quelle fréquence « Narsil » ouvre une dictée avec et sans la règle de salve.
- Lisez la [dictée](/fr/mods/mastermind/dictation/) pour ce qui se passe après « Narsil », et l’[approbation par la voix](/fr/mods/mastermind/approving-by-voice/) pour ce que « Confirmo » a le droit de faire.
- Le guide [clés et confidentialité](/fr/mods/mastermind/keys-and-privacy/) dit ce qui quitte votre ordinateur et quand.
