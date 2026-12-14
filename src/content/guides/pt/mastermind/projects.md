---
title: Projetos com o facilitador
description: 'Como /idea e project_mode fazem do Claude um facilitador de projetos: resumo, ideias, plano e próximos passos, uma pergunta por vez, enviados à lista do Anduril ao fechar.'
route: mastermind
order: 12
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/idea/register.ts
  - repo: mastermind
    path: hooks/idea/record.ts
  - repo: mastermind
    path: app/project.cjs
  - repo: mastermind
    path: app/renderer/panels.js
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: odd/tasks/idea-port.md
---

## O que faz

Um projeto normalmente começa como um monte solto de pensamentos. O facilitador transforma o monte num registro: que problema você resolve, o que você quer, quais ideias você guarda, o plano e o que fazer em seguida. O Claude pergunta e escreve. Você responde.

Digite `/idea my-shelf` numa pasta e a sessão entra no modo facilitador. Daí em diante o Claude molda o projeto com você, uma pergunta por vez, em quatro etapas:

1. **O resumo (brief):** o problema, o objetivo, o público e as restrições.
2. **Ideias:** propostas e reunidas, depois escolhidas ou descartadas.
3. **Um plano** de passos ordenados, montado a partir das ideias escolhidas.
4. **Próximos passos:** as poucas ações concretas que vêm logo depois desta conversa.

O registro vive na pasta da sessão, em `docs/project/`:

- `project.json`: o registro em si, que as ferramentas escrevem.
- `PROJECT.md`: uma cópia legível dele.
- `concept.<ext>`: a imagem do conceito, quando existe.

Os comandos, como o README os lista:

| Comando                   | O que faz                                                                      |
| ------------------------- | ------------------------------------------------------------------------------ |
| `/idea <name>`            | Inicia um projeto nesta pasta e liga o modo.                                   |
| `/idea`                   | Retoma o projeto da pasta.                                                     |
| `/idea imagen`            | Pede ao Claude que faça a imagem do conceito.                                  |
| `/idea cerrar`            | Sai do modo. Recusa enquanto o plano ou os próximos passos estiverem faltando. |
| `/idea cerrar forzar`     | Sai do modo mesmo sem eles.                                                    |
| `/idea cerrar sin enviar` | Sai do modo sem enviar nada ao Anduril.                                        |

`imagen` significa "imagem", `cerrar` "fechar", `forzar` "forçar" e `sin enviar` "sem enviar". A ferramenta `project_mode` está sempre listada, então você também pode dizê-lo com as suas palavras, digitado ou ditado: "abre el modo idea para Estantería" ("abra o modo ideia para Estantería").

**Anduril** é o assistente de e-mail e agenda de desktop da pessoa autora, e guarda uma lista de tarefas chamada **Pendientes** ("pendentes"). Fechar um projeto envia as tarefas dele para lá, como tarefas de um projeto com o mesmo nome: primeiro os próximos passos, depois os passos do plano, depois as ideias abertas e escolhidas. As ideias descartadas não são enviadas, e cada item vai uma vez. Sem o Anduril, as tarefas esperam o próximo fechamento.

Na janela (guia [4](/pt/mods/mastermind/the-window/)), os painéis **Brief** e **Ideas** à esquerda mostram o registro ao vivo. Abrir um projeto abre a janela quando ela está fechada e o Electron está instalado ao lado do mod.

## Como funciona por dentro

O mod divide o trabalho em dois arquivos. `hooks/idea/record.ts` é puro: o formato do registro, a cópia em Markdown, o que o fechamento envia e o prompt do facilitador. `hooks/idea/register.ts` cuida do lado do motor: as ferramentas, o comando e o estado.

### O modo vive no estado da sessão

O modo é um atom, então sobrevive a um recarregamento do mod. O código escreve o plugin e a chave como literais, porque o motor lista o estado de um módulo a partir deles:

```ts
const session = atom(
  { plugin: 'narsil-mastermind', key: 'idea' } as const,
  { isActive: false, project: null } as IdeaSession,
  { shape: 'idea-1' },
)
```

O comentário acima dele explica a etiqueta `shape`: mude-a quando os campos mudarem, e o motor recusa o que uma versão anterior guardou.

### O facilitador é uma seção do prompt de sistema

Enquanto o modo está ligado, `facilitator(project)` acrescenta uma seção ao prompt de sistema do Claude. Ela contém as regras da conversa e o registro atual. As regras, citadas de `record.ts`:

- "Be proactive: propose concrete ideas, alternatives and tradeoffs without waiting to be asked." (Seja proativo: proponha ideias concretas, alternativas e trade-offs sem esperar que lhe peçam.)
- "Ask exactly one question at a time, then stop and wait for the answer." (Faça exatamente uma pergunta por vez, depois pare e espere a resposta.)
- "Before saving, say in one or two lines what you will save; save once the person agrees." (Antes de salvar, diga em uma ou duas linhas o que vai salvar; salve quando a pessoa concordar.)
- As quatro etapas, e "Do not write product code in this mode unless the person explicitly asks for it." (Não escreva código de produto neste modo, a menos que a pessoa peça explicitamente.)

O prompt também diz para escrever o registro em espanhol, já que o plano, os próximos passos e as ideias viram tarefas do Anduril. O commit `90bcea5` (2026-12-10) "feat: write ideas and Anduril tasks in Spanish" tornou essa regra explícita.

### Ferramentas que escrevem o registro

`project_mode` está sempre listada. Enquanto o modo está ligado, o Claude também tem `save_brief`, `save_plan`, `add_idea`, `set_idea_status`, `set_next_steps`, `attach_file`, `save_concept_image` e `get_project`. O Claude nunca edita `docs/project/` à mão: o prompt diz que o registro é mantido "only through the Narsil Mastermind project tools" (só pelas ferramentas de projeto do Narsil Mastermind).

As opções de `project_mode` são `action` (`open` ou `close`), `name`, `force` e `sendToAnduril`. `force: true` fecha sem plano e próximos passos, e `sendToAnduril: false` fecha sem enviar.

### As escritas se revezam

Toda mudança lê o registro inteiro, edita e o escreve de volta. Duas chamadas ao mesmo tempo sobrescreveriam uma à outra. O código as põe numa fila, e uma guarda faz qualquer escrita fora dela falhar em voz alta:

```ts
async function saveProject(io: Io, project: Project): Promise<Project> {
  // A new write path outside the queue is easy to add: this makes the tests catch it.
  if (!isQueued) throw new Error('project record writes must run through serialized()')
```

### O que o fechamento envia

`tasksFor(project)` monta a lista, a mais acionável primeiro: próximos passos, passos do plano em ordem, depois toda ideia que não foi descartada. Cada tarefa tem uma chave (uma ideia pelo seu id, um passo pelo seu texto) guardada em `sentToAnduril`, de modo que fechar de novo envia só o que é novo. A descrição da tarefa nomeia o projeto, por exemplo `Paso 2 de 5 del plan del proyecto "my-shelf" (Narsil Mastermind).` ("Passo 2 de 5 do plano do projeto..."). Cada tarefa é salva com a ferramenta `save_task` do Anduril, cujo campo de projeto é o nome do projeto.

Se o Anduril responde com uma recusa, o projeto diz isso e fechar de novo envia o resto. Fechar também recusa enquanto `missingToClose(project)` não está vazio, e é por isso que o Claude esboça um plano e próximos passos quando você quer parar mais cedo.

### A janela lê o registro, nunca um caminho vindo da página

`app/project.cjs` lê `<folder>/docs/project/project.json` para a sessão que a janela mostra. A página nunca envia um caminho. O processo principal pega a pasta que o hub reporta para essa sessão, lê no máximo 1 MB e repassa só os campos que os painéis desenham. A imagem do conceito só é lida quando realmente está dentro de `docs/project/`, links seguidos, como png, jpg ou webp de no máximo 10 MB. Uma pasta de sessão que é um compartilhamento de rede é recusada, para que o Windows nunca envie as suas credenciais ao servidor de um compartilhamento.

### O facilitador toma o lugar de um painel de navegador

O Mastermind mostra o registro nos painéis da janela, não num painel de navegador. A janela não mostra mais o plano, os próximos passos, os arquivos nem a imagem do conceito, mas o `/idea` ainda os mantém no registro. Um projeto fechado sai da janela até o `/idea` abri-lo de novo (commit `d46ea16`).

## Construa com o Claude

Peça ao Claude um pequeno modo facilitador com um registro em disco. A ideia que ele precisa acertar é que toda escrita passa por uma fila e que uma ferramenta recusa fechar um projeto sem o plano dele.

### Um prompt que você pode usar

O prompt a seguir foi escrito para este guia como sugestão. Não é o prompt da pessoa autora.

> No meu mod do Claude Code `my-facilitator`, adicione um facilitador de projetos. `/start <name>` liga um modo e o guarda num atom com uma etiqueta `shape`. Enquanto ele está ligado, acrescente ao prompt de sistema (`prompt.compose`) uma seção que diga ao Claude que faça uma pergunta por vez e trabalhe em quatro etapas: resumo, ideias, plano, próximos passos. Registre as ferramentas `save_brief`, `save_plan`, `add_idea`, `set_next_steps` e `get_project`, que mantêm `docs/project/project.json` com `$.fs`. Passe toda escrita por uma fila de promises e lance um erro se uma escrita rodar fora dela. Escreva também um `PROJECT.md` legível depois de cada mudança. Adicione uma ferramenta `project_mode` com `action: open | close`; fechar deve recusar enquanto o plano ou os próximos passos estiverem vazios, a menos que `force` seja true. Confira toda API com os tipos do plugin-authoring e adicione testes com `claude-code/testing`.

### O que conferir na resposta do Claude

1. O modo é guardado num atom, então um recarregamento o mantém, e o registro é um arquivo JSON com um campo `version`.
2. Duas chamadas de ferramenta ao mesmo tempo não perdem uma escrita: todas as escritas passam por uma fila.
3. As ferramentas que escrevem o registro só são listadas enquanto o modo está ligado; `project_mode` está sempre listada.
4. Fechar sem plano ou próximos passos é recusado, com as partes que faltam nomeadas, e `force` o contorna.
5. Fechar envia cada tarefa uma vez: as chaves enviadas ficam guardadas no registro.

Se uma verificação falhar, diga ao Claude o que você vê: "chamei `set_idea_status` e `add_idea` juntas e uma ideia sumiu".

### Como a pessoa autora pediu

Este foi registrado. `odd/tasks/idea-port.md` no narsil-mastermind guarda as palavras da pessoa autora como specs.

#### Registrado: o passo e o objetivo

O plano do próprio projeto, em `docs/project/PROJECT.md`, passo 5, move as ferramentas do facilitador e o registro `docs/project/` para o mod e faz a janela substituir o painel do navegador. O registro de tarefas (`idea-port.md`) registra que a pessoa autora começou o trabalho com a mensagem registrada como L1 (2026-12-03):

> "Ya mergee, continúa con el paso 5"

Tradução para o português: já fiz o merge, continue com o passo 5.

#### Registrado: o layout da janela

A mudança posterior de layout está registrada em `odd/tasks/window-panels.md`, spec S1 (2026-12-05): "vamos a eliminar files, y concepto no los veo muy utiles, vamos a pasar el brief a ese lado izquierdo, asi que al lado izquierdo va a quedar ideas y brief". Tradução para o português: vamos eliminar Files e Concept, não os acho muito úteis; passamos o brief para o lado esquerdo, então o lado esquerdo fica com Ideas e Brief.

#### Reconstrução a partir do histórico de commits

A partir de `git log` no narsil-mastermind:

- `c55ca9e` (2026-12-03) "feat(mod): port narsil-idea's project facilitator". As ferramentas, `project_mode`, `/idea`, o prompt e o fechamento para o Anduril, em `hooks/idea/`.
- `ac53323` e `703a4bb` (2026-12-03) leem o registro da pasta da sessão mostrada, e só de dentro dela. Um verificador independente achou que um link em `docs/project` fazia a janela ler o registro de outra pasta; isso foi corrigido.
- `fc3dfe3` (2026-12-03) desenha os painéis a partir do registro.
- `52bd929` (2026-12-05) põe o Brief acima das Ideas à esquerda.
- `6fc32c6` (2026-12-10) acrescenta `propose_idea`, coberto no guia [14](/pt/mods/mastermind/plan-and-warnings/).
- `d46ea16` (2026-12-10) "fix: hide closed projects in the window until they open again".

Um detalhe do registro de tarefas: o port corrigiu um bug do original. `set_idea_status` conferia o estado com `in`, então uma palavra como `toString` passava. Agora confere as chaves próprias.

## Código de referência

Estes trechos são citados como estão do [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Os comentários nos arquivos ficam como a pessoa autora os escreveu.

De `hooks/idea/record.ts`, o que falta antes de um projeto poder fechar:

```ts
export const missingToClose = (project: Project): string[] => [
  ...(project.plan.length === 0 ? ['a plan'] : []),
  ...(project.nextSteps.length === 0 ? ['next steps'] : []),
]
```

Também de `record.ts`, o começo do que o fechamento entrega ao Anduril (o ramo das ideias é cortado aqui):

```ts
export function tasksFor(project: Project): OutgoingTask[] {
  const of = `del proyecto "${project.name}" (Narsil Mastermind).`
  return [
    ...project.nextSteps.map(step => ({ key: `next:${step}`, kind: 'next step' as const, name: step, description: `Siguiente paso ${of}` })),
```

De `hooks/idea/register.ts`, a guarda da fila mostrada acima, e a entrada de `project_mode`:

```ts
properties: { action: { type: 'string', enum: ['open', 'close'] }, name: { type: 'string' }, force: { type: 'boolean' }, sendToAnduril: { type: 'boolean' } },
```

O formato do registro é `{ version: 1, name, createdAt, updatedAt, brief, plan, ideas, nextSteps, files, concept }`, de `emptyProject`. Uma ideia tem um estado `open`, `chosen` ou `discarded`, desenhado em `PROJECT.md` como `○`, `✓` e `✗`.

## Erros comuns e como testar

Estes vêm do código e do registro de tarefas:

- **Escrever fora da fila.** Duas chamadas ao mesmo tempo se sobrescrevem. Mantenha uma fila e faça uma escrita fora dela lançar um erro.
- **Deixar o Claude editar o registro à mão.** Os painéis leem `project.json`. Diga no prompt que só as ferramentas o escrevem.
- **Confiar num caminho vindo da página.** A janela nunca pede um caminho; ela pede uma sessão. Teste que um caminho enviado pela página não lê nada.
- **Seguir um link para fora da pasta.** Uma junção em `docs/project` pode apontar para outro projeto. Confira o caminho real do registro e da imagem.
- **Conferir um estado com `in`.** Ele deixa passar nomes herdados como `toString`. Confira as chaves próprias.
- **Fechar sem um plano.** O facilitador não terminou até o plano e os próximos passos estarem salvos. Recuse, e deixe `force` ser explícito.
- **Enviar a mesma tarefa duas vezes.** Guarde as chaves do que foi enviado, no registro.

Para testar, `claude plugin test .` roda os testes do mod, entre eles `hooks/idea.test.tsx` (17 testes quando o facilitador foi portado). O lado da janela roda com `node --test --test-timeout=8000 app/test/*.test.mjs`, onde `app/test/project.test.mjs` e `bridge.test.mjs` guardam as sondagens do verificador independente. Experimente à mão: `/idea my-shelf` numa pasta vazia, responda duas perguntas e depois olhe `docs/project/PROJECT.md`.

## Para ir além

- O próximo guia, [13](/pt/mods/mastermind/orchestrator/), trata de dirigir o trabalho a partir de uma conversa. As ideias dele também terminam no Anduril, pelo passo de aprovação no guia [14](/pt/mods/mastermind/plan-and-warnings/).
- Acrescente uma etapa ao facilitador, por exemplo riscos, e veja o que `missingToClose` deveria pedir.
- Faça a janela mostrar o plano e os próximos passos de novo.
- Envie as tarefas do projeto a outra lista de tarefas. O único lugar que conhece o Anduril é `sendToAnduril` em `register.ts`.
