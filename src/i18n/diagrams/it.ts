import type { DiagramCopy } from '../index'

export const itDiagrams: DiagramCopy = {
  stages: {
    mods: [
      { title: 'I file', text: 'Tre piccoli file e la funzione che registra gli hook.' },
      { title: 'L’oggetto $', text: 'Come la mod raggiunge lo schermo, lo storage e la rete.' },
      { title: 'Eseguire e testare', text: 'Installarla, ricaricarla, validarla e testarla.' },
      { title: 'Dove si vede', text: 'Il terminale, l’app desktop, VS Code e il mobile.' },
      {
        title: 'Riusare con cura',
        text: 'Cosa chiede la licenza MIT quando riusi codice di Narsil.',
      },
    ],
    mastermind: [
      { title: 'I pezzi', text: 'La mod, l’hub locale e ciò che ogni sessione riferisce.' },
      { title: 'La finestra', text: 'La mappa mentale in diretta, i pannelli e la chat.' },
      { title: 'La tua voce', text: 'Permessi e domande, dettatura, lettura, approvazione.' },
      { title: 'Pianificare il lavoro', text: 'Progetti, orchestratore, Piano e Avvisi.' },
      { title: 'Sorvegliare', text: 'Vulnerabilità, livelli e umori di Narsil.' },
      { title: 'Proteggerlo', text: 'Ogni chiave, dove vive e cosa lascia il tuo PC.' },
    ],
    android: [
      { title: 'Cos’è', text: 'Un’app che unisce claude.ai e gli avvisi di Narsil.' },
      {
        title: 'Ospitare Claude',
        text: 'Una WebView, gli script della pagina e dove va ogni link.',
      },
      { title: 'Dentro la pagina', text: 'La banda e il menu laterale con i tuoi limiti.' },
      { title: 'L’aspetto', text: 'I colori di Narsil, chiari di giorno e scuri di notte.' },
      { title: 'Avvisi', text: 'Notifiche native da ntfy, sigillate con la tua chiave.' },
    ],
    watch: [
      { title: 'Cos’è', text: 'I tuoi limiti e le conversazioni su un orologio Wear OS.' },
      { title: 'Leggere lo stato', text: 'Il topic ntfy della mod, letto e aperto.' },
      { title: 'Sul quadrante', text: 'Un tile con due anelli e una complicazione.' },
      {
        title: 'L’app',
        text: 'Ogni conversazione, la configurazione e l’aggiornamento ogni 15 minuti.',
      },
    ],
  },
}
