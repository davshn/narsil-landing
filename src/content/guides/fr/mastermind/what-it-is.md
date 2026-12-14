---
title: Ce qu’est Narsil Mastermind
description: 'Les trois parties de Narsil Mastermind (le mod, le hub et la fenêtre), comment l’installer et lesquels des mods précédents de l’auteur ou de l’autrice il remplace.'
route: mastermind
order: 1
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: .claude-plugin/plugin.json
  - repo: mastermind
    path: .claude-plugin/marketplace.json
  - repo: mastermind
    path: hooks/hooks.json
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: odd/tasks/retire-boss-idea.md
---

## Ce que ça fait

Narsil Mastermind est un assistant vocal pour Claude Code, pour une seule personne sous Windows. Les premières lignes du README disent à quoi il sert : depuis une seule fenêtre, il orchestre le travail entre plusieurs dépôts, facilite des projets, et approuve les autorisations et répond aux questions de Claude par la voix. Tout le travail se fait toujours dans Claude Code, avec votre abonnement Claude. Mastermind n’ajoute aucun modèle de son cru pour le travail et ne demande aucune clé d’API Anthropic.

Il a trois parties, et le tableau de structure du README indique où se trouve chacune :

| Partie     | Où                          | Ce qu’elle fait                                                                                                                                   |
| ---------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Le mod     | `.claude-plugin/`, `hooks/` | S’exécute dans chaque session Claude Code et la rapporte, attend votre décision sur les autorisations et les questions, soumet ce que vous dites. |
| Le hub     | `hub/server.mjs`            | Un serveur local par ordinateur, sur `127.0.0.1` uniquement. Les mods lui font leurs rapports et la fenêtre lit depuis lui.                       |
| La fenêtre | `app/`                      | Une application Electron : la carte mentale en direct, les panneaux, le chat, une carte pour chaque autorisation ou question, et la voix.         |

Les guides suivants les prennent une à une : [le hub](/fr/mods/mastermind/the-hub/), [les rapports de session](/fr/mods/mastermind/session-reports/) (ce que le mod envoie) et [la fenêtre](/fr/mods/mastermind/the-window/). Le reste du parcours couvre les fonctions qui s’y ajoutent : la [carte mentale](/fr/mods/mastermind/mind-map/), le [chat](/fr/mods/mastermind/chat-and-prompts/), les [autorisations et questions](/fr/mods/mastermind/permissions-and-questions/), la voix ([l’oreille](/fr/mods/mastermind/the-ear/), la [dictée](/fr/mods/mastermind/dictation/), la [lecture à voix haute](/fr/mods/mastermind/reading-aloud/), l’[approbation par la voix](/fr/mods/mastermind/approving-by-voice/)), les [projets](/fr/mods/mastermind/projects/), l’[orchestrateur](/fr/mods/mastermind/orchestrator/), le [plan et les avertissements](/fr/mods/mastermind/plan-and-warnings/), les [vulnérabilités](/fr/mods/mastermind/vulnerabilities/), les [niveaux et l’humeur de Narsil](/fr/mods/mastermind/narsil-levels-and-mood/) et les [clés et la confidentialité](/fr/mods/mastermind/keys-and-privacy/).

### Ce qu’il remplace

Mastermind porte désormais les fonctions des mods précédents de l’auteur ou de l’autrice, qui sont retirés. Les règles de l’orchestrateur (`/orquestar`) et le facilitateur de projets (`/idea`) se trouvent dans les guides [orchestrateur](/fr/mods/mastermind/orchestrator/) et [projets](/fr/mods/mastermind/projects/). La carte mentale, les vulnérabilités, les niveaux de Narsil, la liste des conversations et l’écoute de la voix se trouvent dans les guides [carte mentale](/fr/mods/mastermind/mind-map/), [vulnérabilités](/fr/mods/mastermind/vulnerabilities/), [niveaux et humeur de Narsil](/fr/mods/mastermind/narsil-levels-and-mood/) et [l’oreille](/fr/mods/mastermind/the-ear/).

Si un ancien mod qui propose aussi `/idea` et `project_mode` est encore installé à côté de Mastermind, les deux répondent aux mêmes commandes. Désinstallez-le.

## Comment ça marche à l’intérieur

### Une session, un mod, un hub

Chaque conversation Claude Code charge le mod. Le mod ne dessine rien. Il envoie au hub ce qui se passe dans sa session et applique ce que le hub lui renvoie. La fenêtre ne parle jamais à Claude Code ; elle parle au hub. Cette séparation est toute la conception :

```text
Claude Code session ──(mod)──▶ hub on 127.0.0.1 ◀── window (Electron)
   many of them                one per computer          one
```

Comme le hub est un processus par ordinateur, une seule fenêtre peut montrer toutes les conversations à la fois, et une conversation continue de fonctionner quand la fenêtre est fermée.

### Ce que le mod fait dans chaque session

Le README la liste, et ses titres se lisent comme une carte des fonctions. Chaque session :

- démarre le hub s’il n’est pas lancé, et rapporte la session toutes les 5 secondes ;
- transforme chaque appel d’outil en une opération sur la carte mentale de la session ;
- alimente le chat avec vos messages et les réponses de Claude ;
- attend votre oui ou votre non sur les autorisations et les questions tant que la fenêtre est ouverte ;
- soumet les prompts que vous dictez, comme si vous les aviez tapés ;
- rapporte ce que lit le panneau des avertissements : limites d’utilisation, état du rapport, vérifications des pull requests.

### Installation

Le README donne une seule ligne, à exécuter dans Claude Code, sous Windows, avec Node.js installé :

```text
/plugin install narsil-mastermind --marketplace davshn/narsil-mastermind
```

Cela vous donne le mod et le hub. La fenêtre est une étape distincte : elle demande qu’Electron, node-pty et xterm.js soient installés une fois à côté du mod, puis lancés.

```text
cd app
npm install
npm start
```

Le README ajoute que si npm laisse de côté le binaire d’Electron, `node node_modules/electron/install.js` le récupère. Une conversation de l’application Claude ouvre elle-même la fenêtre quand Electron est installé à côté du mod ; le [guide de la fenêtre](/fr/mods/mastermind/the-window/) dit quand. Pour vérifier l’installation, tapez `/mastermind` dans une session : il répond si le hub est lancé.

### Windows uniquement

Le mod démarre le hub par PowerShell, la fenêtre lit l’écran sur lequel se trouve l’application Claude avec un script PowerShell, et la voix utilise le moteur de reconnaissance vocale de Windows. Le code le vérifie : `hooks/hub.ts` retourne sans rien démarrer à moins que la variable d’environnement `OS` ne vaille `Windows_NT`. Le cahier du projet le dit dans ses propres mots, par « Solo yo, en mi PC con Windows » (« Moi seul, sur mon PC Windows »).

### Qui décide de quoi

Le README et le cahier énoncent les règles qui façonnent ce que vous verrez dans les autres guides :

- Aprobar por voz « exige una palabra de confirmación distinta y leer en voz alta qué se aprueba » : approuver par la voix demande un mot de confirmation distinct et que l’application lise à voix haute ce qui est approuvé.
- Le hub est local, et il refuse toute requête sans son jeton.
- L’orchestrateur ne pousse jamais, n’ouvre jamais de pull request et ne fusionne jamais sans vous.

## Le construire avec Claude

L’exercice utile pour ce premier guide, c’est le squelette : un plugin Claude Code qui se charge dans chaque session. Demandez à Claude la plus petite version du mod, puis lisez la réponse à la lumière des propres fichiers de manifeste de Mastermind.

### Un prompt à utiliser

Le prompt suivant a été écrit pour ce guide à titre de suggestion. Ce n’est pas le prompt de l’auteur ou de l’autrice.

> Crée un plugin Claude Code appelé `my-assistant` dans le dossier `E:\Projects\my-assistant`. Il lui faut `.claude-plugin/plugin.json` (nom, version, description, auteur, licence MIT), un `.claude-plugin/marketplace.json` qui liste le plugin avec `"source": "./"`, et un `hooks/hooks.json` qui charge un seul module, `./register.tsx`. Le module enregistre une commande slash `/my-assistant` qui répond par une ligne de texte. Avant d’écrire quoi que ce soit, consulte la skill `plugin-authoring` pour l’API exacte des hooks et des commandes ; n’invente aucun appel. Montre-moi ensuite comment l’installer depuis la marketplace locale et comment lancer son test avec `claude plugin test .`.

### Ce qu’il faut vérifier dans la réponse de Claude

1. Le manifeste du plugin et le fichier de marketplace sont deux fichiers distincts, et l’entrée de la marketplace pointe vers le dossier du plugin avec `"source": "./"`.
2. `hooks/hooks.json` liste les modules sous une clé `modules`, et la commande est enregistrée dans `session.start`, pas à l’import.
3. La réponse de la commande slash revient sous la forme `{ text }`, comme le fait `/mastermind` de Mastermind.
4. Rien ne demande de réseau, de clé ni de serveur pour cette première version.
5. La commande d’installation nomme une marketplace, comme dans `--marketplace owner/repo`, et Claude n’invente pas d’options.

Si quelque chose ne va pas, dites ce que vous avez vu : « la commande apparaît deux fois dans la liste », et laissez Claude remonter à la cause.

### Comment l’auteur l’a demandé

Celle-ci est consignée. `docs/project/PROJECT.md` dans narsil-mastermind contient le cahier du projet que l’auteur ou l’autrice a écrit avec le facilitateur. Le problème :

> "El trabajo está repartido en tres piezas: narsil-boss orquesta desde una conversación de texto, narsil-idea facilita proyectos desde otro mod, y la voz depende de que la app de Claude esté al frente. No puedo dirigir varias conversaciones ni aprobar permisos sin tocar el mouse."

Traduction en français : le travail est réparti en trois pièces : narsil-boss orchestre depuis une conversation de texte, narsil-idea facilite des projets depuis un autre mod, et la voix dépend du fait que l’application Claude soit au premier plan. Je ne peux pas diriger plusieurs conversations ni approuver des autorisations sans toucher à la souris.

Et l’objectif :

> "Una sola app de escritorio de asistente de voz que reemplaza a narsil-boss y a narsil-idea: orquesta con las reglas de narsil-boss (...), facilita proyectos con las acciones de narsil-idea (...), escucha siempre, aprueba por voz los permisos y responde las preguntas de Claude. Todo el trabajo sigue ocurriendo en Claude Code con mi suscripción."

Traduction en français : une seule application de bureau d’assistant vocal qui remplace narsil-boss et narsil-idea : elle orchestre avec les règles de narsil-boss, facilite des projets avec les actions de narsil-idea, écoute toujours, approuve les autorisations par la voix et répond aux questions de Claude. Tout le travail continue de se faire dans Claude Code avec mon abonnement. Les points de suspension marquent des listes entre parenthèses omises ici.

Le plan du cahier compte dix étapes numérotées, de l’étape 1, « Repo y esqueleto: repo narsil-mastermind con tres partes: el mod, el hub y la app Electron » (le dépôt et son squelette : le mod, le hub et l’application Electron), à la dernière étape, qui retire les mods précédents.

#### Reconstitution à partir de l’historique des commits

Les premiers commits (2026-12-03) montrent le squelette qui se met en place comme le décrit le cahier : `9e8e71c` "chore: initial commit", `a49e294` "feat: add mod, hub and window skeleton" et `9515e24` "chore: add MIT license". Le hub, le mod et la fenêtre arrivent ensuite dans des pull requests distinctes.

## Code de référence

Ce sont les vrais manifestes, cités tels quels depuis [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT).

`.claude-plugin/plugin.json` :

```json
{
  "name": "narsil-mastermind",
  "version": "0.1.0",
  "description": "A voice assistant for Claude Code: orchestrates sessions, facilitates projects and approves by voice from one window",
  "author": { "name": "Davshn" },
  "license": "MIT",
  "types": "./types/index.d.ts"
}
```

`.claude-plugin/marketplace.json` :

```json
{
  "name": "narsil-mastermind",
  "description": "Narsil Mastermind, a voice assistant for Claude Code",
  "owner": { "name": "Davshn" },
  "plugins": [{ "name": "narsil-mastermind", "source": "./" }]
}
```

`hooks/hooks.json` :

```json
{ "modules": ["./register.tsx"] }
```

Tout ce que fait le mod se rattache à ce seul module, `hooks/register.tsx`, qui enregistre à son tour le facilitateur de projets, l’orchestrateur et les avertissements propres à Claude. L’entrée `types` pointe vers un `types/index.d.ts` local, de sorte qu’un éditeur connaît l’API du moteur pendant que vous écrivez des hooks.

## Erreurs fréquentes et comment tester

- **Attendre la fenêtre après la ligne d’installation.** La ligne d’installation donne le mod et le hub. La fenêtre demande `npm install` et `npm start` une fois dans `app/`, sauf si une conversation de l’application Claude l’ouvre pour vous.
- **Tourner sur un autre système.** Le hub et la fenêtre démarrent par PowerShell ; sur tout autre système que Windows, le mod ne les démarre pas.
- **Installer les anciens mods à côté et garder les deux.** Si un ancien mod qui propose aussi `/idea` et `project_mode` est encore installé, les deux y répondent. Désinstallez l’un des deux.
- **Croire que la fenêtre est l’endroit où le travail se fait.** Ce n’est pas le cas. La fermer n’arrête pas une session ; cela veut seulement dire que les autorisations et les questions reviennent à l’invite habituelle de Claude Code.

Pour tester : dans une session Claude Code, tapez `/mastermind`. Quand le hub est lancé, il répond « Narsil Mastermind: the hub is up at 127.0.0.1:47290. » Quand il est arrêté, il dit qu’il redémarre au prochain battement. Les tests du mod se lancent avec `claude plugin test .` dans le dépôt.

## Pour aller plus loin

- Lisez `docs/project/PROJECT.md` de bout en bout. C’est un exemple concret de fiche de projet : cahier, idées avec leur statut (faites, abandonnées, ouvertes), plan et prochaines étapes.
- Le guide suivant, [le hub](/fr/mods/mastermind/the-hub/), explique le processus auquel tout le reste parle : son port, son jeton et pourquoi il refuse la plupart des requêtes.
