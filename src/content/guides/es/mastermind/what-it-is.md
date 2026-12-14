---
title: Qué es Narsil Mastermind
description: 'Las tres partes de Narsil Mastermind (el mod, el hub y la ventana), cómo instalarlo y cuáles de los mods anteriores del autor reemplaza.'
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

## Qué hace

Narsil Mastermind es un asistente de voz para Claude Code, para una sola persona en Windows. Las primeras líneas del README dicen para qué sirve: desde una ventana orquesta el trabajo entre repositorios, facilita proyectos, y aprueba permisos y responde las preguntas de Claude por voz. Todo el trabajo sigue ocurriendo en Claude Code, con tu suscripción de Claude. Mastermind no añade ningún modelo propio para el trabajo y no pide una clave de API de Anthropic.

Tiene tres partes, y la tabla de estructura del README dice dónde vive cada una:

| Parte      | Dónde                       | Qué hace                                                                                                                 |
| ---------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| El mod     | `.claude-plugin/`, `hooks/` | Corre dentro de cada sesión de Claude Code y la informa, espera tu decisión en permisos y preguntas, envía lo que dices. |
| El hub     | `hub/server.mjs`            | Un servidor local por ordenador, solo en `127.0.0.1`. Los mods le informan y la ventana lee de él.                       |
| La ventana | `app/`                      | Una app de Electron: el mapa mental en vivo, los paneles, el chat, una tarjeta por cada permiso o pregunta, y la voz.    |

Las guías siguientes las recorren una a una: [el hub](/es/mods/mastermind/the-hub/), [los informes de sesión](/es/mods/mastermind/session-reports/) (lo que envía el mod) y [la ventana](/es/mods/mastermind/the-window/). El resto de la ruta cubre las funciones que se apoyan en ellas: el [mapa mental](/es/mods/mastermind/mind-map/), el [chat](/es/mods/mastermind/chat-and-prompts/), los [permisos y preguntas](/es/mods/mastermind/permissions-and-questions/), la voz ([el oído](/es/mods/mastermind/the-ear/), el [dictado](/es/mods/mastermind/dictation/), la [lectura en voz alta](/es/mods/mastermind/reading-aloud/), [aprobar con la voz](/es/mods/mastermind/approving-by-voice/)), los [proyectos](/es/mods/mastermind/projects/), el [orquestador](/es/mods/mastermind/orchestrator/), el [plan y los avisos](/es/mods/mastermind/plan-and-warnings/), las [vulnerabilidades](/es/mods/mastermind/vulnerabilities/), los [niveles y el ánimo de Narsil](/es/mods/mastermind/narsil-levels-and-mood/) y las [claves y la privacidad](/es/mods/mastermind/keys-and-privacy/).

### Qué reemplaza

Mastermind lleva ahora las funciones de los mods anteriores del autor, que están retirados. Las reglas del orquestador (`/orquestar`) y el facilitador de proyectos (`/idea`) están en las guías del [orquestador](/es/mods/mastermind/orchestrator/) y de los [proyectos](/es/mods/mastermind/projects/). El mapa mental, las vulnerabilidades, los niveles de Narsil, la lista de conversaciones y el oyente de la voz están en las guías del [mapa mental](/es/mods/mastermind/mind-map/), las [vulnerabilidades](/es/mods/mastermind/vulnerabilities/), los [niveles y el ánimo de Narsil](/es/mods/mastermind/narsil-levels-and-mood/) y [el oído](/es/mods/mastermind/the-ear/).

Si un mod anterior que también ofrece `/idea` y `project_mode` sigue instalado junto a Mastermind, los dos responden a los mismos comandos. Desinstálalo.

## Cómo funciona por dentro

### Una sesión, un mod, un hub

Cada conversación de Claude Code carga el mod. El mod no dibuja nada. Envía al hub lo que ocurre en su sesión y aplica lo que el hub le devuelve. La ventana nunca habla con Claude Code; habla con el hub. Esa separación es todo el diseño:

```text
Sesión de Claude Code ──(mod)──▶ hub en 127.0.0.1 ◀── ventana (Electron)
   muchas                        uno por ordenador        una
```

Como el hub es un solo proceso por ordenador, una ventana puede mostrar todas las conversaciones a la vez, y una conversación sigue funcionando cuando la ventana está cerrada.

### Qué hace el mod en cada sesión

El README lo enumera, y los encabezados valen como mapa de funciones. Cada sesión:

- arranca el hub si no está levantado, e informa de la sesión cada 5 segundos;
- convierte cada llamada a una herramienta en una operación sobre el mapa mental de la sesión;
- alimenta el chat con tus mensajes y las respuestas de Claude;
- espera tu sí o tu no en permisos y preguntas mientras la ventana está abierta;
- envía los prompts que dictas, como si los hubieras escrito;
- informa de lo que lee el panel de Avisos: límites de uso, el estado del informe, las comprobaciones de los pull requests.

### Instalación

El README da una línea, para ejecutar en Claude Code, en Windows, con Node.js instalado:

```text
/plugin install narsil-mastermind --marketplace davshn/narsil-mastermind
```

Eso te da el mod y el hub. La ventana es un paso aparte: necesita Electron, node-pty y xterm.js instalados una vez junto al mod, y luego arrancarla.

```text
cd app
npm install
npm start
```

El README añade que si npm deja fuera el binario de Electron, `node node_modules/electron/install.js` lo descarga. Una conversación de la app de Claude abre la ventana por sí sola cuando Electron está instalado junto al mod; la [guía de la ventana](/es/mods/mastermind/the-window/) dice cuándo. Para comprobar la instalación, escribe `/mastermind` en una sesión: responde si el hub está levantado.

### Solo Windows

El mod arranca el hub con PowerShell, la ventana lee la pantalla en la que está la app de Claude con un script de PowerShell, y la voz usa el reconocedor de voz de Windows. El código lo comprueba: `hooks/hub.ts` vuelve sin arrancar nada a menos que el `OS` del entorno sea `Windows_NT`. El resumen del proyecto lo dice con sus propias palabras: "Solo yo, en mi PC con Windows".

### Quién decide qué

El README y el resumen fijan las reglas que dan forma a lo que verás en las demás guías:

- Aprobar por voz "exige una palabra de confirmación distinta y leer en voz alta qué se aprueba".
- El hub es local, y rechaza toda petición sin su token.
- El orquestador nunca hace push, abre un pull request ni fusiona sin ti.

## Constrúyelo con Claude

El ejercicio útil de esta primera guía es el esqueleto: un plugin de Claude Code que se carga en cada sesión. Pídele a Claude la versión más pequeña del mod y lee la respuesta contra los propios archivos de manifiesto de Mastermind.

### Un prompt que puedes usar

El siguiente prompt se escribió para esta guía como sugerencia. No es el prompt del autor.

> Crea un plugin de Claude Code llamado `my-assistant` en la carpeta `E:\Projects\my-assistant`. Necesita `.claude-plugin/plugin.json` (nombre, versión, descripción, autor, licencia MIT), un `.claude-plugin/marketplace.json` que liste el plugin con `"source": "./"`, y un `hooks/hooks.json` que cargue un módulo, `./register.tsx`. El módulo registra un comando slash `/my-assistant` que responde una línea de texto. Antes de escribir nada, consulta la skill `plugin-authoring` para la API exacta de hooks y comandos; no inventes llamadas. Luego muéstrame cómo instalarlo desde el marketplace local y cómo ejecutar su prueba con `claude plugin test .`.

### Qué revisar en la respuesta de Claude

1. El manifiesto del plugin y el archivo del marketplace son dos archivos distintos, y la entrada del marketplace apunta a la carpeta del plugin con `"source": "./"`.
2. `hooks/hooks.json` lista los módulos bajo una clave `modules` y el comando se registra en `session.start`, no al importar.
3. La respuesta del comando slash vuelve como `{ text }`, igual que lo hace `/mastermind` en Mastermind.
4. Nada necesita red, clave ni servidor para esta primera versión.
5. El comando de instalación nombra un marketplace, como en `--marketplace owner/repo`, y Claude no se inventa opciones.

Si algo no va bien, di lo que viste: "el comando aparece dos veces en la lista", y deja que Claude lo rastree.

### Cómo lo pidió el autor

Esta sí quedó registrada. `docs/project/PROJECT.md` en narsil-mastermind guarda el resumen del proyecto que el autor escribió con el facilitador. El problema:

> "El trabajo está repartido en tres piezas: narsil-boss orquesta desde una conversación de texto, narsil-idea facilita proyectos desde otro mod, y la voz depende de que la app de Claude esté al frente. No puedo dirigir varias conversaciones ni aprobar permisos sin tocar el mouse."

Y el objetivo:

> "Una sola app de escritorio de asistente de voz que reemplaza a narsil-boss y a narsil-idea: orquesta con las reglas de narsil-boss (...), facilita proyectos con las acciones de narsil-idea (...), escucha siempre, aprueba por voz los permisos y responde las preguntas de Claude. Todo el trabajo sigue ocurriendo en Claude Code con mi suscripción."

Los puntos suspensivos marcan listas entre paréntesis que se dejaron fuera aquí.

El plan del resumen tiene diez pasos numerados, desde el paso 1, "Repo y esqueleto: repo narsil-mastermind con tres partes: el mod, el hub y la app Electron", hasta el último paso, que retira los mods anteriores.

#### Reconstrucción a partir del historial de commits

Los primeros commits (2026-12-03) muestran el esqueleto entrando como lo describe el resumen: `9e8e71c` "chore: initial commit" (commit inicial), `a49e294` "feat: add mod, hub and window skeleton" (añadir el esqueleto del mod, el hub y la ventana) y `9515e24` "chore: add MIT license" (añadir la licencia MIT). El hub, el mod y la ventana llegan después como pull requests separados.

## Código de referencia

Estos son los manifiestos reales, citados tal cual de [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT).

`.claude-plugin/plugin.json`:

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

`.claude-plugin/marketplace.json`:

```json
{
  "name": "narsil-mastermind",
  "description": "Narsil Mastermind, a voice assistant for Claude Code",
  "owner": { "name": "Davshn" },
  "plugins": [{ "name": "narsil-mastermind", "source": "./" }]
}
```

`hooks/hooks.json`:

```json
{ "modules": ["./register.tsx"] }
```

Todo lo que hace el mod cuelga de ese único módulo, `hooks/register.tsx`, que a su vez registra el facilitador de proyectos, el orquestador y los avisos propios de Claude. La entrada `types` apunta a un `types/index.d.ts` local, de modo que un editor conoce la API del motor mientras escribes hooks.

## Errores comunes y cómo probarlo

- **Esperar la ventana tras la línea de instalación.** La línea de instalación da el mod y el hub. La ventana necesita `npm install` y `npm start` en `app/` una vez, salvo que una conversación de la app de Claude la abra por ti.
- **Ejecutarlo en otro sistema.** El hub y la ventana arrancan con PowerShell; en cualquier cosa que no sea Windows el mod no los arranca.
- **Instalar los mods antiguos al lado y quedarse con los dos.** Si un mod anterior que también ofrece `/idea` y `project_mode` sigue instalado, los dos responden. Desinstala uno.
- **Pensar que la ventana es donde ocurre el trabajo.** No lo es. Cerrarla no detiene una sesión; solo hace que los permisos y las preguntas vuelvan al aviso habitual de Claude Code.

Para probarlo: en una sesión de Claude Code escribe `/mastermind`. Con el hub levantado responde "Narsil Mastermind: the hub is up at 127.0.0.1:47290." Cuando está caído dice que se vuelve a arrancar en el siguiente latido. Las pruebas del propio mod se ejecutan con `claude plugin test .` en el repositorio.

## Para ir más lejos

- Lee `docs/project/PROJECT.md` de principio a fin. Es un ejemplo trabajado de registro de proyecto: resumen, ideas con su estado (hecha, descartada, abierta), plan y próximos pasos.
- La guía siguiente, [el hub](/es/mods/mastermind/the-hub/), explica el proceso con el que habla todo lo demás: su puerto, su token y por qué rechaza casi todas las peticiones.
