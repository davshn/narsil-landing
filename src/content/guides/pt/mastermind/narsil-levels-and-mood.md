---
title: Níveis, humores e conversas da Narsil
description: 'Como a Narsil cresce com XP em cinco etapas, encena cada ferramenta com um humor, e como Conversaciones mostra o estado, o contexto, o cache de prompt de cada sessão e os limites do plano.'
route: mastermind
order: 16
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/xp.ts
  - repo: mastermind
    path: hooks/mood.ts
  - repo: mastermind
    path: hooks/usage.ts
  - repo: mastermind
    path: app/renderer/level.js
  - repo: mastermind
    path: app/renderer/limits.js
  - repo: mastermind
    path: app/renderer/conversations.js
  - repo: mastermind
    path: app/renderer/narsil/sprite.js
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: odd/tasks/narsil-moods.md
---

## O que faz

A Narsil é a serpente marinha no centro do mapa mental da janela (guia [5](/pt/mods/mastermind/mind-map/)). Ela não é decoração. Mostra, num relance, o que a conversa que você está olhando está fazendo e quanto trabalho ela já viu até o fim. Os níveis, os humores e o sprite dela fazem parte do Mastermind, que os conta no mod de cada sessão.

**Ela cresce.** Toda sessão ganha experiência (XP) pelas mesmas três coisas:

| O quê                              | XP  |
| ---------------------------------- | --- |
| Um turno que termina numa resposta | 10  |
| Uma execução de testes que passa   | 5   |
| Um subagente que termina           | 3   |

Um turno que deixa trabalho em segundo plano rodando não ganha nada. O nível N precisa de N × 100 XP: o nível 1 precisa de 100 para chegar ao nível 2, o nível 2 precisa de mais 200, e assim por diante. As cinco etapas dela começam nos níveis 1, 5, 10, 20 e 35, o que dá um total de 0, 1.000, 4.500, 19.000 e 59.500 XP. O XP é guardado no armazenamento do mod, compartilhado por toda sessão, então uma conversa nova não começa do zero. No alto da janela você lê, por exemplo, "⭐ Nivel 5 · 100/500 XP" ("Nível 5"): o maior que qualquer sessão reporta. Quando ela sobe de nível, comemora por 6 segundos ("NIVEL 3"), e por 9 quando chega a uma etapa nova ("¡ETAPA 2!").

**Ela encena o humor.** Cada ferramenta tem o seu humor, e o sprite o representa: lendo quando o Claude lê, procurando para Grep, Glob e a web, escrevendo para Edit e Write, executando para Bash, pensando enquanto o modelo pensa, e assim por diante. Quando uma ferramenta falha, ela se assusta, e quando um turno termina com uma resposta, ela comemora.

**A lista de conversas.** O painel **Conversaciones** da coluna da direita lista toda conversa que o hub conhece (guia [2](/pt/mods/mastermind/the-hub/)). Cada linha diz:

- o estado dela em palavras: `TRABAJANDO` (trabalhando), `TE NECESITA` (precisa de você), `TERMINADA` (terminada), `PARADA` (parada) ou `ERROR`;
- o nome dela, que é o do repositório, e "orquestadora" para o orquestrador (guia [13](/pt/mods/mastermind/orchestrator/));
- o quanto a janela de contexto dela está cheia, como uma barra e uma porcentagem, âmbar a partir de 60 % e vermelha a partir de 85 %, com os tokens ao passar o mouse ("82k / 200k");
- quanto tempo dura o cache de prompt dela: "🧊 42 min", depois "🧊 fría" ("fria").

**Os limites do plano** ficam no alto, ao lado do estado do hub: "5 h: 19 % · se reinicia 02:10" e "Semanal: 56 % · se reinicia lun, 23:00" ("reinicia na segunda, 23:00"), cada um como uma pastilha preenchida até onde foi usada, âmbar em 80 %.

## Como funciona por dentro

Os módulos em `hooks/` são funções puras sobre valores simples. `hooks/register.tsx` cuida do armazenamento, dos eventos e do relógio, e envia os resultados ao hub com cada relatório. A janela confere de novo cada número antes de ele chegar ao desenho dela.

### XP e níveis

A regra inteira cabe em `hooks/xp.ts`. Ela guarda uma chave no armazenamento, `xp`, um número inteiro. `levelOf` sobe pelos níveis:

```ts
export function levelOf(xp: number): Level {
  let level = 1
  let left = Math.max(0, Math.floor(xp))
  while (left >= level * PER_LEVEL) {
    left -= level * PER_LEVEL
    level += 1
  }
  return { level, into: left, needed: level * PER_LEVEL }
}
```

`progressOf(xp)` devolve o total, o nível, o quanto já avançou nele, o quanto ele precisa e a etapa. Sem XP ainda, nada vai no relatório. Um valor guardado de qualquer versão é lido por `xpOf`, que devolve um inteiro ou zero.

### Quais comandos contam como testes

Uma execução de testes que passa é um comando `Bash` ou `PowerShell` cujo texto combina com uma lista e que não falhou. A lista inclui o próprio executor do Node: `npm test`, `pnpm test`, `yarn test`, `go test`, `cargo test`, `node --test`, `claude plugin test`, `pytest`, `vitest`, `jest` e outros. A verificação `isTestCommand` é uma expressão regular com um limite de palavra em volta do nome de cada executor, aplicada ao texto do comando. A execução só conta quando a ferramenta não devolveu um erro.

### Humores: uma tabela e uma função para o fim

`hooks/mood.ts` tem doze humores: `greeting`, `idle`, `thinking`, `talking`, `reading`, `searching`, `writing`, `running`, `asking`, `scared`, `celebrating` e `failed`. Uma tabela mapeia cada ferramenta a um humor, e qualquer coisa desconhecida é `running`:

```ts
export function toolMood(tool: string): Mood {
  return ASKING_TOOLS.has(tool) ? 'asking' : (MOOD_BY_TOOL[tool] ?? 'running')
}
```

O mod acompanha os eventos da sessão e reporta o humor assim que ele muda: `greeting` quando a sessão começa, `thinking` quando um turno começa e enquanto o modelo pensa, `talking` enquanto a resposta da conversa principal chega em streaming, o humor da própria ferramenta em cada chamada de ferramenta, `asking` para uma pergunta, um plano ou uma permissão, e `scared` quando uma ferramenta falha. As ferramentas de lista de tarefas não mudam nada, nem as chamadas de outros mods. Só contam as chamadas da conversa principal, não as de um subagente.

O fim do turno é uma função à parte:

```ts
export function endMood(
  reason: string,
  { isAsked, background }: { isAsked: boolean; background: number },
): Mood {
  if (reason === 'answer') return isAsked ? 'asking' : background > 0 ? 'running' : 'celebrating'
  return reason === 'aborted' ? 'idle' : 'failed'
}
```

Uma resposta comemora, a menos que lhe deixe uma pergunta (`asking`) ou ainda haja trabalho em segundo plano rodando (`running`). Um turno interrompido é `idle` e qualquer outro fim é `failed`. Em `register.tsx`, o XP do turno só é pago quando o humor com que ele termina não é `running`, e é por isso que um turno com trabalho ainda rodando não ganha nada.

### Contexto e o cache

`hooks/usage.ts` monta os dois campos de uma linha. `contextField` guarda a porcentagem, os tokens e o tamanho da janela quando a última resposta os disse, arredondados e limitados entre 0 e 100. `cacheField` guarda quando o cache esfria, como `endsAt`, a partir da hora da última requisição de um turno terminado. Quanto ele dura depende da sua conta:

```ts
export const CACHE_MINUTES_PLAN = 60
export const CACHE_MINUTES_KEY = 5
```

Um plano com limites de uso é uma assinatura, então o cache dura uma hora. O de uma chave de API dura cinco minutos. Uma conversa trabalhando não mostra cache, já que o turno dela o escreve de novo. Uma conversa iniciada antes de o mod reportar o contexto dela mostra "Contexto: —".

### O sprite e a lista na janela

O sprite é `app/renderer/narsil/sprite.js`. Ele é desenhado numa shadow root, à parte dos estilos da página, e só de novo quando o humor, a etapa ou uma comemoração mudam, para que as animações continuem rodando. Ela tem uma pose animada para cada estado (`hola`, `parada`, `trabajando`, `necesita`, `terminado`, `error`) nos temas claro e escuro, em cinco etapas. Os cliques passam por ela até o mapa.

`app/renderer/conversations.js` põe cada conversa no lugar que ela recebeu quando entrou pela primeira vez, de modo que uma mudança de estado ou da sessão mostrada não move nenhuma; uma nova vai por último, e a janela mantém a ordem quando abre de novo. A mostrada fica emoldurada e marcada com "aquí" ("aqui"). Um clique mostra essa conversa. A seta dela a abre no app Claude. O ✕ dela pergunta primeiro, depois a remove da lista e a arquiva no app.

`app/renderer/limits.js` pega os limites de cada sessão e guarda, para cada tipo, a maior leitura do período atual. As sessões leem os limites com um pequeno intervalo entre si, e uma leitura de um período que já reiniciou não vale. `app/renderer/level.js` confere que o formato do XP são números inteiros dentro dos limites e guarda o maior total de qualquer sessão.

## Construa com o Claude

Peça ao Claude um pequeno sistema de experiência com um módulo puro. A ideia que ele precisa acertar é que as regras são funções puras e o código do motor só as alimenta.

### Um prompt que você pode usar

O prompt a seguir foi escrito para este guia como sugestão. Não é o prompt da pessoa autora.

> No meu mod do Claude Code `my-pet`, adicione experiência. Ponha as regras num módulo puro `xp.ts` sem imports do motor: 10 XP para um turno que termina com `answer`, 5 para um comando Bash que combina com uma lista de executores de teste e não falha, e 3 para um subagente que termina. O nível N precisa de N × 100 XP para chegar ao nível N+1; escreva `levelOf(xp)` devolvendo `{ level, into, needed }` e `stageOf(level)` com cinco etapas que começam nos níveis 1, 5, 10, 20 e 35. Guarde o total no armazenamento do mod sob uma só chave, `xp`, leia-o com uma função que devolva 0 para qualquer coisa que não seja um número finito positivo e acrescente-o ao relatório da sessão. Um turno que termina com trabalho em segundo plano ainda rodando não ganha nada. Teste `levelOf` nos limites (99, 100, 299, 300 XP) e `stageOf` em 4, 5, 34 e 35.

### O que conferir na resposta do Claude

1. `xp.ts` não importa nada do motor, então um teste unitário não precisa de mock.
2. O total é guardado numa só chave e lido por uma função que rejeita valores que não sejam números finitos positivos.
3. `levelOf(100)` é o nível 2 com 0 dentro dele e `levelOf(299)` é o nível 2 com 199 dentro dele.
4. A etapa muda exatamente nos níveis 5, 10, 20 e 35.
5. Só um resultado de Bash que não falhou conta como uma execução de testes que passou.

Se uma verificação falhar, diga ao Claude o que você vê: "cheguei a 100 XP e a barra ainda diz nível 1".

### Como a pessoa autora pediu

Este foi registrado. `odd/tasks/narsil-moods.md` no narsil-mastermind guarda as palavras.

#### Registrado: traga ela inteira

A spec S1 cita a pessoa autora (2026-12-07):

> "deberias traer todo, y actuar de acuerdo a lo que hace la conversacion, con las reglas de narsil pet"

Tradução para o português: você deveria trazer tudo, e agir de acordo com o que a conversa faz, com as regras do narsil pet. Quando o plano foi mostrado, a pessoa autora pediu que o trabalho fosse em outro pull request: "en otro pr, el 40 ya lo mergee" (em outro PR, o 40 eu já mesclei, o dos níveis). O plano aprovado está na S2 do mesmo arquivo: as regras de humor no mod de cada sessão, enviadas ao hub só quando o humor muda, e o sprite desenhado numa shadow root.

O mesmo registro (S3) diz que um turno que termina com trabalho em segundo plano ainda rodando não ganha XP.

#### Reconstrução a partir do histórico de commits

- `6fb16ab` (2026-12-07) "feat: bring Narsil's levels from narsil-pet to Mastermind". A mensagem dele: cada sessão ganha XP (10 por turno respondido, 5 por execução de testes que passa, 3 por subagente terminado), o guarda no armazenamento do mod e o reporta. A janela mostra o nível e comemora um nível ou etapa nova.
- `3c26ce4` (2026-12-07) "feat: report Narsil's mood under narsil-pet's rules". Cada sessão acompanha o que o Claude faz e reporta o humor quando ele muda.
- `c35ec8e` e `f03325a` (2026-12-07) reportam ao hub o preenchimento do contexto e o cache de prompt de cada sessão e listam toda conversa com o estado, o contexto e o cache dela.
- `0cac797` (2026-12-04) "feat(app): show the plan's 5-hour and weekly limits at the top". A mensagem dele diz que, para cada limite, vale a maior leitura do período atual.
- `acc1c02` (2026-12-13) "fix(app): check the shape of Narsil's experience before it reaches her drawing". É por isso que `level.js` confere os números de novo.

## Código de referência

Estes trechos são citados como estão do [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT).

De `hooks/xp.ts`, os três ganhos e as etapas:

```ts
export const XP_GAIN = {
  turn: 10,
  tests: 5,
  agent: 3,
} as const

// Narsil grows up in stages: the first level of each, from the hatchling (stage 1) to the grown serpent (stage 5).
export const STAGE_FROM = [1, 5, 10, 20, 35] as const

export function stageOf(level: number): number {
  return STAGE_FROM.filter((from) => level >= from).length || 1
}
```

De `hooks/mood.ts`, as ferramentas cujas chamadas não são trabalho para ela:

```ts
// The main conversation's task list: keeping it is no work she acts out.
const QUIET_TOOLS = new Set([
  'TodoWrite',
  'TaskCreate',
  'TaskUpdate',
  'mcp__ccd_turn__update_plan',
  'mcp__ccd_turn__wrap_up',
])
```

De `hooks/usage.ts`, quando o cache esfria:

```ts
export function cacheField(requestAt: number, minutes: number): CacheField {
  return { endsAt: requestAt + minutes * 60_000, minutes }
}
```

De `app/renderer/level.js`, o texto no alto da janela:

```js
export const levelText = (xp) => `⭐ Nivel ${xp.level} · ${xp.into}/${xp.needed} XP`
```

## Erros comuns e como testar

- **Pôr as regras no hook.** XP, níveis e humores são puros em `xp.ts` e `mood.ts`. O hook só os alimenta.
- **Pagar por um turno com trabalho rodando.** Um turno que para com tarefas em segundo plano ainda rodando não terminou. Ele mostra `running` e não ganha nada.
- **Deixar os subagentes moverem ela.** Só as chamadas da conversa principal definem o humor dela. As chamadas de um subagente a fariam pular de um lado para o outro.
- **Contar como trabalho as chamadas da lista de tarefas do próprio app.** Elas estão na lista silenciosa.
- **Confiar num número guardado.** O valor de qualquer versão passa por `xpOf`. A janela confere o formato de novo antes de desenhar.
- **Misturar a duração do cache.** O cache de uma assinatura dura uma hora e o de uma chave de API cinco minutos. Uma conversa trabalhando não mostra nenhum.
- **Mover linhas a cada mudança.** Uma linha mantém o lugar que recebeu quando entrou pela primeira vez.

Para testar, `claude plugin test .` roda `hooks/xp.test.ts`, `hooks/mood.test.ts` e `hooks/usage.test.ts`. O lado da janela roda com `node --test --test-timeout=8000 app/test/*.test.mjs`. Experimente à mão: peça ao Claude que leia um arquivo e veja-a agir como `reading`, depois rode os seus testes e veja o XP crescer 5 quando passam.

## Para ir além

- A arte do sprite vem de `tools/port-narsil-sprite.mjs` e `tools/narsil-loop.mjs`, que transformam vídeos de 8 segundos em pequenos loops. As etapas 1 e 2 têm loops mais nítidos feitos pela própria pessoa autora.
- Acrescente um sexto ganho, por exemplo um pull request mesclado, e decida de onde vem o evento dele.
- Compare a barra de contexto com o anel de contexto no mapa mental (guia [5](/pt/mods/mastermind/mind-map/)): qual dos dois deveria avisar você primeiro?
- O guia [17](/pt/mods/mastermind/keys-and-privacy/) fecha a trilha com as chaves e o que sai do seu computador.
