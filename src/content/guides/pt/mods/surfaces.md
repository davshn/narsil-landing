---
title: 'Superfícies: terminal, desktop, VS Code e app móvel'
description: Onde um mod desenha, quais elementos cada superfície tem e como escrever um único hook de desenho que funcione no terminal, no app desktop, no VS Code e no app móvel.
route: mods
order: 4
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: hooks/register.tsx
  - repo: mastermind
    path: hooks/window.ts
  - repo: mastermind
    path: app/main.cjs
---

## O que faz

O mesmo mod pode desenhar no terminal, no app desktop do Claude, no VS Code e no app móvel do Claude. Cada um desses lugares é uma superfície, e cada uma tem seu próprio conjunto de elementos (caixas, textos, botões, campos).

Este guia explica como um mod descobre em qual superfície desenha, o que cada superfície oferece e como pedir ao Claude um único desenho que funcione em todas.

## Como funciona por dentro

Um mod desenha registrando um hook em `ui.render` para um componente. O hook recebe uma instância de componente em `e`:

- `e.component`: qual local é desenhado (`AbovePrompt`, `Pane`, `ToolUse` e outros).
- `e.surface`: onde é desenhado: `terminal`, `desktop`, `mobile` ou `vscode`.
- `e.props`: as props do próprio local, como dados simples.
- `e.viewport`: quando a superfície já mediu, o tamanho em que desenha, em células de caractere.

Uma sessão pode desenhar em várias superfícies ao mesmo tempo, por exemplo um terminal e dois celulares. `$.session.surfaces()` lista todas as superfícies em que a sessão desenha, com o terminal primeiro. Um hook de desenho não precisa dessa lista: ele é chamado uma vez por superfície e lê `e.surface` a cada vez.

Os elementos não são globais. `$.ui.resolve(e)` retorna a tabela da superfície em que `e` é desenhado, e o hook extrai dela suas tags JSX por desestruturação. Restringir `e.surface` restringe o tipo da tabela.

| Superfície | Elementos                                                                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `terminal` | `Box`, `Text`, `Button`, `Input`, `Select`, `Link`, `Code`, `Markdown`, `Progress`, além de `Client`, `Raster` e `Image`. Sem `Svg`. |
| `desktop`  | Os nove elementos compartilhados, além de `Svg` e `Client`.                                                                          |
| `vscode`   | A tabela do desktop sem `Client`.                                                                                                    |
| `mobile`   | Os nove elementos compartilhados, além de `Svg`. Sem `Client`.                                                                       |

No celular, um app recebe um `Input` ou um `Select` somente se tiver declarado que os desenha, e um `Box` vazio caso contrário; o mesmo vale para `Progress`, que recai em seu `Box` e seu `Text`. Um hook não tem como saber o que o app recebeu.

Onde cada local é desenhado, conforme o arquivo de declarações informa:

| Local                                            | Emitido em                          | Observações                                                                                                                                                                      |
| ------------------------------------------------ | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AbovePrompt` (a faixa acima do prompt)          | somente terminal, desktop e celular | Uma linha por plugin. A pessoa pode recolhê-la ou focá-la.                                                                                                                       |
| `Pane` (aberto com `$.ui.open`)                  | todas as superfícies conectadas     | Encaixado no layout de tela cheia do terminal; caso contrário, acima do prompt. No app desktop, também pode ser um pequeno `widget`, lido de `e.props.placement`.                |
| `ToolUse` (a linha de uma chamada de ferramenta) | todas as superfícies conectadas     | No celular, uma árvore que mantém a linha costuma ser desenhada como uma linha discreta abaixo dela; um `borderStyle` ou `backgroundColor` no `Box` que a contém pede um cartão. |

Duas saídas não passam por `ui.render`. `$.ui.status(text)` fixa uma linha para o plugin sob o prompt. `$.ui.toast(text)` flutua sobre o canto superior direito da transcrição e, onde a transcrição é impressa no histórico de rolagem, é uma linha na barra de notificações. O arquivo de declarações não lista, superfície por superfície, onde essas duas aparecem.

## Construa com o Claude

A armadilha das superfícies é que um mod pode parecer certo na superfície que você testa e quebrar em outra. Por isso, o prompt pede ao Claude que consulte a tabela de elementos antes de usar um elemento e que teste todas as superfícies:

> Usando a skill plugin-authoring, adicione uma faixa acima do prompt ao meu mod do Claude Code `greeter`: um hook `ui.render` em `AbovePrompt` que mostre a contagem de chamadas de ferramentas e a superfície em que é desenhado, e que retorne `next(e)` quando `e.props.hasSurvey` for verdadeiro. Pegue os elementos de `$.ui.resolve(e)`. Depois, desenhe um `Pane` com o id de pedido `notes` que mostre um campo de texto só onde a superfície tiver `Input` e não for móvel, e a linha "Ask Claude to add a note." em todos os outros casos. Escreva um teste com `claude-code/testing` que monte o painel em `terminal`, `desktop`, `vscode` e `mobile` em um único laço.

Quando o Claude responder, confira:

1. Os elementos vêm de `$.ui.resolve(e)`. Nenhum é importado ou presumido.
2. Todo elemento que não está nas quatro tabelas (`Input`, `Svg`, `Raster`, `Image`, `Client`) é verificado antes do uso, com uma alternativa.
3. O teste percorre as quatro superfícies.
4. Nenhum hook de desenho chama `$.state.set`.

Mesmo que você só use o terminal, esse laço de teste é como você descobre se o mod funciona no app desktop e no celular.

## Entenda o código, passo a passo

É assim que uma boa resposta fica. Leia para entender por que cada verificação está ali e para comparar com o que o Claude escreveu.

### 1. Uma faixa que lê sua superfície

```tsx
import { atom, read } from 'claude-code'
import type { Register } from 'claude-code'

const calls = atom({ plugin: 'greeter', key: 'calls' } as const, 0)

export const register: Register = (on) => {
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const { Box, Text } = $.ui.resolve(e)
    const count = await read($, calls)
    const where = e.surface === 'terminal' ? 'in the terminal' : `on ${e.surface}`

    return (
      <Box>
        <Text dimColor>
          {count} tool calls {where}
        </Text>
      </Box>
    )
  })
}
```

`Box` e `Text` estão em todas as tabelas, então esta árvore é desenhada onde quer que a faixa seja emitida. O hook cede a vez a uma pesquisa (`e.props.hasSurvey`) retornando `next(e)`.

### 2. Use um elemento só onde a superfície o tem

Quando uma árvore precisa de um elemento que algumas superfícies não têm, verifique a tabela em vez de presumir. Este exemplo segue a regra do arquivo de declarações: mostre um campo de texto só onde a superfície tem `Input` e não é o celular, e recorra a texto em todos os outros casos.

```tsx
on('ui.render', { component: 'Pane', requestId: 'notes' }, async ($, e) => {
  const elements = $.ui.resolve(e)
  const { Box, Text } = elements
  const Input = e.surface !== 'mobile' && 'Input' in elements ? elements.Input : undefined

  return (
    <Box flexDirection="column">
      <Text bold>Notes</Text>
      {Input ? (
        <Input key="new" label="New note" onSubmit={() => undefined} />
      ) : (
        <Text dimColor>Ask Claude to add a note.</Text>
      )}
    </Box>
  )
})
```

A mesma verificação com `'Svg' in elements` mantém o terminal, que não tem `Svg`, em uma alternativa de texto.

### 3. Ajuste o tamanho ao espaço que você recebe

Um hook de `Pane` ou de `AbovePrompt` dimensiona sua árvore por `e.props.bodyColumns`, a caixa em que desenha. Ela é mais estreita que o viewport enquanto um painel está encaixado ao lado da transcrição. Uma mudança de largura executa de novo todos os locais com hooks, então uma árvore dimensionada a partir de `bodyColumns` continua correta.

### 4. Teste em todas as superfícies

`claude plugin test` monta um componente em uma superfície que o teste nomeia, nunca em uma presumida. Repita o mesmo corpo em um laço sobre as superfícies:

```tsx
for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
  const ui = await $.ui.mount({ ...PANE, surface })
  expect(await ui.find({ type: 'Text', text: /Notes/ })).toBeDefined()
  await ui.unmount()
}
```

`PANE` contém `plugin`, `component`, `requestId` e `props`, como no exemplo `pane.test.tsx` da skill.

## Erros comuns e como testar

- **Presumir a tabela de uma superfície.** `Svg` não está na tabela do terminal, e `Raster` e `Image` estão apenas na do terminal. Verifique a tabela (`'Svg' in elements`) ou restrinja `e.surface`, e os tipos dizem quais elementos você pode usar.
- **Uma árvore que não valida.** Um elemento que a superfície não tem, uma prop que ela não aceita ou um filho onde não cabe nenhum faz o hook falhar. Só ele é ignorado, e as partes dos outros plugins continuam sendo desenhadas. O log de depuração e, enquanto a pasta de um plugin recarrega a quente, a transcrição informam o motivo.
- **Depender de `Input` no celular.** Um app móvel que não o desenha não mostra nada no lugar. Ofereça outro caminho, como pedir ao Claude por meio de uma ferramenta registrada.
- **Esperar a faixa em todo lugar.** Nesta versão, o arquivo de declarações emite `AbovePrompt` somente nas superfícies terminal, desktop e celular. Um `Pane` é emitido em todas as superfícies conectadas.
- **Uma única superfície nos testes.** Um teste que monta só em `terminal` não prova nada sobre as outras. Repita em um laço sobre as quatro.

## Para ir além

O Narsil Mastermind é um mod que não desenha em nenhuma dessas superfícies. A pasta `hooks/` dele nunca chama `$.ui` e não registra nenhum hook `ui.render`; a interface é um app Electron próprio, em `app/` (`app/main.cjs` cria o seu `BrowserWindow`). A tabela de estrutura do README descreve a janela como "the Electron app" (o app Electron): o mapa mental ao vivo de uma sessão, os painéis em volta, o chat e um cartão para cada permissão ou pergunta à sua espera.

O mod e a janela conversam por um hub local. O mod reporta cada sessão a ele (`hooks/register.tsx`), e ele mesmo inicia a janela a partir de `hooks/window.ts` quando você trabalha no app desktop do Claude: `openWindow` confere que o Electron está instalado ao lado do mod e o inicia desvinculado pelo PowerShell. Isso só funciona no Windows, e o README diz que a janela abre quando "Electron is installed beside the mod" (o Electron está instalado ao lado do mod), o que exige um `npm install` único em `app/`.

Os dois desenhos diferem em onde mora a interface. Um mod que desenha por `ui.render` fica limitado aos elementos de cada superfície e aparece nas superfícies que a sessão tem. Uma janela própria não é limitada por elas, mas é um programa à parte que você instala e inicia ao lado do mod. Para o que o Narsil Mastermind faz dentro do próprio Claude Code (relatórios, permissões, perguntas, prompts), veja "Do que é feito um mod".
