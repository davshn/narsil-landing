---
title: O orquestrador
description: 'Como o /orquestar faz uma conversa dirigir o trabalho entre seus repositórios com um acordo de trabalho, um formato de relatório, plan_usage e um freio de gastos em 80 % dos limites.'
route: mastermind
order: 13
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/boss/rules.ts
  - repo: mastermind
    path: hooks/boss/register.ts
  - repo: mastermind
    path: hooks/boss/repo.ts
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/decisions/2026-12.md
  - repo: mastermind
    path: odd/tasks/orchestrator.md
---

## O que faz

Quando você trabalha em vários repositórios, a parte difícil não é o código. É lembrar qual tarefa está onde, o que está esperando você e o que não pode acontecer sem você. O orquestrador é uma conversa que guarda isso.

Digite `/orquestar` ("orquestrar") em qualquer conversa e ela se torna o orquestrador. Você dirige o trabalho entre os repositórios da sua pasta de projetos, principalmente por voz pela janela (guia [11](/pt/mods/mastermind/approving-by-voice/)). O orquestrador faz o trabalho ele mesmo, no repositório de que cada tarefa trata e no seu próprio worktree. Ele só inicia subagentes quando são necessários: partes independentes de um plano aprovado que podem rodar ao mesmo tempo, ou uma leitura tão ampla que encheria a conversa. Nunca abre outra conversa.

| Comando            | O que faz                          |
| ------------------ | ---------------------------------- |
| `/orquestar`       | Faz desta conversa o orquestrador. |
| `/orquestar salir` | Sai do modo.                       |

`salir` significa "sair". A ferramenta `orchestrator_mode` (`action`: `open` ou `close`) está sempre listada, então você pode pedi-lo com as suas palavras. O modo é guardado no estado da sessão, então sobrevive a um recarregamento. Abri-lo traz a janela para esta conversa.

Três coisas vêm com o modo:

- **As regras.** O prompt de sistema as leva palavra por palavra, com o briefing dos subagentes e o formato de relatório.
- **O acordo de trabalho.** Toda tarefa o segue: plano primeiro, uma branch e um worktree, verificações antes de cada push, e nada enviado, aberto como pull request ou mesclado sem você.
- **`plan_usage`.** Uma ferramenta que diz quanto de cada limite do plano foi usado, quando ele reinicia e se o freio de gastos se aplica.

As regras são escritas para a configuração da própria pessoa autora. Elas nomeiam `E:\Proyectos` como a pasta que guarda os repositórios e escrevem no texto as decisões permanentes da pessoa dona. Use o guia para aprender o formato e depois mude essas linhas para a sua máquina.

## Como funciona por dentro

Todas as regras moram num só arquivo, `hooks/boss/rules.ts`. `hooks/boss/register.ts` liga e desliga o modo e entrega o texto. `hooks/boss/repo.ts` lê o repositório de cada sessão para os Avisos (guia [14](/pt/mods/mastermind/plan-and-warnings/)).

### Um acordo, três canais

As mesmas nove regras chegam a toda conversa, com pequenas diferenças em quem aprova e para onde vão as ideias. O tipo do código é `Channel = 'orchestrator' | 'direct' | 'lead'`:

- **`lead`:** o próprio orquestrador, trabalhando para você diretamente em qualquer repositório.
- **`orchestrator`:** uma sessão de projeto que o orquestrador iniciou, cujo primeiro prompt começa com `# Brief:`. Ela recebe o acordo e o formato de relatório no prompt de sistema.
- **`direct`:** qualquer conversa que você mesmo abre. Ela recebe o mesmo acordo: você aprova o plano dela na conversa, e ela só trabalha no próprio worktree quando tem um.

Assim as regras ficam num só lugar. As nove regras, em resumo:

1. **Plano primeiro.** Relate a opinião e o plano com `STATUS: plan` e não mude nada até você aprovar.
2. **Git.** Nunca faça commit na `main`. Trabalhe numa branch a partir de uma `main` atualizada, no próprio worktree, com Conventional Commits e as verificações do projeto antes de cada push. Uma tarefa, uma branch, um pull request comum.
3. **Revisão do gentle-ai.** Você aprovou de antemão a revisão independente para cada candidato, então a sessão roda de imediato a invocação `granted` dela. Enviar, o pull request e o merge ainda seguem a regra 4.
4. **Esperar você antes de** enviar ou abrir o pull request, apagar o que não pode ser reconstruído, ou mudar algo fora da tarefa.
5. **Nunca** acrescentar etiquetas a pull requests, mesclar, nem tocar num repositório de que a tarefa não trata.
6. **Artefatos** (código, comentários, commits, pull requests, docs) são em inglês. Ideias e tarefas do Anduril são em espanhol.
7. **Ideias e correções** notadas fora da tarefa vão para você com `propose_idea`, e no relatório sob `IDEAS`. Não aja sobre elas.
8. **Ao terminar,** volte para a `main`.
9. **Pausar e retomar** a pedido: termine o passo, relate `STATUS: blocked` e continue a partir de `NEXT` depois.

### O formato do relatório

Todo turno termina com este relatório, e as duas primeiras linhas dele precisam fazer sentido sozinhas, porque a janela as lê em voz alta primeiro:

```
STATUS: plan | working | needs-decision | blocked | done
DECISION: <one question for the owner with its options, or "none">
SUMMARY: <two or three lines: what is true now>
DETAILS: <plan, changes, checks run with their results, branch and pull request>
IDEAS: <ideas or corrections outside this task, or "none">
NEXT: <what you do once the owner answers, or "nothing">
```

A janela transforma um relatório em fala com a decisão primeiro (guia [10](/pt/mods/mastermind/reading-aloud/)), e os Avisos mostram as sessões cujo último relatório diz `needs-decision` ou `blocked`.

### Os subagentes recebem as regras no briefing

Um subagente não recebe o prompt de sistema do mod. Por isso o orquestrador cola as regras de subagente em cada briefing, por inteiro: faça só a sua parte, nunca envie nem mescle, rode as verificações e relate cada uma com o resultado, nunca apague o que não pode ser reconstruído, e quando a parte parecer errada, pare com `STATUS: needs-decision`. O briefing também cita o pedido da pessoa dona palavra por palavra e as regras do `CLAUDE.md` do próprio projeto. O orquestrador roda no máximo quatro ao mesmo tempo, nunca dois no mesmo worktree, e confere cada diff e roda ele mesmo as verificações antes de acreditar num relatório.

### O freio de gastos

`BRAKE_PERCENT` vale 80. Com `plan_usage`, o orquestrador lê os limites de 5 horas e semanal do plano em cada relatório e antes de iniciar um subagente. Quando qualquer limite chega a 80 %, ele não inicia nenhum subagente novo, termina o passo em andamento e relata `STATUS: blocked`, dizendo quando o limite reinicia. `usageText` monta a resposta:

```ts
const verdict =
  braking.length > 0
    ? `The spending brake applies (${braking.map((limit) => LIMIT_NAMES[limit.kind] ?? limit.kind).join(' and ')} at or past ${BRAKE_PERCENT} %): start no new subagent, finish the step in progress and pause.`
    : `Every limit is under ${BRAKE_PERCENT} %.`
```

O motor dá os limites por `$.session.usage()` (`five_hour` e `seven_day`, com `percentUsed` e `resetsAt`). Num plano sem limites, `plan_usage` diz que nenhum é conhecido ainda. O motor responde ao registro de uma ferramenta só com a ferramenta, então `plan_usage` continua listada depois que o modo fecha e recusa ali.

### Como o modo chega ao prompt

O motor aceita um hook `prompt.compose` sem correspondência por mod, então a seção do facilitador e a do orquestrador passam por um só hook, cada uma protegida pelo próprio modo. Um teste fixa as duas seções juntas. Um prompt de usuário que começa com `# Brief:` faz de uma sessão uma sessão de projeto.

### As decisões vivem em arquivos

`docs/decisions/` guarda uma linha datada por decisão da pessoa dona sobre como o orquestrador funciona, um arquivo por mês. As regras mandam o orquestrador acrescentar uma linha só para decisões sobre o próprio orquestrador, e propô-la para o acordo quando você corrige algo que deveria valer para toda tarefa.

## Construa com o Claude

Peça ao Claude um modo que muda o prompt de sistema e oferece uma ferramenta. A ideia que ele precisa acertar é que as regras vêm de uma fonte única, entregue por um só hook.

### Um prompt que você pode usar

O prompt a seguir foi escrito para este guia como sugestão. Não é o prompt da pessoa autora.

> No meu mod do Claude Code `my-boss`, adicione um modo orquestrador. `/orchestrate` o liga e `/orchestrate leave` o desliga; guarde o modo num atom. Ponha as regras num só arquivo, `rules.ts`, como uma string com um acordo de trabalho (plano primeiro, uma branch por tarefa, nada enviado nem mesclado sem mim) e um formato de relatório que termine todo turno com `STATUS`, `DECISION`, `SUMMARY`, `DETAILS`, `IDEAS`, `NEXT`. Acrescente esse texto ao prompt de sistema por `prompt.compose` só enquanto o modo está ligado. Registre uma ferramenta `plan_usage` que leia `$.session.usage()` e diga, para os limites de 5 horas e semanal, quanto foi usado e se algum está em 80 % ou mais; recuse a ferramenta fora do modo. Confira toda API com os tipos do plugin-authoring e teste que a seção aparece só enquanto o modo está ligado.

### O que conferir na resposta do Claude

1. As regras são uma constante num arquivo, e a seção é acrescentada por `prompt.compose` só enquanto o modo está ligado.
2. O modo sobrevive a um recarregamento porque é guardado num atom.
3. `plan_usage` devolve a porcentagem usada de cada limite e diz se o freio de 80 % se aplica, com a palavra "reset" quando sabe quando.
4. Uma sessão que não ligou o modo não recebe nenhum texto do orquestrador.
5. O formato do relatório é citado nas regras, não resumido.

Se uma verificação falhar, diga ao Claude o que você vê: "as regras do orquestrador também aparecem numa conversa em que eu nunca digitei o comando".

### Como a pessoa autora pediu

Este foi registrado. `docs/decisions/` e `odd/tasks/orchestrator.md` no narsil-mastermind guardam as palavras.

#### Registrado: o objetivo e as decisões

O objetivo do projeto em `docs/project/PROJECT.md` o nomeia: orquestrar com sessões por projeto, um acordo de trabalho, relatórios, um freio de gastos, pausar e retomar, decisões e Anduril.

O registro de tarefas (`orchestrator.md`, L1, 2026-12-04) registra a ordem que iniciou o passo: "Ya mergee, continúa con el paso 6" (já fiz o merge, continue com o passo 6). A sua S5 registra a escolha da pessoa autora de como ligar o modo, "Modo con comando (Recomendado)": um comando `/orquestar` e uma ferramenta `orchestrator_mode` "para pedirlo con palabras o por voz" (para pedi-lo com palavras ou por voz).

A decisão de 2026-12-10 mudou como o orquestrador funciona. A pessoa autora escreveu:

> "la otra opcion es hacer las tareas que requieran orquestacion en la conversacion principal y solo sugagentes cuando sea necesario (nunca abrir conversaciones nuevas ya que es un complique y no puedo manejarlo por voz)"

Tradução para o português: a outra opção é fazer as tarefas que exigem orquestração na conversa principal e usar subagentes só quando necessário (nunca abrir conversas novas, já que é uma complicação e não consigo lidar com isso por voz). A mesma entrada registra "asegurate que las reglas de mastermind se cumplan, no son opcionales" (garanta que as regras do mastermind sejam cumpridas, não são opcionais).

O freio de gastos foi uma ideia adotada em 2026-11-27, registrada em `docs/decisions/2026-11.md`: "a spending brake at 80 % of the plan limits with written checkpoints" (um freio de gastos em 80 % dos limites do plano com pontos de controle escritos).

#### Reconstrução a partir do histórico de commits

- `e91db3e` (2026-12-04) "feat(mod): orchestrate with narsil-boss's rules from any session". O modo, as regras e `plan_usage`.
- `0c6df2e` e `4d34c7a` (2026-12-04) relatam o que os Avisos leem de cada sessão e o desenham.
- `f234a29` (2026-12-05) "feat(boss): give every conversation the working agreement and the report format".
- `6ca0837` (2026-12-10) "feat(orchestrator): work in its own conversation with subagents, never new sessions". A mensagem dele dá o motivo: sob o Controle Remoto, o app Claude se recusa a iniciar uma sessão em outra pasta, e a pessoa dona não consegue acompanhar outras conversas por voz.

## Código de referência

Estes trechos são citados como estão do [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT).

De `hooks/boss/rules.ts`, as constantes que marcam uma sessão de projeto e o freio:

```ts
export const BRIEF_MARK = '# Brief:'

/** The 80 % of the spending brake, on any plan limit. */
export const BRAKE_PERCENT = 80
```

Os três canais:

```ts
type Channel = 'orchestrator' | 'direct' | 'lead'
```

A primeira regra do acordo, como o modelo a monta, com `approves` mudando conforme o canal:

```ts
1. **Plan first.** Before changing anything, report your opinion and plan, with \`STATUS: plan\`. Cover the approach, the files, the risks, and anything in the request that looks wrong or conflicts with the code. ${approves} If the plan changes materially later, stop and report again.
```

## Erros comuns e como testar

- **Abrir outras conversas.** Sob o Controle Remoto o app recusa, e você não consegue acompanhar por voz. Faça o trabalho na conversa do próprio orquestrador.
- **Dois escritores num worktree.** As regras proíbem isso. Dê a cada subagente o seu.
- **Acreditar num relatório.** O orquestrador lê o diff e roda ele mesmo as verificações antes de lhe dizer que uma tarefa está pronta.
- **Iniciar um subagente além do freio.** Leia `plan_usage` antes de iniciar um, não depois.
- **Subagentes sem as regras.** Um subagente nunca vê o prompt de sistema. Cite as regras no briefing dele.
- **Regras que diferem em dois lugares.** Uma sessão de projeto, uma sessão direta e o orquestrador compartilham um texto montado por `agreementRules`. Uma cópia num `CLAUDE.md` se desvia.
- **Deixar os seus próprios caminhos.** `E:\Proyectos` é da pessoa autora. Mude-o antes de compartilhar as regras.

Para testar, `claude plugin test .` roda `hooks/boss.test.tsx` (o modo, as seções, `plan_usage`, o briefing) e `hooks/boss/repo.test.ts` (os interpretadores que leem `gh` e `git`). Durante o passo do orquestrador, o registro contou 79 testes do mod passando. Experimente à mão: digite `/orquestar`, peça uma tarefa pequena e confira que a primeira resposta é um relatório que começa com `STATUS: plan` e que nada muda antes de você aprovar.

## Para ir além

- Leia o próximo guia, [14](/pt/mods/mastermind/plan-and-warnings/), para o que os painéis mostram sobre as sessões que o orquestrador dirige, e onde as ideias dele esperam a sua aprovação.
- Ponha o freio de gastos numa porcentagem diferente e veja quais testes e textos precisam mudar.
- Acrescente uma regra sua ao acordo e anote o motivo em `docs/decisions/`, com a data e as suas palavras, como a pessoa autora faz.
- Compare com o guia [12](/pt/mods/mastermind/projects/): o facilitador molda o que construir, o orquestrador dirige como isso é construído.
