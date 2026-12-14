---
title: Chaves e privacidade
description: 'Quais chaves o Narsil Mastermind usa (o token do hub, a chave da janela, uma chave do Gemini e uma do Fish Audio), onde cada uma fica, como revogá-la, e o que sai do seu computador e o que nunca sai.'
route: mastermind
order: 17
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hub/server.mjs
  - repo: mastermind
    path: hooks/hmac.ts
  - repo: mastermind
    path: hooks/hub-guard.ts
  - repo: mastermind
    path: app/window-key.cjs
  - repo: mastermind
    path: app/voice/gemini.cjs
  - repo: mastermind
    path: app/voice/speech.cjs
  - repo: mastermind
    path: app/terminal.cjs
  - repo: mastermind
    path: hooks/speak.ts
  - repo: mastermind
    path: hooks/suggest.ts
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/project/PROJECT.md
---

## O que faz

Um assistente de voz que pode aprovar permissões é um programa em que você precisa confiar, então este guia lista todo segredo que ele usa e todo byte que sai do seu computador. São quatro segredos e quatro tipos de tráfego.

**Os quatro segredos**

| Segredo                        | O que protege                                   | Quem o cria         |
| ------------------------------ | ----------------------------------------------- | ------------------- |
| O token do hub                 | O hub, que escuta só em `127.0.0.1`             | O mod, uma vez      |
| A chave da janela              | As respostas às permissões e os prompts ditados | A janela, uma vez   |
| Uma chave de API do Gemini     | O ditado                                        | Você, no Google     |
| Uma chave de API do Fish Audio | A leitura em voz alta                           | Você, no Fish Audio |

O Narsil Mastermind não usa nenhuma chave de API da Anthropic. O Claude Code continua funcionando na sua assinatura do Claude, como sempre.

**O que sai do computador**

- **O áudio do seu microfone** vai para o Gemini só enquanto um ditado está aberto: de "Narsil" ou do botão do microfone até o ditado terminar. Nada é enviado enquanto você não dita.
- **O texto para o Fish Audio** vai quando a janela lê em voz alta, a menos que o alto-falante esteja silenciado: um resumo curto de uma resposta, um relatório, um aviso, ou uma permissão ou pergunta lida para você.
- **Nomes e versões de pacotes** vão para o OSV.dev quando a janela confere uma pasta atrás de vulnerabilidades (guia [15](/pt/mods/mastermind/vulnerabilities/)). Não precisa de chave.
- **Requisições ao Haiku** vão para a Anthropic, pela sua própria sessão: uma sugestão de próxima mensagem e um resumo falado, uma de cada por turno, contadas no custo da sessão.

**O que nunca sai, ou nunca funciona**

- Aprovar não depende da nuvem. "Confirmo" é ouvido pelo próprio reconhecedor do Windows no seu computador.
- O token do hub nunca vai para a porta numa requisição.
- O mapa mental recebe um rótulo curto e uma estação, nunca um comando, o conteúdo de um arquivo, um padrão de busca ou uma consulta.
- Nenhuma das chaves é enviada a outro host, e nenhuma é posta na página.

## Como funciona por dentro

### O token do hub e as requisições assinadas

A primeira sessão que inicia o hub cria um token e o guarda no armazenamento do mod, então toda sessão usa o mesmo. O hub escreve `hub.json` com a sua porta e o seu token na pasta do hub (`MASTERMIND_STATE_DIR`, por padrão `%LOCALAPPDATA%\narsil-mastermind`), que pertence ao seu usuário do Windows.

Uma sessão nunca envia o token. Outro programa local poderia ter tomado a porta enquanto nenhum hub rodava, e aprenderia o token na primeira requisição. Por isso o mod assina cada requisição. O cabeçalho `x-mastermind-sign` guarda um HMAC-SHA256, sob o token, de `request\n<nonce>\n<method>\n<path and query>\n<body>`, com um nonce novo de 32 dígitos a cada vez. O hub responde com `x-mastermind-proof`, um HMAC da própria resposta, e o mod só aceita uma resposta com essa prova. Uma resposta sem ela conta como um hub fora do ar, então as permissões vão para o prompt habitual. O commit `21bb12d` (2026-12-13) fez a mudança: "sign the mod's requests so a program on the hub's port gets no token and approves nothing". `hooks/hmac.ts` guarda o HMAC em código simples, então assinar não toma nenhum turno do laço de eventos.

O hub também responde só a requisições endereçadas a `127.0.0.1:<port>` ou `localhost:<port>`, contra o DNS rebinding, e recusa um corpo acima de 1 MB.

### Por que o token não basta

Toda sessão lê o token, porque ele está em `hub.json` e no armazenamento. Se bastasse, uma sessão poderia responder à própria permissão. Por isso as respostas e os prompts ditados precisam de um segundo segredo, a **chave da janela**: um cabeçalho `x-mastermind-window`. A janela a cria uma vez, 32 bytes aleatórios como 64 dígitos hexadecimais, e a guarda criptografada para o seu usuário do Windows com o `safeStorage` do Electron, num arquivo chamado `window-key` na pasta de dados dela. Onde o sistema não consegue criptografar, a chave não é salva e dura enquanto a janela durar. O hub guarda só o hash da chave e a esquece quando encerra.

O README diz quanto isso vale: "raises the cost of an attack rather than closing it" (eleva o custo de um ataque em vez de fechá-lo). Um programa rodando como você ainda pode decifrar a chave, ou registrar uma antes de a janela abrir.

### O mod se mantém longe dos arquivos do hub

`hooks/hub-guard.ts` pergunta ao próprio prompt do Claude, nunca à janela nem à voz, por qualquer chamada cuja entrada nomeia `hub.json`, o armazenamento dos mods (`.claude\plugins\store`, onde o token é guardado), outro arquivo da pasta do hub ou a porta do hub. Ele lê a entrada como foi escrita, então um caminho ou endereço montado por um script não é visto. Os arquivos do hub são o único lugar em que "aprovar por voz" para.

### A chave do Gemini

O ditado precisa de uma chave de API do Gemini. O processo principal da janela (nunca a página) a lê a cada ditado, de um de dois lugares:

- a variável de ambiente `GEMINI_API_KEY`;
- a primeira linha de `gemini-key.txt` na pasta do hub.

Como é lida cada vez, acrescentá-la não precisa de reinício. Sem chave, "Narsil" diz que ela está faltando e nada é enviado. A chave vai ao Google por um WebSocket e a lugar nenhum mais: `MASTERMIND_GEMINI_ENDPOINT` aceita só `ws://127.0.0.1:<port>` ou `ws://localhost:<port>`, para verificações na sua própria máquina, e qualquer outro valor é ignorado. Uma mensagem de erro esconde a chave. O áudio só é enviado entre o início de um ditado e o fim dele, e um ditado é descartado após 10 segundos sem fala e termina em um minuto.

### A chave do Fish Audio

A leitura em voz alta precisa de uma chave de API do Fish Audio: `FISH_API_KEY`, ou a primeira linha de `fish-key.txt` na mesma pasta. A voz é uma da biblioteca do Fish Audio, nomeada pelo id de 32 caracteres no endereço dela, em `MASTERMIND_TTS_VOICE` ou `fish-voice.txt`. A janela envia o texto a `https://api.fish.audio/v1/tts` com a chave como cabeçalho bearer, e nunca segue um redirecionamento, porque o cabeçalho iria junto. Ela lê primeiro com um modelo gratuito, `s3-pro-free`, e quando ele recusa (uso justo esgotado ou sem crédito) usa o pago, `s3-pro`, por uma hora. A nota sob o chat diz quando o modelo pago começa.

### Mantendo as chaves longe do que roda no seu shell

O terminal da janela inicia o PowerShell para você. O ambiente dele é filtrado, então `GEMINI_API_KEY`, `FISH_API_KEY` e toda configuração `MASTERMIND_*` ficam de fora. Um programa que você roda ali nunca vê as chaves. A busca de arquivos da voz nunca encontra um arquivo oculto, um repositório de chaves (`.pem`, `.key`, `.keystore`, `.tfvars`, `id_rsa`), `hub.json`, nem um arquivo cujo nome diga key, token, password, credential ou secret, então um "agrega el archivo" falado não consegue anexar um.

### Que texto vai ao Fish Audio, exatamente

- Um resumo falado curto de cada resposta, que o Haiku escreve sem títulos, caminhos, nomes de arquivos nem código. Sem um, as duas primeiras frases da resposta.
- A decisão e o resumo de um relatório.
- Um aviso novo, uma vez.
- Uma permissão ou pergunta enquanto espera você: quem pede, para qual ferramenta e o que faz ("e2e pide permiso para Bash: npm test. ¿Lo apruebas?"). Uma permissão cujo detalhe passa de 400 caracteres não é lida; ela fica no seu cartão.

Então um comando curto chega ao Fish Audio quando a janela o lê. Silencie o alto-falante se isso for demais. Tudo continua no cartão.

### As requisições ao Haiku

Depois de cada turno, o mod pede ao Haiku duas coisas curtas: um palpite sobre a sua próxima mensagem (a partir da sua última mensagem e da resposta do Claude, cada uma cortada no fim) e um resumo falado da resposta (os primeiros 4.000 e os últimos 2.000 caracteres de uma resposta quando é longa). Ambas são uma chamada por turno, feitas pela sua própria sessão do Claude Code, e contadas no custo da sessão. Rodam só enquanto a janela está aberta.

### Como revogar cada segredo

- **O token do hub:** é criado uma vez e guardado no armazenamento do mod. O README não documenta nenhuma rotação. Um jeito razoável, que este guia não testou: encerre o processo do hub, apague o token do armazenamento e inicie uma sessão nova para o mod criar outro.
- **A chave da janela:** apague o arquivo `window-key` na pasta de dados da janela. A janela cria uma nova. O hub mantém a primeira que recebeu até encerrar, então encerre o hub também.
- **A chave do Gemini:** apague-a no Google, na página em que a criou (as chaves de API do Google AI Studio), depois remova `GEMINI_API_KEY` e `gemini-key.txt`. Apagar só o arquivo deixa a chave viva no Google.
- **A chave do Fish Audio:** apague-a na página de chaves de API da sua conta do Fish Audio, depois remova `FISH_API_KEY` e `fish-key.txt`.

### A permissão mínima

O código não precisa de mais do que uma chave para o uso único de cada serviço: uma chave do Gemini que alcance o WebSocket do Gemini Live (o modelo `gemini-3.5-transcribe-live` por padrão) e uma chave do Fish Audio que possa chamar o texto para fala. Crie cada chave só para este mod, nunca reutilize a chave de outro projeto e restrinja-a à única API onde o seu provedor deixar restringir uma chave. O nível gratuito basta para começar. A nota da pessoa autora sobre o nível do Gemini, em `docs/project/PROJECT.md`: passar para o nível pago "se hace en Google activando la facturación" (se faz no Google ativando o faturamento), e o app não sabe nem mostra em que nível você está.

## Construa com o Claude

Peça ao Claude um pequeno programa que lê um segredo de dois lugares e o envia a um só host. A ideia que ele precisa acertar é que o segredo nunca chega à página, a um registro nem a outro host.

### Um prompt que você pode usar

O prompt a seguir foi escrito para este guia como sugestão. Não é o prompt da pessoa autora.

> No processo principal do meu app Electron, adicione uma função `readSetting` que devolva uma chave de API de uma variável de ambiente `EXAMPLE_API_KEY`, ou senão da primeira linha de `example-key.txt` numa pasta de estado (remova um BOM e pegue só a primeira linha), e só quando combinar com `^[A-Za-z0-9._-]{20,200}$`. Leia-a a cada requisição, não no início. Chame `https://api.example.com/v1/speak` com ela como cabeçalho `Bearer` e `redirect: 'error'`. Aceite um endpoint alternativo por `EXAMPLE_ENDPOINT` só quando for `http://127.0.0.1:<port>` ou `http://localhost:<port>`. Nunca passe a chave à página pelo preload, e filtre `EXAMPLE_API_KEY` de qualquer shell que o app inicie. Adicione testes para o arquivo, o ambiente, uma chave malformada, uma alternativa remota e um redirecionamento.

### O que conferir na resposta do Claude

1. A chave é lida no processo principal, a cada chamada, e nenhuma função do preload a devolve.
2. Uma chave que não combina com o formato é tratada como ausente, nunca enviada.
3. `redirect: 'error'` está definido, de modo que o cabeçalho nunca segue um redirecionamento.
4. O endpoint alternativo rejeita todo host que não seja local.
5. O nome da chave é filtrado do ambiente de um shell filho, e o arquivo da chave está no `.gitignore`.

Se uma verificação falhar, diga ao Claude o que você vê: "uma URL remota na variável do endpoint foi aceita e a chave iria para lá".

### Como a pessoa autora pediu

Este foi registrado em parte. `docs/project/PROJECT.md` e os registros de `odd/tasks/` guardam as palavras da pessoa autora sobre as chaves.

#### Registrado: a restrição e o nível

As restrições do projeto em `docs/project/PROJECT.md`:

> "Claude Code usa la suscripción, sin API key de Anthropic; el dictado usa una clave de la Gemini API y la lectura una de Fish Audio."

Tradução para o português: o Claude Code usa a assinatura, sem chave de API da Anthropic; o ditado usa uma chave da API do Gemini e a leitura uma do Fish Audio. A mesma lista pede "Aprobar por voz exige una palabra de confirmación distinta y leer en voz alta qué se aprueba" (aprovar por voz exige uma palavra de confirmação distinta e ler em voz alta o que se aprova) e "Ignora el audio de fondo" (ignora o áudio de fundo).

A ideia sobre o nível, como o `PROJECT.md` a guarda:

> "Gemini API empieza en el nivel gratuito; pasar al pago se hace en Google activando la facturación. La app no sabe ni muestra en qué nivel está."

Tradução para o português: a API do Gemini começa no nível gratuito; passar para o pago se faz no Google ativando o faturamento; o app não sabe nem mostra em que nível está. O registro da entrada de voz (`odd/tasks/voice-input.md`, S3) repete a primeira restrição, e as suposições dele dizem que a chave é lida pelo processo principal, e "Without a key, the window says so and nothing is sent." (Sem chave, a janela diz isso e nada é enviado.)

#### Registrado: por que a janela tem uma chave

A mensagem do commit `5d443e4` (2026-12-13) diz o motivo: "The hub's token is every session's and sits in hub.json, so a session that read it could answer its own permissions. The window now registers a key of its own, kept encrypted for the user, and the hub refuses the window's routes without it. The mod's guard also covers the mods' store, where the token is kept."

#### Reconstrução a partir do histórico de commits

- `dc04745` (2026-12-04) "fix(app): accept Google's AQ. API keys and keep key files out of git".
- `1e24b78` (2026-12-04) "fix(app): never follow a redirect with the Gemini key".
- `b8eab16` (2026-12-04) "feat(app): read aloud with Fish Audio, free model first and the paid one as fallback".
- `618e458` e `0f0045b` (2026-12-12) mantêm os segredos da janela, depois a chave do Fish Audio, fora do shell do terminal.
- `21bb12d` e `5d443e4` (2026-12-13) assinam as requisições do mod e depois acrescentam a chave da janela.
- `d4566c0` e `6e73de5` (2026-12-13, 2026-12-14) acrescentam as duas requisições ao Haiku de cada turno.

## Código de referência

Estes trechos são citados como estão do [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT).

De `app/voice/speech.cjs`, como uma configuração é lida, primeiro o ambiente e depois um arquivo:

```js
function readSetting({ env, stateDir, name, file, shape }) {
  const fromEnv = env[name]?.trim()
  if (fromEnv && shape.test(fromEnv)) return fromEnv
  const fromFile = firstLine(stateDir, file)
  return fromFile && shape.test(fromFile) ? fromFile : undefined
}
```

Do mesmo arquivo, a requisição que nunca segue um redirecionamento:

```js
headers: { 'content-type': 'application/json', authorization: `Bearer ${key}`, model },
body: JSON.stringify({ text, format: 'mp3', ...(voice ? { reference_id: voice } : {}) }),
// Never follow a redirect: the key's header would go with it.
redirect: 'error',
```

Do mesmo arquivo, a única alternativa que o endpoint aceita:

```js
const LOCAL_ENDPOINT = /^http:\/\/(127\.0\.0\.1|localhost):\d{1,5}(\/[^?#\s@]*)?$/
```

De `app/terminal.cjs`, os segredos mantidos fora do shell:

```js
const shellEnv = (env) =>
  Object.fromEntries(
    Object.entries(env).filter(([key]) => !/^(GEMINI_API_KEY|FISH_API_KEY|MASTERMIND_)/i.test(key)),
  )
```

Os arquivos de chave estão listados no `.gitignore` do repositório como `gemini-key.txt` e `fish-key.txt`.

## Erros comuns e como testar

- **Pôr uma chave na página.** A página roda isolada e só alcança a voz por chamadas do preload. Dê a ela áudio e texto, nunca a chave.
- **Seguir um redirecionamento com um cabeçalho.** `redirect: 'error'` não custa nada e fecha a brecha.
- **Aceitar qualquer endpoint do ambiente.** Uma alternativa que aceita uma URL remota envia a chave para lá. Aceite só `127.0.0.1` e `localhost`.
- **Iniciar um shell filho com o ambiente inteiro.** Filtre os segredos.
- **Usar o token como prova de uma pessoa.** Toda sessão o lê. As respostas às permissões precisam de uma chave que só a janela tem.
- **Fazer commit de arquivos de chave.** `gemini-key.txt` e `fish-key.txt` estão no `.gitignore` do repositório. Mantenha os seus próprios arquivos de chave fora do git do mesmo jeito.
- **Acreditar que apagar um arquivo revoga uma chave.** Revogue primeiro no provedor.

Para testar, `node --test --test-timeout=8000 hub/server.test.mjs` roda as verificações de assinatura e de chave do hub, e `node --test --test-timeout=8000 app/test/*.test.mjs` roda os testes da chave da janela, da fala, do Gemini e do terminal. O lado do mod roda com `claude plugin test .`, que cobre `hooks/hmac.test.ts`. Os testes da janela incluem `app/test/window-key.test.mjs`, `gemini.test.mjs` e `speech.test.mjs`. À mão: com o alto-falante silenciado e nenhuma chave definida, peça alguma coisa. Nada deve sair além do tráfego do próprio Claude, e "Narsil" deve dizer que a chave do Gemini está faltando.

## Para ir além

- O guia [9](/pt/mods/mastermind/dictation/) e o guia [10](/pt/mods/mastermind/reading-aloud/) são os dois recursos que usam as chaves.
- O guia [11](/pt/mods/mastermind/approving-by-voice/) explica por que um "Confirmo" isolado aprova só o que acabou de ser lido.
- Mova as chaves dos arquivos para o repositório de credenciais do Windows. Qual parte da janela as leria?
- Ponha as requisições ao Haiku atrás de um interruptor para quem não quer mais uma chamada por turno.
