---
title: La dictée
description: 'Comment dire Narsil ouvre une dictée Gemini Live qui se termine d’elle-même, comment la liste de vocabulaire l’aide, et quelles commandes vocales agissent sur la fenêtre au lieu d’être envoyées.'
route: mastermind
order: 9
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: app/voice/gemini.cjs
  - repo: mastermind
    path: app/voice/controller.cjs
  - repo: mastermind
    path: app/voice/vocabulary.cjs
  - repo: mastermind
    path: app/renderer/open.js
  - repo: mastermind
    path: app/renderer/schedule.js
  - repo: mastermind
    path: app/renderer/attach-voice.js
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: odd/tasks/voice-input.md
  - repo: mastermind
    path: docs/project/PROJECT.md
---

## Ce que ça fait

Vous dites « Narsil » (le guide 8 explique comment il est entendu), ou vous appuyez sur le bouton du microphone, et la fenêtre se met à écouter un message. Vous parlez. Environ deux secondes après que vous vous êtes arrêté, le texte part vers la session que montre la fenêtre, comme si vous l’aviez tapé dans la zone du chat. Vous ne touchez jamais la souris.

Les mots apparaissent sous le chat au fur et à mesure. Une dictée est un prompt, donc vous pouvez dire « revisa el build » (« vérifie le build ») et la voir arriver dans la session. Quand la session la prend, la fenêtre dit `Recibido, arranco.` (« Reçu, je démarre. »). Si la session est occupée, elle dit aussitôt `Se lo paso en cuanto termine el paso en curso.` (« Je le lui passe dès que l’étape en cours se termine. »), et le message entre dans le tour après cette étape.

Certaines phrases ne sont pas des messages. « Ve a la conversación orquestadora » (« va à la conversation orquestadora ») change la session montrée. « Abre el PR 59 » ouvre une pull request. La fenêtre en reconnaît quelques-unes et agit dessus au lieu de les envoyer. La section « Commandes vocales » plus bas les liste.

La dictée demande une clé d’API Gemini. Le guide [clés et confidentialité](/fr/mods/mastermind/keys-and-privacy/) traite de l’autorisation de la clé, de l’endroit où elle vit et de la façon de la révoquer. Sans elle, « Narsil » dit que la clé manque et rien n’est envoyé.

## Comment ça marche à l’intérieur

### Un socket Gemini Live par dictée

Quand une dictée s’ouvre, `app/voice/gemini.cjs` ouvre un WebSocket vers Gemini Live et envoie un `setup` avec le modèle (`gemini-3.5-transcribe-live` par défaut), du texte comme seule sortie, et `inputAudioTranscription`. La détection automatique d’activité est désactivée : la fenêtre dit quand votre parole commence (`activityStart`) et se termine (`activityEnd`). L’audio ne quitte donc l’ordinateur qu’entre le mot d’éveil, ou le bouton, et la fin de la dictée.

L’audio est le PCM 16 kHz, 16 bits mono de l’oreille, envoyé en base64. Pendant que Gemini s’ouvre, l’oreille garde jusqu’à environ 10 secondes d’audio, pour que les premiers mots ne soient pas perdus. La transcription est recueillie depuis `serverContent.inputTranscription` ; la propre réponse du modèle est ignorée. La fin se règle sur `turnComplete`, ou 4 secondes plus tard avec les mots obtenus jusque-là. Si la connexion tombe en pleine dictée, les mots obtenus jusque-là sont gardés.

Deux carillons vous disent ce que fait le microphone : deux notes montantes à l’ouverture, deux descendantes à la fermeture, et deux graves quand une dictée échoue. Les 0,3 premières secondes après le carillon d’ouverture sont laissées de côté, de sorte que le carillon n’est ni envoyé ni pris pour votre voix.

### La langue

Laissé à deviner, Gemini prenait de courtes phrases espagnoles pour du hindi ou du coréen. La dictée demande donc la langue de l’oreille, et l’espagnol devient `es-419`, l’espagnol d’Amérique latine, l’espagnol que liste Gemini. `MASTERMIND_DICTATION_LANG` en règle une autre (`en-US`), ou `auto` pour laisser Gemini deviner.

### Comment une dictée se termine

`app/voice/controller.cjs` utilise les battements de 200 ms de l’oreille comme horloge :

| Situation                                           | Ce qui se passe                |
| --------------------------------------------------- | ------------------------------ |
| Environ 2 s de silence après avoir parlé            | la dictée se termine           |
| Les mots obtenus restent en suspens, puis une pause | elle attend 4 s à la place     |
| 10 s sans aucune parole                             | abandonnée, rien n’est envoyé  |
| Une minute                                          | la durée maximale d’une dictée |
| Le bouton du microphone, pressé de nouveau          | la termine aussitôt            |

Les mots sont « en suspens » quand ils finissent par un mot de liaison, un article, une préposition ou une virgule : `que`, `y`, `el`, `para`, une virgule, deux-points. Une pause après « Quiero que… » (« Je veux que… ») est vous qui réfléchissez, pas la fin. Un signe de ponctuation finale les termine.

Dans une dictée, « Confirmo » et « Narsil » ne sont que des mots de celle-ci. Rien n’est approuvé, et rien de nouveau ne s’ouvre.

### Le vocabulaire

Chaque dictée donne à Gemini une liste de mots à écrire comme ils sont voulus (`customVocabulary`). `app/voice/vocabulary.cjs` la construit à partir de trois sources, chaque mot une seule fois :

1. Une liste intégrée : les noms de Narsil (`Narsil`, `Mastermind`, `gentle-ai`, `Anduril`, `Confirmo`…) et des mots de logiciel tels qu’on les dit en espagnol (`mergear`, `commitear`, `pushear`, `deployar`, `pull request`, `rama`…).
2. Le nom de dossier de chaque session ouverte, pour que les noms de projets sortent bien.
3. Vos propres mots, un mot ou une expression par ligne dans `vocabulary.txt` dans le dossier du hub (`#` commence un commentaire).

Elle est relue à chaque dictée, donc un nouveau mot n’exige aucun redémarrage. Gemini prend jusqu’à 1 000 mots et fonctionne mieux avec une centaine, donc la liste intégrée reste en dessous.

### Commandes vocales

Une dictée qui correspond à l’un de ces motifs agit au lieu d’être envoyée. Chaque motif est étroit exprès : quand ce n’est pas clair, le texte part vers la session comme un message ordinaire.

- **Changer de session.** « Ve a la conversación orquestadora », « cambiar la conversación de Narsil Mastermind ». Le mot `conversación` est obligatoire, donc un message qui commence par « ve a » et contient un nom de session est tout de même envoyé. Le nom est comparé sans majuscules ni accents au titre et au dossier de la session. La fenêtre dit où elle est allée (`Ahora veo pet.`) et lit la dernière réponse de cette session. Un nom qui correspond à plusieurs sessions est lu numéroté, et « la dos » (« la deux ») en choisit une.
- **Ouvrir une conversation.** « Abre una conversación en anduril para arreglar el login » ouvre une nouvelle conversation indépendante dans ce dépôt, comme brouillon dans l’application Claude, par un lien `claude://code/new`. La fenêtre demande `¿La envío? Di «Confirmo», o envíala tú.` (« Je l’envoie ? Dites « Confirmo », ou envoyez-la vous-même. »). Les dépôts sont les dossiers qui contiennent un `.git` dans votre dossier de projets. L’application Claude demande votre autorisation avant d’ouvrir un brouillon depuis un lien, à chaque fois.
- **Ouvrir une pull request.** « Abre el PR 59 » ouvre cette pull request dans le navigateur, quand c’est l’une des pull requests ouvertes que Plan liste pour le dépôt de la conversation montrée.
- **Programmer une tâche cloud.** « Programa una tarea en backendTemplate para revisar las dependencias cada lunes a las 9 » ouvre une conversation dont le premier message demande à Claude de créer la tâche planifiée cloud avec `RemoteTrigger`. « Crea una tarea en anduril » seul reste un message, puisque c’est une tâche à faire d’Anduril.
- **Joindre une capture d’écran.** « Agrega un pantallazo de Chrome » prend une image de cette fenêtre et la joint à votre prochain message. Un simple « captura » ne compte qu’après « toma », « saca » ou « haz ».
- **Joindre un fichier.** « Adjunta el archivo informe que está en Descargas » trouve le fichier par son nom dans les dossiers nommés et le joint. Les fichiers cachés, les magasins de clés et les fichiers dont le nom dit key, token, password, credential ou secret ne sont jamais trouvés.

Le guide [le chat et les prompts](/fr/mods/mastermind/chat-and-prompts/) traite de la zone de chat où tout cela aboutit.

## Le construire avec Claude

Demandez à Claude la dictée comme une petite machine à états. La partie qui tourne mal, c’est quand elle se termine, pas comment elle transcrit.

### Un prompt à utiliser

Le prompt suivant a été écrit pour ce guide à titre de suggestion. Ce n’est pas le prompt de l’auteur ou de l’autrice.

> Dans mon application Electron, ajoute un module de dictée `gemini.cjs` qui ouvre un WebSocket vers Gemini Live (`BidiGenerateContent`) avec le modèle `gemini-3.5-transcribe-live`. Son `setup` demande une sortie texte et `inputAudioTranscription` avec `languageCodes` et `customVocabulary`, et désactive la détection automatique d’activité. Après le setup, envoie `activityStart` ; envoie l’audio en base64 `audio/pcm;rate=16000` ; à la fin, envoie `activityEnd` et attends `turnComplete` ou 4 secondes. Ne recueille que `serverContent.inputTranscription.text`. Lis la clé dans `GEMINI_API_KEY`, sinon dans `gemini-key.txt`, à chaque dictée. Ne mets jamais la clé dans un message d’erreur. Puis un contrôleur qui termine la dictée après 2 secondes de silence, 4 si les mots obtenus finissent par un mot de liaison ou une virgule, l’abandonne après 10 secondes sans parole, et la plafonne à une minute. Teste avec un faux serveur WebSocket sur 127.0.0.1.

### Ce qu’il faut vérifier dans la réponse de Claude

1. La détection d’activité est désactivée, et la fenêtre envoie elle-même `activityStart` et `activityEnd`.
2. L’audio n’est envoyé que pendant qu’une dictée est ouverte, et les premiers mots sont gardés pendant que le socket s’ouvre.
3. La clé est lue à chaque dictée et n’apparaît dans aucune erreur, aucun journal ni aucun message vers la page.
4. La règle du silence a deux durées, et une phrase qui finit par un mot en suspens attend plus longtemps.
5. Un faux point d’accès n’est accepté que sur `127.0.0.1` ou `localhost`. La vraie clé ne doit jamais pouvoir être envoyée à un autre hôte.
6. La langue est réglée. Sans cela, les phrases courtes sortent dans la mauvaise langue.

Si une vérification échoue, dites à Claude ce que vous voyez : « j’ai dit une phrase courte et elle a été transcrite en coréen ».

### Comment l’auteur l’a demandé

Celle-ci est consignée. `docs/project/PROJECT.md` cite l’idée que l’auteur ou l’autrice a gardée : « Transcripción híbrida: reconocedor local de Windows con gramática cerrada para la palabra de activación y la de confirmación (aprobar nunca depende de la nube), y Gemini Live por API solo para el dictado largo. » En français : transcription hybride, avec le moteur local pour les deux mots et Gemini Live par son API seulement pour la dictée longue.

Le journal de tâches `odd/tasks/voice-input.md` consigne le choix de l’auteur ou de l’autrice sur la façon dont une dictée se termine, « Lo envía solo (Recomendado) » (« Elle s’envoie toute seule (recommandé) »), avec son texte :

> "Al callarte ~1,5 s, el texto va como prompt a la sesión mostrada (por la cola del hub, como el cuadro del chat) y aparece en el chat. Sin tocar el mouse; si Gemini lo entiende mal, lo corriges con otro dictado."

Traduction en français : quand vous vous taisez environ 1,5 s, le texte part comme prompt vers la session montrée (par la file du hub, comme la zone du chat) et apparaît dans le chat. Sans toucher à la souris ; si Gemini comprend mal, vous le corrigez avec une autre dictée. Ce texte était une option proposée à l’auteur ou à l’autrice, et ce qui est consigné, c’est le choix. Le code attend aujourd’hui environ 2 secondes (`silenceMs = 2_000`), et 4 quand les mots restent en suspens ; le README décrit ces valeurs, pas les 1,5 seconde de l’option.

`PROJECT.md` consigne aussi deux suites comme faites : « Fijar el español en el dictado de Gemini Live, para que las frases cortas no salgan en hindi o coreano. » (« Fixer l’espagnol dans la dictée de Gemini Live, pour que les phrases courtes ne sortent pas en hindi ou en coréen. »), et le vocabulaire : « Vocabulario propio en el dictado (customVocabulary de Gemini Live): darle palabras como «Narsil», «Mastermind», «gentle-ai», «Anduril» o los nombres de los proyectos para que las transcriba bien. » (« Un vocabulaire à soi dans la dictée : lui donner des mots comme Narsil, Mastermind, gentle-ai, Anduril ou les noms des projets pour qu’il les transcrive bien. »)

#### Reconstitution à partir de l’historique des commits

Les commandes vocales n’ont pas de demande consignée à elles. D’après `git log` dans narsil-mastermind :

- `302afd2` (2026-12-04) "feat(app): change the session shown by voice", puis `68403b5` "feat(app): require 'conversación' to change session by voice", de sorte qu’un message qui commence par « ve a » est tout de même envoyé.
- `4808c9a` "feat(app): open a new conversation in a repository by voice", et `dabff7a` (2026-12-09) "feat(app): send a new conversation's draft by voice".
- `955c606` (2026-12-10) "feat: list a repository's open pull requests in Plan and open them by click or voice".
- `072d517` (2026-12-07) "feat(app): schedule a cloud task by voice", et `28ce870` "feat: add a screenshot or a file to a message by voice".
- `5817fd6` (2026-12-05) "fix(voice): let a pause mid-sentence keep the dictation open", la règle des 4 secondes pour les mots en suspens.

## Code de référence

Cité tel quel depuis [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Le setup que reçoit Gemini, dans `app/voice/gemini.cjs` :

```js
send({
  setup: {
    model: `models/${model}`,
    generationConfig: { responseModalities: ['TEXT'] },
    inputAudioTranscription: {
      ...(languageCodes.length > 0 ? { languageCodes } : {}),
      ...(vocabulary.length > 0 ? { customVocabulary: vocabulary } : {}),
    },
    realtimeInputConfig: { automaticActivityDetection: { disabled: true } },
  },
})
```

Ce qui met des mots en suspens, dans `app/voice/controller.cjs` :

```js
function looksUnfinished(text) {
  const trimmed = String(text ?? '').trim()
  if (trimmed === '') return false
  if (/[,:;…]$|\.\.\.$/.test(trimmed)) return true
  if (/[.!?]["»)\]]*$/.test(trimmed)) return false
  const word = trimmed
    .split(/\s+/)
    .at(-1)
    .toLowerCase()
    .replace(/[^\p{L}]/gu, '')
  return HANGING_WORDS.has(word)
}
```

## Erreurs fréquentes et comment tester

- **Laisser Gemini détecter l’activité.** Alors c’est lui qui décide quand vous avez parlé, et l’audio partirait en flux pendant que vous vous taisez. La fenêtre dit quand la parole commence et finit.
- **Ne pas régler la langue.** Les phrases courtes sortent dans une autre langue.
- **Terminer à chaque pause.** « Quiero que… » n’est pas un message terminé. Regardez comment les mots finissent.
- **Envoyer comme texte ce qui voulait être une commande.** Un message qui commence par « ve a » reste un message. Exigez le mot sans ambiguïté, ici `conversación`.
- **Une clé qui peut atteindre un autre hôte.** `MASTERMIND_GEMINI_ENDPOINT` n’est pris en compte que pour `ws://127.0.0.1` ou `ws://localhost`, de sorte que la clé va à Google ou nulle part.
- **Traiter le texte comme sûr.** Ce que Gemini renvoie est montré comme texte et envoyé comme prompt. Ne l’affichez jamais comme du balisage.

Pour tester, `node --test --test-timeout=8000 app/test/*.test.mjs` lance les tests de la fenêtre. Dans `voice.test.mjs`, « about 2 s of silence after speaking ends the dictation and gives its text » (environ 2 s de silence après avoir parlé terminent la dictée et donnent son texte) et « a pause where the words so far hang («Quiero que») waits 4 s before ending the dictation » (une pause où les mots obtenus restent en suspens (« Quiero que ») attend 4 s avant de terminer la dictée) couvrent la fin, et « a dictation is capped at a minute » (une dictée est plafonnée à une minute) le plafond. `gemini.test.mjs` contient « opens Gemini Live with the key, asks for the transcription only, and starts the activity once set up » (ouvre Gemini Live avec la clé, ne demande que la transcription, et démarre l’activité une fois configuré) et « dictations go to Google, or to a stand-in on this computer, never elsewhere » (les dictées vont à Google, ou à un substitut sur cet ordinateur, jamais ailleurs). `vocabulary.test.mjs` vérifie « never more words than Gemini takes » (jamais plus de mots que n’en prend Gemini).

## Pour aller plus loin

- Ajoutez vos propres mots à `vocabulary.txt` : les noms de vos clients, de vos outils, le nom d’un collègue.
- Dictez avec une longue pause au milieu et voyez quelle règle y met fin.
- Lisez l’[approbation par la voix](/fr/mods/mastermind/approving-by-voice/), où une dictée devient la réponse à une question au lieu d’un message.
- Lisez la [lecture à voix haute](/fr/mods/mastermind/reading-aloud/) pour ce que la fenêtre répond.
