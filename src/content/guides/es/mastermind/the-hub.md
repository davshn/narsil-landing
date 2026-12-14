---
title: El hub
description: 'Cómo funciona el hub: un servidor local en 127.0.0.1 al que informan todas las sesiones y del que lee la ventana, con token, peticiones firmadas y un tiempo de inactividad.'
route: mastermind
order: 2
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hub/server.mjs
  - repo: mastermind
    path: hub/registry.mjs
  - repo: mastermind
    path: hooks/hub.ts
  - repo: mastermind
    path: hub/server.test.mjs
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: odd/tasks/mod-bridge.md
---

## Qué hace

Claude Code ejecuta cada conversación por su cuenta. Una conversación no puede ver a otra, y una ventana no puede llegar al interior de una conversación. Mastermind necesita las dos cosas: una ventana que muestre todas las conversaciones, y conversaciones que esperen lo que decides en esa ventana. El hub es el punto de encuentro.

Es un pequeño servidor de Node, `hub/server.mjs`, que escucha en `127.0.0.1` y en ningún otro sitio. El README dice qué guarda: "sessions, work-map events, and permissions and questions waiting for a reply" (sesiones, eventos del mapa de trabajo, y permisos y preguntas a la espera de respuesta). En concreto:

- las sesiones, cada una como su mod la informó por última vez;
- los eventos del mapa mental de cada sesión (los 2.000 más recientes);
- un chat de hasta 200 entradas por sesión;
- los prompts que dictaste, en cola hasta que el mod de la sesión los toma;
- las preguntas pendientes ("asks"), que son los permisos y las preguntas que esperan tu respuesta.

Hay exactamente un hub por ordenador. Cuando el puerto está ocupado, un segundo hub "exits quietly" (sale en silencio). Cuando nadie le habla durante un rato, se cierra solo. Tú nunca lo arrancas ni lo paras: lo hace el mod.

Puedes verlo funcionar con un comando. Escribe `/mastermind` en una sesión. Responde "the hub is up at 127.0.0.1:47290" o dice que está caído y que se volverá a arrancar en el siguiente latido.

## Cómo funciona por dentro

### Quién lo arranca

El hub no tiene instalador ni servicio. La primera sesión que lo necesita lo arranca. `ensureHub` en `hooks/hub.ts` consulta `/health`; si el hub no está levantado y el sistema es Windows, ejecuta un comando de PowerShell que localiza `node` y llama a `Start-Process -WindowStyle Hidden`. El comentario sobre `startHub` da la razón: "a child of `$.process.spawn` dies with the mod" (un hijo de `$.process.spawn` muere con el mod), y el hub tiene que sobrevivir a la sesión que lo arrancó.

Después consulta `/health` cada 250 ms durante un máximo de 5 segundos. Una sesión que no lo alcanza se rinde hasta su siguiente latido de 5 segundos, así que un hub lento en arrancar nunca retiene a una sesión.

### El puerto y el token

`MASTERMIND_PORT` vale `47290` por defecto, y `0` toma uno libre. El hub imprime `listening <port>` cuando está levantado. El token viene de `MASTERMIND_TOKEN`, que fija quien lo arranca. Sin token el hub "answers only /health" (solo responde a /health): el README explica por qué, "an open hub would let any local program approve a permission" (un hub abierto dejaría que cualquier programa local apruebe un permiso).

El token se crea una sola vez. `hubToken` en `hooks/hub.ts` lo guarda en el almacén del mod, y la primera sesión lo reclama con `ifVersion: 0`, así que dos sesiones que arrancan a la vez acaban con el mismo token, no con uno cada una.

Cuando el hub escucha, escribe `hub.json` (`{ port, token, pid }`) para que la ventana lo encuentre. El archivo se escribe primero con un nombre temporal y luego se renombra, así que un lector nunca ve medio archivo. Vive en `%LOCALAPPDATA%\narsil-mastermind` salvo que `MASTERMIND_STATE_DIR` diga otra cosa, y el hub lo borra al salir solo mientras el `pid` que contiene sea el suyo. El razonamiento del README: la carpeta es del usuario, así que solo él, y lo que corre como él, puede leer el token.

### Por qué el mod nunca envía el token

El token solo sería un riesgo. Si el hub no está en marcha, cualquier programa local puede tomar el puerto 47290 y esperar a que una sesión le envíe el token. Por eso el mod firma:

1. Crea un nonce nuevo de 32 dígitos hexadecimales para cada petición.
2. Envía `x-mastermind-nonce` y `x-mastermind-sign`, el HMAC-SHA256 de `request`, el nonce, el método, la ruta y el cuerpo, bajo el token.
3. La respuesta del hub lleva `x-mastermind-proof`, el HMAC de `response`, el nonce, el estado y el cuerpo.
4. El mod acepta la respuesta solo cuando la prueba coincide.

Una respuesta sin la prueba cuenta como "un hub caído". El efecto, en palabras del README, es que "a program that holds the hub's port learns no token and cannot answer for the hub" (un programa que ocupa el puerto del hub no aprende ningún token y no puede responder por el hub), así que los permisos y las preguntas vuelven al aviso habitual en vez de ser aprobados por un impostor. La ventana es el único cliente que sigue enviando el token, al puerto que lee de `hub.json`.

### La clave propia de la ventana

Un token no basta para responder a un permiso. `hub.json` puede leerlo una sesión, así que el hub pide un segundo secreto para todo lo que solo la ventana puede hacer: `POST /window`, `/archives`, `/asks/<id>/reply`, y los `/prompts`, `/decisions`, `/stop` y `/choice` de una sesión necesitan una cabecera `x-mastermind-window` con una clave que la ventana registró mediante `POST /window/key`. Sin ella responden `403`. El hub guarda solo el hash de la clave y la olvida al cerrarse.

El README es franco sobre el límite: esto "raises the cost of an attack rather than closing it" (sube el coste de un ataque en vez de cerrarlo), ya que un programa que corre como tú aún puede descifrar la clave o registrar una antes.

### Reglas pequeñas de endurecimiento

El servidor es corto, así que las reglas se leen con facilidad en el código y en las pruebas:

- Solo se responde a las peticiones dirigidas a `127.0.0.1:<port>` o `localhost:<port>`. Cualquier otra recibe `403`. Es la defensa contra el DNS rebinding, en el que una web apunta su propio nombre a 127.0.0.1.
- Un cuerpo de más de 1 MB se rechaza con `413`, enviado después de que el hub lea y descarte el resto. Un cliente que envía más de 8 MB por encima del límite, o durante más de 5 segundos, se corta.
- Todo salvo `/health` necesita el token o una firma. `/health` solo dice que esto es el hub, un hash de su carpeta y un hash de su código, nunca una ruta.
- Los recuentos tienen tope: 50 prompts en cola por sesión, 20 preguntas pendientes por sesión, 10 preguntas de 10 opciones cada una en una sola pregunta pendiente.
- Una sesión que lleva una hora en silencio se descarta (`SESSION_FORGET_MS`), "long enough for one the app put to sleep" (el tiempo suficiente para una que la app puso a dormir).

### Reiniciar cuando cambia el código

Un hub que se deja en marcha conserva su código antiguo después de actualizar el plugin. Una vez por minuto cada sesión compara el hash que da `/health` con un hash de los `hub/server.mjs` y `hub/registry.mjs` de la carpeta de su propio plugin. Si difieren, y el hub pertenece a esa misma carpeta, se le ordena salir con `POST /quit`, pero solo cuando no hay ninguna pregunta pendiente, de modo que un permiso que te espera nunca se pierde. El siguiente latido arranca el código nuevo. Un hub de otra carpeta, como un worktree probado con `--plugin-dir`, se deja en paz para que dos carpetas nunca se turnen.

### La lista de sesiones

La lista que devuelve `GET /sessions` pone primero lo que te necesita. En el código, `PRIORITY` ordena `error`, luego `waiting`, luego `working`, luego `done`, luego `idle`, y dentro de cada rango va primero lo más reciente. La ventana se abre en la primera. Cada informe de sesión reemplaza al anterior; la [guía siguiente](/es/mods/mastermind/session-reports/) dice qué lleva.

### Los endpoints, agrupados

El README tiene la tabla completa. Por propósito:

| Propósito                | Peticiones                                                                     |
| ------------------------ | ------------------------------------------------------------------------------ |
| Estar vivo               | `GET /health`, `POST /quit`                                                    |
| Sesiones                 | `POST /sessions`, `GET /sessions`, `DELETE /sessions/<id>`                     |
| Mapa                     | `POST /sessions/<id>/events`, `GET /events?since=<seq>`                        |
| Chat                     | `POST` y `GET /sessions/<id>/chat`, `/chat/spoken`, `/chat/seed`, `/live`      |
| Prompts                  | `POST`, `GET`, `DELETE` bajo `/sessions/<id>/prompts`, y `/queue`              |
| Preguntas pendientes     | `POST /asks`, `GET /asks`, `GET /asks/<id>?wait=<ms>`, `POST /asks/<id>/reply` |
| Ventana                  | `POST /window/key`, `POST /window`, `GET /window`                              |
| Elecciones de la ventana | `/decisions`, `/stop`, `/choice`, `/archives`                                  |
| Comandos                 | `POST` y `GET /sessions/<id>/commands`                                         |

`GET /asks/<id>?wait=<ms>` es el que hace posible la espera. El mod pregunta y mantiene la petición abierta hasta que la pregunta pendiente se resuelve, como máximo 30 segundos (`MAX_WAIT_MS`); si espera más, el mod simplemente vuelve a preguntar por rondas. Así es como un permiso puede esperar sin límite de tiempo mientras la ventana está abierta.

## Constrúyelo con Claude

El patrón del hub merece construirse por sí solo: un pequeño servidor local que rechaza todo lo que no puede verificar. Pídele a Claude una versión recortada y júzgala por lo que rechaza.

### Un prompt que puedes usar

El siguiente prompt se escribió para esta guía como sugerencia. No es el prompt del autor.

> Escribe `hub/server.mjs`, un servidor de Node sin dependencias que escuche solo en `127.0.0.1` (puerto de `MY_PORT`, por defecto 47291, `0` para uno libre) e imprima `listening <port>`. Guarda sesiones en memoria: `POST /sessions` recibe `{ sessionId, status }`, donde `sessionId` cumple `^local_[A-Za-z0-9-]{1,64}$` y `status` es uno de `error`, `waiting`, `working`, `done`, `idle`; `GET /sessions` las lista con los errores primero, luego waiting, working, done, idle. Reglas: responde a `GET /health` sin token, rechaza toda otra petición sin una cabecera `x-my-token` igual a `MY_TOKEN` (compárala en tiempo constante) y rechaza todas si no hay token; rechaza cualquier cabecera `Host` que no sea `127.0.0.1:<port>` o `localhost:<port>`; rechaza cuerpos de más de 1 MB con 413; descarta una sesión en silencio durante una hora; sale tras 60 segundos sin una petición autorizada. Añade pruebas con `node --test` que arranquen el servidor en el puerto 0 y comprueben cada regla.

### Qué revisar en la respuesta de Claude

1. Escucha en `'127.0.0.1'`, no en todas las interfaces, y se comprueba la cabecera `Host`.
2. Solo `/health` responde sin token, y un servidor arrancado sin token rechaza todo lo demás.
3. La comparación del token no filtra tiempos: el `isSame` del autor usa `timingSafeEqual` tras comprobar que los dos buffers tienen la misma longitud.
4. El temporizador de inactividad cuenta solo las peticiones autorizadas, así que un extraño que toca el puerto no puede mantener vivo el hub.
5. Un segundo servidor en el mismo puerto sale en silencio en vez de caerse con un volcado de pila.

Si una comprobación falla, pide primero la prueba: "añade una prueba que envíe `Host: evil.example` y espere 403", y luego corrige el código.

### Cómo lo pidió el autor

Esta sí quedó registrada. La idea del proyecto en `docs/project/PROJECT.md` (id `sa8v2t`, marcada como hecha) dice:

> "Hub local: un solo proceso por PC (como el servidor de narsil-pet) al que cada conversación reporta por el mod; la ventana Electron lo lee."

Y el paso 2 del plan:

> "Hub local: un proceso por PC en 127.0.0.1, siguiendo el patrón del servidor de narsil-pet; registro de sesiones, eventos, permisos pendientes y preguntas."

El registro de tareas `odd/tasks/mod-bridge.md` recoge la decisión sobre el arranque, en su entrada de registro L3 (una nota de un agente, no palabras del autor): "`$.process.spawn` cannot detach, so the hub starts through PowerShell `Start-Process` from `$.process.run`" (`$.process.spawn` no puede desacoplarse, así que el hub arranca con `Start-Process` de PowerShell desde `$.process.run`).

#### Reconstrucción a partir del historial de commits

El endurecimiento llegó después, como pull requests propios. Del `git log -- hub/ hooks/hub.ts` en narsil-mastermind:

- `2c4e857` (2026-12-03) "feat(hub): track sessions, map events and pending asks" (seguir sesiones, eventos del mapa y preguntas pendientes): el primer hub.
- `4993317` (2026-12-03) "feat(hub): queue dictated prompts and track the window's beat" (poner en cola los prompts dictados y seguir el latido de la ventana).
- `f933412` (2026-12-09) "feat: restart the hub when its code on disk changes" (reiniciar el hub cuando cambia su código en disco), luego `9e71bd6` "check the hub's code off the beat and restart it once per version" (comprobar el código del hub fuera del latido y reiniciarlo una vez por versión).
- `21bb12d` (2026-12-13) "fix: sign the mod's requests so a program on the hub's port gets no token and approves nothing" (firmar las peticiones del mod para que un programa en el puerto del hub no reciba ningún token y no apruebe nada).
- `9520878` (2026-12-13) "fix(hub): name the hub's folder on /health by a hash, not by its path" (nombrar la carpeta del hub en /health por un hash, no por su ruta).
- `ee740b3` (2026-12-13) "fix(hub): read and drop an oversized body before answering 413, so the client gets it" (leer y descartar un cuerpo demasiado grande antes de responder 413, para que el cliente lo reciba).

## Código de referencia

Estos extractos se citan tal cual de [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Primero, la comparación del token y la comprobación, de `hub/server.mjs`:

```js
// Compared in constant time, so the answer's timing does not give the secret away.
function isSame(sent, secret) {
  const a = Buffer.from(sent)
  const b = Buffer.from(secret)
  return a.length === b.length && timingSafeEqual(a, b)
}

function hasToken(req) {
  const sent = req.headers['x-mastermind-token']
  return token !== '' && typeof sent === 'string' && isSame(sent, token)
}
```

El orden de las comprobaciones en el manejador de peticiones, también de `hub/server.mjs`:

```js
  if (req.headers.host !== `127.0.0.1:${port}` && req.headers.host !== `localhost:${port}`) return send(403, { error: 'forbidden' })
  ...
    nonce = await signedNonce(req)
    if (req.method === 'GET' && url.pathname === '/health') return send(200, { name: 'narsil-mastermind-hub', ok: true, ...CODE })
    if (nonce === undefined && !hasToken(req)) return send(403, { error: 'forbidden' })
    lastContact = Date.now()
```

Fíjate en que `lastContact` se mueve solo después de que la petición esté autorizada, que es la regla de inactividad de la lista de arriba. Y la petición firmada en `hooks/hub.ts`:

```ts
const headers: Record<string, string> = { 'x-mastermind-nonce': nonce, 'x-mastermind-sign': hmacSha256(token, `request\n${nonce}\n${method}\n${path}\n${body}`) }
...
if (proof !== hmacSha256(token, `response\n${nonce}\n${reply.status}\n${reply.text}`)) return { ok: false, status: 0, text: '' }
```

## Errores comunes y cómo probarlo

- **Escuchar en `0.0.0.0` o solo en `localhost`.** Enlaza la dirección explícita `127.0.0.1`, y comprueba también la cabecera `Host`.
- **Enviar el token a un puerto que no verificaste.** Firma en su lugar, y acepta la respuesta solo con la prueba.
- **Contar las peticiones no autorizadas como actividad.** Una petición perdida mantendría vivo el hub para siempre. La prueba "requests without the token do not keep the hub alive" (las peticiones sin el token no mantienen vivo el hub) lo fija.
- **Escribir el archivo de estado en el sitio.** Un lector puede ver la mitad. Escribe un archivo temporal y renómbralo.
- **Borrar el archivo de estado de otro.** El hub borra `hub.json` solo mientras el `pid` que contiene sea el suyo.
- **Reiniciar el hub con una pregunta pendiente.** El permiso que ibas a responder se perdería.

Para probarlo, el hub tiene su propio conjunto de pruebas: `node --test --test-timeout=8000 hub/server.test.mjs`. Nombres de prueba que merece leer: "everything but /health needs the token" (todo salvo /health necesita el token), "a request under another host name is turned away" (una petición bajo otro nombre de host se rechaza), "a signed request needs no token, and its answer proves the hub knows the token" (una petición firmada no necesita token, y su respuesta prueba que el hub conoce el token), "a body over the size limit is refused and the hub stays up" (un cuerpo por encima del límite se rechaza y el hub sigue en pie) y "a hub started without a token refuses every protected request" (un hub arrancado sin token rechaza toda petición protegida). Para una comprobación rápida a mano con un hub real, ejecuta `/mastermind` y mira la respuesta.

## Para ir más lejos

- Lee `hub/registry.mjs`: es la parte sin nada de red, solo las reglas de lo que puede contener un informe (`SESSION_FIELDS`), por eso un campo mal formado se descarta y la sesión se conserva.
- Piensa en lo que el hub no guarda. Los eventos y la respuesta en vivo viven solo en memoria, así que un reinicio del hub vacía el mapa, y el mod reconstruye el chat a partir de los propios mensajes de la conversación cuando el hub responde a un informe con `201`.
- La [guía siguiente](/es/mods/mastermind/session-reports/) sigue el otro extremo del cable: qué le dice una sesión al hub, y cada cuánto.
