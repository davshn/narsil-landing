import type { DiagramCopy } from '../index'

export const ptDiagrams: DiagramCopy = {
  stages: {
    mods: [
      { title: 'Os arquivos', text: 'Três arquivos pequenos e a função que registra os hooks.' },
      { title: 'O objeto $', text: 'Como o mod chega à tela, ao armazenamento e à rede.' },
      { title: 'Rodar e testar', text: 'Instalar, recarregar, validar e testar.' },
      { title: 'Onde aparece', text: 'O terminal, o app desktop, o VS Code e o celular.' },
      {
        title: 'Reutilizar com cuidado',
        text: 'O que a licença MIT pede quando você reutiliza código do Narsil.',
      },
    ],
    mastermind: [
      { title: 'As peças', text: 'O mod, o hub local e o que cada sessão reporta.' },
      { title: 'A janela', text: 'O mapa mental ao vivo, os painéis e o chat.' },
      { title: 'Sua voz', text: 'Permissões e perguntas, ditado, leitura em voz alta, aprovação.' },
      { title: 'Planejar o trabalho', text: 'Projetos, o orquestrador, o Plano e os Avisos.' },
      { title: 'Ficar de olho', text: 'Vulnerabilidades, e os níveis e os humores da Narsil.' },
      { title: 'Proteger tudo', text: 'Cada chave, onde ela fica e o que sai do seu PC.' },
    ],
    android: [
      { title: 'O que é', text: 'Um app que junta o claude.ai e os avisos da Narsil.' },
      {
        title: 'Hospedar o Claude',
        text: 'Uma WebView, os scripts da página e para onde vai cada link.',
      },
      { title: 'Dentro da página', text: 'A faixa e o menu lateral com seus limites.' },
      { title: 'A aparência', text: 'As cores da Narsil, claras de dia e escuras à noite.' },
      { title: 'Avisos', text: 'Notificações nativas vindas do ntfy, seladas com sua chave.' },
    ],
    watch: [
      { title: 'O que é', text: 'Seus limites e conversas em um relógio Wear OS.' },
      { title: 'Ler o estado', text: 'O tópico do ntfy do mod, lido e aberto.' },
      { title: 'No mostrador', text: 'Um tile com dois anéis e uma complicação.' },
      { title: 'O app', text: 'Cada conversa, a configuração e a atualização a cada 15 minutos.' },
    ],
  },
}
