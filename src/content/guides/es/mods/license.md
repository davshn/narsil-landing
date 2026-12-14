---
title: 'Reutilizar código de Narsil: la licencia MIT'
description: Narsil Mastermind tiene licencia MIT. Qué significa eso cuando estudias, cambias o compartes código tomado de él, y los avisos que debes conservar.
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

## Qué hace

Narsil Mastermind es de código abierto, y las guías de este sitio citan y adaptan su código. Cuando le pides a Claude que construya un mod basado en estas guías, el resultado puede incluir código tomado de él. Esta guía explica, en términos sencillos, qué te permite hacer su licencia con ese código y qué te pide cuando lo pasas a otras personas.

Esto no es asesoramiento legal. Resume el texto de la licencia que acompaña al mod. Para una decisión importante, lee la licencia completa y consulta a un abogado.

## Cómo funciona por dentro

Narsil Mastermind tiene la licencia MIT:

- `plugin.json` define `"license": "MIT"`.
- El archivo `LICENSE` del repositorio es la licencia MIT, "Copyright (c) 2026 Davshn".
- El README termina con una sección de licencia que apunta a ese archivo.

La licencia concede permiso, sin coste, para usar, copiar, modificar, fusionar, publicar, distribuir, sublicenciar y vender copias del software. Añade una condición y un descargo:

| Parte             | Qué dice la licencia MIT                                                                                                                                                                                                                                       |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| La condición      | "The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software." (El aviso de copyright anterior y este aviso de permiso se incluirán en todas las copias o partes sustanciales del Software.) |
| El descargo       | El software se entrega "as is" (tal cual), sin garantía de ningún tipo, y los autores no responden de reclamaciones o daños derivados de su uso.                                                                                                               |
| Lo que deja fuera | Ninguna obligación de publicar tu propio código fuente, ninguna de mantener la misma licencia para tus cambios y ninguna de decir qué cambiaste.                                                                                                               |

Así que, a diferencia de una licencia copyleft, MIT te deja llevar código a un mod propio, mantenerlo privado o publicarlo bajo otra licencia, siempre que el aviso de copyright y el aviso de permiso viajen con el código que tomaste.

El propio Narsil Mastermind lleva código de otro proyecto MIT. Las reglas de clasificación de su mapa mental están portadas de [lot-map](https://github.com/alexeyw/lot-map), "Copyright (c) 2026 Aleksei Volodin". El aviso se conserva en `hooks/map/LICENSE-lot-map.txt` (y una copia en `app/renderer/map/`), y los archivos que llevan ese código lo dicen en sus cabeceras; `hooks/map/classify.ts` empieza con "Ported from lot-map's hooks/classify.ts" (portado de hooks/classify.ts de lot-map) y la dirección del proyecto. Esa es la práctica que enseña esta guía: el aviso del autor original se queda con el código.

Los demás proyectos de Narsil usan otras licencias. Narsil para Android también es MIT. Narsil Watch es GPL v3 (su `LICENSE` es la GNU General Public License, versión 3): el código tomado de él debe compartirse bajo la GPL v3 si lo transmites, que es una condición más estricta que la de esta guía. Comprueba el archivo `LICENSE` de cualquier proyecto antes de tomar código de él.

## Constrúyelo con Claude

Preparar un mod para compartirlo es un buen trabajo para Claude: es una tarea cuidadosa y repetitiva. Pide:

> Mi mod de Claude Code `my-band` incluye código adaptado de Narsil Mastermind (https://github.com/davshn/narsil-mastermind), que tiene licencia MIT. Prepáralo para compartirlo: añade un archivo `LICENSE` con el texto MIT y mi propia línea de copyright, además de la línea de copyright y el aviso de permiso del original; define `"license"` en `.claude-plugin/plugin.json`; y al principio de cada archivo con código de Narsil Mastermind, añade un comentario que nombre el repositorio y el archivo originales y la licencia. Conserva los avisos que ya hubiera. Después ejecuta `claude plugin validate` y dime si sigue informando de `LICENSE_MISSING`.

Cuando Claude responda, comprueba:

1. El aviso original está presente: "Copyright (c) 2026 Davshn" y el aviso de permiso, copiados del `LICENSE` de Narsil Mastermind, no escritos de memoria.
2. `plugin.json` nombra la licencia de tu mod.
3. Cada archivo adaptado nombra su origen.
4. `claude plugin validate` ya no informa de `LICENSE_MISSING`.

Claude puede escribir los avisos, pero la decisión de compartir, y cómo hacerlo, es tuya. Ni Claude ni esta guía dan asesoramiento legal.

## Qué significa cada paso

Los pasos de abajo explican por qué hace falta cada cambio, para que puedas comprobar el trabajo de Claude y explicárselo a otras personas.

### 1. Conserva el aviso

La única condición de la licencia MIT es que el aviso de copyright y el aviso de permiso se queden con las copias y con las partes sustanciales del código. Pon ambos en tu archivo `LICENSE`, bajo tu propia línea si también tienes un copyright:

```text
MIT License

Copyright (c) 2026 Davshn

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, ...
```

Copia el texto entero del `LICENSE` del repositorio, de la primera línea a la última. El extracto de arriba se acorta aquí solo para ahorrar espacio.

### 2. Indica la licencia en tu manifiesto

```json
{
  "name": "my-band",
  "version": "0.1.0",
  "description": "A status band adapted from Narsil Mastermind",
  "license": "MIT"
}
```

La licencia de tu mod puede ser distinta de MIT. Elijas lo que elijas, el aviso del original se queda con el código que tomaste.

### 3. Indica qué tomaste

Nombra el origen cerca del código. Una cabecera como esta cubre la atribución y el enlace al repositorio; es la misma forma que usa `hooks/map/classify.ts` para su propio origen:

```ts
// Adapted from Narsil Mastermind (https://github.com/davshn/narsil-mastermind, MIT,
// Copyright (c) 2026 Davshn), hooks/register.tsx. Renamed the band and removed the hub.
```

La licencia MIT no te obliga a describir tus cambios, pero decir qué cambiaste ayuda a quien lea el archivo después de ti. Conserva los avisos que ya hubiera en los archivos que copiaste. Si un archivo que copias ya lleva un aviso de otro autor, como los archivos del mapa mental, ese aviso también se queda.

### 4. Comprueba lo que no escribiste

Narsil Mastermind lleva código de otros autores, y sus avisos viajan con él. Antes de copiar un archivo, lee su cabecera y busca un `LICENSE-*.txt` a su lado. Copia ese aviso junto con el código.

## Errores comunes y cómo probarlo

- **Publicar sin archivo de licencia.** `claude plugin validate` informa de `LICENSE_MISSING` entre las comprobaciones del directorio de plugins cuando no hay archivo `LICENSE` ni `license` en `plugin.json`. Ejecútalo antes de compartir.
- **Quitar el aviso.** Eliminar la línea de copyright o el texto de permiso del original es lo único que la licencia MIT no permite.
- **Pasar por alto un aviso de terceros.** Un archivo tomado de Narsil Mastermind puede llevar a su vez código de otra persona. Lee su cabecera.
- **Mezclar licencias sin mirar.** Narsil Watch es GPL v3, y su código no sigue las reglas de esta guía.
- **Tomar un resumen por la licencia.** Copia el texto del repositorio; no lo parafrasees.

Antes de compartir, comprueba que tu carpeta tiene el texto de la licencia con el aviso original, que `plugin.json` nombra la licencia y que cada archivo adaptado indica de dónde viene.

## Para ir más lejos

Lee el archivo `LICENSE` de Narsil Mastermind: es corto, y es el único texto que cuenta. La sección de licencia del README cierra el documento con un solo enlace a él. Las guías de este sitio siguen la misma práctica: cada fragmento adaptado de Narsil Mastermind nombra su repositorio y su archivo, y cada guía lista esos archivos entre sus fuentes.

Si un mod que escribes desde cero, después de leer el código de Narsil, cuenta como una obra basada en él es una cuestión legal que esta guía no responde.
