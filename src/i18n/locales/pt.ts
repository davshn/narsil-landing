import { ptDiagrams } from '../diagrams/pt'

import type { TranslationShape } from '../index'

export const pt: TranslationShape = {
  meta: {
    siteName: 'Narsil Workshop',
    title:
      'Narsil Workshop — crie o Narsil Mastermind, um assistente de voz para o Claude Code, com o Claude',
    description:
      'Guias gratuitos, passo a passo, para criar mods do Claude Code com o Claude e o Narsil Mastermind: uma janela com um mapa ao vivo do trabalho do Claude, um hub local, projetos, um orquestrador e aprovações por voz.',
  },
  common: {
    skipToContent: 'Pular para o conteúdo',
    toggleTheme: 'Alternar tema',
    language: 'Idioma',
    mainNavigation: 'Navegação principal',
  },
  nav: {
    mods: 'Fundamentos de mods',
    routes: 'Trilhas de aprendizado',
    tools: 'Ferramentas',
    support: 'Apoie o projeto',
  },
  footer: {
    description:
      'Guias gratuitos para criar mods do Claude Code e o Narsil Mastermind com o Claude, e para entender o que você criou.',
    donate: 'Me pague um café',
    support: 'Grátis, sem anúncios e sem cadastro.',
    trademark:
      'Claude e Claude Code são marcas da Anthropic, PBC. Este projeto não é afiliado nem endossado pela Anthropic.',
    privacy: 'Este site não tem analytics e nunca pede seus tokens ou chaves.',
    license:
      'Código do site e dos exemplos: MIT. Texto dos guias: CC BY-SA 4.0. Código citado do Narsil Mastermind e do Narsil para Android: MIT; do Narsil e do Narsil Watch: GPL-3.0-or-later.',
  },
  home: {
    headline: 'Crie o Narsil Mastermind, um assistente de voz para o Claude Code, passo a passo',
    subheadline:
      'Aprenda como o Narsil Mastermind funciona e construa-o com o Claude: um mod em cada sessão, um hub local e uma janela com um mapa ao vivo do trabalho do Claude, seus projetos, um orquestrador e permissões que você aprova por voz.',
    cta: 'Ver as trilhas',
    fundamentalsCta: 'Comece pelos fundamentos',
    heroAlt: 'Narsil, um pequeno dragão marinho, acenando',
    states: {
      title: 'O que o Narsil mostra num relance',
      subtitle:
        'Cada conversa na janela tem o seu próprio estado e cor, e a Narsil representa a que você está olhando, então você sabe o que o Claude está fazendo sem ler o terminal.',
      items: [
        { label: 'Trabalhando', text: 'O Claude está lendo, editando ou executando comandos.' },
        {
          label: 'Precisa de você',
          text: 'O Claude fez uma pergunta ou está esperando uma permissão.',
        },
        { label: 'Concluído', text: 'O turno terminou. Hora de revisar o que mudou.' },
        { label: 'Erro', text: 'Uma ferramenta falhou ou o turno parou com um erro.' },
      ],
    },
    showcase: {
      title: 'A Narsil na sua mesa, no seu celular e no seu pulso',
      subtitle:
        'A janela do Narsil Mastermind acompanha o Claude no seu computador. Dois apps experimentais levam a Narsil ao seu celular e ao seu pulso, com o estado que o mod da Narsil publica no seu tópico privado do ntfy.sh.',
      items: [
        {
          title: 'Narsil Mastermind',
          text: 'A janela no seu computador: o mapa ao vivo do trabalho do Claude com a Narsil no centro, Brief e Ideas à esquerda, Conversaciones, Plan e Warnings à direita, e o chat embaixo, com o microfone para ditar e o alto-falante para a voz dela.',
          alt: 'A janela do Narsil Mastermind sem sessões abertas: as dez estações do mapa ao redor da Narsil, no alto do centro; os painéis Brief e Ideas à esquerda; Conversaciones, Plan e Warnings à direita, e o chat com sua caixa de mensagem embaixo.',
        },
        {
          title: 'Narsil para Android',
          text: 'Um app experimental que junta o claude.ai e a Narsil no Android: no menu lateral, o nível dela, seus limites de uso e as mensagens do ntfy do dia; acima da caixa de texto, o estado da conversa aberta; e os avisos dela como notificações, mesmo com o app fechado.',
          alt: 'O menu lateral do claude.ai num celular Android com o bloco do Narsil: o nível, os limites de 5 horas e da semana, e as mensagens do ntfy do dia. Os dados pessoais estão desfocados.',
          detailAlt:
            'Uma conversa do claude.ai num celular Android: acima da caixa de texto, a faixa do Narsil mostra o estado TRABAJANDO (trabalhando), o contexto em 80 %, o cache em 60 min e o último evento, Usando Bash (usando o Bash). A conversa está desfocada.',
        },
        {
          title: 'Narsil Watch',
          text: 'Um app experimental para Wear OS: a Narsil com o nível dela, seus limites do Claude com o reinício e, abaixo, cada conversa aberta com o estado dela. Um tile e uma complicação levam os mesmos limites ao mostrador.',
          alt: 'O app Narsil Watch numa tela redonda de Wear OS: a Narsil no nível 28 com 130 de 2800 XP, e os limites do Claude, o de 5 horas em 1 % com o horário de reinício e o semanal em 5 %.',
        },
      ],
      note: 'A captura da janela é real, feita sem sessões abertas. As capturas do celular e do relógio são reais, com os dados pessoais desfocados. As ilustrações da Narsil vêm de davshn/narsil-pet (GPL v3); suas animações são feitas em davshn/narsil-mastermind.',
    },
    aboutTitle: 'O que é o Narsil Mastermind?',
    about: [
      'O Narsil Mastermind é um assistente de voz para o Claude Code, para uma pessoa no Windows. Um mod roda em cada sessão do Claude Code e reporta a um pequeno hub no seu próprio computador, e uma janela mostra tudo: um mapa ao vivo do trabalho do Claude com a Narsil no centro, o chat, seus projetos, o plano, os avisos, as vulnerabilidades e um cartão para cada permissão ou pergunta à sua espera. Diga “Narsil” para ditar e “Confirmo” para aprovar o que ele acabou de ler em voz alta.',
      'Aqui você não vai só instalá-lo: vai construir a sua própria versão junto com o Claude. Cada guia explica uma parte em palavras simples, dá um prompt para pedi-la ao Claude e mostra como conferir que o que o Claude construiu está certo. O código está ali para ler e comparar, não para copiar.',
    ],
    repoCta: 'Ver {repo} no GitHub',
    routesTitle: 'Três trilhas de aprendizado',
    routes: [
      {
        title: 'Narsil Mastermind',
        description:
          'Crie um assistente de voz para o Claude Code com o Claude: um mod em cada sessão, um hub local, uma janela com um mapa mental ao vivo, chat e painéis, projetos, um orquestrador, vulnerabilidades, os níveis e os humores da Narsil e permissões que você aprova por voz.',
      },
      {
        title: 'Narsil para Android',
        description:
          'Experimental: veja como é feito o app que junta o claude.ai e os avisos da Narsil no seu celular: uma WebView com a faixa da conversa, o menu lateral com seus limites, as cores da Narsil, avisos nativos vindos do ntfy e criptografia.',
      },
      {
        title: 'Narsil Watch',
        description:
          'Experimental: veja como é feito o app para Wear OS que coloca seus limites do Claude e suas conversas abertas no seu pulso: o estado que ele lê do ntfy, um tile com dois anéis, uma complicação e o app.',
      },
    ],
    guide: {
      hello:
        'Oi! Sou o Narsil. Moro no coração da sua janela do Mastermind e conto o que o Claude está fazendo. Hoje é você quem me constrói.',
      statusDetail: 'editando src/hooks.ts',
      startText:
        'Os três arquivos de um mod, os hooks e o objeto $: a base de cada prompt que vem depois.',
      routes:
        'Comece pelos fundamentos. Depois escolha para onde vamos: as rotas podem ser feitas em qualquer ordem.',
      showcase: 'Isso você também constrói, com o Claude, um guia de cada vez.',
    },
    apps: {
      badge: 'Experimental',
      title: 'A Narsil no seu celular e no seu pulso',
      text: 'A Narsil também sai do computador. Dois apps de código aberto leem o que o mod Narsil publica no seu tópico privado do ntfy.sh, para você acompanhar o Claude quando está longe da mesa.',
      android: {
        title: 'Narsil para Android',
        text: 'O claude.ai dentro de um app, com as cores da Narsil, a faixa dela acima da caixa de texto e seus limites no menu lateral. Os avisos dela chegam como notificações nativas, mesmo com o app fechado, e podem vir criptografados com uma chave que só o seu PC e o seu celular têm.',
        cta: 'Como é feito o app para Android',
      },
      watch: {
        title: 'Narsil Watch',
        text: 'Um tile do Wear OS com seus limites de 5 horas e semanal em dois anéis e a Narsil no centro, uma complicação para qualquer mostrador e a lista das suas conversas abertas. Sem servidor e sem token do Claude.',
        cta: 'Como é feito o app do relógio',
      },
      note: 'Os dois são experimentais. O Narsil para Android depende da estrutura da página do claude.ai e não de uma API pública, então uma atualização do Claude pode quebrá-lo. O Narsil Watch só mostra o que o mod publica quando um turno termina enquanto você está longe, e se atualiza a cada 15 minutos. Os dois são instalados a partir do código-fonte e só falam com o claude.ai (o de Android), o ntfy.sh e o GitHub, para os desenhos da Narsil.',
    },
    anduril: {
      title: 'Procurando o bot de mesa do Narsil?',
      text: 'O bot de mesa agora faz parte do Anduril, um mod à parte do mesmo autor. Os guias dele estão em anduril.davshn.tech.',
      cta: 'Ler os guias do bot',
    },
  },
  mods: {
    title: 'Fundamentos de mods',
    description:
      'As ideias de que você precisa antes de criar um mod do Claude Code com o Claude: do que é feito um mod, o objeto $, como instalar e testar um mod, onde ele roda e o que a licença MIT do Narsil Mastermind pede quando você reutiliza o código dele.',
    intro: [
      'Antes de pedir ao Claude que construa um mod, ajuda conhecer as peças que todo mod compartilha: três arquivos pequenos, uma função que registra hooks (funções que rodam quando algo acontece no Claude Code) e o objeto $, que alcança tudo o que está fora do mod. Com essas ideias, você consegue escrever prompts claros e conferir o que o Claude entrega.',
      'Leia estes guias em ordem. Cada um explica uma ideia, dá um prompt para testá-la com o Claude, percorre o código que o Claude deve produzir e termina com uma forma de conferir que funciona.',
    ],
    listTitle: 'Os guias',
    startCta: 'Comece o primeiro guia',
    stages: ptDiagrams.stages.mods,
  },
  mastermind: {
    title: 'Narsil Mastermind',
    description:
      'Crie um assistente de voz para o Claude Code com o Claude, parte por parte: o que cada uma faz, como funciona, o prompt para pedi-la ao Claude e o código para ler e comparar com o que o Claude escreveu.',
    intro: [
      'O Narsil Mastermind tem três partes: um mod que roda em cada sessão do Claude Code, um hub no seu próprio computador ao qual os mods reportam e uma janela que mostra tudo e escuta a sua voz. Cada guia explica uma funcionalidade: o que ela faz por você, a ideia por trás dela e o prompt que faz o Claude construí-la.',
      'Quando o pedido original ficou registrado, o guia o cita palavra por palavra, para você ver como o autor conversou com o Claude. O código que vem depois é uma referência: leia-o para entender o resultado e para conferir o que o Claude escreveu para você.',
    ],
    listTitle: 'Os guias',
    startCta: 'Comece o primeiro guia',
    stages: ptDiagrams.stages.mastermind,
  },

  android: {
    title: 'Narsil para Android',
    description:
      'Como é feito o app experimental que junta o claude.ai e os avisos da Narsil no Android: a WebView, a faixa da conversa, o menu lateral, as cores, o serviço de avisos e a criptografia.',
    intro: [
      'O Narsil para Android é um app de código aberto que abre o app web real do claude.ai em uma WebView, veste-o com as cores da Narsil, adiciona a faixa dela e o bloco do menu lateral, e transforma os avisos do mod Narsil em notificações nativas. Cada guia explica uma das partes dele: o que faz, como funciona e como pedir ao Claude que a construa.',
      'Ele é experimental: depende da estrutura da página do claude.ai, não de uma API pública, então uma atualização do Claude pode quebrá-lo. O código dele é público sob a licença MIT, então os guias o citam e apontam para cada arquivo.',
    ],
    listTitle: 'Os guias',
    startCta: 'Começar o primeiro guia',
    stages: ptDiagrams.stages.android,
  },
  watch: {
    title: 'Narsil Watch',
    description:
      'Como é feito o app experimental para Wear OS que coloca seus limites do Claude e suas conversas abertas no seu pulso: o estado vindo do ntfy, o tile, a complicação e o app.',
    intro: [
      'O Narsil Watch é um app de código aberto para Wear OS que lê o estado que o mod Narsil publica no seu tópico privado do ntfy.sh e o mostra em três lugares: um tile com dois anéis para seus limites, uma complicação para qualquer mostrador e um app com cada conversa aberta. Cada guia explica uma das partes dele e como pedir ao Claude que a construa.',
      'Ele é experimental: só sabe o que o mod publica quando um turno termina enquanto você está longe do computador, e se atualiza a cada 15 minutos. O código dele é público sob a licença GPL v3, então os guias o citam e apontam para cada arquivo.',
    ],
    listTitle: 'Os guias',
    startCta: 'Começar o primeiro guia',
    stages: ptDiagrams.stages.watch,
  },
  guide: {
    breadcrumbLabel: 'Trilha de navegação',
    stepOf: 'Guia {current} de {total}',
    updated: 'Atualizado',
    verifiedWith: 'Conferido com o Claude Code {version}',
    sourcesTitle: 'Para ir além: como o mod real faz',
    sourcesIntro:
      'Estes arquivos fazem parte dos projetos originais. Leia-os para ver como o projeto real resolve o mesmo problema. O código citado nesta página vem deles e mantém sua licença: {license}.',
    pathNavLabel: 'Guias desta trilha',
    tocTitle: 'Nesta página',
    pagerLabel: 'Guia anterior e próximo',
    previous: 'Anterior',
    next: 'Próximo',
    backToPath: 'Todos os guias desta trilha',
    summaryTitle: 'Nesta trilha',
    guideCount: '{count} guias',
    readingMinutes: 'Cerca de {value} min de leitura',
    readingHours: 'Cerca de {value} h de leitura',
    guideMinutes: '{value} min',
    stagesTitle: 'O caminho em um relance',
    stageGuide: 'Guia {number}: {title}',
    coffeeTitle: 'Este guia ajudou?',
    coffeeText:
      'Todos os guias são gratuitos. Se este poupou seu tempo, você pode me pagar um café.',
    coffeeCta: 'Me pague um café',
  },
  tools: {
    title: 'Ferramentas',
    description:
      'Pequenas ferramentas que rodam no navegador e ajudam a entender os guias: teste as regras do Narsil Mastermind com os seus próprios valores antes de pedir ao Claude que as construa.',
    intro:
      'Cada ferramenta executa uma regra do Narsil Mastermind para você testar com os seus próprios valores. Depois de entender a regra, você consegue descrevê-la com clareza ao Claude e conferir que o que ele constrói se comporta do mesmo jeito.',
    privacy:
      'Tudo roda no seu navegador. Nada do que você digita sai desta página nem entra em um link.',
    open: 'Abrir a ferramenta',
    xp: {
      title: 'Calculadora de XP',
      description:
        'Conte turnos terminados, testes que passam e subagentes terminados para ver o XP, o nível e o estágio que a Narsil alcança no Narsil Mastermind, e quanto falta para o próximo.',
      intro:
        'A Narsil ganha 10 XP por turno terminado, 5 por execução de testes que passa e 3 por subagente que termina. Cada nível pede 100 XP a mais que o anterior, e cinco estágios mudam a aparência dela.',
      guideText: 'Como a Narsil ganha experiência e cresce',
      turnsLabel: 'Turnos terminados',
      testsLabel: 'Testes que passam',
      agentsLabel: 'Subagentes terminados',
      resultLabel: 'Onde a Narsil está',
      total: '{xp} XP no total.',
      level: 'Nível {level} · {into}/{needed} XP',
      stage: 'Estágio {stage} de {stages}.',
      nextStage:
        'O estágio {stage} começa no nível {level}: faltam {xp} XP, cerca de {turns} turnos terminados a mais.',
      grown: 'A Narsil já cresceu por completo: o estágio 5 é o último.',
    },
    cache: {
      title: 'Relógio do cache',
      description:
        'Escolha assinatura ou chave de API e os minutos desde a última requisição para ver quanto cache de prompt resta, como o Narsil Mastermind conta.',
      intro:
        'O cache de prompt dura 60 minutos em um plano de assinatura e 5 minutos com uma chave de API, contados a partir da última requisição do último turno. Quando esfria, a próxima mensagem é cobrada por inteiro. Você também pode definir outra duração à mão para testar.',
      guideText: 'Como o Narsil Mastermind mostra o cache de prompt',
      accountLabel: 'Como você usa o Claude Code',
      accounts: {
        plan: 'Plano de assinatura',
        api: 'Chave de API',
        custom: 'À mão',
      },
      customLabel: 'Duração do cache (minutos)',
      elapsedLabel: 'Minutos desde a última requisição',
      resultLabel: 'Cache de prompt',
      lasts: 'O cache dura {minutes} min.',
      warm: 'Cache: restam {left} min',
      cold: 'Cache frio: a próxima mensagem é cobrada por inteiro',
    },
  },
  support: {
    title: 'Apoie o Narsil Workshop',
    description:
      'O Narsil Workshop é gratuito e nunca terá anúncios nem preço. Se ele ajudar você, pode me pagar um café para escrever mais guias.',
    lines: [
      'Obrigado por ler o Narsil Workshop. Todos os guias são gratuitos e vão continuar assim: sem anúncios, sem cadastro e sem custo, nunca.',
      'Se um guia ajudou você a criar seu próprio mod com o Claude, pode me pagar um café. É um pagamento único do valor que você quiser, e é totalmente opcional.',
      'Cada café vira mais guias, prompts e ferramentas para quem quer construir com o Claude Code e entender o que constrói.',
    ],
    donate: 'Me pague um café',
    unavailable: 'As doações ainda não estão abertas.',
    flow: {
      title: 'Para onde vai o seu café',
      steps: ['Um café', 'Tempo para escrever e manter guias', 'Guias grátis para todos'],
      promises: ['Sem anúncios', 'Sem cadastro', 'Sem analytics, nunca pede seus tokens'],
    },
    about: {
      title: 'Sobre o desenvolvedor',
      name: 'Hernán David Figueroa',
      photoAlt: 'Foto de Hernán David Figueroa',
      bio: 'Desenvolvedor full-stack com mais de 8 anos de experiência, especializado em pagamentos seguros. Trabalho com terminais POS e recursos de pagamento para Android e iOS no setor de fintech. Criei o Narsil Mastermind e este workshop para que qualquer pessoa possa entender e ampliar o Claude Code. Moro em Bogotá.',
      connect: 'Vamos nos conectar:',
    },
    reposTitle: 'O código-fonte',
    repos: {
      mastermind: 'Narsil Mastermind, o assistente de voz para o Claude Code',
      android: 'Narsil para Android, o app para celular',
      watch: 'Narsil Watch, o app para Wear OS',
    },
    developer: {
      text: 'Eu crio e mantenho o Narsil Mastermind e este workshop por conta própria.',
      link: 'Ver meu perfil de desenvolvedor',
    },
  },
}
