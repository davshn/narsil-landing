---
title: 'Riutilizzare il codice di Narsil: la licenza MIT'
description: Narsil Mastermind ha licenza MIT. Cosa significa quando studi, modifichi o condividi codice preso da esso, e gli avvisi che devi mantenere.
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

## Cosa fa

Narsil Mastermind è open source, e le guide di questo sito ne citano e adattano il codice. Quando chiedi a Claude di costruire una mod basata su queste guide, il risultato può includere codice preso da lì. Questa guida spiega, in parole semplici, cosa ti permette di fare la sua licenza con quel codice e cosa ti chiede quando lo passi ad altri.

Questa non è una consulenza legale. Riassume il testo della licenza distribuito con la mod. Per una decisione importante, leggi la licenza completa e rivolgiti a un avvocato.

## Come funziona dentro

Narsil Mastermind ha la licenza MIT:

- `plugin.json` imposta `"license": "MIT"`.
- Il file `LICENSE` del repository è la licenza MIT, "Copyright (c) 2026 Davshn".
- Il README finisce con una sezione License che rimanda a quel file.

La licenza concede il permesso, gratuitamente, di usare, copiare, modificare, unire, pubblicare, distribuire, concedere in sublicenza e vendere copie del software. Pone una condizione e una clausola di esclusione:

| Parte             | Cosa dice la licenza MIT                                                                                                                                                                 |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| La condizione     | "The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software." (l'avviso va incluso in ogni copia o parte sostanziale) |
| L'esclusione      | Il software è fornito "as is" (così com'è), senza garanzie di alcun tipo, e gli autori non rispondono di rivendicazioni o danni derivanti dal suo uso.                                   |
| Cosa lascia fuori | Nessun obbligo di pubblicare il tuo sorgente, nessun obbligo di mantenere la stessa licenza per le tue modifiche, e nessun obbligo di dire cosa hai cambiato.                            |

Quindi, a differenza di una licenza copyleft, la MIT ti lascia portare codice in una mod tua, tenerla privata o pubblicarla con un'altra licenza, purché l'avviso di copyright e l'avviso di permesso viaggino con il codice che hai preso.

Narsil Mastermind stesso porta codice di un altro progetto MIT. Le regole di classificazione della sua mappa mentale sono portate da [lot-map](https://github.com/alexeyw/lot-map), "Copyright (c) 2026 Aleksei Volodin". L'avviso è conservato in `hooks/map/LICENSE-lot-map.txt` (e una copia in `app/renderer/map/`), e i file che portano quel codice lo dicono nelle loro intestazioni; `hooks/map/classify.ts` comincia con "Ported from lot-map's hooks/classify.ts" (portato da `hooks/classify.ts` di lot-map) e l'indirizzo del progetto. È la pratica che questa guida insegna: l'avviso dell'autore originale resta con il codice.

Gli altri progetti di Narsil usano altre licenze. Narsil per Android è anch'esso MIT. Narsil Watch è GPL v3 (il suo `LICENSE` è la GNU General Public License, versione 3): il codice preso da lì deve essere condiviso con la GPL v3 se lo trasmetti, una condizione più rigida di quella di questa guida. Controlla il file `LICENSE` di qualsiasi progetto prima di prenderne del codice.

## Costruiscila con Claude

Preparare una mod per condividerla è un buon lavoro per Claude: è un lavoro accurato e ripetitivo. Chiedi:

> La mia mod di Claude Code `my-band` include codice adattato da Narsil Mastermind (https://github.com/davshn/narsil-mastermind), che ha licenza MIT. Preparala per la condivisione: aggiungi un file `LICENSE` con il testo MIT e la mia riga di copyright, più la riga di copyright e l'avviso di permesso dell'originale; imposta `"license"` in `.claude-plugin/plugin.json`; e in cima a ogni file con codice di Narsil Mastermind, aggiungi un commento che indichi il repository e il file originali e la licenza. Mantieni gli avvisi che c'erano già. Poi esegui `claude plugin validate` e dimmi se riporta ancora `LICENSE_MISSING`.

Quando Claude risponde, controlla:

1. L'avviso originale c'è: "Copyright (c) 2026 Davshn" e l'avviso di permesso, copiati dal `LICENSE` di Narsil Mastermind, non scritti a memoria.
2. `plugin.json` indica la licenza della tua mod.
3. Ogni file adattato indica la sua origine.
4. `claude plugin validate` non riporta più `LICENSE_MISSING`.

Claude può scrivere gli avvisi, ma la decisione di condividere, e come, spetta a te. Né Claude né questa guida danno consulenza legale.

## Cosa significa ogni passo

I passi qui sotto spiegano perché serve ogni modifica, così puoi controllare il lavoro di Claude e spiegarlo ad altri.

### 1. Mantieni l'avviso

L'unica condizione della licenza MIT è che l'avviso di copyright e l'avviso di permesso restino con le copie e con le parti sostanziali del codice. Mettili entrambi nel tuo file `LICENSE`, sotto la tua riga se detieni anche tu un copyright:

```text
MIT License

Copyright (c) 2026 Davshn

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, ...
```

Copia il testo intero dal `LICENSE` del repository, dalla prima riga all'ultima. Qui l'estratto è abbreviato solo per risparmiare spazio.

### 2. Imposta la licenza nel manifest

```json
{
  "name": "my-band",
  "version": "0.1.0",
  "description": "A status band adapted from Narsil Mastermind",
  "license": "MIT"
}
```

La licenza della tua mod può essere diversa dalla MIT. Qualunque tu scelga, l'avviso dell'originale resta con il codice che hai preso.

### 3. Segna cosa hai preso

Indica la fonte vicino al codice. Un'intestazione come questa copre l'attribuzione e il link al repository; è la stessa forma che `hooks/map/classify.ts` usa per la sua fonte:

```ts
// Adapted from Narsil Mastermind (https://github.com/davshn/narsil-mastermind, MIT,
// Copyright (c) 2026 Davshn), hooks/register.tsx. Renamed the band and removed the hub.
```

La licenza MIT non ti obbliga a descrivere le tue modifiche, ma dire cosa hai cambiato aiuta chi leggerà il file dopo di te. Mantieni gli avvisi che c'erano già nei file che hai copiato. Se un file che copi porta già un avviso di un altro autore, come i file della mappa mentale, anche quell'avviso resta.

### 4. Controlla ciò che non hai scritto tu

Narsil Mastermind porta codice di altri autori, e i loro avvisi viaggiano con esso. Prima di copiare un file, leggi la sua intestazione e cerca un `LICENSE-*.txt` accanto. Copia quell'avviso insieme al codice.

## Errori comuni e come testarlo

- **Distribuire senza un file di licenza.** `claude plugin validate` riporta `LICENSE_MISSING` tra i controlli della directory dei plugin quando non c'è un file `LICENSE` né una `license` in `plugin.json`. Eseguilo prima di condividere.
- **Eliminare l'avviso.** Rimuovere la riga di copyright o il testo di permesso dell'originale è l'unica cosa che la licenza MIT non permette.
- **Perdere un avviso di terzi.** Un file preso da Narsil Mastermind può portare a sua volta codice di qualcun altro. Leggi la sua intestazione.
- **Mescolare licenze senza guardare.** Narsil Watch è GPL v3, e il suo codice non segue le regole di questa guida.
- **Trattare un riassunto come la licenza.** Copia il testo dal repository; non parafrasarlo.

Prima di condividere, verifica che la tua cartella contenga il testo della licenza con l'avviso originale, che `plugin.json` indichi la licenza e che ogni file adattato dica da dove viene.

## Per andare oltre

Leggi il file `LICENSE` di Narsil Mastermind: è breve ed è l'unico testo che conta. La sezione License del README chiude il documento con un solo link a esso. Le guide di questo sito seguono la stessa pratica: ogni frammento adattato da Narsil Mastermind indica il suo repository e il suo file, e ogni guida elenca quei file tra le sue fonti.

Se una mod che scrivi da zero, dopo aver letto il codice di Narsil, conti come opera basata su di esso è una questione legale a cui questa guida non risponde.
