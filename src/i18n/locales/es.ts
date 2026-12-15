import { esDiagrams } from '../diagrams/es'

import type { TranslationShape } from '../index'

export const es: TranslationShape = {
  meta: {
    siteName: 'Narsil Workshop',
    title:
      'Narsil Workshop — crea Narsil Mastermind, un asistente de voz para Claude Code, con Claude',
    description:
      'Guías gratuitas, paso a paso, para crear mods de Claude Code con Claude, y Narsil Mastermind: una ventana con un mapa en vivo del trabajo de Claude, un hub local, proyectos, un orquestador y aprobaciones por voz.',
  },
  common: {
    skipToContent: 'Ir al contenido',
    toggleTheme: 'Cambiar tema',
    language: 'Idioma',
    mainNavigation: 'Navegación principal',
  },
  nav: {
    mods: 'Fundamentos de mods',
    routes: 'Rutas de aprendizaje',
    tools: 'Herramientas',
    support: 'Apoya el proyecto',
  },
  footer: {
    description:
      'Guías gratuitas para crear mods de Claude Code y Narsil Mastermind con Claude, y para entender lo que construiste.',
    donate: 'Invítame un café',
    support: 'Gratis, sin anuncios y sin registro.',
    trademark:
      'Claude y Claude Code son marcas de Anthropic, PBC. Este proyecto no está afiliado ni respaldado por Anthropic.',
    privacy: 'Este sitio no tiene analítica y nunca te pide tokens ni claves.',
    license:
      'Código del sitio y de los ejemplos: MIT. Texto de las guías: CC BY-SA 4.0. Código citado de Narsil Mastermind y Narsil para Android: MIT; de Narsil y Narsil Watch: GPL-3.0-or-later.',
  },
  home: {
    headline: 'Crea Narsil Mastermind, un asistente de voz para Claude Code, paso a paso',
    subheadline:
      'Aprende cómo funciona Narsil Mastermind y constrúyelo con Claude: un mod en cada sesión, un hub local y una ventana con un mapa en vivo del trabajo de Claude, tus proyectos, un orquestador y permisos que apruebas con la voz.',
    cta: 'Ver las rutas',
    fundamentalsCta: 'Empieza por los fundamentos',
    heroAlt: 'Narsil, un pequeño dragón marino, saludando',
    states: {
      title: 'Lo que Narsil te dice de un vistazo',
      subtitle:
        'Cada conversación de la ventana tiene su propio estado y su color, y Narsil representa la que estás mirando, así sabes qué está haciendo Claude sin leer la terminal.',
      items: [
        { label: 'Trabajando', text: 'Claude está leyendo, editando o ejecutando comandos.' },
        { label: 'Te necesita', text: 'Claude hizo una pregunta o espera un permiso.' },
        { label: 'Terminada', text: 'El turno terminó. Es momento de revisar qué cambió.' },
        { label: 'Error', text: 'Una herramienta falló o el turno se detuvo con un error.' },
      ],
    },
    showcase: {
      title: 'Narsil en tu escritorio, tu móvil y tu muñeca',
      subtitle:
        'La ventana de Narsil Mastermind sigue a Claude en tu computadora. Dos apps experimentales llevan a Narsil a tu móvil y a tu muñeca, con el estado que el mod de Narsil publica en tu tema privado de ntfy.sh.',
      items: [
        {
          title: 'Narsil Mastermind',
          text: 'La ventana en tu computadora: el mapa en vivo del trabajo de Claude con Narsil en el centro, Brief e Ideas a la izquierda, Conversaciones, Plan y Warnings a la derecha, y el chat debajo, con el micrófono para dictar y el altavoz para su voz.',
          alt: 'La ventana de Narsil Mastermind sin sesiones abiertas: las diez estaciones del mapa alrededor de Narsil, arriba en el centro; los paneles Brief e Ideas a la izquierda; Conversaciones, Plan y Warnings a la derecha, y el chat con su cuadro de mensaje debajo.',
        },
        {
          title: 'Narsil para Android',
          text: 'Una app experimental que junta claude.ai y Narsil en Android: en el menú lateral, su nivel, tus límites de uso y los mensajes de ntfy del día; encima de la caja de texto, el estado de la conversación abierta; y sus avisos como notificaciones, incluso con la app cerrada.',
          alt: 'El menú lateral de claude.ai en un móvil Android con el bloque de Narsil: el nivel, los límites de 5 horas y de la semana, y los mensajes de ntfy del día. Los datos personales están difuminados.',
          detailAlt:
            'Una conversación de claude.ai en un móvil Android: sobre la caja de texto, la franja de Narsil muestra el estado TRABAJANDO, el contexto al 80 %, la caché a 60 min y el último evento, Usando Bash. La conversación está difuminada.',
        },
        {
          title: 'Narsil Watch',
          text: 'Una app experimental para Wear OS: Narsil con su nivel, tus límites de Claude con su reinicio y, debajo, cada conversación abierta con su estado. Un tile y una complicación llevan los mismos límites a la esfera.',
          alt: 'La app Narsil Watch en una pantalla redonda de Wear OS: Narsil en el nivel 28 con 130 de 2800 XP, y los límites de Claude, el de 5 horas al 1 % con su hora de reinicio y el semanal al 5 %.',
        },
      ],
      note: 'La captura de la ventana es real, tomada sin sesiones abiertas. Las capturas del móvil y del reloj son reales, con los datos personales difuminados. El arte de Narsil viene de davshn/narsil-pet (GPL v3); sus animaciones se hacen en davshn/narsil-mastermind.',
    },
    aboutTitle: '¿Qué es Narsil Mastermind?',
    about: [
      'Narsil Mastermind es un asistente de voz para Claude Code, para una sola persona en Windows. Un mod corre en cada sesión de Claude Code y informa a un pequeño hub en tu propio PC, y una ventana lo muestra todo: un mapa en vivo del trabajo de Claude con Narsil en su núcleo, el chat, tus proyectos, el plan, los avisos, las vulnerabilidades y una tarjeta por cada permiso o pregunta que te espera. Di “Narsil” para dictar y “Confirmo” para aprobar lo que acaba de leer en voz alta.',
      'Aquí no solo lo vas a instalar: vas a construir tu propia versión junto con Claude. Cada guía explica una parte con palabras sencillas, te da un prompt para pedírsela a Claude y te muestra cómo comprobar que lo que construyó Claude es correcto. El código está para leerlo y compararlo, no para copiarlo.',
    ],
    repoCta: 'Ver {repo} en GitHub',
    routesTitle: 'Tres rutas de aprendizaje',
    routes: [
      {
        title: 'Narsil Mastermind',
        description:
          'Crea con Claude un asistente de voz para Claude Code: un mod en cada sesión, un hub local, una ventana con un mapa mental en vivo, chat y paneles, proyectos, un orquestador, vulnerabilidades, los niveles y ánimos de Narsil y permisos que apruebas con la voz.',
      },
      {
        title: 'Narsil para Android',
        description:
          'Experimental: mira cómo está hecha la app que junta claude.ai y los avisos de Narsil en tu móvil: una WebView con la franja de la conversación, el menú lateral con tus límites, los colores de Narsil, avisos nativos desde ntfy y cifrado.',
      },
      {
        title: 'Narsil Watch',
        description:
          'Experimental: mira cómo está hecha la app para Wear OS que pone tus límites de Claude y tus conversaciones abiertas en tu muñeca: el estado que lee de ntfy, un tile con dos anillos, una complicación y la app.',
      },
    ],
    guide: {
      hello:
        '¡Hola! Soy Narsil. Vivo en el corazón de tu ventana de Mastermind y te digo qué está haciendo Claude. Hoy me construyes tú.',
      statusDetail: 'editando src/hooks.ts',
      startText:
        'Los tres archivos de un mod, sus hooks y el objeto $: la base de cada prompt que viene después.',
      routes:
        'Empieza por los fundamentos. Después elige a dónde vamos: las rutas se pueden hacer en cualquier orden.',
      showcase: 'Esto también lo puedes construir tú, con Claude, una guía a la vez.',
    },
    apps: {
      badge: 'Experimental',
      title: 'Narsil en tu móvil y en tu muñeca',
      text: 'Narsil también sale del PC. Dos apps de código abierto leen lo que el mod de Narsil publica en tu tema privado de ntfy.sh, para que sigas a Claude cuando estás lejos del escritorio.',
      android: {
        title: 'Narsil para Android',
        text: 'claude.ai dentro de una app, con los colores de Narsil, su franja encima de la caja de texto y tus límites en el menú lateral. Sus avisos llegan como notificaciones nativas, incluso con la app cerrada, y pueden ir cifrados con una clave que solo tienen tu PC y tu móvil.',
        cta: 'Cómo está hecha la app de Android',
      },
      watch: {
        title: 'Narsil Watch',
        text: 'Un tile de Wear OS con tus límites de 5 horas y semanal como dos anillos y Narsil en el centro, una complicación para cualquier esfera y la lista de tus conversaciones abiertas. Sin servidor y sin token de Claude.',
        cta: 'Cómo está hecha la app del reloj',
      },
      note: 'Las dos son experimentales. Narsil para Android se apoya en la estructura de la página de claude.ai y no en una API pública, así que una actualización de Claude puede romperla. Narsil Watch solo muestra lo que el mod publica cuando termina un turno mientras estás fuera, y se actualiza cada 15 minutos. Las dos se instalan desde su código fuente y solo hablan con claude.ai (la de Android), ntfy.sh y GitHub, para los dibujos de Narsil.',
    },
    anduril: {
      title: '¿Buscas el bot de escritorio de Narsil?',
      text: 'El bot de escritorio ahora forma parte de Anduril, un mod aparte del mismo autor. Sus guías están en anduril.davshn.tech.',
      cta: 'Leer las guías del bot',
    },
  },
  mods: {
    title: 'Fundamentos de mods',
    description:
      'Las ideas que necesitas antes de crear un mod de Claude Code con Claude: de qué está hecho un mod, el objeto $, cómo instalar y probar un mod, dónde se ejecuta y qué pide la licencia MIT de Narsil Mastermind cuando reutilizas su código.',
    intro: [
      'Antes de pedirle a Claude que construya un mod, conviene conocer las piezas que comparten todos los mods: tres archivos pequeños, una función que registra hooks (funciones que se ejecutan cuando pasa algo en Claude Code) y el objeto $, que llega a todo lo que está fuera del mod. Con estas ideas puedes escribir prompts claros y comprobar lo que te entrega Claude.',
      'Lee estas guías en orden. Cada una explica una idea, te da un prompt para probarla con Claude, recorre el código que Claude debería producir y termina con una forma de comprobar que funciona.',
    ],
    listTitle: 'Las guías',
    startCta: 'Empieza la primera guía',
    stages: esDiagrams.stages.mods,
  },
  mastermind: {
    title: 'Narsil Mastermind',
    description:
      'Crea con Claude un asistente de voz para Claude Code, parte a parte: qué hace cada una, cómo funciona, el prompt para pedírsela a Claude y el código para leer y comparar con lo que escribió Claude.',
    intro: [
      'Narsil Mastermind tiene tres partes: un mod que corre en cada sesión de Claude Code, un hub en tu propio PC al que informan los mods y una ventana que lo muestra todo y escucha tu voz. Cada guía explica una funcionalidad: qué hace por ti, la idea que hay detrás y el prompt con el que Claude la construye.',
      'Cuando la petición original quedó registrada, la guía la cita palabra por palabra, para que veas cómo habló el autor con Claude. El código que sigue es una referencia: léelo para entender el resultado y para comprobar lo que Claude escribió para ti.',
    ],
    listTitle: 'Las guías',
    startCta: 'Empieza la primera guía',
    stages: esDiagrams.stages.mastermind,
  },
  android: {
    title: 'Narsil para Android',
    description:
      'Cómo está hecha la app experimental que junta claude.ai y los avisos de Narsil en Android: la WebView, la franja de la conversación, el menú lateral, los colores, el servicio de avisos y el cifrado.',
    intro: [
      'Narsil para Android es una app de código abierto que abre la app web real de claude.ai en una WebView, la viste con los colores de Narsil, le añade su franja y su bloque del menú lateral, y convierte los avisos del mod de Narsil en notificaciones nativas. Cada guía explica una de sus partes: qué hace, cómo funciona y cómo pedirle a Claude que la construya.',
      'Es experimental: depende de la estructura de la página de claude.ai, no de una API pública, así que una actualización de Claude puede romperla. Su código es público con licencia MIT, así que las guías lo citan y enlazan cada archivo.',
    ],
    listTitle: 'Las guías',
    startCta: 'Empezar la primera guía',
    stages: esDiagrams.stages.android,
  },
  watch: {
    title: 'Narsil Watch',
    description:
      'Cómo está hecha la app experimental para Wear OS que pone tus límites de Claude y tus conversaciones abiertas en tu muñeca: el estado de ntfy, el tile, la complicación y la app.',
    intro: [
      'Narsil Watch es una app de código abierto para Wear OS que lee el estado que el mod de Narsil publica en tu tema privado de ntfy.sh y lo muestra en tres sitios: un tile con dos anillos para tus límites, una complicación para cualquier esfera y una app con cada conversación abierta. Cada guía explica una de sus partes y cómo pedirle a Claude que la construya.',
      'Es experimental: solo sabe lo que el mod publica cuando termina un turno mientras estás lejos del PC, y se actualiza cada 15 minutos. Su código es público con licencia GPL v3, así que las guías lo citan y enlazan cada archivo.',
    ],
    listTitle: 'Las guías',
    startCta: 'Empezar la primera guía',
    stages: esDiagrams.stages.watch,
  },
  guide: {
    breadcrumbLabel: 'Ruta de navegación',
    stepOf: 'Guía {current} de {total}',
    updated: 'Actualizada',
    verifiedWith: 'Comprobada con Claude Code {version}',
    sourcesTitle: 'Para ir más lejos: cómo lo hace el mod real',
    sourcesIntro:
      'Estos archivos forman parte de los proyectos originales. Léelos para ver cómo resuelve el proyecto real el mismo problema. El código citado en esta página sale de ellos y conserva su licencia: {license}.',
    pathNavLabel: 'Guías de esta ruta',
    tocTitle: 'En esta página',
    pagerLabel: 'Guía anterior y siguiente',
    previous: 'Anterior',
    next: 'Siguiente',
    backToPath: 'Todas las guías de esta ruta',
    summaryTitle: 'En esta ruta',
    guideCount: '{count} guías',
    readingMinutes: 'Unos {value} min de lectura',
    readingHours: 'Unas {value} h de lectura',
    guideMinutes: '{value} min',
    stagesTitle: 'La ruta de un vistazo',
    stageGuide: 'Guía {number}: {title}',
    coffeeTitle: '¿Te ha servido esta guía?',
    coffeeText:
      'Todas las guías son gratuitas. Si esta te ha ahorrado tiempo, puedes invitarme un café.',
    coffeeCta: 'Invítame un café',
  },
  tools: {
    title: 'Herramientas',
    description:
      'Herramientas pequeñas que corren en tu navegador y te ayudan a entender las guías: prueba las reglas de Narsil Mastermind con tus propios valores antes de pedirle a Claude que las construya.',
    intro:
      'Cada herramienta ejecuta una regla de Narsil Mastermind para que la pruebes con tus propios valores. Cuando entiendas la regla, podrás describírsela con claridad a Claude y comprobar que lo que construya se comporta igual.',
    privacy:
      'Todo corre en tu navegador. Nada de lo que escribas sale de esta página ni entra en un enlace.',
    open: 'Abrir la herramienta',
    xp: {
      title: 'Calculadora de XP',
      description:
        'Cuenta turnos terminados, pruebas que pasan y subagentes terminados para ver la XP, el nivel y la etapa que alcanza Narsil en Narsil Mastermind, y cuánto falta para la siguiente.',
      intro:
        'Narsil gana 10 XP por cada turno terminado, 5 por cada ejecución de pruebas que pasa y 3 por cada subagente que termina. Cada nivel pide 100 XP más que el anterior, y cinco etapas cambian su aspecto.',
      guideText: 'Cómo gana experiencia y crece Narsil',
      turnsLabel: 'Turnos terminados',
      testsLabel: 'Pruebas que pasan',
      agentsLabel: 'Subagentes terminados',
      resultLabel: 'Dónde está Narsil',
      total: '{xp} XP en total.',
      level: 'Nivel {level} · {into}/{needed} XP',
      stage: 'Etapa {stage} de {stages}.',
      nextStage:
        'La etapa {stage} empieza en el nivel {level}: faltan {xp} XP, unos {turns} turnos terminados más.',
      grown: 'Narsil ya creció del todo: la etapa 5 es la última.',
    },
    cache: {
      title: 'Reloj de caché',
      description:
        'Elige suscripción o clave de API y los minutos desde la última petición para ver cuánta caché de prompt queda, como la cuenta Narsil Mastermind.',
      intro:
        'La caché de prompt dura 60 minutos con un plan de suscripción y 5 minutos con una clave de API, contados desde la última petición del último turno. Cuando se enfría, el siguiente mensaje se cobra completo. También puedes fijar otra duración a mano para probarla.',
      guideText: 'Cómo muestra Narsil Mastermind la caché de prompt',
      accountLabel: 'Cómo usas Claude Code',
      accounts: {
        plan: 'Plan de suscripción',
        api: 'Clave de API',
        custom: 'A mano',
      },
      customLabel: 'Duración de la caché (minutos)',
      elapsedLabel: 'Minutos desde la última petición',
      resultLabel: 'Caché de prompt',
      lasts: 'La caché dura {minutes} min.',
      warm: 'Caché: quedan {left} min',
      cold: 'Caché fría: el próximo mensaje se cobra completo',
    },
  },
  support: {
    title: 'Apoya Narsil Workshop',
    description:
      'Narsil Workshop es gratuito y nunca tendrá anuncios ni precio. Si te ayuda, puedes invitarme un café para escribir más guías.',
    lines: [
      'Gracias por leer Narsil Workshop. Todas las guías son gratuitas y lo seguirán siendo: sin anuncios, sin registro y sin coste, nunca.',
      'Si una guía te ayudó a crear tu propio mod con Claude, puedes invitarme un café. Es un pago único de la cantidad que quieras, y es totalmente opcional.',
      'Cada café se convierte en más guías, prompts y herramientas para quienes quieren construir con Claude Code y entender lo que construyen.',
    ],
    donate: 'Invítame un café',
    unavailable: 'Las donaciones aún no están abiertas.',
    flow: {
      title: 'A dónde va tu café',
      steps: ['Un café', 'Tiempo para escribir y mantener guías', 'Guías gratis para todos'],
      promises: ['Sin anuncios', 'Sin registro', 'Sin analítica, nunca te pide tokens'],
    },
    about: {
      title: 'Sobre el desarrollador',
      name: 'Hernán David Figueroa',
      photoAlt: 'Foto de Hernán David Figueroa',
      bio: 'Desarrollador fullstack con más de 8 años de experiencia, especializado en pagos seguros. Trabajo en terminales POS y funciones de pago para Android e iOS en el sector fintech. Creé Narsil Mastermind y este taller para que cualquiera pueda entender y ampliar Claude Code. Vivo en Bogotá.',
      connect: 'Conectemos:',
    },
    reposTitle: 'El código fuente',
    repos: {
      mastermind: 'Narsil Mastermind, el asistente de voz para Claude Code',
      android: 'Narsil para Android, la app del móvil',
      watch: 'Narsil Watch, la app para Wear OS',
    },
    developer: {
      text: 'Creo y mantengo Narsil Mastermind y este taller por mi cuenta.',
      link: 'Ver mi perfil de desarrollador',
    },
  },
}
