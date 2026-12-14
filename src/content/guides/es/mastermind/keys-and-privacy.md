---
title: Claves y privacidad
description: 'Qué claves usa Narsil Mastermind (el token del hub, la clave de la ventana, una clave de Gemini y una de Fish Audio), dónde se guarda cada una, cómo revocarla, y qué sale de tu ordenador y qué nunca.'
route: mastermind
order: 17
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hub/server.mjs
  - repo: mastermind
    path: hooks/hmac.ts
  - repo: mastermind
    path: hooks/hub-guard.ts
  - repo: mastermind
    path: app/window-key.cjs
  - repo: mastermind
    path: app/voice/gemini.cjs
  - repo: mastermind
    path: app/voice/speech.cjs
  - repo: mastermind
    path: app/terminal.cjs
  - repo: mastermind
    path: hooks/speak.ts
  - repo: mastermind
    path: hooks/suggest.ts
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/project/PROJECT.md
---

## Qué hace

Un asistente de voz que puede aprobar permisos es un programa en el que debes confiar, así que esta guía lista cada secreto que usa y cada byte que sale de tu ordenador. Hay cuatro secretos y cuatro tipos de tráfico.

**Los cuatro secretos**

| Secreto                        | Qué protege                                      | Quién lo crea       |
| ------------------------------ | ------------------------------------------------ | ------------------- |
| El token del hub               | El hub, que escucha solo en `127.0.0.1`          | El mod, una vez     |
| La clave de la ventana         | Las respuestas a permisos y los prompts dictados | La ventana, una vez |
| Una clave de API de Gemini     | El dictado                                       | Tú, en Google       |
| Una clave de API de Fish Audio | La lectura en voz alta                           | Tú, en Fish Audio   |

Narsil Mastermind no usa ninguna clave de API de Anthropic. Claude Code sigue funcionando con tu suscripción de Claude, como siempre.

**Qué sale del ordenador**

- **El audio de tu micrófono** va a Gemini solo mientras hay un dictado abierto: desde "Narsil" o el botón del micrófono hasta que el dictado termina. No se envía nada mientras no dictas.
- **El texto a Fish Audio** va cuando la ventana lee en voz alta, salvo que el altavoz esté silenciado: un breve resumen de una respuesta, un informe, un aviso, o un permiso o una pregunta que se te lee.
- **Los nombres y las versiones de los paquetes** van a OSV.dev cuando la ventana revisa una carpeta en busca de vulnerabilidades (guía [15](/es/mods/mastermind/vulnerabilities/)). No hace falta clave.
- **Las peticiones a Haiku** van a Anthropic, a través de tu propia sesión: un siguiente mensaje sugerido y un resumen hablado, una de cada por turno, contadas en el coste de la sesión.

**Lo que nunca sale, o nunca funciona**

- Aprobar no depende de la nube. "Confirmo" lo oye el propio reconocedor de Windows en tu ordenador.
- El token del hub nunca va al puerto en una petición.
- El mapa mental recibe una etiqueta corta y una estación, nunca un comando, el contenido de un archivo, un patrón de búsqueda o una consulta.
- Ninguna clave se envía nunca a otro host, y ninguna se pone en la página.

## Cómo funciona por dentro

### El token del hub y las peticiones firmadas

La primera sesión que arranca el hub crea un token y lo guarda en el almacén del mod, así que todas las sesiones usan el mismo. El hub escribe `hub.json` con su puerto y su token en la carpeta del hub (`MASTERMIND_STATE_DIR`, por defecto `%LOCALAPPDATA%\narsil-mastermind`), que pertenece a tu usuario de Windows.

Una sesión nunca envía el token. Otro programa local podría haber tomado el puerto mientras no corría ningún hub, y aprendería el token con la primera petición. Así que el mod firma cada petición. La cabecera `x-mastermind-sign` contiene un HMAC-SHA256 bajo el token de `request\n<nonce>\n<method>\n<path and query>\n<body>`, con un nonce nuevo de 32 dígitos cada vez. El hub responde con `x-mastermind-proof`, un HMAC de su propia respuesta, y el mod acepta una respuesta solo con esa prueba. Una respuesta sin ella cuenta como un hub caído, así que los permisos van al aviso habitual. El commit `21bb12d` (2026-12-13) hizo el cambio: "sign the mod's requests so a program on the hub's port gets no token and approves nothing" (firmar las peticiones del mod para que un programa en el puerto del hub no reciba ningún token y no apruebe nada). `hooks/hmac.ts` contiene el HMAC en código simple, así que firmar no ocupa ningún turno del bucle de eventos.

El hub también responde solo a las peticiones dirigidas a `127.0.0.1:<port>` o `localhost:<port>`, contra el DNS rebinding, y rechaza un cuerpo de más de 1 MB.

### Por qué el token no basta

Toda sesión lee el token, porque está en `hub.json` y en el almacén. Si bastara, una sesión podría responder a su propio permiso. Así que las respuestas y los prompts dictados necesitan un segundo secreto, la **clave de la ventana**: una cabecera `x-mastermind-window`. La ventana la crea una vez, 32 bytes aleatorios como 64 dígitos hexadecimales, y la guarda cifrada para tu usuario de Windows con el `safeStorage` de Electron, en un archivo llamado `window-key` de su propia carpeta de datos. Donde el sistema no puede cifrar, la clave no se guarda y dura lo que dura la ventana. El hub guarda solo el hash de la clave, y la olvida al cerrarse.

El README dice lo que esto vale: "raises the cost of an attack rather than closing it" (sube el coste de un ataque en vez de cerrarlo). Un programa que corre como tú aún puede descifrar la clave, o registrar una antes de que se abra la ventana.

### El mod se mantiene lejos de los archivos del hub

`hooks/hub-guard.ts` pregunta con el propio aviso de Claude, nunca con la ventana o la voz, cualquier llamada cuya entrada nombre `hub.json`, el almacén de los mods (`.claude\plugins\store`, donde se guarda el token), otro archivo de la carpeta del hub o el puerto del hub. Lee la entrada tal como está escrita, así que una ruta o dirección armada por un script no se ve. Los archivos del hub son el único lugar donde "aprobar por voz" se detiene.

### La clave de Gemini

El dictado necesita una clave de API de Gemini. El proceso principal de la ventana (nunca la página) la lee en cada dictado, de uno de dos sitios:

- la variable de entorno `GEMINI_API_KEY`;
- la primera línea de `gemini-key.txt` en la carpeta del hub.

Como se lee cada vez, añadirla no necesita reinicio. Sin clave, "Narsil" dice que falta y no se envía nada. La clave va a Google por un WebSocket y a ningún otro sitio: `MASTERMIND_GEMINI_ENDPOINT` acepta solo `ws://127.0.0.1:<port>` o `ws://localhost:<port>`, para comprobaciones en tu propia máquina, y cualquier otro valor se ignora. Un mensaje de error oculta la clave. El audio se envía solo entre el inicio de un dictado y su final, y un dictado se descarta tras 10 segundos sin voz y termina al minuto.

### La clave de Fish Audio

La lectura en voz alta necesita una clave de API de Fish Audio: `FISH_API_KEY`, o la primera línea de `fish-key.txt` en la misma carpeta. La voz es una de la biblioteca de Fish Audio, nombrada por el id de 32 caracteres de su dirección, en `MASTERMIND_TTS_VOICE` o `fish-voice.txt`. La ventana envía el texto a `https://api.fish.audio/v1/tts` con la clave como cabecera bearer, y nunca sigue una redirección, porque la cabecera iría con ella. Lee primero con un modelo gratuito, `s3-pro-free`, y cuando ese rechaza (uso razonable agotado o sin crédito) usa el de pago, `s3-pro`, durante una hora. La nota bajo el chat dice cuándo empieza el modelo de pago.

### Mantener las claves lejos de lo que corre en tu shell

La terminal de la ventana arranca PowerShell por ti. Su entorno está filtrado, así que `GEMINI_API_KEY`, `FISH_API_KEY` y cada ajuste `MASTERMIND_*` se quedan fuera. Un programa que ejecutes ahí nunca ve las claves. La búsqueda de archivos de la voz nunca encuentra un archivo oculto, un almacén de claves (`.pem`, `.key`, `.keystore`, `.tfvars`, `id_rsa`), `hub.json`, ni un archivo cuyo nombre diga key, token, password, credential o secret, así que un "agrega el archivo" hablado no puede adjuntar uno.

### Qué texto va a Fish Audio, exactamente

- Un breve resumen hablado de cada respuesta, que escribe Haiku sin títulos, rutas, nombres de archivo ni código. Sin uno, las dos primeras frases de la respuesta.
- La decisión y el resumen de un informe.
- Un aviso nuevo, una vez.
- Un permiso o una pregunta mientras te espera: quién pregunta, por qué herramienta y qué hace ("e2e pide permiso para Bash: npm test. ¿Lo apruebas?"). Un permiso cuyo detalle supera los 400 caracteres no se lee; se queda en su tarjeta.

Así que un comando corto sí llega a Fish Audio cuando la ventana lo lee. Silencia el altavoz si es demasiado. Todo sigue en la tarjeta.

### Las peticiones a Haiku

Tras cada turno, el mod le pide a Haiku dos cosas cortas: una conjetura de tu siguiente mensaje (a partir de tu último mensaje y la respuesta de Claude, cada uno cortado por su final) y un resumen hablado de la respuesta (los primeros 4.000 y los últimos 2.000 caracteres de una respuesta cuando es larga). Ambas son una llamada por turno, hechas a través de tu propia sesión de Claude Code, y contadas en el coste de la sesión. Corren solo mientras la ventana está abierta.

### Cómo revocar cada secreto

- **El token del hub:** se crea una vez y se guarda en el almacén del mod. El README no documenta ninguna rotación. Una forma razonable, que esta guía no probó: termina el proceso del hub, borra el token del almacén, e inicia una sesión nueva para que el mod cree otro.
- **La clave de la ventana:** borra el archivo `window-key` en la carpeta de datos de la ventana. La ventana crea una nueva. El hub conserva la primera que recibió hasta que se cierra, así que cierra también el hub.
- **La clave de Gemini:** bórrala en Google, en la página donde la creaste (las claves de API de Google AI Studio), luego quita `GEMINI_API_KEY` y `gemini-key.txt`. Borrar solo el archivo deja la clave viva en Google.
- **La clave de Fish Audio:** bórrala en la página de claves de API de tu cuenta de Fish Audio, luego quita `FISH_API_KEY` y `fish-key.txt`.

### El permiso mínimo

El código no necesita más que una clave para el uso único de cada servicio: una clave de Gemini que llegue al WebSocket de Gemini Live (el modelo `gemini-3.5-transcribe-live` por defecto) y una clave de Fish Audio que pueda llamar al texto a voz. Crea cada clave solo para este mod, nunca reutilices una clave de otro proyecto, y restríngela a la única API donde tu proveedor te deje restringir una clave. El nivel gratuito basta para empezar. La nota del autor sobre el nivel de Gemini, en `docs/project/PROJECT.md`: pasar al nivel de pago "se hace en Google activando la facturación", y la app no sabe ni muestra en qué nivel estás.

## Constrúyelo con Claude

Pídele a Claude un pequeño programa que lea un secreto de dos sitios y lo envíe a un solo host. La idea que debe acertar es que el secreto nunca llegue a la página, a un registro ni a otro host.

### Un prompt que puedes usar

El siguiente prompt se escribió para esta guía como sugerencia. No es el prompt del autor.

> En el proceso principal de mi app de Electron, añade una función `readSetting` que devuelva una clave de API de una variable de entorno `EXAMPLE_API_KEY`, o si no la primera línea de `example-key.txt` en una carpeta de estado (quita un BOM y toma solo la primera línea), y solo cuando coincida con `^[A-Za-z0-9._-]{20,200}$`. Léela en cada petición, no al arrancar. Llama a `https://api.example.com/v1/speak` con ella como cabecera `Bearer` y `redirect: 'error'`. Acepta un endpoint alternativo mediante `EXAMPLE_ENDPOINT` solo cuando sea `http://127.0.0.1:<port>` o `http://localhost:<port>`. Nunca pases la clave a la página mediante el preload, y filtra `EXAMPLE_API_KEY` de cualquier shell que arranque la app. Añade pruebas para el archivo, el entorno, una clave mal formada, un endpoint alternativo remoto y una redirección.

### Qué revisar en la respuesta de Claude

1. La clave se lee en el proceso principal, en cada llamada, y ninguna función del preload la devuelve.
2. Una clave que no coincide con la forma se trata como ausente, nunca se envía.
3. `redirect: 'error'` está fijado, así que la cabecera nunca sigue una redirección.
4. El endpoint alternativo rechaza todos los hosts salvo los locales.
5. El nombre de la clave se filtra del entorno de un shell hijo, y el archivo de la clave está en `.gitignore`.

Si una comprobación falla, dile a Claude lo que ves: "se aceptó una URL remota en la variable del endpoint y la clave iría allí".

### Cómo lo pidió el autor

Esta quedó registrada en parte. `docs/project/PROJECT.md` y los registros de `odd/tasks/` guardan las palabras del autor sobre las claves.

#### Registrado: la restricción y el nivel

Las restricciones del proyecto en `docs/project/PROJECT.md`:

> "Claude Code usa la suscripción, sin API key de Anthropic; el dictado usa una clave de la Gemini API y la lectura una de Fish Audio."

La misma lista pide "Aprobar por voz exige una palabra de confirmación distinta y leer en voz alta qué se aprueba" e "Ignora el audio de fondo".

La idea sobre el nivel, tal como la guarda `PROJECT.md`:

> "Gemini API empieza en el nivel gratuito; pasar al pago se hace en Google activando la facturación. La app no sabe ni muestra en qué nivel está."

El registro de la entrada de voz (`odd/tasks/voice-input.md`, S3) repite la primera restricción, y sus suposiciones dicen que la clave la lee el proceso principal, y "Without a key, the window says so and nothing is sent." (Sin clave, la ventana lo dice y no se envía nada.)

#### Registrado: por qué la ventana tiene una clave

El mensaje del commit `5d443e4` (2026-12-13) dice por qué: "The hub's token is every session's and sits in hub.json, so a session that read it could answer its own permissions. The window now registers a key of its own, kept encrypted for the user, and the hub refuses the window's routes without it. The mod's guard also covers the mods' store, where the token is kept." (El token del hub es de todas las sesiones y está en hub.json, así que una sesión que lo leyera podría responder a sus propios permisos. La ventana ahora registra una clave propia, guardada cifrada para el usuario, y el hub rechaza las rutas de la ventana sin ella. La guarda del mod también cubre el almacén de los mods, donde se guarda el token.)

#### Reconstrucción a partir del historial de commits

- `dc04745` (2026-12-04) "fix(app): accept Google's AQ. API keys and keep key files out of git" (aceptar las claves de API AQ. de Google y mantener los archivos de claves fuera de git).
- `1e24b78` (2026-12-04) "fix(app): never follow a redirect with the Gemini key" (no seguir nunca una redirección con la clave de Gemini).
- `b8eab16` (2026-12-04) "feat(app): read aloud with Fish Audio, free model first and the paid one as fallback" (leer en voz alta con Fish Audio, modelo gratuito primero y el de pago como respaldo).
- `618e458` y `0f0045b` (2026-12-12) mantienen los secretos de la ventana, y luego la clave de Fish Audio, fuera del shell de la terminal.
- `21bb12d` y `5d443e4` (2026-12-13) firman las peticiones del mod, y luego añaden la clave de la ventana.
- `d4566c0` y `6e73de5` (2026-12-13, 2026-12-14) añaden las dos peticiones a Haiku de cada turno.

## Código de referencia

Estos extractos se citan tal cual de [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT).

De `app/voice/speech.cjs`, cómo se lee un ajuste, primero el entorno y luego un archivo:

```js
function readSetting({ env, stateDir, name, file, shape }) {
  const fromEnv = env[name]?.trim()
  if (fromEnv && shape.test(fromEnv)) return fromEnv
  const fromFile = firstLine(stateDir, file)
  return fromFile && shape.test(fromFile) ? fromFile : undefined
}
```

Del mismo archivo, la petición que nunca sigue una redirección:

```js
headers: { 'content-type': 'application/json', authorization: `Bearer ${key}`, model },
body: JSON.stringify({ text, format: 'mp3', ...(voice ? { reference_id: voice } : {}) }),
// Never follow a redirect: the key's header would go with it.
redirect: 'error',
```

Del mismo archivo, el único endpoint alternativo que se acepta:

```js
const LOCAL_ENDPOINT = /^http:\/\/(127\.0\.0\.1|localhost):\d{1,5}(\/[^?#\s@]*)?$/
```

De `app/terminal.cjs`, los secretos que se dejan fuera del shell:

```js
const shellEnv = (env) =>
  Object.fromEntries(
    Object.entries(env).filter(([key]) => !/^(GEMINI_API_KEY|FISH_API_KEY|MASTERMIND_)/i.test(key)),
  )
```

Los archivos de claves están listados en el `.gitignore` del repositorio como `gemini-key.txt` y `fish-key.txt`.

## Errores comunes y cómo probarlo

- **Poner una clave en la página.** La página corre aislada y llega a la voz solo mediante llamadas del preload. Dale audio y texto, nunca la clave.
- **Seguir una redirección con una cabecera.** `redirect: 'error'` no cuesta nada y cierra el agujero.
- **Aceptar cualquier endpoint del entorno.** Un valor alternativo que acepta una URL remota envía la clave allí. Acepta solo `127.0.0.1` y `localhost`.
- **Arrancar un shell hijo con todo el entorno.** Filtra los secretos.
- **Usar el token como prueba de una persona.** Toda sesión lo lee. Las respuestas a permisos necesitan una clave que solo tiene la ventana.
- **Hacer commit de archivos de claves.** `gemini-key.txt` y `fish-key.txt` están en el `.gitignore` del repositorio. Mantén tus propios archivos de claves fuera de git del mismo modo.
- **Creer que borrar un archivo revoca una clave.** Revócala primero en el proveedor.

Para probarlo, `node --test --test-timeout=8000 hub/server.test.mjs` ejecuta las comprobaciones de firma y de clave del hub, y `node --test --test-timeout=8000 app/test/*.test.mjs` ejecuta las pruebas de clave, voz, Gemini y terminal de la ventana. El lado del mod corre con `claude plugin test .`, que cubre `hooks/hmac.test.ts`. Las pruebas de la ventana incluyen `app/test/window-key.test.mjs`, `gemini.test.mjs` y `speech.test.mjs`. A mano: con el altavoz silenciado y sin claves fijadas, pide algo. No debería salir nada salvo el propio tráfico de Claude, y "Narsil" debería decir que falta la clave de Gemini.

## Para ir más lejos

- La guía [9](/es/mods/mastermind/dictation/) y la guía [10](/es/mods/mastermind/reading-aloud/) son las dos funciones que usan las claves.
- La guía [11](/es/mods/mastermind/approving-by-voice/) explica por qué un "Confirmo" aislado aprueba solo lo que se acaba de leer.
- Mueve las claves de archivos al almacén de credenciales de Windows. ¿Qué parte de la ventana las leería?
- Pon las peticiones a Haiku tras un interruptor para quien no quiera una llamada más por turno.
