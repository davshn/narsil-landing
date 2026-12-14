---
title: Vulnerabilidades con OSV.dev
description: 'Cómo la ventana audita contra OSV.dev la carpeta que estás mirando, lista las vulnerabilidades conocidas en Avisos y qué datos de paquetes salen de tu ordenador.'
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

## Qué hace

Cada ecosistema tiene su propia herramienta de auditoría: `npm audit`, `pip-audit`, `cargo-audit`, `govulncheck`. Narsil Mastermind pregunta a un solo sitio. La ventana lee los paquetes instalados de la carpeta de la conversación que estás mirando y pregunta a [OSV.dev](https://osv.dev), la base de datos abierta que reúne los avisos de GitHub, PyPI, Go, crates.io, RubyGems y otros. No necesita clave ni cuenta.

El resultado es una lista al final del panel de **Avisos**, después de las alertas y después de `Para revisar`, que contiene los avisos que guarda la propia Claude:

```text
Vulnerabilidades · 2
left-pad-ish 1.0.2 (indirecta) · GHSA-xxxx-xxxx-xxxx · alta: Prototype pollution in parse(). Se corrige en 1.0.3.
yaml-example 6.0.1 · PYSEC-0000-00 · moderada: Unsafe load. Sin versión que la corrija.
```

Los nombres de paquete y los identificadores de arriba son inventados. `Vulnerabilidades · 2` cuenta avisos, no paquetes. Cada línea dice: el paquete y la versión, `(indirecta)` cuando solo lo instala una dependencia, el id del aviso, su gravedad (`crítica`, `alta`, `moderada`, `baja`, o `sin severidad` cuando no hay ninguna), un resumen de una línea, y `Se corrige en <version>.` o `Sin versión que la corrija.` Lo peor primero.

Cuando no se puede llegar a OSV, la sección lo dice: `No se pudieron revisar: OSV responded <status>`.

La auditoría corre en el proceso principal de la ventana y muestra una sola lista. El resto de la ventana está en [la ventana](/es/mods/mastermind/the-window/), y el panel en el que vive está en [plan y avisos](/es/mods/mastermind/plan-and-warnings/).

## Cómo funciona por dentro

La auditoría corre en el **proceso principal de la ventana**, no en el mod. Usa el propio `fetch` de Node, lee los archivos de la carpeta del disco y los lista con `git`. La página nunca llega a OSV: pide el resultado mediante una llamada del preload (`audit`), que toma solo un id de sesión y da la carpeta que el hub informó para esa sesión.

### Qué carpeta, y cuándo

`app/vulns/watch.cjs` responde a la página, que pregunta cada segundo:

- La primera vez que se muestra una carpeta, empieza una auditoría, y la página ve `scanning`.
- El último resultado se responde de inmediato. Una auditoría nueva empieza solo cuando la última tiene más de **15 minutos**, y nunca dos a la vez para una carpeta.
- Una carpeta se usa solo si está en esta máquina, con una unidad: nunca un recurso de red, a cuyo servidor Windows enviaría tus credenciales.

### Sobre qué paquetes se pregunta

`app/vulns/audit.cjs` encuentra los ecosistemas que usa una carpeta y lista los paquetes. Los adaptadores, en orden, son npm, PyPI, Go, Cargo, Pub, Maven (y Gradle), NuGet, RubyGems, SwiftPM y GitHub Actions. Donde un adaptador lee un lockfile, lista **todos los paquetes instalados**, los tuyos y los de tus dependencias. El README nombra `package-lock.json` para npm, y `uv.lock` y `poetry.lock` para PyPI. Donde no hay lockfile, como en Maven y NuGet, se usan las versiones declaradas.

Dos decisiones, ambas registradas en `odd/tasks/window-panels.md`:

- La auditoría no se detiene en la raíz. Este repositorio guarda su `package.json` en `app/`, así que la ventana lee también **cada carpeta bajo la raíz** que git lista con un manifiesto propio, como un workspace. Deja fuera `node_modules`, `vendor` y los fixtures de pruebas. Un paquete instalado en dos carpetas se pregunta una vez, y es directo si es directo en cualquiera.
- El wrapper de Gradle se deja fuera: OSV no tiene ecosistema para él, y el comentario del código dice "one unknown name fails the whole batch" (un solo nombre desconocido hace fallar todo el lote).

Los archivos se listan con `git ls-files`, ejecutado con `core.fsmonitor=false`. La propia configuración de un repositorio puede nombrar un programa como su monitor de archivos, y la auditoría no debe ejecutarlo. No se escribe nada en el repositorio.

### Una sola consulta por lotes

El endpoint de lotes de OSV admite muchas preguntas en un solo POST. `batchBody` lo construye, una consulta por paquete con su nombre, su ecosistema como lo escribe OSV (`npm`, `PyPI`, `Go`, `crates.io`, `Pub`, `Maven`, `NuGet`, `RubyGems`, `SwiftURL`, `GitHub Actions`) y su versión. Un paquete de Swift se nombra por su URL sin esquema.

El lote va en tramos de 500, y cada petición tiene 30 segundos para responder. El lote devuelve solo ids y sus fechas `modified`, así que por cada paquete con coincidencias la auditoría pide `https://api.osv.dev/v1/vulns/<id>`, de ocho en ocho.

### La caché de avisos

Los avisos se conservan mientras OSV diga que no han cambiado: la auditoría vuelve a pedir uno solo si su fecha `modified` difiere. La caché es un **`Map` en memoria** del proceso de la ventana. Vive mientras la ventana esté abierta.

### Gravedad, la corrección y los gemelos

Estas partes son funciones puras en `app/vulns/osv.cjs`:

- **Gravedad.** `severityOf` lee primero la propia palabra del aviso (`CRITICAL`, `HIGH`, `MODERATE`, `LOW`, donde `medium` se lee como moderada). Solo sin una calcula una puntuación base CVSS v3.0 o v3.1 a partir del vector con las fórmulas de FIRST, y la asigna a las bandas 9, 7 y 4. Un vector CVSS 4.0 se salta, y un aviso que solo tiene ese es `sin severidad`.
- **La corrección.** `fixedFor` reúne las versiones `fixed` del aviso para este paquete, conserva las que están por encima de la versión instalada, y toma la más baja.
- **Gemelos.** El mismo problema de Python suele existir como un aviso de GitHub (`GHSA-…`) y uno de PyPA (`PYSEC-…`) que se tienen como alias. `mergeVulns` los cuenta una vez, conserva el GHSA por su valoración, y rellena lo que le falta al conservado.

### Qué se envía a OSV.dev, en palabras sencillas

Salen de tu ordenador dos tipos de petición:

- **El lote**: un POST a `api.osv.dev/v1/querybatch` con el nombre, el ecosistema y la versión de cada paquete. Ese es todo el cuerpo.
- **Los detalles**: un GET a `api.osv.dev/v1/vulns/<id>` por cada aviso que nombró el lote y que la caché no tiene.

No se envía contenido de archivos, ni rutas, ni el nombre del repositorio, ni código. El README lo dice en una línea: "no key, but the package names and versions do leave the PC" (sin clave, pero los nombres y las versiones de los paquetes sí salen del PC). Una lista de nombres y versiones no es nada:

- Describe tu stack, hasta los paquetes transitivos y sus versiones exactas.
- Los nombres pueden ser privados. Un paquete interno como `@acme/billing-core` ha salido de la máquina, aunque OSV no lo conozca.
- Como cualquier petición web, OSV ve la dirección desde la que llega.

Nada necesita clave, así que aquí no hay nada que guardar ni revocar. La auditoría corre para la carpeta mostrada, así que si los nombres de paquete son confidenciales en un proyecto, no muestres la conversación de esa carpeta en la ventana. El README no describe ningún interruptor para apagar la auditoría.

## Constrúyelo con Claude

Pídele a Claude la auditoría como un núcleo puro y una cáscara fina. La cáscara lee archivos y pide datos. El núcleo construye el cuerpo y lee las respuestas, así que las pruebas no necesitan red.

### Un prompt que puedes usar

El siguiente prompt se escribió para esta guía como sugerencia. No es el prompt del autor.

> En mi app de Electron `my-window`, añade una auditoría de vulnerabilidades en el proceso principal, en `vulns/`. Un módulo puro construye el cuerpo del lote de OSV a partir de una lista de `{ name, version, ecosystem }` para npm y PyPI y lee la respuesta, y pide `https://api.osv.dev/v1/vulns/<id>` por cada id. Lee los paquetes de `package-lock.json` (cada entrada bajo `packages`, marcando como indirectas las que no están en `package.json`). Envía el lote a `https://api.osv.dev/v1/querybatch` en tramos de 500. Valora cada aviso primero por `database_specific.severity`; si falta, calcula la puntuación base CVSS v3.1 a partir de su vector y usa las bandas 9, 7, 4. Fusiona los avisos que se tienen como alias, conservando el GHSA, y muestra la versión `fixed` más baja por encima de la instalada. Guarda los avisos en un `Map` y vuelve a pedir uno solo cuando cambie su `modified`. Audita una carpeta cuando se muestra por primera vez y otra vez tras 15 minutos, nunca dos a la vez. La página no debe llamar a OSV: expón solo una llamada `audit(sessionId)`. Usa solo paquetes inventados en las pruebas. Prueba la función CVSS contra puntuaciones publicadas, y el lote con un `fetch` simulado.

### Qué revisar en la respuesta de Claude

1. La auditoría corre en el proceso principal. La página no tiene camino de red a OSV.
2. Se pregunta por cada paquete instalado, no solo por los declarados, y los indirectos se marcan.
3. El lote va a `https://api.osv.dev/v1/querybatch` en tramos de 500, nunca una petición por paquete.
4. La gravedad es primero la palabra propia del aviso, y solo después la puntuación CVSS.
5. Los avisos gemelos cuentan una vez, y la corrección es la versión `fixed` más baja por encima de la instalada.
6. Se comprueba que la carpeta sea local, y git corre sin el monitor de archivos del repositorio.
7. Puedes decir exactamente qué sale de la máquina: nombres, ecosistemas y versiones.

Si una comprobación falla, dile a Claude lo que ves: "el mismo problema de Python aparece dos veces, una como GHSA y otra como PYSEC".

### Cómo lo pidió el autor

Esta sí quedó registrada. `odd/tasks/window-panels.md` en narsil-mastermind guarda el mensaje del autor del 2026-12-05 como su entrada de registro L1. La parte sobre esta función dice:

> "en la seccion de warnings me vas a poner todas las vulnerabilidades del repositorio como las busca narsil-check"

La entrada de registro L2 recoge la respuesta cuando se mostró el plan, que fija cuánto portar:

> "si adelante pero importa todo el modulo de vulnerabilidades de una vez"

(El resto de ese mensaje trata de qué hacer cuando termine el trabajo y no es de esta función.) La spec S5 del mismo archivo cita ambos y dice qué significa: "port narsil-check's OSV.dev audit with every ecosystem it reads, into the window's main process, for the shown session's folder." (portar la auditoría OSV.dev de narsil-check con cada ecosistema que lee, al proceso principal de la ventana, para la carpeta de la sesión mostrada.) S5 es redacción del agente, no del autor.

La entrada de registro L3 (una nota de un agente) recoge dos resultados del port: diez ecosistemas con 41 pruebas, y la decisión de leer también carpetas bajo la raíz, ya que este repositorio guarda su `package.json` en `app/`.

#### Reconstrucción a partir del historial de commits

- `1f897b8` (2026-12-05) "feat(vulns): port narsil-check's OSV.dev vulnerability audit, every ecosystem" (portar la auditoría de vulnerabilidades OSV.dev de narsil-check, todos los ecosistemas). También audita las carpetas bajo la raíz que git lista con un manifiesto (`app/package.json`), saltando `node_modules`, `vendor` y fixtures.
- `4db2530` (2026-12-05) "feat(app): Ideas and Brief left, live Plan and Warnings right, vulnerabilities in Warnings" (Ideas y Brief a la izquierda, Plan y Avisos en vivo a la derecha, vulnerabilidades en Avisos). Puso la lista en el panel.
- `1f72a95` (2026-12-13) "fix(app): list a session's files with git without the repository's file monitor" (listar los archivos de una sesión con git sin el monitor de archivos del repositorio). La regla `core.fsmonitor=false`.
- `4ff3052` (2026-12-13) "fix(app): use a session's folder only when it is on this machine" (usar la carpeta de una sesión solo cuando está en esta máquina). La regla de carpeta local.

## Código de referencia

Estos extractos se citan tal cual de [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Tu propia versión puede diferir y seguir siendo correcta.

De `app/vulns/osv.cjs`, el tamaño del lote y el único ecosistema que OSV no conoce:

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

Del mismo archivo, cómo se fusionan los gemelos:

```js
const names = new Set([v.id, ...v.aliases])
const twin = out.find((o) => names.has(o.id) || o.aliases.some((a) => names.has(a)))
```

De `app/vulns/audit.cjs`, la caché que se salta un aviso sin cambios:

```js
const key = `osv:${id}`
const cached = await cache.get(key)
if (cached && cached.modified === modified) return cached.advisory
```

Y de `app/vulns/watch.cjs`, el intervalo:

```js
const EVERY_MS = 15 * 60 * 1000
```

## Errores comunes y cómo probarlo

Vienen del código y de sus pruebas:

- **Una petición por paquete.** Un lockfile tiene cientos de paquetes. Agrúpalos en lotes.
- **Un nombre de ecosistema desconocido en el lote.** Hace fallar todo el lote. Deja fuera lo que OSV no conoce.
- **Solo los paquetes declarados.** La mayoría de los avisos están en los transitivos. Lee el lockfile donde haya uno.
- **Fiarse de una puntuación guardada.** Los avisos suelen traer solo un vector. Calcula la puntuación y pruébala contra puntuaciones publicadas.
- **Contar los gemelos dos veces.** GHSA y PYSEC se tienen como alias. Fusiona por alias.
- **"Corregido en" como el primer evento `fixed`.** Un aviso puede tener varios rangos. Toma el más bajo por encima de lo instalado.
- **Ejecutar el monitor de archivos de un repositorio.** Listar archivos con `git` a secas puede ejecutar un programa que el repositorio nombra. Desactiva `core.fsmonitor`.
- **Auditar una ruta de red.** Windows enviaría tus credenciales a su servidor. Comprueba que la carpeta sea local.
- **Olvidar lo que revela la petición.** Los nombres de paquete pueden ser privados. Di qué se envía.

Para probarlo, `node --test --test-timeout=8000 app/test/*.test.mjs` ejecuta las pruebas de la auditoría. En `vulns-osv.test.mjs`, "severityOf prefers the advisory own rating, in GitHub words or in the affected entries" (severityOf prefiere la valoración propia del aviso, en palabras de GitHub o en las entradas afectadas), "the severity bands are 9 critical, 7 high, 4 moderate, above 0 low" (las bandas de gravedad son 9 crítica, 7 alta, 4 moderada, por encima de 0 baja) y "mergeVulns counts one issue under two ids once, keeps the GHSA, fills what it lacks and sorts worst first" (mergeVulns cuenta una vez un problema bajo dos ids, conserva el GHSA, rellena lo que le falta y ordena lo peor primero). En `vulns-audit.test.mjs`, "more than 500 packages go in chunks of 500, each answer matched to its own package" (más de 500 paquetes van en tramos de 500, cada respuesta emparejada con su propio paquete), "a second audit reuses the cached advisories while OSV says they have not changed, and fetches the one that did" (una segunda auditoría reutiliza los avisos en caché mientras OSV diga que no han cambiado, y pide el que sí cambió), "a failed batch is an error with the reason, whether OSV answers badly or the request fails" (un lote fallido es un error con el motivo, ya sea que OSV responda mal o falle la petición) y "listing a repository's files runs no program its own configuration names as a file monitor" (listar los archivos de un repositorio no ejecuta ningún programa que su propia configuración nombre como monitor de archivos). En `vulns-watch.test.mjs`, "a result older than the interval is shown while a new audit runs, and replaced when it ends" (un resultado más antiguo que el intervalo se muestra mientras corre una auditoría nueva, y se reemplaza cuando termina).

## Para ir más lejos

- Puntúa también los vectores `CVSS:4.0/`. Su fórmula es distinta y más larga, y una prueba contra puntuaciones publicadas es esencial.
- Deja que la persona excluya ámbitos privados del lote, o apague la auditoría para una carpeta. El README no describe ninguna de las dos.
- Guarda la caché de avisos en disco para que un reinicio de la ventana no los pida todos otra vez.
- El panel que muestra la lista, y los avisos propios de Claude sobre ella: [plan y avisos](/es/mods/mastermind/plan-and-warnings/).
- Las demás cosas que salen de tu ordenador, y qué clave necesita cada una: [claves y privacidad](/es/mods/mastermind/keys-and-privacy/).
