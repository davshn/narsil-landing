import type { DiagramCopy } from '../index'

export const esDiagrams: DiagramCopy = {
  stages: {
    mods: [
      {
        title: 'Los archivos',
        text: 'Tres archivos pequeños y la función que registra los hooks.',
      },
      {
        title: 'El objeto $',
        text: 'Cómo el mod llega a la pantalla, al almacenamiento y a la red.',
      },
      { title: 'Ejecutar y probar', text: 'Instalarlo, recargarlo, validarlo y probarlo.' },
      { title: 'Dónde se ve', text: 'La terminal, la app de escritorio, VS Code y el móvil.' },
      {
        title: 'Reutilizar con cuidado',
        text: 'Qué pide la licencia MIT cuando reutilizas código de Narsil.',
      },
    ],
    mastermind: [
      { title: 'Las piezas', text: 'El mod, el hub local y lo que informa cada sesión.' },
      { title: 'La ventana', text: 'El mapa mental en vivo, los paneles y el chat.' },
      { title: 'Tu voz', text: 'Permisos y preguntas, dictado, lectura y aprobación.' },
      { title: 'Planear el trabajo', text: 'Proyectos, el orquestador, Plan y Avisos.' },
      { title: 'Vigilar', text: 'Vulnerabilidades, y los niveles y ánimos de Narsil.' },
      { title: 'Protegerlo', text: 'Cada clave, dónde vive y qué sale de tu PC.' },
    ],
    android: [
      { title: 'Qué es', text: 'Una app que junta claude.ai y los avisos de Narsil.' },
      {
        title: 'Alojar Claude',
        text: 'Una WebView, los scripts de la página y adónde va cada enlace.',
      },
      { title: 'Dentro de la página', text: 'La franja y el menú lateral con tus límites.' },
      { title: 'El aspecto', text: 'Los colores de Narsil, claros de día y oscuros de noche.' },
      { title: 'Avisos', text: 'Notificaciones nativas desde ntfy, selladas con tu clave.' },
    ],
    watch: [
      { title: 'Qué es', text: 'Tus límites y conversaciones en un reloj Wear OS.' },
      { title: 'Leer el estado', text: 'El tema de ntfy del mod, leído y abierto.' },
      { title: 'En la esfera', text: 'Un tile con dos anillos y una complicación.' },
      {
        title: 'La app',
        text: 'Cada conversación, la configuración y el refresco cada 15 minutos.',
      },
    ],
  },
}
