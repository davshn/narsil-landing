---
title: Approuver par la voix
description: 'Comment la fenêtre lit à voix haute une autorisation ou une question et attend Confirmo, et les règles qui empêchent l’audio de fond et sa propre voix d’approuver quoi que ce soit.'
route: mastermind
order: 11
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: app/renderer/approve.js
  - repo: mastermind
    path: app/renderer/asks.js
  - repo: mastermind
    path: app/voice/controller.cjs
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: odd/tasks/voice-approval.md
  - repo: mastermind
    path: docs/project/PROJECT.md
---

## Ce que ça fait

Quand une session a besoin de votre réponse, la fenêtre la lit à voix haute et attend un mot. Une autorisation :

```text
e2e pide permiso para Bash: npm test. ¿Lo apruebas?
```

(« e2e demande l’autorisation pour Bash : npm test. Vous l’approuvez ? ») Vous dites « Confirmo » et elle est approuvée. La fiche montre ce que fait la voix : lire, attendre « Confirmo » ou attendre votre réponse dictée. Le nom de la session et la commande ci-dessus sont inventés.

Une question de Claude est lue avec ses options numérotées : « Uno: …. Dos: …. Dicta tu respuesta. » (« Un : …. Deux : …. Dictez votre réponse. ») Le microphone s’ouvre de lui-même une fois la question lue en entier. Vous dites le numéro de l’option (« la dos », « segunda »), son libellé, ou autre chose, qui devient la réponse écrite. La fenêtre la relit, `Respondo: …. ¿Lo envío?` (« Je réponds : …. Je l’envoie ? »), et « Confirmo » l’envoie.

Refuser par la voix n’est pas proposé. Le silence laisse s’écouler les 30 secondes d’une autorisation, et l’invite propre de Claude Code s’affiche. La fiche a le bouton de refus.

C’est le seul endroit où la voix peut agir sans un clic, donc l’essentiel du guide porte sur ce qui l’empêche d’agir à tort. La règle principale : ce qui n’est pas lu n’est pas approuvé par la voix.

## Comment ça marche à l’intérieur

### Une demande à la fois

La fenêtre cherche des demandes quatre fois par seconde, donc une est lue dès qu’elle arrive. Elle les lit une à la fois, la plus ancienne d’abord, de n’importe quelle session. Un « Confirmo » n’approuve que la demande qui vient d’être lue. `app/renderer/approve.js` est l’approbateur : une petite machine à états sur les demandes, les mots que l’oreille entend et les dictées.

### Quand « Confirmo » compte

Il ne compte que si tout ceci est vrai :

1. La demande a été **lue en entier**, et sa lecture **s’est terminée il y a au moins 1 seconde** (`CONFIRM_GRACE_MS`). La propre voix de la fenêtre dans les haut-parleurs, ou son écho, n’approuve donc rien.
2. La demande **attend toujours**. Après les 30 secondes, ou après un clic sur la fiche, un « Confirmo » est du bruit de fond.
3. Le moteur est **sûr du mot** : certitude High ou Medium. Low ou Rejected n’approuve rien.
4. C’est **un mot isolé** : une salve de voix de 2 secondes au plus, après un silence d’au moins 0,6 seconde, entendue dans les 2,5 secondes (guide 8). Un « Confirmo » au milieu d’une conversation venant d’une vidéo ou de personnes proches est du bruit de fond.

Tout autre « Confirmo » est de l’audio de fond et n’approuve rien. Il n’approuve aussi une chose qu’une seule fois : un second ne fait rien.

### Ce qui n’est pas lu n’est pas approuvé

Une demande reste sur sa fiche, et la fiche dit pourquoi, quand :

| Cas                                                                                              | La fiche dit                                                                                  |
| ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| Le haut-parleur est coupé, ou Fish Audio échoue ou n’a pas de clé                                | `La voz está silenciada: respóndelo aquí.` et `No se pudo leer en voz alta: respóndelo aquí.` |
| Le microphone est coupé                                                                          | `El micrófono está silenciado: respóndelo aquí.`                                              |
| Le détail d’une autorisation dépasse 400 caractères                                              | `Es largo para leerlo: respóndelo aquí.`                                                      |
| Il reste trop peu de temps : moins de 8 s pour une autorisation, moins de 15 s pour une question | `Sin tiempo para leerlo: respóndelo aquí.`                                                    |
| La demande a plusieurs questions                                                                 | `Por voz va una pregunta a la vez: respóndelas aquí.`                                         |
| La demande ou la réponse dictée contient le mot « Confirmo »                                     | `Lleva una palabra de voz: respóndelo aquí.`                                                  |
| Le contenu de la demande a changé sous le même identifiant pendant la lecture                    | `Cambió mientras se leía: respóndelo aquí.`                                                   |

(« Répondez-y ici » termine chaque ligne.) Les deux dernières sont des gardes pour un texte que la session contrôle. Une session pourrait mettre « Confirmo » dans une commande ou une question, de sorte que la fenêtre le lise à voix haute puis prenne son propre écho pour vous. Une demande qui contient le mot est laissée à sa fiche, et le reste de la lecture attend pendant qu’une demande attend « Confirmo » ou sa réponse. Le nom d’une session est lu en entier, mais jamais comme « Confirmo ».

### Répondre à une question

La réponse dictée est associée à une option par son numéro (`uno`, `la dos`, `segunda`, `3`, jusqu’à dix) ou par son libellé. Un libellé compte par ses mots entiers : « push » ne nomme pas « Pushear todo ». Pour un choix unique, exactement une option doit être nommée. Pour un choix multiple, chaque option nommée compte. Tout le reste est la réponse écrite, `Otra respuesta` (« Autre réponse »). Une nouvelle dictée avant « Confirmo » remplace la réponse.

Pendant qu’une question attend sa réponse parlée, une dictée va vers elle plutôt que vers la session. Une réponse dictée juste après la fermeture de la question, jusqu’à 20 secondes, ne va nulle part. La fenêtre dit `Esa pregunta ya se cerró: no envié tu respuesta.` (« Cette question s’est déjà fermée : je n’ai pas envoyé votre réponse. »)

### La limite que la fenêtre dit à voix haute

Rien ne distingue votre voix de celle d’une autre personne. Un « Confirmo » isolé et net venant d’un haut-parleur dans la pièce compte quand même. Le README le dit. La section suivante raconte comment l’auteur ou l’autrice y a fait face.

## Le construire avec Claude

Demandez à Claude l’approbateur, mais faites-le partir des règles et testez-les avec des fragments de parole décousus. Le code est court. Ce sont les tests qui sont le travail.

### Un prompt à utiliser

Le prompt suivant a été écrit pour ce guide à titre de suggestion. Ce n’est pas le prompt de l’auteur ou de l’autrice.

> Dans mon application Electron, ajoute `approve.js`, un module pur qui reçoit les demandes en attente (`{ id, sessionId, kind, tool, summary, questions, openedAt }`), les événements `confirm` de l’oreille avec une `confidence` et un indicateur `isolated`, et les dictées. Il lit une demande à la fois, la plus ancienne d’abord, avec une fonction `speak(text)` qui résout la façon dont la lecture s’est terminée (`done`, `failed`, `stopped` ou `muted`). Un « Confirmo » n’approuve que la demande qui vient d’être lue, seulement si la lecture s’est terminée `done` il y a au moins 1 seconde, si la demande attend toujours, si la certitude est High ou Medium, et si `isolated` est vrai. Il laisse à la fiche une demande dont le détail dépasse 400 caractères, qui a plusieurs questions, pour laquelle il reste moins de 8 secondes (15 pour une question), ou dont le texte contient le mot « confirm ». Pour une question, associe la dictée par des mots-nombres jusqu’à dix ou par un libellé en mots entiers, relis la réponse, et envoie-la sur « Confirmo ». Teste-le avec des fragments : « Confirmo » pendant la lecture, 0,5 seconde après, avec une certitude Low, sans demande, après la fin de la demande, deux fois.

### Ce qu’il faut vérifier dans la réponse de Claude

1. Chaque cas de la dernière phrase du prompt n’approuve **rien**. Chacun a son propre test.
2. Une lecture qui contient « Confirmo » n’est jamais lue, et la demande est laissée à sa fiche.
3. `speak` qui renvoie autre chose que `done` laisse la demande à sa fiche.
4. Un libellé est associé par mots entiers.
5. La garde se trouve dans le module qui approuve, pas seulement dans la page qui dessine la fiche.

Si une vérification échoue, dites à Claude ce que vous voyez : « un Confirmo dit moins d’une seconde après la lecture a approuvé l’autorisation ».

### Comment l’auteur l’a demandé

Celle-ci est consignée. `odd/tasks/voice-approval.md` cite l’étape du plan, S1, en espagnol :

> "9. Aprobación por voz completa: la app lee en voz alta qué se aprueba, espera la palabra de confirmación e ignora el audio de fondo; se prueba con fragmentos sueltos."

Traduction en français : étape 9, approbation vocale complète : l’application lit à voix haute ce qui est approuvé, attend le mot de confirmation et ignore l’audio de fond ; elle est testée avec des fragments décousus.

S2 cite les contraintes, tirées de `PROJECT.md` : « Aprobar por voz exige una palabra de confirmación distinta y leer en voz alta qué se aprueba. » et « Ignora el audio de fondo. » (« Approuver par la voix exige un mot de confirmation distinct et de lire à voix haute ce qui est approuvé. » et « Ignore l’audio de fond. »)

S3 consigne le choix de l’auteur ou de l’autrice, « Permisos y preguntas », avec les textes des deux options :

> "La ventana lee cada permiso pendiente (qué sesión, qué herramienta y qué hace) y «Confirmo» lo aprueba."

> "Además lee cada pregunta con sus opciones; respondes con «Narsil» y dictando la opción, la ventana repite la respuesta y «Confirmo» la envía. Va justo en 30 s (leer, dictar, repetir, confirmar) y usa más Gemini."

Traduction en français : la fenêtre lit chaque autorisation en attente (quelle session, quel outil et ce qu’il fait) et « Confirmo » l’approuve. Elle lit aussi chaque question avec ses options ; vous répondez avec « Narsil » et en dictant l’option, la fenêtre répète la réponse et « Confirmo » l’envoie. C’est juste en 30 s (lire, dicter, répéter, confirmer) et cela utilise davantage Gemini. Ces textes sont des options proposées à l’auteur ou à l’autrice ; ce qui est consigné comme sien, c’est le choix.

#### Consigné dans le journal de tâches : deux fragments égarés, et une décision

L’entrée de journal L3 (2026-12-04) consigne un échec qui a façonné les règles. Deux fragments décousus d’audio de fond sont arrivés comme messages de chat, et n’ont pas été pris pour des instructions ni pour des réponses. L’entrée L9 consigne une revue native qui a trouvé un problème critique dans la garde : « nothing tells the owner's voice from background speech » (rien ne distingue la voix du propriétaire de la parole de fond). Une correction bornée a ajouté la règle de la salve après un silence que décrit le guide 8. Le validateur a constaté qu’elle réduisait le risque sans l’éliminer, parce que l’identité du locuteur n’est pas traitée. L’entrée L10 consigne alors la décision de l’auteur ou de l’autrice, textuellement :

> "Aceptar el riesgo"

Traduction en français : « Accepter le risque. » L’option disait que cela reste comme c’est, « Confirmo » seul, net et après la lecture, et que le README dit déjà qu’un « Confirmo » clair venant d’une autre personne compte. C’est pourquoi ce guide, et le README, le disent aussi.

#### Reconstitution à partir de l’historique des commits

D’après `git log` dans narsil-mastermind :

- `e66deb7` "feat(app): approve permissions and answer questions by voice", puis `75fe620` "feat(app): wire voice approval into the window and its cards".
- `2215822` "fix(app): keep the window's own voice from approving or waking", la correction venue du vérificateur indépendant.
- `1d78e25` (2026-12-04) "feat: let questions wait for a spoken answer with no time limit", pour qu’une question ne s’épuise pas pendant que vous réfléchissez.
- `81ac242` "fix(app): read asks at once, name options up to ten, and leave asks to their cards while the microphone is muted".

## Code de référence

Cité tel quel depuis [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Les nombres qui le bornent, dans `app/renderer/approve.js` :

```js
/** After a reading ends, a «Confirmo» this soon is its echo through the speakers, not you. */
export const CONFIRM_GRACE_MS = 1_000
/** The longest permission detail read aloud; a longer one is approved on its card. */
export const SUMMARY_MAX = 400
/** Least time left to read a permission and hear «Confirmo», and to read, dictate, read back and confirm. */
export const PERMISSION_MIN_MS = 8_000
export const QUESTION_MIN_MS = 15_000
/** How sure the recognizer must be of «Confirmo». */
const SURE = new Set(['High', 'Medium'])
```

La garde contre une lecture qui contient le mot :

```js
/** Whether text holds «Confirmo» in any form (Confirmó, confirmo). */
const hasConfirm = (text) => plain(String(text ?? '')).includes('confirm')
```

La lecture de l’autorisation :

```js
return {
  text: summary
    ? `${name} pide permiso para ${tool}: ${sentence(summary)} ¿Lo apruebas?`
    : `${name} pide permiso para ${tool}. ¿Lo apruebas?`,
  isWhole: true,
}
```

## Erreurs fréquentes et comment tester

- **Approuver ce qui n’a pas été lu.** Si la lecture a échoué, a été coupée ou muette, la personne ne l’a pas entendue. Laissez-la à la fiche.
- **Entendre sa propre voix.** Un délai de grâce après la lecture, et aucun « Confirmo » dans ce qui est lu.
- **Se fier à un texte que la session contrôle.** Une commande, le libellé d’une question ou le nom d’une session peuvent contenir le mot. Vérifiez tout.
- **Compter n’importe quel « Confirmo ».** Regardez la certitude, la demande qui attend toujours, et la forme du son.
- **Garder l’identifiant de la demande comme seule preuve.** Si son contenu change sous le même identifiant, cessez de lui faire confiance.
- **Promettre ce que vous ne pouvez pas faire.** La fenêtre ne peut pas distinguer votre voix de celle d’un autre. Dites-le.
- **Dire que c’est vérifié alors que c’était seulement testé avec des faux.** Le journal de tâches dit que la certitude du vrai moteur et les seuils de salve n’ont pas été vérifiés contre de la vraie parole.

Pour tester, `node --test --test-timeout=8000 app/test/approve.test.mjs` dans narsil-mastermind. « loose fragments approve nothing: no ask, an ask that ended, an ask answered on its card » (des fragments décousus n’approuvent rien : pas de demande, une demande terminée, une demande répondue sur sa fiche) et « a Confirmo that was not a word on its own approves nothing » (un Confirmo qui n’était pas un mot isolé n’approuve rien) sont les fragments décousus. « what is not read whole is not approved by voice: muted, failed, stopped, or too long » (ce qui n’est pas lu en entier n’est pas approuvé par la voix : muet, en échec, arrêté ou trop long) est la règle principale, et « a reading never says Confirmo: what holds it stays on its card; Narsil is said as it is » (une lecture ne dit jamais Confirmo : ce qui le contient reste sur sa fiche ; Narsil est dit tel quel) l’écho. « a question: read, answered by dictation, read back, and sent with Confirmo » (une question : lue, répondue par dictée, relue et envoyée avec Confirmo) est tout le parcours d’une question.

## Pour aller plus loin

- Ajoutez une défense qu’une vidéo ne peut pas franchir. Le journal de tâches la laisse ouverte : l’identité du locuteur, et des seuils vérifiés contre de la vraie parole.
- Laissez aussi la fenêtre refuser par la voix, et réfléchissez à la raison pour laquelle l’auteur ou l’autrice l’a laissé de côté.
- Lisez [autorisations et questions](/fr/mods/mastermind/permissions-and-questions/) pour les fiches auxquelles cette voix répond, et [l’oreille](/fr/mods/mastermind/the-ear/) pour la forme du mot.
- Lisez [clés et confidentialité](/fr/mods/mastermind/keys-and-privacy/) pour ce que la lecture envoie à l’extérieur.
