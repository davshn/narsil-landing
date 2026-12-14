---
title: 'Reutilizar o código do Narsil: a licença MIT'
description: O Narsil Mastermind é licenciado como MIT. O que isso significa quando você estuda, modifica ou compartilha código tirado dele, e os avisos que você precisa manter.
route: mods
order: 5
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: LICENSE
  - repo: mastermind
    path: .claude-plugin/plugin.json
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: hooks/map/LICENSE-lot-map.txt
  - repo: mastermind
    path: hooks/map/classify.ts
---

## O que faz

O Narsil Mastermind é de código aberto, e os guias deste site citam e adaptam o código dele. Quando você pede ao Claude que construa um mod com base nesses guias, o resultado pode incluir código tirado dele. Este guia explica, em termos simples, o que a licença dele permite que você faça com esse código e o que ela exige de você quando você o repassa.

Isto não é aconselhamento jurídico. É um resumo do texto da licença que acompanha o mod. Para uma decisão importante, leia a licença completa e consulte um advogado.

## Como funciona por dentro

O Narsil Mastermind é licenciado sob a Licença MIT:

- `plugin.json` define `"license": "MIT"`.
- O arquivo `LICENSE` do repositório é a Licença MIT, "Copyright (c) 2026 Davshn".
- O README termina com uma seção License que aponta para esse arquivo.

A licença concede permissão, sem custo, para usar, copiar, modificar, mesclar, publicar, distribuir, sublicenciar e vender cópias do software. Ela anexa uma condição e um aviso de isenção:

| Parte                   | O que a Licença MIT diz                                                                                                                                                                                                                                            |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A condição              | "The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software." (o aviso de copyright acima e este aviso de permissão devem ser incluídos em todas as cópias ou partes substanciais do Software.) |
| O aviso de isenção      | O software é fornecido "as is" (como está), sem garantia de nenhum tipo, e os autores não respondem por reclamações ou danos decorrentes do uso dele.                                                                                                              |
| O que ela deixa de fora | Nenhum dever de publicar o seu próprio código-fonte, nenhum dever de manter a mesma licença para as suas mudanças e nenhum dever de dizer o que você mudou.                                                                                                        |

Então, ao contrário de uma licença copyleft, a MIT permite que você leve código para um mod seu, o mantenha privado ou o publique sob outra licença, desde que o aviso de copyright e o aviso de permissão viajem com o código que você pegou.

O próprio Narsil Mastermind leva código de outro projeto MIT. As regras de classificação do mapa mental dele são portadas do [lot-map](https://github.com/alexeyw/lot-map), "Copyright (c) 2026 Aleksei Volodin". O aviso é mantido em `hooks/map/LICENSE-lot-map.txt` (e uma cópia em `app/renderer/map/`), e os arquivos que levam esse código dizem isso nos cabeçalhos; `hooks/map/classify.ts` começa com "Ported from lot-map's hooks/classify.ts" e o endereço do projeto. Essa é a prática que este guia ensina: o aviso do autor original fica com o código.

Os outros projetos do Narsil usam outras licenças. O Narsil para Android também é MIT. O Narsil Watch é GPL v3 (o `LICENSE` dele é a GNU General Public License, versão 3): o código tirado dele precisa ser compartilhado sob a GPL v3 se você o transmitir, o que é uma condição mais estrita do que a deste guia. Confira o arquivo `LICENSE` de qualquer projeto antes de pegar código dele.

## Construa com o Claude

Preparar um mod para compartilhar é um bom trabalho para o Claude: é um trabalho cuidadoso e repetitivo. Peça:

> O meu mod do Claude Code `my-band` inclui código adaptado do Narsil Mastermind (https://github.com/davshn/narsil-mastermind), que é licenciado como MIT. Prepare-o para ser compartilhado: adicione um arquivo `LICENSE` com o texto da MIT e a minha própria linha de copyright, mais a linha de copyright e o aviso de permissão do original; defina `"license"` em `.claude-plugin/plugin.json`; e, no topo de cada arquivo com código do Narsil Mastermind, adicione um comentário que nomeie o repositório e o arquivo originais e a licença. Mantenha os avisos que já estavam lá. Depois, rode `claude plugin validate` e me diga se ele ainda informa `LICENSE_MISSING`.

Quando o Claude responder, confira:

1. O aviso original está presente: "Copyright (c) 2026 Davshn" e o aviso de permissão, copiados do `LICENSE` do Narsil Mastermind, não escritos de memória.
2. `plugin.json` nomeia a licença do seu mod.
3. Cada arquivo adaptado nomeia a sua origem.
4. `claude plugin validate` não informa mais `LICENSE_MISSING`.

O Claude pode escrever os avisos, mas a decisão de compartilhar, e como, é sua. Nem o Claude nem este guia dão aconselhamento jurídico.

## O que cada passo significa

Os passos abaixo explicam por que cada mudança é necessária, para que você possa conferir o trabalho do Claude e explicá-lo a outras pessoas.

### 1. Mantenha o aviso

A única condição da Licença MIT é que o aviso de copyright e o aviso de permissão fiquem com as cópias e com as partes substanciais do código. Ponha os dois no seu arquivo `LICENSE`, abaixo da sua própria linha se você também detém um copyright:

```text
MIT License

Copyright (c) 2026 Davshn

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, ...
```

Copie o texto inteiro do `LICENSE` do repositório, da primeira à última linha. O trecho acima está abreviado aqui só para economizar espaço.

### 2. Defina a licença no seu manifesto

```json
{
  "name": "my-band",
  "version": "0.1.0",
  "description": "A status band adapted from Narsil Mastermind",
  "license": "MIT"
}
```

A licença do seu mod pode ser diferente da MIT. Seja qual for a sua escolha, o aviso do original fica com o código que você pegou.

### 3. Indique o que você pegou

Informe a origem perto do código. Um cabeçalho como este cobre a atribuição e o link para o repositório; é a mesma forma que `hooks/map/classify.ts` usa para a própria origem:

```ts
// Adapted from Narsil Mastermind (https://github.com/davshn/narsil-mastermind, MIT,
// Copyright (c) 2026 Davshn), hooks/register.tsx. Renamed the band and removed the hub.
```

A Licença MIT não exige que você descreva as suas mudanças, mas dizer o que você mudou ajuda quem ler o arquivo depois de você. Mantenha todos os avisos que já estavam nos arquivos que você copiou. Se um arquivo que você copia já leva um aviso de outro autor, como os arquivos do mapa mental, esse aviso também fica.

### 4. Confira o que você não escreveu

O Narsil Mastermind leva código de outros autores, e os avisos deles viajam com ele. Antes de copiar um arquivo, leia o cabeçalho dele e procure um `LICENSE-*.txt` ao lado. Copie esse aviso junto com o código.

## Erros comuns e como testar

- **Distribuir sem um arquivo de licença.** `claude plugin validate` informa `LICENSE_MISSING` entre as verificações do diretório do plugin quando não há arquivo `LICENSE` nem `license` em `plugin.json`. Rode-o antes de compartilhar.
- **Descartar o aviso.** Remover a linha de copyright ou o texto de permissão do original é a única coisa que a Licença MIT não permite.
- **Perder um aviso de terceiros.** Um arquivo tirado do Narsil Mastermind pode levar, ele mesmo, código de outra pessoa. Leia o cabeçalho dele.
- **Misturar licenças sem olhar.** O Narsil Watch é GPL v3, e o código dele não segue as regras deste guia.
- **Tratar um resumo como a licença.** Copie o texto do repositório; não o parafraseie.

Antes de compartilhar, confira que a sua pasta tem o texto da licença com o aviso original, que `plugin.json` nomeia a licença e que cada arquivo adaptado diz de onde veio.

## Para ir além

Leia o arquivo `LICENSE` do Narsil Mastermind: é curto, e é o único texto que vale. A seção License do README encerra o documento com um único link para ele. Os guias deste site seguem a mesma prática: todo trecho adaptado do Narsil Mastermind nomeia o repositório e o arquivo dele, e cada guia lista esses arquivos nas suas fontes.

Se um mod que você escreve do zero, depois de ler o código do Narsil, conta como uma obra baseada nele é uma questão jurídica que este guia não responde.
