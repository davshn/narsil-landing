import { itDiagrams } from '../diagrams/it'

import type { TranslationShape } from '../index'

export const it: TranslationShape = {
  meta: {
    siteName: 'Narsil Workshop',
    title:
      'Narsil Workshop — crea Narsil Mastermind, un assistente vocale per Claude Code, con Claude',
    description:
      'Guide gratuite, passo dopo passo, per creare mod di Claude Code con Claude e Narsil Mastermind: una finestra con una mappa in diretta del lavoro di Claude, un hub locale, progetti, un orchestratore e approvazioni a voce.',
  },
  common: {
    skipToContent: 'Vai al contenuto',
    toggleTheme: 'Cambia tema',
    language: 'Lingua',
    mainNavigation: 'Navigazione principale',
  },
  nav: {
    mods: 'Basi delle mod',
    routes: 'Percorsi di apprendimento',
    tools: 'Strumenti',
    support: 'Sostieni il progetto',
  },
  footer: {
    description:
      'Guide gratuite per creare con Claude mod di Claude Code e Narsil Mastermind, e per capire ciò che hai costruito.',
    donate: 'Offrimi un caffè',
    support: 'Gratis, senza pubblicità e senza registrazione.',
    trademark:
      'Claude e Claude Code sono marchi di Anthropic, PBC. Questo progetto non è affiliato né approvato da Anthropic.',
    privacy: 'Questo sito non ha analitiche e non ti chiede mai token o chiavi.',
    license:
      'Codice del sito e degli esempi: MIT. Testo delle guide: CC BY-SA 4.0. Codice citato da Narsil Mastermind e Narsil per Android: MIT; da Narsil e Narsil Watch: GPL-3.0-or-later.',
  },
  home: {
    headline: 'Crea Narsil Mastermind, un assistente vocale per Claude Code, passo dopo passo',
    subheadline:
      'Scopri come funziona Narsil Mastermind e costruiscilo con Claude: una mod in ogni sessione, un hub locale e una finestra con una mappa in diretta del lavoro di Claude, i tuoi progetti, un orchestratore e permessi che approvi a voce.',
    cta: 'Vedi i percorsi',
    fundamentalsCta: 'Inizia dalle basi',
    heroAlt: 'Narsil, un piccolo drago marino, che saluta',
    states: {
      title: 'Cosa ti dice Narsil a colpo d’occhio',
      subtitle:
        'Ogni conversazione nella finestra ha il suo stato e il suo colore, e Narsil recita quello che stai guardando, così sai cosa sta facendo Claude senza leggere il terminale.',
      items: [
        { label: 'Al lavoro', text: 'Claude sta leggendo, modificando o eseguendo comandi.' },
        { label: 'Ti aspetta', text: 'Claude ha fatto una domanda o aspetta un permesso.' },
        { label: 'Finito', text: 'Il turno è finito. È il momento di rivedere cosa è cambiato.' },
        {
          label: 'Errore',
          text: 'Uno strumento non ha funzionato o il turno si è fermato con un errore.',
        },
      ],
    },
    showcase: {
      title: 'Narsil sulla scrivania, sul telefono e al polso',
      subtitle:
        'La finestra di Narsil Mastermind segue Claude sul tuo computer. Due app sperimentali portano Narsil sul telefono e al polso, con lo stato che la mod di Narsil pubblica sul tuo topic privato di ntfy.sh.',
      items: [
        {
          title: 'Narsil Mastermind',
          text: 'La finestra sul tuo computer: la mappa dal vivo del lavoro di Claude con Narsil al centro, Brief e Ideas a sinistra, Conversaciones, Plan e Warnings a destra, e la chat sotto, con il microfono per dettare e l’altoparlante per la sua voce.',
          alt: 'La finestra di Narsil Mastermind senza sessioni aperte: le dieci stazioni della mappa attorno a Narsil, in alto al centro; i pannelli Brief e Ideas a sinistra; Conversaciones, Plan e Warnings a destra, e la chat con la sua casella dei messaggi sotto.',
        },
        {
          title: 'Narsil per Android',
          text: 'Un’app sperimentale che unisce claude.ai e Narsil su Android: nel menu laterale, il suo livello, i tuoi limiti di utilizzo e i messaggi ntfy del giorno; sopra la casella di testo, lo stato della conversazione aperta; e i suoi avvisi come notifiche, anche con l’app chiusa.',
          alt: 'Il menu laterale di claude.ai su un telefono Android con il blocco di Narsil: il livello, i limiti di 5 ore e settimanali e i messaggi ntfy del giorno. I dati personali sono sfocati.',
          detailAlt:
            'Una conversazione di claude.ai su un telefono Android: sopra la casella di testo, la fascia di Narsil mostra lo stato TRABAJANDO (al lavoro), il contesto all’80 %, la cache a 60 min e l’ultimo evento, Usando Bash (sta usando Bash). La conversazione è sfocata.',
        },
        {
          title: 'Narsil Watch',
          text: 'Un’app sperimentale per Wear OS: Narsil con il suo livello, i tuoi limiti di Claude con il loro azzeramento e, sotto, ogni conversazione aperta con il suo stato. Un tile e una complicazione portano gli stessi limiti sul quadrante.',
          alt: 'L’app Narsil Watch su uno schermo rotondo Wear OS: Narsil al livello 28 con 130 di 2800 XP, e i limiti di Claude, quello di 5 ore all’1 % con l’ora di azzeramento e quello settimanale al 5 %.',
        },
      ],
      note: 'La cattura della finestra è reale, fatta senza sessioni aperte. Le catture del telefono e dell’orologio sono reali, con i dati personali sfocati. Le illustrazioni di Narsil vengono da davshn/narsil-pet (GPL v3); le sue animazioni sono fatte in davshn/narsil-mastermind.',
    },
    aboutTitle: "Che cos'è Narsil Mastermind?",
    about: [
      'Narsil Mastermind è un assistente vocale per Claude Code, per una sola persona su Windows. Una mod gira in ogni sessione di Claude Code e riferisce a un piccolo hub sul tuo computer, e una finestra mostra tutto: una mappa in diretta del lavoro di Claude con Narsil al centro, la chat, i tuoi progetti, il piano, gli avvisi, le vulnerabilità e una scheda per ogni permesso o domanda che ti aspetta. Di’ «Narsil» per dettare e «Confirmo» per approvare ciò che ha appena letto ad alta voce.',
      'Qui non ti limiterai a installarla: costruirai la tua versione insieme a Claude. Ogni guida spiega una funzionalità con parole semplici, ti dà un prompt per chiederla a Claude e ti mostra come verificare che ciò che Claude ha costruito sia corretto. Il codice è lì per essere letto e confrontato, non copiato.',
    ],
    repoCta: 'Vedi {repo} su GitHub',
    routesTitle: 'Tre percorsi di apprendimento',
    routes: [
      {
        title: 'Narsil Mastermind',
        description:
          'Crea con Claude un assistente vocale per Claude Code: una mod in ogni sessione, un hub locale, una finestra con una mappa mentale in diretta, chat e pannelli, progetti, un orchestratore, vulnerabilità, livelli e umori di Narsil, e permessi che approvi a voce.',
      },
      {
        title: 'Narsil per Android',
        description:
          'Sperimentale: guarda come è fatta l’app che unisce claude.ai e gli avvisi di Narsil sul telefono: una WebView con la banda della conversazione, il menu laterale con i tuoi limiti, i colori di Narsil, avvisi nativi da ntfy e cifratura.',
      },
      {
        title: 'Narsil Watch',
        description:
          'Sperimentale: guarda come è fatta l’app per Wear OS che ti porta al polso i limiti di Claude e le conversazioni aperte: lo stato che legge da ntfy, un tile con due anelli, una complicazione e l’app.',
      },
    ],
    guide: {
      hello:
        'Ciao! Sono Narsil. Vivo nel cuore della tua finestra di Mastermind e ti dico cosa sta facendo Claude. Oggi mi costruisci tu.',
      statusDetail: 'modifica src/hooks.ts',
      startText:
        'I tre file di una mod, i suoi hook e l’oggetto $: la base di ogni prompt che viene dopo.',
      routes:
        'Comincia dai fondamenti. Poi scegli dove andiamo: i percorsi si possono fare in qualsiasi ordine.',
      showcase: 'Anche queste puoi costruirle tu, con Claude, una guida alla volta.',
    },
    apps: {
      badge: 'Sperimentale',
      title: 'Narsil sul telefono e al polso',
      text: 'Narsil esce anche dal computer. Due app open source leggono ciò che la mod di Narsil pubblica sul tuo topic privato di ntfy.sh, così segui Claude quando sei lontano dalla scrivania.',
      android: {
        title: 'Narsil per Android',
        text: 'claude.ai dentro un’app, con i colori di Narsil, la sua banda sopra la casella di testo e i tuoi limiti nel menu laterale. I suoi avvisi arrivano come notifiche native, anche con l’app chiusa, e possono essere cifrati con una chiave che hanno solo il tuo PC e il tuo telefono.',
        cta: 'Come è fatta l’app Android',
      },
      watch: {
        title: 'Narsil Watch',
        text: 'Un tile di Wear OS con i limiti di 5 ore e settimanale come due anelli e Narsil al centro, una complicazione per qualsiasi quadrante e l’elenco delle tue conversazioni aperte. Niente server e niente token di Claude.',
        cta: 'Come è fatta l’app per l’orologio',
      },
      note: 'Sono entrambe sperimentali. Narsil per Android si basa sulla struttura della pagina di claude.ai e non su un’API pubblica, quindi un aggiornamento di Claude può romperla. Narsil Watch mostra solo ciò che la mod pubblica quando un turno finisce mentre sei lontano, e si aggiorna ogni 15 minuti. Entrambe si installano dal codice sorgente e parlano solo con claude.ai (quella Android), ntfy.sh e GitHub, per i disegni di Narsil.',
    },
    anduril: {
      title: 'Cerchi il bot da scrivania di Narsil?',
      text: 'Il bot da scrivania ora fa parte di Anduril, un’altra mod dello stesso autore. Le sue guide sono su anduril.davshn.tech.',
      cta: 'Leggi le guide del bot',
    },
  },
  mods: {
    title: 'Basi delle mod',
    description:
      'Le idee che ti servono prima di costruire una mod di Claude Code con Claude: di cosa è fatta una mod, l’oggetto $, come installare e testare una mod, dove funziona e cosa chiede la licenza MIT di Narsil Mastermind quando riusi il suo codice.',
    intro: [
      'Prima di chiedere a Claude di costruire una mod, conviene conoscere i pezzi che tutte le mod condividono: tre piccoli file, una funzione che registra gli hook (funzioni che si eseguono quando succede qualcosa in Claude Code) e l’oggetto $, che raggiunge tutto ciò che sta fuori dalla mod. Con queste idee puoi scrivere prompt chiari e controllare ciò che Claude ti restituisce.',
      'Leggi queste guide in ordine. Ognuna spiega un’idea, ti dà un prompt per provarla con Claude, ripercorre il codice che Claude dovrebbe produrre e finisce con un modo per verificare che funziona.',
    ],
    listTitle: 'Le guide',
    startCta: 'Inizia la prima guida',
    stages: itDiagrams.stages.mods,
  },
  mastermind: {
    title: 'Narsil Mastermind',
    description:
      'Crea con Claude un assistente vocale per Claude Code, una parte alla volta: cosa fa ognuna, come funziona, il prompt per chiederla a Claude e il codice da leggere e confrontare con ciò che ha scritto Claude.',
    intro: [
      'Narsil Mastermind ha tre parti: una mod che gira in ogni sessione di Claude Code, un hub sul tuo computer a cui le mod riferiscono, e una finestra che mostra tutto e ascolta la tua voce. Ogni guida spiega una funzionalità: cosa fa per te, l’idea che c’è dietro e il prompt che porta Claude a costruirla.',
      'Quando la richiesta originale è stata registrata, la guida la cita parola per parola, così puoi vedere come l’autore ha parlato con Claude. Il codice che segue è un riferimento: leggilo per capire il risultato e per controllare ciò che Claude ha scritto per te.',
    ],
    listTitle: 'Le guide',
    startCta: 'Inizia la prima guida',
    stages: itDiagrams.stages.mastermind,
  },
  android: {
    title: 'Narsil per Android',
    description:
      'Come è fatta l’app sperimentale che unisce claude.ai e gli avvisi di Narsil su Android: la WebView, la banda della conversazione, il menu laterale, i colori, il servizio degli avvisi e la cifratura.',
    intro: [
      'Narsil per Android è un’app open source che apre la vera web app di claude.ai in una WebView, la veste con i colori di Narsil, aggiunge la sua banda e il blocco del menu laterale, e trasforma gli avvisi della mod di Narsil in notifiche native. Ogni guida spiega una delle sue parti: cosa fa, come funziona e come chiedere a Claude di costruirla.',
      'È sperimentale: dipende dalla struttura della pagina di claude.ai, non da un’API pubblica, quindi un aggiornamento di Claude può romperla. Il suo codice è pubblico con licenza MIT, quindi le guide lo citano e collegano ogni file.',
    ],
    listTitle: 'Le guide',
    startCta: 'Inizia dalla prima guida',
    stages: itDiagrams.stages.android,
  },
  watch: {
    title: 'Narsil Watch',
    description:
      'Come è fatta l’app sperimentale per Wear OS che ti porta al polso i limiti di Claude e le conversazioni aperte: lo stato da ntfy, il tile, la complicazione e l’app.',
    intro: [
      'Narsil Watch è un’app open source per Wear OS che legge lo stato che la mod di Narsil pubblica sul tuo topic privato di ntfy.sh e lo mostra in tre posti: un tile con due anelli per i tuoi limiti, una complicazione per qualsiasi quadrante e un’app con ogni conversazione aperta. Ogni guida spiega una delle sue parti e come chiedere a Claude di costruirla.',
      'È sperimentale: sa solo ciò che la mod pubblica quando un turno finisce mentre sei lontano dal computer, e si aggiorna ogni 15 minuti. Il suo codice è pubblico con licenza GPL v3, quindi le guide lo citano e collegano ogni file.',
    ],
    listTitle: 'Le guide',
    startCta: 'Inizia dalla prima guida',
    stages: itDiagrams.stages.watch,
  },
  guide: {
    breadcrumbLabel: 'Percorso di navigazione',
    stepOf: 'Guida {current} di {total}',
    updated: 'Aggiornata',
    verifiedWith: 'Verificata con Claude Code {version}',
    sourcesTitle: 'Per andare oltre: come lo fa la mod vera',
    sourcesIntro:
      'Questi file fanno parte dei progetti originali. Leggili per vedere come il progetto vero risolve lo stesso problema. Il codice citato in questa pagina viene da lì e mantiene la sua licenza: {license}.',
    pathNavLabel: 'Guide di questo percorso',
    tocTitle: 'In questa pagina',
    pagerLabel: 'Guida precedente e successiva',
    previous: 'Precedente',
    next: 'Successiva',
    backToPath: 'Tutte le guide di questo percorso',
    summaryTitle: 'In questo percorso',
    guideCount: '{count} guide',
    readingMinutes: 'Circa {value} min di lettura',
    readingHours: 'Circa {value} h di lettura',
    guideMinutes: '{value} min',
    stagesTitle: 'Il percorso in breve',
    stageGuide: 'Guida {number}: {title}',
    coffeeTitle: 'Questa guida ti è stata utile?',
    coffeeText:
      'Tutte le guide sono gratuite. Se questa ti ha fatto risparmiare tempo, puoi offrirmi un caffè.',
    coffeeCta: 'Offrimi un caffè',
  },
  tools: {
    title: 'Strumenti',
    description:
      'Piccoli strumenti che funzionano nel browser e aiutano a capire le guide: prova le regole di Narsil Mastermind con i tuoi valori prima di chiedere a Claude di costruirle.',
    intro:
      'Ogni strumento esegue una regola di Narsil Mastermind, così puoi provarla con i tuoi valori. Quando hai capito la regola, puoi descriverla con chiarezza a Claude e verificare che ciò che costruisce si comporti allo stesso modo.',
    privacy:
      'Tutto funziona nel tuo browser. Niente di ciò che scrivi lascia questa pagina o finisce in un link.',
    open: 'Apri lo strumento',
    xp: {
      title: 'Calcolatore di XP',
      description:
        'Conta i turni finiti, le esecuzioni di test che passano e i subagenti finiti per vedere XP, livello e stadio che Narsil raggiunge in Narsil Mastermind, e quanto manca al prossimo.',
      intro:
        'Narsil guadagna 10 XP per ogni turno finito, 5 per ogni esecuzione di test che passa e 3 per ogni subagente che finisce. Ogni livello chiede 100 XP in più del precedente, e cinque stadi cambiano il suo aspetto.',
      guideText: 'Come Narsil guadagna esperienza e cresce',
      turnsLabel: 'Turni finiti',
      testsLabel: 'Test che passano',
      agentsLabel: 'Subagenti finiti',
      resultLabel: 'Dove si trova Narsil',
      total: '{xp} XP in totale.',
      level: 'Livello {level} · {into}/{needed} XP',
      stage: 'Stadio {stage} di {stages}.',
      nextStage:
        'Lo stadio {stage} comincia al livello {level}: mancano {xp} XP, circa {turns} turni finiti in più.',
      grown: 'Narsil è cresciuta del tutto: lo stadio 5 è l’ultimo.',
    },
    cache: {
      title: 'Orologio della cache',
      description:
        'Scegli abbonamento o chiave API e i minuti dall’ultima richiesta per vedere quanta cache del prompt resta, come la conta Narsil Mastermind.',
      intro:
        'La cache del prompt dura 60 minuti con un piano in abbonamento e 5 minuti con una chiave API, contati dall’ultima richiesta dell’ultimo turno. Quando si raffredda, il messaggio successivo si paga per intero. Puoi anche impostare un’altra durata a mano per provare.',
      guideText: 'Come Narsil Mastermind mostra la cache del prompt',
      accountLabel: 'Come usi Claude Code',
      accounts: {
        plan: 'Piano in abbonamento',
        api: 'Chiave API',
        custom: 'A mano',
      },
      customLabel: 'Durata della cache (minuti)',
      elapsedLabel: 'Minuti dall’ultima richiesta',
      resultLabel: 'Cache del prompt',
      lasts: 'La cache dura {minutes} min.',
      warm: 'Cache: restano {left} min',
      cold: 'Cache fredda: il prossimo messaggio si paga per intero',
    },
  },
  support: {
    title: 'Sostieni Narsil Workshop',
    description:
      'Narsil Workshop è gratuito e non avrà mai pubblicità né un prezzo. Se ti aiuta, puoi offrirmi un caffè per scrivere altre guide.',
    lines: [
      'Grazie per leggere Narsil Workshop. Ogni guida è gratuita e lo resterà: niente pubblicità, niente registrazione e nessun costo, mai.',
      'Se una guida ti ha aiutato a creare con Claude la tua mod, puoi offrirmi un caffè. È un pagamento unico dell’importo che preferisci, ed è del tutto facoltativo.',
      'Ogni caffè diventa nuove guide, prompt e strumenti per chi vuole costruire con Claude Code e capire ciò che costruisce.',
    ],
    donate: 'Offrimi un caffè',
    unavailable: 'Le donazioni non sono ancora aperte.',
    flow: {
      title: 'Dove va il tuo caffè',
      steps: ['Un caffè', 'Tempo per scrivere e mantenere le guide', 'Guide gratuite per tutti'],
      promises: [
        'Niente pubblicità',
        'Niente registrazione',
        'Niente analytics, non chiede mai i tuoi token',
      ],
    },
    about: {
      title: 'Lo sviluppatore',
      name: 'Hernán David Figueroa',
      photoAlt: 'Foto di Hernán David Figueroa',
      bio: 'Sviluppatore full-stack con più di 8 anni di esperienza, specializzato in pagamenti sicuri. Lavoro su terminali POS e funzionalità di pagamento per Android e iOS nel settore fintech. Ho creato Narsil Mastermind e questo workshop perché chiunque possa capire ed estendere Claude Code. Vivo a Bogotá.',
      connect: 'Restiamo in contatto:',
    },
    reposTitle: 'Il codice sorgente',
    repos: {
      mastermind: 'Narsil Mastermind, l’assistente vocale per Claude Code',
      android: 'Narsil per Android, l’app per il telefono',
      watch: 'Narsil Watch, l’app per Wear OS',
    },
    developer: {
      text: 'Creo e mantengo Narsil Mastermind e questo laboratorio in autonomia.',
      link: 'Vedi il mio profilo da sviluppatore',
    },
  },
}
