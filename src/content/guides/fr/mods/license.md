---
title: 'Réutiliser le code de Narsil : la licence MIT'
description: Narsil Mastermind est sous licence MIT. Ce que cela implique quand vous étudiez, modifiez ou partagez du code qui en est tiré, et les mentions à conserver.
route: mods
order: 5
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: LICENSE
  - repo: mastermind
    path: .claude-plugin/plugin.json
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: hooks/map/LICENSE-lot-map.txt
  - repo: mastermind
    path: hooks/map/classify.ts
---

## Ce que ça fait

Narsil Mastermind est open source, et les guides de ce site citent et adaptent son code. Quand vous demandez à Claude de construire un mod à partir de ces guides, le résultat peut contenir du code qui en est tiré. Ce guide explique, en termes simples, ce que sa licence vous permet de faire de ce code et ce qu’elle exige de vous quand vous le transmettez.

Ceci n’est pas un conseil juridique. Ce guide résume le texte de licence fourni avec le mod. Pour une décision importante, lisez la licence complète et consultez un ou une juriste.

## Comment ça marche à l’intérieur

Narsil Mastermind est sous licence MIT :

- `plugin.json` définit `"license": "MIT"`.
- Le fichier `LICENSE` du dépôt est la licence MIT, « Copyright (c) 2026 Davshn ».
- Le README se termine par une section License qui renvoie à ce fichier.

La licence accorde, sans frais, la permission d’utiliser, copier, modifier, fusionner, publier, distribuer, sous-licencier et vendre des copies du logiciel. Elle y attache une condition et une exclusion de garantie :

| Partie                    | Ce que dit la licence MIT                                                                                                                                                         |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| La condition              | « The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. »                                                |
| L’exclusion de garantie   | Le logiciel est fourni « as is », sans garantie d’aucune sorte, et les auteurs ne sont pas responsables des réclamations ou dommages découlant de son utilisation.                |
| Ce qu’elle laisse de côté | Aucune obligation de publier votre propre code source, aucune obligation de garder la même licence pour vos modifications, et aucune obligation de dire ce que vous avez modifié. |

Donc, contrairement à une licence copyleft, la licence MIT vous laisse reprendre du code dans un mod à vous, le garder privé ou le publier sous une autre licence, tant que la mention de droit d’auteur et la mention de permission accompagnent le code repris.

Narsil Mastermind contient lui-même du code d’un autre projet MIT. Les règles de classification de sa carte mentale sont portées depuis [lot-map](https://github.com/alexeyw/lot-map), « Copyright (c) 2026 Aleksei Volodin ». La mention est conservée dans `hooks/map/LICENSE-lot-map.txt` (avec une copie dans `app/renderer/map/`), et les fichiers qui portent ce code le disent dans leur en-tête ; `hooks/map/classify.ts` commence par « Ported from lot-map's hooks/classify.ts » et l’adresse du projet. C’est la pratique que ce guide enseigne : la mention de l’auteur d’origine reste avec le code.

Les autres projets Narsil utilisent d’autres licences. Narsil for Android est aussi sous MIT. Narsil Watch est sous GPL v3 (son `LICENSE` est la GNU General Public License, version 3) : le code qui en est tiré doit être partagé sous la GPL v3 si vous le transmettez, ce qui est une condition plus stricte que celle de ce guide. Vérifiez le fichier `LICENSE` de tout projet avant d’en reprendre du code.

## Le construire avec Claude

Préparer un mod pour le partage est une bonne tâche pour Claude : c’est un travail minutieux et répétitif. Demandez :

> Mon mod Claude Code `my-band` contient du code adapté de Narsil Mastermind (https://github.com/davshn/narsil-mastermind), qui est sous licence MIT. Prépare-le pour le partage : ajoute un fichier `LICENSE` avec le texte MIT et ma propre ligne de droit d’auteur, plus la ligne de droit d’auteur et la mention de permission de l’original ; mets `"license"` dans `.claude-plugin/plugin.json` ; et en haut de chaque fichier contenant du code de Narsil Mastermind, ajoute un commentaire qui nomme le dépôt et le fichier d’origine et la licence. Garde les mentions qui étaient déjà là. Lance ensuite `claude plugin validate` et dis-moi s’il signale toujours `LICENSE_MISSING`.

Quand Claude répond, vérifiez :

1. La mention d’origine est présente : « Copyright (c) 2026 Davshn » et la mention de permission, copiées depuis le `LICENSE` de Narsil Mastermind, et non écrites de mémoire.
2. `plugin.json` nomme la licence de votre mod.
3. Chaque fichier adapté nomme sa source.
4. `claude plugin validate` ne signale plus `LICENSE_MISSING`.

Claude peut rédiger les mentions, mais la décision de partager, et la manière de le faire, vous appartient. Ni Claude ni ce guide ne donnent de conseil juridique.

## Ce que signifie chaque étape

Les étapes ci-dessous expliquent pourquoi chaque modification est nécessaire, pour que vous puissiez vérifier le travail de Claude et l’expliquer à d’autres.

### 1. Conserver la mention

L’unique condition de la licence MIT est que la mention de droit d’auteur et la mention de permission restent avec les copies et avec les parties substantielles du code. Mettez les deux dans votre fichier `LICENSE`, sous votre propre ligne si vous détenez aussi un droit d’auteur :

```text
MIT License

Copyright (c) 2026 Davshn

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, ...
```

Copiez le texte entier depuis le `LICENSE` du dépôt, de la première à la dernière ligne. L’extrait ci-dessus n’est raccourci ici que pour gagner de la place.

### 2. Indiquer la licence dans votre manifeste

```json
{
  "name": "my-band",
  "version": "0.1.0",
  "description": "A status band adapted from Narsil Mastermind",
  "license": "MIT"
}
```

La licence de votre mod peut différer de la MIT. Quel que soit votre choix, la mention de l’original reste avec le code que vous avez repris.

### 3. Indiquer ce que vous avez repris

Nommez la source à proximité du code. Un en-tête comme celui-ci couvre l’attribution et le lien vers le dépôt ; c’est la même forme que celle qu’utilise `hooks/map/classify.ts` pour sa propre source :

```ts
// Adapted from Narsil Mastermind (https://github.com/davshn/narsil-mastermind, MIT,
// Copyright (c) 2026 Davshn), hooks/register.tsx. Renamed the band and removed the hub.
```

La licence MIT n’exige pas que vous décriviez vos modifications, mais dire ce que vous avez changé aide la personne qui lira le fichier après vous. Conservez toutes les mentions qui figuraient déjà dans les fichiers que vous avez copiés. Si un fichier que vous copiez porte déjà une mention d’un autre auteur, comme les fichiers de la carte mentale, cette mention reste aussi.

### 4. Vérifier ce que vous n’avez pas écrit

Narsil Mastermind contient du code d’autres auteurs, et leurs mentions voyagent avec lui. Avant de copier un fichier, lisez son en-tête et cherchez un `LICENSE-*.txt` à côté. Copiez cette mention avec le code.

## Erreurs fréquentes et comment tester

- **Partager sans fichier de licence.** `claude plugin validate` signale `LICENSE_MISSING` parmi les vérifications de l’annuaire de plugins quand il n’y a ni fichier `LICENSE` ni `license` dans `plugin.json`. Lancez-la avant de partager.
- **Supprimer la mention.** Retirer la ligne de droit d’auteur ou le texte de permission de l’original est la seule chose que la licence MIT n’autorise pas.
- **Oublier une mention tierce.** Un fichier tiré de Narsil Mastermind peut lui-même contenir du code de quelqu’un d’autre. Lisez son en-tête.
- **Mélanger des licences sans regarder.** Narsil Watch est sous GPL v3, et son code ne suit pas les règles de ce guide.
- **Prendre un résumé pour la licence.** Copiez le texte depuis le dépôt ; ne le paraphrasez pas.

Avant de partager, vérifiez que votre dossier contient le texte de la licence avec la mention d’origine, que `plugin.json` nomme la licence, et que chaque fichier adapté indique d’où il provient.

## Pour aller plus loin

Lisez le fichier `LICENSE` de Narsil Mastermind : il est court, et c’est le seul texte qui compte. La section License du README termine le document par un unique lien vers lui. Les guides de ce site suivent la même pratique : chaque extrait adapté de Narsil Mastermind nomme son dépôt et son fichier, et chaque guide liste ces fichiers dans ses sources.

Savoir si un mod que vous écrivez de zéro, après avoir lu le code de Narsil, constitue une œuvre fondée sur celui-ci est une question juridique à laquelle ce guide ne répond pas.
