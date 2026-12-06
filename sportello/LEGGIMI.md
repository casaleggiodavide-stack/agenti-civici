# Lo sportello della home: «Raccontalo al Polpo»

La persona scrive il problema con parole sue. Mentre scrive, il Polpo mostra cosa ha capito (i gettoni). Quando invia, il Polpo fa al massimo due o tre domande decisive con i bottoni, mostra fino a tre scoperte calcolate dalle regole dello strumento e apre lo strumento con le risposte già scritte. Il progetto è in `docs/sportello/sportello.md`.

Niente intelligenza artificiale e niente server: regole scritte, nel browser.

## I pezzi

- `sportello/src/capisci.js`: i lettori comuni (date, importi, ore, velocità, età, Comuni, vie, parentele, opzioni). Funzioni pure.
- `sportello/src/motore.js`: sceglie lo strumento, fa leggere la frase allo strumento, trova la prossima domanda decisiva, chiede le scoperte, prepara la porta.
- `sportello/src/strumenti.js`: l'elenco di tutti i `src/sportello.js`, nell'ordine che decide i pareggi.
- `sportello/web/sportello.js`: l'interfaccia in home.
- `comune/passaggio.js`: le risposte passano allo strumento in `sessionStorage` (`polpo-passaggio-v1`, 15 minuti), mai nell'indirizzo. `comune/modulo.js` le prende da solo: compila le risposte vuote, le evidenzia e lo dice.
- `<strumento>/src/sportello.js`: quello che sa ogni strumento (sotto).

## Il contratto di `<strumento>/src/sportello.js`

Nessun `import` statico: il file si carica in home insieme agli altri 34 e deve restare leggero. Le regole e le domande dello strumento si caricano con `import()` solo quando servono.

```js
export default {
  strumento: 'faccio-ricorso',          // la cartella
  nome: 'Faccio ricorso?',              // come nel menu
  chiave: 'faccio-ricorso-v1',          // la chiave di creaModulo dello strumento; null se lo strumento non ha un questionario
  ancora: (r) => (r.istat ? `istat=${r.istat}` : ''),   // facoltativo: solo codici pubblici, per gli strumenti che leggono #istat=
  parole: [' multa', 'autovelox', …],    // frammenti cercati nel testo normalizzato (minuscolo, senza accenti, spazi ai capi)
  peso: 1,                              // facoltativo: moltiplica i punti (per le parole molto specifiche)
  leggi(x, L, c) {                      // x: testo normalizzato; L: i lettori di capisci.js; c: { oggi, comuni, originale }
    return { risposte: { tipo: 'velocita', … },          // con gli id delle DOMANDE dello strumento e i loro valori
             gettoni: [{ etichetta: 'Tipo', valore: 'Eccesso di velocità', campi: ['tipo'] }] };
  },
  riassunto(r, L) { return 'Una multa per eccesso di velocità a Bari, da 175 €.'; },
  domande: () => import('./domande.js'),  // facoltativo: per i testi e le opzioni delle decisive
  decisive: [                            // al massimo 3-4, in ordine di importanza; solo quelle che cambiano l'esito
    { id: 'gia_pagato' },                // testo e opzioni dalla DOMANDA con lo stesso id
    { id: 'data_notifica', testo: 'In che giorno ti è arrivato?', quando: (r) => r.modo !== 'immediata' },
    { id: 'istat', tipo: 'comune', testo: 'In quale Comune?', imposta: (r, comune) => { r.istat = comune.istat; r.comune = comune.nome; } },
  ],
  async scoperte(r, L, c) {             // al massimo 3: { tono: 'si' | 'forse' | 'info', titolo, testo, fonte }
    const { valuta } = await import('./regole.js');   // le calcola il motore dello strumento: niente regole copiate qui
    …
  },
  esempi: [                              // almeno 6 frasi vere, con le risposte attese (un sottoinsieme); 'AAAA-08-02' = qualunque anno
    ['Mi è arrivata ieri una multa per autovelox a Bari del 2 agosto, 175 euro', { tipo: 'velocita', importo: 175 }],
  ],
};
```

Tipi delle decisive: `si_no`, `scelta` (opzioni `[[valore, etichetta]]`, al massimo 7), `data`, `numero`, `euro`, `comune`. Se il tipo non c'è, si prende dalla DOMANDA (`elenco` diventa `scelta`).

Regole:

- I valori delle risposte sono quelli che il questionario dello strumento accetta: per `scelta` il primo elemento dell'opzione, per `si_no` true o false, date `AAAA-MM-GG`, importi in numero.
- Mai leggere nome, codice fiscale, indirizzo di casa, IBAN, telefono o email (il test lo controlla).
- I gettoni dicono quello che è stato capito, in parole semplici. La × su un gettone toglie le risposte dei suoi `campi`.
- Le scoperte usano solo i risultati del motore dello strumento, con la fonte (legge e articolo). Niente verdetti: «può», «di solito», «da controllare».
- Il test `<strumento>/test/sportello.test.js` chiama `controllaStrumento(caso, assert)` da `sportello/test/aiuto.js`, più i controlli propri.
