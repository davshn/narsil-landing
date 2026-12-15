import { frDiagrams } from '../diagrams/fr'

import type { TranslationShape } from '../index'

export const fr: TranslationShape = {
  meta: {
    siteName: 'Narsil Workshop',
    title:
      'Narsil Workshop — créez Narsil Mastermind, un assistant vocal pour Claude Code, avec Claude',
    description:
      'Des guides gratuits, pas à pas, pour créer des mods Claude Code avec Claude, et Narsil Mastermind : une fenêtre avec une carte en direct du travail de Claude, un hub local, des projets, un orchestrateur et des approbations à la voix.',
  },
  common: {
    skipToContent: 'Aller au contenu',
    toggleTheme: 'Changer de thème',
    language: 'Langue',
    mainNavigation: 'Navigation principale',
  },
  nav: {
    mods: 'Bases des mods',
    routes: 'Parcours',
    tools: 'Outils',
    support: 'Soutenir le projet',
  },
  footer: {
    description:
      'Des guides gratuits pour créer des mods Claude Code et Narsil Mastermind avec Claude, et pour comprendre ce que vous avez construit.',
    donate: 'Offrez-moi un café',
    support: 'Gratuit, sans publicité et sans inscription.',
    trademark:
      'Claude et Claude Code sont des marques d’Anthropic, PBC. Ce projet n’est ni affilié à Anthropic ni approuvé par Anthropic.',
    privacy:
      'Ce site n’a aucune analyse d’audience et ne vous demande jamais de jetons ni de clés.',
    license:
      'Code du site et des exemples : MIT. Texte des guides : CC BY-SA 4.0. Code cité de Narsil Mastermind et de Narsil pour Android : MIT ; de Narsil et de Narsil Watch : GPL-3.0-or-later.',
  },
  home: {
    headline: 'Créez Narsil Mastermind, un assistant vocal pour Claude Code, pas à pas',
    subheadline:
      'Découvrez comment fonctionne Narsil Mastermind et construisez-le avec Claude : un mod dans chaque session, un hub local et une fenêtre avec une carte en direct du travail de Claude, vos projets, un orchestrateur et des autorisations que vous approuvez à la voix.',
    cta: 'Voir les parcours',
    fundamentalsCta: 'Commencer par les bases',
    heroAlt: 'Narsil, un petit dragon des mers, qui dit bonjour',
    states: {
      title: 'Ce que Narsil vous dit en un coup d’œil',
      subtitle:
        'Chaque conversation de la fenêtre a son propre état et sa couleur, et Narsil joue celui que vous regardez : vous savez ce que fait Claude sans lire le terminal.',
      items: [
        { label: 'Au travail', text: 'Claude lit, modifie ou exécute des commandes.' },
        { label: 'Vous attend', text: 'Claude a posé une question ou attend une autorisation.' },
        { label: 'Terminé', text: 'Le tour est fini. C’est le moment de relire ce qui a changé.' },
        { label: 'Erreur', text: 'Un outil a échoué ou le tour s’est arrêté sur une erreur.' },
      ],
    },
    showcase: {
      title: 'Narsil sur votre bureau, votre téléphone et votre poignet',
      subtitle:
        'La fenêtre de Narsil Mastermind suit Claude sur votre ordinateur. Deux applications expérimentales emmènent Narsil sur votre téléphone et à votre poignet, avec l’état que le mod Narsil publie sur votre sujet ntfy.sh privé.',
      items: [
        {
          title: 'Narsil Mastermind',
          text: 'La fenêtre sur votre ordinateur : la carte en direct du travail de Claude avec Narsil au centre, Brief et Ideas à gauche, Conversaciones, Plan et Warnings à droite, et le chat en dessous, avec le micro pour dicter et le haut-parleur pour sa voix.',
          alt: 'La fenêtre de Narsil Mastermind sans session ouverte : les dix stations de la carte autour de Narsil, en haut au centre ; les panneaux Brief et Ideas à gauche ; Conversaciones, Plan et Warnings à droite, et le chat avec sa zone de message en dessous.',
        },
        {
          title: 'Narsil pour Android',
          text: 'Une application expérimentale qui réunit claude.ai et Narsil sur Android : dans le menu latéral, son niveau, vos limites d’utilisation et les messages ntfy du jour ; au-dessus de la zone de saisie, l’état de la conversation ouverte ; et ses alertes en notifications, même application fermée.',
          alt: 'Le menu latéral de claude.ai sur un téléphone Android avec le bloc de Narsil : le niveau, les limites de 5 heures et hebdomadaires, et les messages ntfy du jour. Les données personnelles sont floutées.',
          detailAlt:
            'Une conversation claude.ai sur un téléphone Android : au-dessus de la zone de saisie, la bande de Narsil affiche l’état TRABAJANDO (au travail), le contexte à 80 %, le cache à 60 min et le dernier événement, Usando Bash (utilise Bash). La conversation est floutée.',
        },
        {
          title: 'Narsil Watch',
          text: 'Une application expérimentale pour Wear OS : Narsil avec son niveau, vos limites Claude avec leur réinitialisation et, en dessous, chaque conversation ouverte avec son état. Une tuile et une complication affichent les mêmes limites sur le cadran.',
          alt: 'L’application Narsil Watch sur un écran rond Wear OS : Narsil au niveau 28 avec 130 sur 2800 XP, et les limites de Claude, celle de 5 heures à 1 % avec son heure de réinitialisation et l’hebdomadaire à 5 %.',
        },
      ],
      note: 'La capture de la fenêtre est réelle, prise sans session ouverte. Les captures du téléphone et de la montre sont réelles, avec les données personnelles floutées. Les illustrations de Narsil viennent de davshn/narsil-pet (GPL v3) ; ses animations sont faites dans davshn/narsil-mastermind.',
    },
    aboutTitle: 'Qu’est-ce que Narsil Mastermind ?',
    about: [
      'Narsil Mastermind est un assistant vocal pour Claude Code, pour une seule personne sous Windows. Un mod s’exécute dans chaque session Claude Code et rapporte à un petit hub sur votre propre ordinateur, et une fenêtre montre tout : une carte en direct du travail de Claude avec Narsil en son cœur, le chat, vos projets, le plan, les avertissements, les vulnérabilités et une fiche pour chaque autorisation ou question qui vous attend. Dites « Narsil » pour dicter, et « Confirmo » pour approuver ce qu’il vient de lire à voix haute.',
      'Ici, vous ne vous contenterez pas de l’installer : vous construirez votre propre version avec Claude. Chaque guide explique une partie avec des mots simples, vous donne un prompt pour la demander à Claude et vous montre comment vérifier que ce que Claude a construit est correct. Le code est là pour être lu et comparé, pas copié.',
    ],
    repoCta: 'Voir {repo} sur GitHub',
    routesTitle: 'Trois parcours',
    routes: [
      {
        title: 'Narsil Mastermind',
        description:
          'Créez un assistant vocal pour Claude Code avec Claude : un mod dans chaque session, un hub local, une fenêtre avec une carte mentale en direct, un chat et des panneaux, des projets, un orchestrateur, les vulnérabilités, les niveaux et les humeurs de Narsil, et des autorisations que vous approuvez à la voix.',
      },
      {
        title: 'Narsil pour Android',
        description:
          'Expérimental : découvrez comment est faite l’application qui réunit claude.ai et les alertes de Narsil sur votre téléphone : une WebView avec la bande de la conversation, le menu latéral avec vos limites, les couleurs de Narsil, des alertes natives depuis ntfy et le chiffrement.',
      },
      {
        title: 'Narsil Watch',
        description:
          'Expérimental : découvrez comment est faite l’application Wear OS qui met vos limites Claude et vos conversations ouvertes à votre poignet : l’état qu’elle lit sur ntfy, une tuile avec deux anneaux, une complication et l’application.',
      },
    ],
    guide: {
      hello:
        'Salut ! Je suis Narsil. Je vis au cœur de votre fenêtre Mastermind et je vous dis ce que fait Claude. Aujourd’hui, c’est vous qui me construisez.',
      statusDetail: 'modifie src/hooks.ts',
      startText:
        'Les trois fichiers d’un mod, ses hooks et l’objet $ : la base de chaque prompt qui suit.',
      routes:
        'Commencez par les fondamentaux. Ensuite, choisissez où nous allons : les parcours se suivent dans n’importe quel ordre.',
      showcase: 'Vous pouvez aussi construire tout cela, avec Claude, un guide à la fois.',
    },
    apps: {
      badge: 'Expérimental',
      title: 'Narsil sur votre téléphone et à votre poignet',
      text: 'Narsil sort aussi de l’ordinateur. Deux applications open source lisent ce que le mod Narsil publie sur votre sujet ntfy.sh privé, pour suivre Claude quand vous êtes loin de votre bureau.',
      android: {
        title: 'Narsil pour Android',
        text: 'claude.ai dans une application, aux couleurs de Narsil, avec sa bande au-dessus de la zone de saisie et vos limites dans le menu latéral. Ses alertes arrivent en notifications natives, même application fermée, et peuvent être chiffrées avec une clé que seuls votre PC et votre téléphone possèdent.',
        cta: 'Comment est faite l’application Android',
      },
      watch: {
        title: 'Narsil Watch',
        text: 'Une tuile Wear OS avec vos limites de 5 heures et hebdomadaire en deux anneaux et Narsil au centre, une complication pour n’importe quel cadran et la liste de vos conversations ouvertes. Sans serveur ni jeton Claude.',
        cta: 'Comment est faite l’application de la montre',
      },
      note: 'Les deux sont expérimentales. Narsil pour Android s’appuie sur la structure de la page claude.ai et non sur une API publique, donc une mise à jour de Claude peut la casser. Narsil Watch n’affiche que ce que le mod publie quand un tour se termine pendant que vous êtes absent, et se met à jour toutes les 15 minutes. Les deux s’installent depuis leur code source et ne parlent qu’à claude.ai (celle pour Android), ntfy.sh et GitHub, pour les dessins de Narsil.',
    },
    anduril: {
      title: 'Vous cherchez le bot de bureau Narsil ?',
      text: 'Le bot de bureau fait désormais partie d’Anduril, un mod distinct du même auteur. Ses guides sont sur anduril.davshn.tech.',
      cta: 'Lire les guides du bot',
    },
  },
  mods: {
    title: 'Bases des mods',
    description:
      'Les idées qu’il vous faut avant de créer un mod Claude Code avec Claude : de quoi est fait un mod, l’objet $, comment installer et tester un mod, où il s’exécute et ce que la licence MIT de Narsil Mastermind demande quand vous réutilisez son code.',
    intro: [
      'Avant de demander à Claude de construire un mod, il est utile de connaître les pièces que partagent tous les mods : trois petits fichiers, une fonction qui enregistre des hooks (des fonctions qui s’exécutent quand quelque chose se produit dans Claude Code) et l’objet $, qui atteint tout ce qui se trouve hors du mod. Avec ces idées, vous pouvez écrire des prompts clairs et vérifier ce que Claude vous donne.',
      'Lisez ces guides dans l’ordre. Chacun explique une idée, vous donne un prompt pour l’essayer avec Claude, parcourt le code que Claude devrait produire et se termine par un moyen de vérifier que ça fonctionne.',
    ],
    listTitle: 'Les guides',
    startCta: 'Commencer le premier guide',
    stages: frDiagrams.stages.mods,
  },
  mastermind: {
    title: 'Narsil Mastermind',
    description:
      'Créez un assistant vocal pour Claude Code avec Claude, partie par partie : ce que fait chacune, comment elle marche, le prompt pour la demander à Claude et le code à lire et à comparer avec ce que Claude a écrit.',
    intro: [
      'Narsil Mastermind a trois parties : un mod qui s’exécute dans chaque session Claude Code, un hub sur votre propre ordinateur auquel les mods rapportent, et une fenêtre qui montre tout et écoute votre voix. Chaque guide explique une fonctionnalité : ce qu’elle fait pour vous, l’idée qui la porte et le prompt qui amène Claude à la construire.',
      'Quand la demande d’origine a été conservée, le guide la cite mot pour mot, pour que vous voyiez comment l’auteur a parlé à Claude. Le code qui suit est une référence : lisez-le pour comprendre le résultat et pour vérifier ce que Claude a écrit pour vous.',
    ],
    listTitle: 'Les guides',
    startCta: 'Commencer le premier guide',
    stages: frDiagrams.stages.mastermind,
  },
  android: {
    title: 'Narsil pour Android',
    description:
      'Comment est faite l’application expérimentale qui réunit claude.ai et les alertes de Narsil sur Android : la WebView, la bande de la conversation, le menu latéral, les couleurs, le service d’alertes et le chiffrement.',
    intro: [
      'Narsil pour Android est une application open source qui ouvre la vraie application web claude.ai dans une WebView, l’habille aux couleurs de Narsil, ajoute sa bande et son bloc du menu latéral, et transforme les alertes du mod Narsil en notifications natives. Chaque guide explique une de ses parties : ce qu’elle fait, comment elle marche et comment demander à Claude de la construire.',
      'Elle est expérimentale : elle dépend de la structure de la page claude.ai, pas d’une API publique, donc une mise à jour de Claude peut la casser. Son code est public sous licence MIT, donc les guides le citent et renvoient à chaque fichier.',
    ],
    listTitle: 'Les guides',
    startCta: 'Commencer le premier guide',
    stages: frDiagrams.stages.android,
  },
  watch: {
    title: 'Narsil Watch',
    description:
      'Comment est faite l’application expérimentale Wear OS qui met vos limites Claude et vos conversations ouvertes à votre poignet : l’état venu de ntfy, la tuile, la complication et l’application.',
    intro: [
      'Narsil Watch est une application open source pour Wear OS qui lit l’état que le mod Narsil publie sur votre sujet ntfy.sh privé et l’affiche à trois endroits : une tuile avec deux anneaux pour vos limites, une complication pour n’importe quel cadran et une application avec chaque conversation ouverte. Chaque guide explique une de ses parties et comment demander à Claude de la construire.',
      'Elle est expérimentale : elle ne sait que ce que le mod publie quand un tour se termine pendant que vous êtes loin de l’ordinateur, et elle se met à jour toutes les 15 minutes. Son code est public sous licence GPL v3, donc les guides le citent et renvoient à chaque fichier.',
    ],
    listTitle: 'Les guides',
    startCta: 'Commencer le premier guide',
    stages: frDiagrams.stages.watch,
  },
  guide: {
    breadcrumbLabel: 'Fil d’Ariane',
    stepOf: 'Guide {current} sur {total}',
    updated: 'Mis à jour',
    verifiedWith: 'Vérifié avec Claude Code {version}',
    sourcesTitle: 'Pour aller plus loin : comment le fait le vrai mod',
    sourcesIntro:
      'Ces fichiers font partie des projets originaux. Lisez-les pour voir comment le vrai projet résout le même problème. Le code cité sur cette page en provient et conserve sa licence : {license}.',
    pathNavLabel: 'Guides de ce parcours',
    tocTitle: 'Sur cette page',
    pagerLabel: 'Guide précédent et suivant',
    previous: 'Précédent',
    next: 'Suivant',
    backToPath: 'Tous les guides de ce parcours',
    summaryTitle: 'Dans ce parcours',
    guideCount: '{count} guides',
    readingMinutes: 'Environ {value} min de lecture',
    readingHours: 'Environ {value} h de lecture',
    guideMinutes: '{value} min',
    stagesTitle: 'Le parcours en un coup d’œil',
    stageGuide: 'Guide {number} : {title}',
    coffeeTitle: 'Ce guide vous a aidé ?',
    coffeeText:
      'Tous les guides sont gratuits. Si celui-ci vous a fait gagner du temps, vous pouvez m’offrir un café.',
    coffeeCta: 'Offrez-moi un café',
  },
  tools: {
    title: 'Outils',
    description:
      'De petits outils qui tournent dans le navigateur et aident à comprendre les guides : essayez les règles de Narsil Mastermind avec vos propres valeurs avant de demander à Claude de les construire.',
    intro:
      'Chaque outil exécute une règle de Narsil Mastermind pour que vous l’essayiez avec vos propres valeurs. Une fois la règle comprise, vous pouvez la décrire clairement à Claude et vérifier que ce qu’il construit se comporte de la même façon.',
    privacy:
      'Tout tourne dans votre navigateur. Rien de ce que vous tapez ne quitte cette page ni n’entre dans un lien.',
    open: 'Ouvrir l’outil',
    xp: {
      title: 'Calculateur d’XP',
      description:
        'Comptez les tours terminés, les tests qui passent et les sous-agents terminés pour voir l’XP, le niveau et le stade que Narsil atteint dans Narsil Mastermind, et la distance au suivant.',
      intro:
        'Narsil gagne 10 XP par tour terminé, 5 par exécution de tests qui passe et 3 par sous-agent qui termine. Chaque niveau demande 100 XP de plus que le précédent, et cinq stades changent son apparence.',
      guideText: 'Comment Narsil gagne de l’expérience et grandit',
      turnsLabel: 'Tours terminés',
      testsLabel: 'Tests qui passent',
      agentsLabel: 'Sous-agents terminés',
      resultLabel: 'Où en est Narsil',
      total: '{xp} XP au total.',
      level: 'Niveau {level} · {into}/{needed} XP',
      stage: 'Stade {stage} sur {stages}.',
      nextStage:
        'Le stade {stage} commence au niveau {level} : encore {xp} XP, environ {turns} tours terminés de plus.',
      grown: 'Narsil a fini de grandir : le stade 5 est le dernier.',
    },
    cache: {
      title: 'Horloge du cache',
      description:
        'Choisissez abonnement ou clé d’API et les minutes depuis la dernière requête pour voir ce qu’il reste du cache de prompt, comme Narsil Mastermind le compte.',
      intro:
        'Le cache de prompt dure 60 minutes avec un abonnement et 5 minutes avec une clé d’API, à partir de la dernière requête du dernier tour. Une fois froid, le message suivant est facturé en entier. Vous pouvez aussi fixer une autre durée à la main pour l’essayer.',
      guideText: 'Comment Narsil Mastermind affiche le cache de prompt',
      accountLabel: 'Comment vous utilisez Claude Code',
      accounts: {
        plan: 'Abonnement',
        api: 'Clé d’API',
        custom: 'À la main',
      },
      customLabel: 'Durée du cache (minutes)',
      elapsedLabel: 'Minutes depuis la dernière requête',
      resultLabel: 'Cache de prompt',
      lasts: 'Le cache dure {minutes} min.',
      warm: 'Cache : il reste {left} min',
      cold: 'Cache froid : le prochain message est facturé en entier',
    },
  },
  support: {
    title: 'Soutenir Narsil Workshop',
    description:
      'Narsil Workshop est gratuit et n’aura jamais de publicité ni de prix. S’il vous aide, vous pouvez m’offrir un café pour écrire d’autres guides.',
    lines: [
      'Merci de lire Narsil Workshop. Chaque guide est gratuit et le restera : pas de publicité, pas d’inscription et aucun coût, jamais.',
      'Si un guide vous a aidé à créer votre propre mod avec Claude, vous pouvez m’offrir un café. C’est un paiement unique du montant de votre choix, et il est entièrement facultatif.',
      'Chaque café sert à écrire d’autres guides, prompts et outils pour celles et ceux qui veulent construire avec Claude Code et comprendre ce qu’ils construisent.',
    ],
    donate: 'Offrez-moi un café',
    unavailable: 'Les dons ne sont pas encore ouverts.',
    flow: {
      title: 'Où va votre café',
      steps: [
        'Un café',
        'Du temps pour écrire et maintenir les guides',
        'Des guides gratuits pour tous',
      ],
      promises: [
        'Sans publicité',
        'Sans inscription',
        'Sans analytics, ne demande jamais vos jetons',
      ],
    },
    about: {
      title: 'À propos du développeur',
      name: 'Hernán David Figueroa',
      photoAlt: 'Photo de Hernán David Figueroa',
      bio: 'Développeur full-stack avec plus de 8 ans d’expérience, spécialisé dans les paiements sécurisés. Je travaille sur des terminaux de paiement et des fonctions de paiement pour Android et iOS dans le secteur de la fintech. J’ai créé Narsil Mastermind et cet atelier pour que chacun puisse comprendre et étendre Claude Code. Je vis à Bogotá.',
      connect: 'Restons en contact :',
    },
    reposTitle: 'Le code source',
    repos: {
      mastermind: 'Narsil Mastermind, l’assistant vocal pour Claude Code',
      android: 'Narsil pour Android, l’application pour téléphone',
      watch: 'Narsil Watch, l’application Wear OS',
    },
    developer: {
      text: 'Je crée et maintiens Narsil Mastermind et cet atelier de manière indépendante.',
      link: 'Voir mon profil de développeur',
    },
  },
}
