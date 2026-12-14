---
title: Les vulnérabilités avec OSV.dev
description: 'Comment la fenêtre audite le dossier que vous regardez avec OSV.dev, liste les vulnérabilités connues dans Warnings, et quelles données de paquets quittent votre ordinateur.'
route: mastermind
order: 15
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: app/vulns/osv.cjs
  - repo: mastermind
    path: app/vulns/audit.cjs
  - repo: mastermind
    path: app/vulns/watch.cjs
  - repo: mastermind
    path: app/vulns/adapter.cjs
  - repo: mastermind
    path: app/vulns/ecosystems/index.cjs
  - repo: mastermind
    path: app/renderer/panels.js
  - repo: mastermind
    path: app/bridge.cjs
  - repo: mastermind
    path: app/main.cjs
  - repo: mastermind
    path: app/test/vulns-osv.test.mjs
  - repo: mastermind
    path: app/test/vulns-audit.test.mjs
  - repo: mastermind
    path: app/test/vulns-watch.test.mjs
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: odd/tasks/window-panels.md
---

## Ce que ça fait

Chaque écosystème a son propre outil d’audit : `npm audit`, `pip-audit`, `cargo-audit`, `govulncheck`. Narsil Mastermind pose la question à un seul endroit. La fenêtre lit les paquets installés du dossier de la conversation que vous regardez et interroge [OSV.dev](https://osv.dev), la base ouverte qui réunit les avis de GitHub, PyPI, Go, crates.io, RubyGems et d’autres. Elle n’a besoin ni de clé ni de compte.

Le résultat est une liste au bas du panneau **Warnings**, après les alertes et après `Para revisar` (« À vérifier »), qui contient les avertissements que Claude garde lui-même :

```text
Vulnerabilidades · 2
left-pad-ish 1.0.2 (indirecta) · GHSA-xxxx-xxxx-xxxx · alta: Prototype pollution in parse(). Se corrige en 1.0.3.
yaml-example 6.0.1 · PYSEC-0000-00 · moderada: Unsafe load. Sin versión que la corrija.
```

Les noms de paquets et les identifiants ci-dessus sont inventés. `Vulnerabilidades · 2` compte des avis, pas des paquets. Chaque ligne se lit ainsi : le paquet et sa version, `(indirecta)` (« indirecte ») quand seule une dépendance l’installe, l’identifiant de l’avis, sa sévérité (`crítica`, `alta`, `moderada`, `baja`, ou `sin severidad` quand il n’y en a pas), un résumé d’une ligne, et `Se corrige en <version>.` (« Corrigé dans ») ou `Sin versión que la corrija.` (« Aucune version ne la corrige. »). Les pires d’abord.

Quand OSV est injoignable, la section le dit : `No se pudieron revisar: OSV responded <status>` (« Impossible de les vérifier »).

L’audit s’exécute dans le processus principal de la fenêtre et montre une seule liste. Le reste de la fenêtre est dans [la fenêtre](/fr/mods/mastermind/the-window/), et le panneau où elle vit est dans [plan et avertissements](/fr/mods/mastermind/plan-and-warnings/).

## Comment ça marche à l’intérieur

L’audit s’exécute dans le **processus principal de la fenêtre**, pas dans le mod. Il utilise le propre `fetch` de Node, lit les fichiers du dossier sur le disque et les liste avec `git`. La page n’atteint jamais OSV : elle demande le résultat par un appel du preload (`audit`), qui ne prend qu’un identifiant de session et donne le dossier que le hub a rapporté pour cette session.

### Quel dossier, et quand

`app/vulns/watch.cjs` répond à la page, qui demande chaque seconde :

- La première fois qu’un dossier est montré, un audit démarre, et la page voit `scanning`.
- Le dernier résultat est donné aussitôt. Un nouvel audit ne démarre que lorsque le dernier a plus de **15 minutes**, et jamais deux à la fois pour un même dossier.
- Un dossier n’est utilisé que s’il se trouve sur cette machine, avec un lecteur : jamais un partage réseau, au serveur duquel Windows enverrait vos identifiants.

### Sur quels paquets porte la question

`app/vulns/audit.cjs` trouve les écosystèmes qu’utilise un dossier et liste les paquets. Les adaptateurs, dans l’ordre, sont npm, PyPI, Go, Cargo, Pub, Maven (et Gradle), NuGet, RubyGems, SwiftPM et GitHub Actions. Là où un adaptateur lit un lockfile, il liste **chaque paquet installé**, les vôtres et ceux de vos dépendances. Le README nomme `package-lock.json` pour npm, et `uv.lock` et `poetry.lock` pour PyPI. Là où il n’y a pas de lockfile, comme pour Maven et NuGet, les versions déclarées sont utilisées.

Deux choix, tous deux consignés dans `odd/tasks/window-panels.md` :

- L’audit ne s’arrête pas à la racine. Ce dépôt garde son `package.json` dans `app/`, donc la fenêtre lit aussi **chaque dossier sous la racine** que git liste avec un manifeste à lui, comme un workspace. Il laisse de côté `node_modules`, `vendor` et les jeux d’essai des tests. Un paquet installé dans deux dossiers n’est demandé qu’une fois, et il est direct s’il l’est dans l’un ou l’autre.
- Le wrapper Gradle est laissé de côté : OSV n’a pas d’écosystème pour lui, et le commentaire du code dit « one unknown name fails the whole batch » (un seul nom inconnu fait échouer tout le lot).

Les fichiers sont listés avec `git ls-files`, lancé avec `core.fsmonitor=false`. La configuration propre à un dépôt peut nommer un programme comme moniteur de fichiers, et l’audit ne doit pas l’exécuter. Rien n’est écrit dans le dépôt.

### Une seule requête groupée

Le point d’accès groupé d’OSV accepte de nombreuses questions en un seul POST. `batchBody` le construit, une requête par paquet avec son nom, son écosystème tel qu’OSV l’écrit (`npm`, `PyPI`, `Go`, `crates.io`, `Pub`, `Maven`, `NuGet`, `RubyGems`, `SwiftURL`, `GitHub Actions`) et sa version. Un paquet Swift est nommé par son URL sans schéma.

Le lot part par tranches de 500, et chaque requête a 30 secondes pour répondre. Le lot ne renvoie que des ids et leurs dates `modified`, donc pour chaque paquet qui a des résultats, l’audit récupère `https://api.osv.dev/v1/vulns/<id>`, huit à la fois.

### Le cache des avis

Les avis sont gardés tant qu’OSV dit qu’ils n’ont pas changé : l’audit n’en récupère un de nouveau que si sa date `modified` diffère. Le cache est une **`Map` en mémoire** du processus de la fenêtre. Il vit aussi longtemps que la fenêtre est ouverte.

### La sévérité, la correction et les jumeaux

Ces parties sont des fonctions pures dans `app/vulns/osv.cjs` :

- **La sévérité.** `severityOf` lit d’abord le mot propre de l’avis (`CRITICAL`, `HIGH`, `MODERATE`, `LOW`, où `medium` est lu comme modéré). Ce n’est qu’en l’absence d’un mot qu’il calcule un score de base CVSS v3.0 ou v3.1 à partir du vecteur avec les formules de FIRST, et le range dans les tranches 9, 7 et 4. Un vecteur CVSS 4.0 est ignoré, et un avis qui n’a que celui-là est `sin severidad`.
- **La correction.** `fixedFor` réunit les versions `fixed` de l’avis pour ce paquet, garde celles qui sont au-dessus de la version installée, et prend la plus basse.
- **Les jumeaux.** Le même problème Python existe souvent comme avis GitHub (`GHSA-…`) et comme avis PyPA (`PYSEC-…`) qui se donnent mutuellement pour alias. `mergeVulns` les compte une seule fois, garde le GHSA pour sa note, et complète ce qui manque à celui qui est gardé.

### Ce qui est envoyé à OSV.dev, en termes simples

Deux sortes de requêtes quittent votre ordinateur :

- **Le lot** : un POST vers `api.osv.dev/v1/querybatch` avec le nom, l’écosystème et la version de chaque paquet. C’est tout le corps.
- **Les détails** : un GET vers `api.osv.dev/v1/vulns/<id>` pour chaque avis que le lot a nommé et que le cache ne contient pas.

Aucun contenu de fichier, aucun chemin, aucun nom de dépôt et aucun code n’est envoyé. Le README le dit en une ligne : « no key, but the package names and versions do leave the PC » (pas de clé, mais les noms et les versions des paquets quittent bien le PC). Une liste de noms et de versions n’est pas rien :

- Elle décrit votre stack, jusqu’aux paquets transitifs et à leurs versions exactes.
- Les noms peuvent être privés. Un paquet interne comme `@acme/billing-core` a quitté la machine, même si OSV ne le connaît pas.
- Comme toute requête web, OSV voit l’adresse d’où elle vient.

Rien n’a besoin d’une clé, donc il n’y a rien à stocker ni à révoquer ici. L’audit s’exécute pour le dossier montré, donc si des noms de paquets sont confidentiels dans un projet, ne montrez pas la conversation de ce dossier dans la fenêtre. Le README ne décrit pas d’interrupteur pour désactiver l’audit.

## Le construire avec Claude

Demandez à Claude l’audit comme un cœur pur et une coque mince. La coque lit les fichiers et récupère. Le cœur construit le corps et lit les réponses, donc les tests n’ont pas besoin de réseau.

### Un prompt à utiliser

Le prompt suivant a été écrit pour ce guide à titre de suggestion. Ce n’est pas le prompt de l’auteur ou de l’autrice.

> Dans mon application Electron `my-window`, ajoute un audit de vulnérabilités dans le processus principal, dans `vulns/`. Un module pur construit le corps du lot OSV à partir d’une liste de `{ name, version, ecosystem }` pour npm et PyPI et lit la réponse, et récupère `https://api.osv.dev/v1/vulns/<id>` pour chaque id. Lis les paquets depuis `package-lock.json` (chaque entrée sous `packages`, en marquant comme indirectes celles qui ne sont pas dans `package.json`). Envoie le lot à `https://api.osv.dev/v1/querybatch` par tranches de 500. Note chaque avis d’abord d’après `database_specific.severity` ; s’il est absent, calcule le score de base CVSS v3.1 à partir de son vecteur et utilise les tranches 9, 7, 4. Fusionne les avis qui sont des alias les uns des autres, en gardant celui de GHSA, et montre la plus basse version `fixed` au-dessus de celle qui est installée. Garde les avis dans une `Map` et ne récupère un avis de nouveau que lorsque son `modified` change. Audite un dossier la première fois qu’il est montré et de nouveau après 15 minutes, jamais deux à la fois. La page ne doit pas appeler OSV : n’expose qu’un appel `audit(sessionId)`. N’utilise que des paquets inventés dans les tests. Teste la fonction CVSS contre des scores publiés, et le lot avec un `fetch` simulé.

### Ce qu’il faut vérifier dans la réponse de Claude

1. L’audit s’exécute dans le processus principal. La page n’a aucun chemin réseau vers OSV.
2. Chaque paquet installé est interrogé, pas seulement ceux déclarés, et les indirects sont marqués.
3. Le lot part vers `https://api.osv.dev/v1/querybatch` par tranches de 500, jamais une requête par paquet.
4. La sévérité est d’abord le mot propre de l’avis, et seulement ensuite le score CVSS.
5. Les avis jumeaux comptent une seule fois, et la correction est la plus basse version `fixed` au-dessus de celle installée.
6. Le dossier est vérifié comme étant local, et git s’exécute sans le moniteur de fichiers du dépôt.
7. Vous pouvez dire exactement ce qui quitte la machine : noms, écosystèmes et versions.

Si une vérification échoue, dites à Claude ce que vous voyez : « le même problème Python apparaît deux fois, une fois comme GHSA et une fois comme PYSEC ».

### Comment l’auteur l’a demandé

Celle-ci est consignée. `odd/tasks/window-panels.md` dans narsil-mastermind garde le message de l’auteur ou de l’autrice du 2026-12-05 comme son entrée de journal L1. La partie sur cette fonction dit :

> "en la seccion de warnings me vas a poner todas las vulnerabilidades del repositorio como las busca narsil-check"

Traduction en français : dans la section warnings, tu me mettras toutes les vulnérabilités du dépôt, comme les cherche narsil-check.

L’entrée de journal L2 consigne la réponse quand le plan a été montré, qui règle la part à porter :

> "si adelante pero importa todo el modulo de vulnerabilidades de una vez"

Traduction en français : oui, vas-y, mais importe tout le module de vulnérabilités d’un coup. (Le reste de ce message parle de ce qu’il faut faire quand le travail se termine et ne concerne pas cette fonction.) La spec S5 du même fichier cite les deux et dit ce que cela signifie : « port narsil-check's OSV.dev audit with every ecosystem it reads, into the window's main process, for the shown session's folder » (porter l’audit OSV.dev avec chaque écosystème qu’il lit, dans le processus principal de la fenêtre, pour le dossier de la session montrée). S5 est la formulation de l’agent, pas celle de l’auteur ou de l’autrice.

L’entrée de journal L3 (une note de l’agent) consigne deux résultats du portage : dix écosystèmes avec 41 tests, et le choix de lire aussi les dossiers sous la racine, puisque ce dépôt garde son `package.json` dans `app/`.

#### Reconstitution à partir de l’historique des commits

- `1f897b8` (2026-12-05) "feat(vulns): port narsil-check's OSV.dev vulnerability audit, every ecosystem". Il audite aussi les dossiers sous la racine que git liste avec un manifeste (`app/package.json`), en laissant de côté `node_modules`, `vendor` et les jeux d’essai.
- `4db2530` (2026-12-05) "feat(app): Ideas and Brief left, live Plan and Warnings right, vulnerabilities in Warnings". Il a mis la liste dans le panneau.
- `1f72a95` (2026-12-13) "fix(app): list a session's files with git without the repository's file monitor". La règle `core.fsmonitor=false`.
- `4ff3052` (2026-12-13) "fix(app): use a session's folder only when it is on this machine". La règle du dossier local.

## Code de référence

Ces extraits sont cités tels quels depuis [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Votre propre version peut différer et être juste.

Depuis `app/vulns/osv.cjs`, la taille du lot et le seul écosystème qu’OSV ne connaît pas :

```js
const OSV_BATCH = 'https://api.osv.dev/v1/querybatch'
const OSV_VULN = 'https://api.osv.dev/v1/vulns/'
// OSV takes at most 1000 queries per batch.
const BATCH_SIZE = 500
```

```js
  // OSV has no such ecosystem, and one unknown name fails the whole batch.
  'gradle-wrapper': '',
```

Depuis le même fichier, comment les jumeaux fusionnent :

```js
const names = new Set([v.id, ...v.aliases])
const twin = out.find((o) => names.has(o.id) || o.aliases.some((a) => names.has(a)))
```

Depuis `app/vulns/audit.cjs`, le cache qui saute un avis inchangé :

```js
const key = `osv:${id}`
const cached = await cache.get(key)
if (cached && cached.modified === modified) return cached.advisory
```

Et depuis `app/vulns/watch.cjs`, l’intervalle :

```js
const EVERY_MS = 15 * 60 * 1000
```

## Erreurs fréquentes et comment tester

Elles viennent du code et de ses tests :

- **Une requête par paquet.** Un lockfile contient des centaines de paquets. Groupez-les.
- **Un seul nom d’écosystème inconnu dans le lot.** Il fait échouer tout le lot. Laissez de côté ce qu’OSV ne connaît pas.
- **Seulement les paquets déclarés.** La plupart des avis portent sur des paquets transitifs. Lisez le lockfile là où il y en a un.
- **Se fier à un score stocké.** Les avis ne portent souvent qu’un vecteur. Calculez le score et testez-le contre des scores publiés.
- **Compter deux fois les jumeaux.** GHSA et PYSEC se donnent mutuellement pour alias. Fusionnez par les alias.
- **« Corrigé dans » comme premier événement `fixed`.** Un avis peut avoir plusieurs plages. Prenez la plus basse au-dessus de ce qui est installé.
- **Exécuter le moniteur de fichiers d’un dépôt.** Lister des fichiers avec un simple `git` peut exécuter un programme que nomme le dépôt. Désactivez `core.fsmonitor`.
- **Auditer un chemin réseau.** Windows enverrait vos identifiants à son serveur. Vérifiez que le dossier est local.
- **Oublier ce que la requête révèle.** Les noms de paquets peuvent être privés. Dites ce qui est envoyé.

Pour tester, `node --test --test-timeout=8000 app/test/*.test.mjs` lance les tests de l’audit. Dans `vulns-osv.test.mjs` : « severityOf prefers the advisory own rating, in GitHub words or in the affected entries » (severityOf préfère la note propre de l’avis, en mots de GitHub ou dans les entrées affectées), « the severity bands are 9 critical, 7 high, 4 moderate, above 0 low » (les tranches de sévérité sont 9 critique, 7 élevée, 4 modérée, au-dessus de 0 faible) et « mergeVulns counts one issue under two ids once, keeps the GHSA, fills what it lacks and sorts worst first » (mergeVulns compte une fois un problème sous deux ids, garde le GHSA, complète ce qui lui manque et trie les pires d’abord). Dans `vulns-audit.test.mjs` : « more than 500 packages go in chunks of 500, each answer matched to its own package » (plus de 500 paquets partent par tranches de 500, chaque réponse associée à son propre paquet), « a second audit reuses the cached advisories while OSV says they have not changed, and fetches the one that did » (un second audit réutilise les avis en cache tant qu’OSV dit qu’ils n’ont pas changé, et récupère celui qui a changé), « a failed batch is an error with the reason, whether OSV answers badly or the request fails » (un lot en échec est une erreur avec sa raison, que OSV réponde mal ou que la requête échoue) et « listing a repository's files runs no program its own configuration names as a file monitor » (lister les fichiers d’un dépôt n’exécute aucun programme que sa propre configuration nomme comme moniteur de fichiers). Dans `vulns-watch.test.mjs` : « a result older than the interval is shown while a new audit runs, and replaced when it ends » (un résultat plus ancien que l’intervalle est montré pendant qu’un nouvel audit s’exécute, et remplacé quand il se termine).

## Pour aller plus loin

- Notez aussi les vecteurs `CVSS:4.0/`. Sa formule est différente et plus longue, et un test contre des scores publiés est indispensable.
- Laissez la personne exclure des scopes privés du lot, ou désactiver l’audit pour un dossier. Le README ne décrit ni l’un ni l’autre.
- Gardez le cache des avis sur disque pour qu’un redémarrage de la fenêtre ne les récupère pas tous de nouveau.
- Le panneau qui montre la liste, et les propres avertissements de Claude au-dessus : [plan et avertissements](/fr/mods/mastermind/plan-and-warnings/).
- Les autres choses qui quittent votre ordinateur, et la clé dont chacune a besoin : [clés et confidentialité](/fr/mods/mastermind/keys-and-privacy/).
