---
title: Vulnerabilidades com o OSV.dev
description: 'Como a janela audita a pasta que você está olhando contra o OSV.dev, lista as vulnerabilidades conhecidas em Warnings e quais dados de pacotes saem do seu computador.'
route: mastermind
order: 15
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: app/vulns/osv.cjs
  - repo: mastermind
    path: app/vulns/audit.cjs
  - repo: mastermind
    path: app/vulns/watch.cjs
  - repo: mastermind
    path: app/vulns/adapter.cjs
  - repo: mastermind
    path: app/vulns/ecosystems/index.cjs
  - repo: mastermind
    path: app/renderer/panels.js
  - repo: mastermind
    path: app/bridge.cjs
  - repo: mastermind
    path: app/main.cjs
  - repo: mastermind
    path: app/test/vulns-osv.test.mjs
  - repo: mastermind
    path: app/test/vulns-audit.test.mjs
  - repo: mastermind
    path: app/test/vulns-watch.test.mjs
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: odd/tasks/window-panels.md
---

## O que faz

Cada ecossistema tem a sua ferramenta de auditoria: `npm audit`, `pip-audit`, `cargo-audit`, `govulncheck`. O Narsil Mastermind pergunta a um só lugar. A janela lê os pacotes instalados da pasta da conversa que você está olhando e pergunta ao [OSV.dev](https://osv.dev), o banco de dados aberto que reúne os alertas do GitHub, PyPI, Go, crates.io, RubyGems e outros. Não precisa de chave nem de conta.

O resultado é uma lista no fim do painel **Warnings**, depois dos alertas e depois de `Para revisar` ("Para revisar"), que guarda os avisos que o próprio Claude mantém:

```text
Vulnerabilidades · 2
left-pad-ish 1.0.2 (indirecta) · GHSA-xxxx-xxxx-xxxx · alta: Prototype pollution in parse(). Se corrige en 1.0.3.
yaml-example 6.0.1 · PYSEC-0000-00 · moderada: Unsafe load. Sin versión que la corrija.
```

Os nomes de pacotes e os identificadores acima são inventados. `Vulnerabilidades · 2` conta alertas, não pacotes. Cada linha diz: o pacote e a versão, `(indirecta)` ("indireta") quando só uma dependência o instala, o id do alerta, a severidade dele (`crítica`, `alta`, `moderada`, `baja`, ou `sin severidad` quando não há), um resumo de uma linha e `Se corrige en <version>.` ("Corrigido em") ou `Sin versión que la corrija.` ("Nenhuma versão o corrige."). O pior primeiro.

Quando o OSV não pode ser alcançado, a seção diz isso: `No se pudieron revisar: OSV responded <status>` ("Não foi possível revisar").

A auditoria roda no processo principal da janela e mostra uma lista. O resto da janela está em [a janela](/pt/mods/mastermind/the-window/), e o painel em que ela mora está em [plano e avisos](/pt/mods/mastermind/plan-and-warnings/).

## Como funciona por dentro

A auditoria roda no **processo principal da janela**, não no mod. Ela usa o próprio `fetch` do Node, lê os arquivos da pasta no disco e os lista com o `git`. A página nunca alcança o OSV: ela pede o resultado por uma chamada do preload (`audit`), que recebe só um id de sessão e dá a pasta que o hub reportou para essa sessão.

### Qual pasta, e quando

`app/vulns/watch.cjs` responde à página, que pergunta a cada segundo:

- Na primeira vez que uma pasta é mostrada, uma auditoria começa, e a página vê `scanning`.
- O último resultado é respondido na hora. Uma auditoria nova só começa quando a última tem mais de **15 minutos**, e nunca duas ao mesmo tempo para uma pasta.
- Uma pasta só é usada se está nesta máquina, com uma unidade: nunca um compartilhamento de rede, para cujo servidor o Windows enviaria as suas credenciais.

### Sobre quais pacotes se pergunta

`app/vulns/audit.cjs` encontra os ecossistemas que uma pasta usa e lista os pacotes. Os adaptadores, em ordem, são npm, PyPI, Go, Cargo, Pub, Maven (e Gradle), NuGet, RubyGems, SwiftPM e GitHub Actions. Onde um adaptador lê um lockfile, lista **todo pacote instalado**, os seus e os das suas dependências. O README nomeia `package-lock.json` para o npm, e `uv.lock` e `poetry.lock` para o PyPI. Onde não há lockfile, como no Maven e no NuGet, usam-se as versões declaradas.

Duas escolhas, ambas registradas em `odd/tasks/window-panels.md`:

- A auditoria não para na raiz. Este repositório guarda o seu `package.json` em `app/`, então a janela também lê **toda pasta abaixo da raiz** que o git lista com um manifesto próprio, como um workspace. Ela deixa de fora `node_modules`, `vendor` e fixtures de teste. Um pacote instalado em duas pastas é consultado uma vez, e é direto se for direto em qualquer uma.
- O wrapper do Gradle fica de fora: o OSV não tem ecossistema para ele, e o comentário do código diz "one unknown name fails the whole batch" (um nome desconhecido faz o lote inteiro falhar).

Os arquivos são listados com `git ls-files`, rodado com `core.fsmonitor=false`. A própria configuração de um repositório pode nomear um programa como o monitor de arquivos dele, e a auditoria não deve executá-lo. Nada é escrito no repositório.

### Uma consulta em lote

O endpoint de lote do OSV recebe muitas perguntas num POST. `batchBody` o monta, uma consulta por pacote com o nome dele, o ecossistema como o OSV o escreve (`npm`, `PyPI`, `Go`, `crates.io`, `Pub`, `Maven`, `NuGet`, `RubyGems`, `SwiftURL`, `GitHub Actions`) e a versão dele. Um pacote Swift é nomeado pela sua URL sem o esquema.

O lote vai em fatias de 500, e cada requisição tem 30 segundos para responder. O lote devolve só ids e as datas `modified` deles, então, para cada pacote com resultados, a auditoria busca `https://api.osv.dev/v1/vulns/<id>`, oito por vez.

### O cache de alertas

Os alertas são guardados enquanto o OSV diz que não mudaram: a auditoria busca um de novo só se a data `modified` dele for diferente. O cache é um **`Map` em memória** do processo da janela. Vive enquanto a janela estiver aberta.

### Severidade, a correção e gêmeos

Essas partes são funções puras em `app/vulns/osv.cjs`:

- **Severidade.** `severityOf` lê primeiro a palavra do próprio alerta (`CRITICAL`, `HIGH`, `MODERATE`, `LOW`, onde `medium` é lido como moderate). Só sem uma, ele calcula uma nota base CVSS v3.0 ou v3.1 a partir do vetor com as fórmulas do FIRST e a mapeia para as faixas 9, 7 e 4. Um vetor CVSS 4.0 é pulado, e um alerta só com ele é `sin severidad`.
- **A correção.** `fixedFor` reúne as versões `fixed` do alerta para este pacote, guarda as acima da versão instalada e pega a menor.
- **Gêmeos.** O mesmo problema do Python muitas vezes existe como um alerta do GitHub (`GHSA-…`) e um do PyPA (`PYSEC-…`) que são aliases um do outro. `mergeVulns` os conta uma vez, mantém o GHSA pela classificação e preenche o que o mantido não tem.

### O que é enviado ao OSV.dev, em palavras simples

Dois tipos de requisição saem do seu computador:

- **O lote**: um POST a `api.osv.dev/v1/querybatch` com o nome, o ecossistema e a versão de cada pacote. Esse é o corpo inteiro.
- **Os detalhes**: um GET a `api.osv.dev/v1/vulns/<id>` para cada alerta que o lote nomeou e que o cache não tem.

Nenhum conteúdo de arquivo, nenhum caminho, nenhum nome de repositório e nenhum código é enviado. O README diz numa linha: "no key, but the package names and versions do leave the PC" (sem chave, mas os nomes e as versões dos pacotes saem do PC). Uma lista de nomes e versões não é nada:

- Ela descreve a sua stack, até os pacotes transitivos e as versões exatas deles.
- Os nomes podem ser privados. Um pacote interno como `@acme/billing-core` saiu da máquina, mesmo que o OSV não o conheça.
- Como qualquer requisição web, o OSV vê o endereço de onde ela vem.

Nada precisa de chave, então não há nada para guardar nem revogar aqui. A auditoria roda para a pasta mostrada, então, se os nomes de pacotes são confidenciais num projeto, não mostre na janela a conversa dessa pasta. O README não descreve um interruptor para desligar a auditoria.

## Construa com o Claude

Peça ao Claude a auditoria como um núcleo puro e uma casca fina. A casca lê arquivos e busca. O núcleo monta o corpo e lê as respostas, então os testes não precisam de rede.

### Um prompt que você pode usar

O prompt a seguir foi escrito para este guia como sugestão. Não é o prompt da pessoa autora.

> No meu app Electron `my-window`, adicione uma auditoria de vulnerabilidades no processo principal, em `vulns/`. Um módulo puro monta o corpo do lote do OSV a partir de uma lista de `{ name, version, ecosystem }` para npm e PyPI, lê a resposta e busca `https://api.osv.dev/v1/vulns/<id>` para cada id. Leia os pacotes de `package-lock.json` (toda entrada sob `packages`, marcando como indiretos os que não estão no `package.json`). Envie o lote a `https://api.osv.dev/v1/querybatch` em fatias de 500. Classifique cada alerta primeiro por `database_specific.severity`; se não houver, calcule a nota base CVSS v3.1 a partir do vetor e use as faixas 9, 7, 4. Funda os alertas que são aliases uns dos outros, mantendo o GHSA, e mostre a menor versão `fixed` acima da instalada. Guarde os alertas num `Map` e busque um de novo só quando o seu `modified` mudar. Audite uma pasta quando ela for mostrada pela primeira vez e de novo depois de 15 minutos, nunca duas ao mesmo tempo. A página não deve chamar o OSV: exponha só uma chamada `audit(sessionId)`. Use só pacotes inventados nos testes. Teste a função CVSS contra notas publicadas, e o lote com um `fetch` simulado.

### O que conferir na resposta do Claude

1. A auditoria roda no processo principal. A página não tem caminho de rede até o OSV.
2. Todo pacote instalado é consultado, não só os declarados, e os indiretos são marcados.
3. O lote vai a `https://api.osv.dev/v1/querybatch` em fatias de 500, nunca uma requisição por pacote.
4. A severidade é primeiro a palavra do próprio alerta, e só depois a nota CVSS.
5. Alertas gêmeos contam uma vez, e a correção é a menor versão `fixed` acima da instalada.
6. Confere-se que a pasta é local, e o git roda sem o monitor de arquivos do repositório.
7. Você sabe dizer exatamente o que sai da máquina: nomes, ecossistemas e versões.

Se uma verificação falhar, diga ao Claude o que você vê: "o mesmo problema do Python aparece duas vezes, uma como GHSA e outra como PYSEC".

### Como a pessoa autora pediu

Este foi registrado. `odd/tasks/window-panels.md` no narsil-mastermind guarda a mensagem da pessoa autora de 2026-12-05 como a sua entrada de log L1. A parte sobre este recurso diz:

> "en la seccion de warnings me vas a poner todas las vulnerabilidades del repositorio como las busca narsil-check"

Tradução para o português: na seção de warnings você vai me pôr todas as vulnerabilidades do repositório, do jeito que o narsil-check as busca.

A entrada de log L2 registra a resposta quando o plano foi mostrado, que define quanto portar:

> "si adelante pero importa todo el modulo de vulnerabilidades de una vez"

Tradução para o português: sim, vá em frente, mas importe o módulo de vulnerabilidades inteiro de uma vez. (O resto dessa mensagem trata do que fazer quando o trabalho termina e não é deste recurso.) A spec S5 do mesmo arquivo cita as duas e diz o que significa: "port narsil-check's OSV.dev audit with every ecosystem it reads, into the window's main process, for the shown session's folder." (portar a auditoria OSV.dev do narsil-check com todo ecossistema que ela lê, para o processo principal da janela, para a pasta da sessão mostrada.) A S5 é redação do agente, não da pessoa autora.

A entrada de log L3 (uma nota do agente) registra dois resultados do port: dez ecossistemas com 41 testes, e a escolha de também ler pastas abaixo da raiz, já que este repositório guarda o seu `package.json` em `app/`.

#### Reconstrução a partir do histórico de commits

- `1f897b8` (2026-12-05) "feat(vulns): port narsil-check's OSV.dev vulnerability audit, every ecosystem". Ele também audita pastas abaixo da raiz que o git lista com um manifesto (`app/package.json`), pulando `node_modules`, `vendor` e fixtures.
- `4db2530` (2026-12-05) "feat(app): Ideas and Brief left, live Plan and Warnings right, vulnerabilities in Warnings". Ele pôs a lista no painel.
- `1f72a95` (2026-12-13) "fix(app): list a session's files with git without the repository's file monitor". A regra `core.fsmonitor=false`.
- `4ff3052` (2026-12-13) "fix(app): use a session's folder only when it is on this machine". A regra da pasta local.

## Código de referência

Estes trechos são citados como estão do [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). A sua própria versão pode ser diferente e estar certa.

De `app/vulns/osv.cjs`, o tamanho do lote e o único ecossistema que o OSV não conhece:

```js
const OSV_BATCH = 'https://api.osv.dev/v1/querybatch'
const OSV_VULN = 'https://api.osv.dev/v1/vulns/'
// OSV takes at most 1000 queries per batch.
const BATCH_SIZE = 500
```

```js
  // OSV has no such ecosystem, and one unknown name fails the whole batch.
  'gradle-wrapper': '',
```

Do mesmo arquivo, como os gêmeos se fundem:

```js
const names = new Set([v.id, ...v.aliases])
const twin = out.find((o) => names.has(o.id) || o.aliases.some((a) => names.has(a)))
```

De `app/vulns/audit.cjs`, o cache que pula um alerta inalterado:

```js
const key = `osv:${id}`
const cached = await cache.get(key)
if (cached && cached.modified === modified) return cached.advisory
```

E de `app/vulns/watch.cjs`, o intervalo:

```js
const EVERY_MS = 15 * 60 * 1000
```

## Erros comuns e como testar

Estes vêm do código e dos testes dele:

- **Uma requisição por pacote.** Um lockfile tem centenas de pacotes. Agrupe-os em lote.
- **Um nome de ecossistema desconhecido no lote.** Ele faz o lote inteiro falhar. Deixe de fora o que o OSV não conhece.
- **Só os pacotes declarados.** A maioria dos alertas está nos transitivos. Leia o lockfile onde houver um.
- **Confiar numa nota guardada.** Os alertas muitas vezes levam só um vetor. Calcule a nota e teste-a contra notas publicadas.
- **Contar gêmeos duas vezes.** GHSA e PYSEC são aliases um do outro. Funda por aliases.
- **"Corrigido em" como o primeiro evento `fixed`.** Um alerta pode ter várias faixas. Pegue a menor acima do que está instalado.
- **Rodar o monitor de arquivos de um repositório.** Listar arquivos com o `git` simples pode executar um programa que o repositório nomeia. Desligue `core.fsmonitor`.
- **Auditar um caminho de rede.** O Windows enviaria as suas credenciais ao servidor dele. Confira que a pasta é local.
- **Esquecer o que a requisição revela.** Os nomes dos pacotes podem ser privados. Diga o que é enviado.

Para testar, `node --test --test-timeout=8000 app/test/*.test.mjs` roda os testes da auditoria. Em `vulns-osv.test.mjs`, "severityOf prefers the advisory own rating, in GitHub words or in the affected entries", "the severity bands are 9 critical, 7 high, 4 moderate, above 0 low" e "mergeVulns counts one issue under two ids once, keeps the GHSA, fills what it lacks and sorts worst first". Em `vulns-audit.test.mjs`, "more than 500 packages go in chunks of 500, each answer matched to its own package", "a second audit reuses the cached advisories while OSV says they have not changed, and fetches the one that did", "a failed batch is an error with the reason, whether OSV answers badly or the request fails" e "listing a repository's files runs no program its own configuration names as a file monitor". Em `vulns-watch.test.mjs`, "a result older than the interval is shown while a new audit runs, and replaced when it ends".

## Para ir além

- Classifique também vetores `CVSS:4.0/`. A fórmula dele é diferente e mais longa, e um teste contra notas publicadas é essencial.
- Deixe a pessoa excluir escopos privados do lote, ou desligar a auditoria para uma pasta. O README não descreve nenhuma das duas coisas.
- Guarde o cache de alertas em disco para que um reinício da janela não busque todos de novo.
- O painel que mostra a lista, e os avisos do próprio Claude acima dela: [plano e avisos](/pt/mods/mastermind/plan-and-warnings/).
- As outras coisas que saem do seu computador, e qual chave cada uma precisa: [chaves e privacidade](/pt/mods/mastermind/keys-and-privacy/).
