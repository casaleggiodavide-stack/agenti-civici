// «Raccontalo al Polpo» per Si è rotto o ci ho ripensato: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.

// Gli oggetti che la gente nomina: [parole, categoria del questionario, come scriverlo nella lettera].
const OGGETTI = [
  [['lavasciuga', 'lavatrice'], 'lavatrice', 'Lavatrice'], [['lavastoviglie'], 'lavastoviglie', 'Lavastoviglie'], [['frigorifero', 'frigo ', 'congelatore', 'freezer'], 'frigorifero', 'Frigorifero'],
  [['asciugatrice'], 'asciugatrice', 'Asciugatrice'], [['aspirapolvere', 'scopa elettrica', 'robot aspirapolvere'], 'aspirapolvere', 'Aspirapolvere'],
  [['smartphone', 'cellulare', 'iphone', 'telefonino', 'tablet', 'ipad', 'cordless', 'telefono'], 'telefono', 'Smartphone o tablet'],
  [['televisore', 'televisione', ' tv ', 'smart tv', 'monitor', 'schermo'], 'schermo', 'Televisore o schermo'],
  [['monopattino', 'bici elettrica', 'bicicletta elettrica', 'e-bike', 'ebike', 'batteria della bici'], 'batteria', 'Monopattino o bici elettrica'], [['saldatrice'], 'saldatrice', 'Saldatrice'],
  [['computer', 'portatile', 'notebook', ' pc ', 'stampante', 'cuffie', 'auricolari', 'smartwatch', 'orologio', 'console', 'playstation', 'macchina del caffe', 'forno', 'microonde', 'friggitrice', 'phon', 'asciugacapelli', 'divano', 'materasso', 'mobile', 'cucina', 'scarpe', 'giacca', 'borsa', 'zaino', 'occhiali', 'bicicletta', 'caldaia', 'condizionatore', 'climatizzatore', 'fotocamera', 'videocamera', 'trapano', 'giocattolo', 'passeggino'], 'altro', null],
];
const CASI = { difetto: 'si è rotto', ripensamento: 'ci hai ripensato', rimborso: 'il rimborso non arriva' };
const DOVE = { negozio: 'in negozio', distanza: 'online o a distanza', fuori: 'fuori dal negozio', visita: 'a casa, senza averlo chiesto' };
const RIMEDI = { riparazione: 'riparazione', sostituzione: 'sostituzione', riduzione: 'uno sconto', risoluzione: 'riavere i soldi' };
const ECCEZIONI = { misura: 'su misura', deperibile: 'deperibile', sigillato: 'sigillato e aperto', data: 'per una data precisa', eseguito: 'servizio già eseguito', scaricato: 'contenuto già scaricato' };

export default {
  strumento: 'garanzia',
  nome: 'Si è rotto o ci ho ripensato',
  chiave: 'garanzia-v1',
  parole: ['garanzia', 'si e rotto', 'si e rotta', 'si sono rott', 'e gia rott', 'rotto dopo', 'rotta dopo', 'difettos', 'difetto', 'non funziona piu', 'smesso di funzionare', 'non si accende piu', 'guasto dopo', 'guastat', ' reso ', 'fare il reso', 'restituire', 'restituirlo', 'restituirla', ' rendere', 'ci ho ripensato', 'ripensamento', 'cambiato idea', 'diritto di recesso', 'non mi hanno rimborsato', 'rimborso del reso', 'comprato online', 'ordinato online', 'acquistato online', 'comprato su', 'comprata su', 'comprato da', 'comprata da', 'ho comprato', 'ho acquistato', 'lavatrice', 'lavastoviglie', 'frigorifero', 'televisore', 'smartphone', 'aspirapolvere', 'centro assistenza', 'scontrino', 'restituirmi i soldi', 'ridarmi i soldi', 'cambio merce', 'in negozio'],
  peso: 1,

  leggi(x, L, c) {
    const r = {}, g = [];
    const caso = L.ce(x, 'non mi hanno rimborsato', 'non mi hanno ancora rimborsato', 'non mi rimborsano', 'il rimborso non arriva', 'rimborso non e arrivato', 'aspetto il rimborso', 'ancora il rimborso', 'ancora nessun rimborso', 'niente rimborso', 'ho fatto il reso ma', 'ho restituito ma', 'rispedito ma')
      ? 'rimborso'
      : L.ce(x, 'rott', 'non funziona', 'guast', 'difett', 'si e spent', 'non si accende', 'smesso di funzionare', 'danneggiat', 'non carica', 'non parte', 'perde acqua', 'fa rumore', 'si blocca', 'si spegne', 'scollat', 'scucit', 'strappat')
        ? 'difetto'
        : L.ce(x, 'ripensat', 'ripensamento', 'restituir', ' reso', ' rendere', 'renderlo', 'renderla', 'non mi piace', 'non mi va bene', 'cambiato idea', 'recesso', 'recedere', "annullare l'ordine", 'annullare il contratto', 'annullare il corso', 'non lo voglio piu', 'non la voglio piu', 'taglia sbagliata')
          ? 'ripensamento' : null;
    if (caso) { r.caso = caso; g.push({ etichetta: 'Caso', valore: CASI[caso], campi: ['caso'] }); }

    const venditore = L.ce(x, 'da un privato', 'da una privata', 'tra privati', 'subito.it', 'subito it', 'vinted', 'marketplace di facebook', 'facebook marketplace', 'da un annuncio', 'con un annuncio', 'su un annuncio', 'di seconda mano da')
      ? 'privato'
      : L.ce(x, 'negozio', 'amazon', 'sito', 'online', 'on line', 'mediaworld', 'unieuro', 'euronics', 'expert', 'trony', 'ikea', 'leroy merlin', 'decathlon', 'zalando', 'shein', 'temu', 'zara', 'apple store', 'centro commerciale', 'catena', 'rivenditore', 'concessionari', 'azienda', 'ditta', 'e-commerce', 'ecommerce', 'ordinat', 'ordine')
        ? 'professionista' : null;
    if (venditore) { r.venditore = venditore; g.push({ etichetta: 'Venditore', valore: venditore === 'privato' ? 'un privato' : 'un negozio o un\'azienda', campi: ['venditore'] }); }

    if (r.venditore !== 'privato') {
      const dove = L.opzione(x, [
        ['visita', ['venuto a casa', 'venuti a casa', 'venuta a casa', 'porta a porta', 'si sono presentati a casa', 'escursione', 'gita organizzata']],
        ['fuori', ['fiera', 'banchetto', 'stand', 'mercatino', 'gazebo']],
        ['distanza', ['online', 'on line', 'sul sito', 'su internet', 'amazon', 'zalando', 'shein', 'temu', 'e-commerce', 'ecommerce', 'ordinat', "nell'app", "sull'app", 'per telefono', 'al telefono', 'per posta', 'spedit', 'corriere']],
        ['negozio', ['in negozio', 'nel negozio', 'al negozio', 'da mediaworld', 'da unieuro', 'da euronics', 'da ikea', 'da decathlon', 'al centro commerciale', 'alla cassa', 'nel punto vendita', 'apple store']],
      ]);
      if (dove) { r.dove = dove; g.push({ etichetta: 'Comprato', valore: DOVE[dove], campi: ['dove'] }); if (!r.venditore) { r.venditore = 'professionista'; g.push({ etichetta: 'Venditore', valore: 'un negozio o un\'azienda', campi: ['venditore'] }); } }
      const tipo = L.ce(x, ' app ', "un'app", 'abbonamento online', 'contenuto digitale', 'software', 'videogioco digitale', 'film a noleggio', 'ebook', 'e-book', 'streaming', 'licenza') ? 'digitale'
        : L.ce(x, 'corso', 'palestra', 'lavori', 'servizio', 'idraulico', 'elettricista', 'riparazione dell', 'trasloco', 'viaggio', 'contratto di fornitura') ? 'servizio' : null;
      const ha = (p) => x.includes(` ${p.trim()}`);
      const oggetto = OGGETTI.find(([ps]) => ps.some(ha));
      if (tipo) { r.tipo = tipo; g.push({ etichetta: 'Che cosa', valore: tipo === 'digitale' ? 'un contenuto digitale' : 'un servizio', campi: ['tipo'] }); }
      else if (oggetto) r.tipo = 'bene';
      if (oggetto && r.tipo === 'bene') {
        const parola = oggetto[0].find(ha).trim();
        r.cosa_comprato = oggetto[2] || L.maiuscolo(parola);
        g.push({ etichetta: 'Oggetto', valore: r.cosa_comprato, campi: ['cosa_comprato', 'tipo', 'categoria'] });
        if (r.caso === 'difetto') r.categoria = oggetto[1];
      }

      const date = L.date(x, { oggi: c.oggi });
      const usate = new Set();
      const dataVicino = (parole, primaCar = 40, dopo = 12) => { const d = date.find((d) => !usate.has(d.i) && L.vicino(x, d.i, parole, primaCar, dopo)); if (d) usate.add(d.i); return d?.iso; };
      const libera = () => { const d = date.find((d) => !usate.has(d.i)); if (d) usate.add(d.i); return d?.iso; };
      if (r.caso === 'rimborso') {
        const rec = dataVicino(['recesso', 'reso', 'comunicat', 'chiesto', 'richiesta', 'annullat', 'disdett']);
        const sped = dataVicino(['spedit', 'rispedit', 'riconsegnat', 'restituit', 'portato', 'corriere', 'ritirat']);
        const d = rec || libera();
        if (d) { r.data_recesso = d; g.push({ etichetta: 'Recesso del', valore: L.breve(d), campi: ['data_recesso'] }); }
        if (sped && r.tipo !== 'servizio' && r.tipo !== 'digitale') { r.data_reso = sped; g.push({ etichetta: 'Rispedito il', valore: L.breve(sped), campi: ['data_reso'] }); }
      } else {
        const difetto = r.caso === 'difetto' ? dataVicino(['rott', 'smesso', 'guast', 'non funziona', 'spent', 'non si accende', 'difett', 'problema', 'non parte', 'non carica', 'si blocca'], 30, 12) : null;
        const consegna = dataVicino(['consegnat', 'arrivat', 'ricevut', 'recapitat', 'portato a casa', 'installat', 'montat']);
        const contratto = dataVicino(['comprat', 'acquistat', 'ordinat', 'preso', 'firmat', 'pagat', 'iscritt', 'sottoscritt', 'ordine']) || (!consegna ? libera() : null);
        if (contratto) { r.data_contratto = contratto; g.push({ etichetta: 'Acquisto', valore: L.breve(contratto), campi: ['data_contratto'] }); }
        // in negozio l'oggetto si porta via il giorno stesso: la consegna è l'acquisto
        const cons = consegna || (contratto && r.dove === 'negozio' && r.tipo === 'bene' ? contratto : null);
        if (cons && r.tipo !== 'servizio' && r.tipo !== 'digitale') { r.data_consegna = cons; g.push({ etichetta: 'Consegna', valore: L.breve(cons), campi: ['data_consegna'] }); }
        if (difetto) { r.data_difetto = difetto; g.push({ etichetta: 'Difetto dal', valore: L.breve(difetto), campi: ['data_difetto'] }); }
      }

      if (r.caso === 'difetto') {
        const usato = L.siNo(x, ['usato', 'usata', 'ricondizionat', 'rigenerat', 'seconda mano', 'ex demo', 'esposizione'], ['nuovo di zecca', 'era nuovo', 'era nuova', 'comprato nuovo', 'comprata nuova', 'non era usato', 'non era usata']);
        if (usato !== null) { r.usato = usato; g.push({ etichetta: 'Usato', valore: usato ? 'sì' : 'no, nuovo', campi: ['usato'] }); }
        // il rimedio più forte che la persona chiede vince, anche se nomina prima una riparazione già fatta
        const rimedio = L.ce(x, 'soldi indietro', 'rivoglio i soldi', 'riavere i soldi', 'rimborso', 'restituirlo e', 'restituirla e', 'annullare l\'acquisto', 'risolvere il contratto') ? 'risoluzione'
          : L.ce(x, 'sostitu', 'cambiarmelo', 'cambiarmela', 'me lo cambino', 'me la cambino', 'uno nuovo', 'una nuova', 'cambio con') ? 'sostituzione'
            : L.ce(x, 'sconto', 'riduzione del prezzo', 'parte dei soldi') ? 'riduzione'
              : L.ce(x, 'ripararlo', 'ripararla', 'riparass', 'riparare', 'riparazione', 'aggiust', 'sistemarlo', 'sistemarla') ? 'riparazione' : null;
        if (rimedio) { r.rimedio = rimedio; g.push({ etichetta: 'Chiedi', valore: RIMEDI[rimedio], campi: ['rimedio'] }); }
        const gia = L.siNo(x, ['dopo la riparazione', 'dopo averlo riparato', 'dopo averla riparata', 'di nuovo', 'gia riparat', 'gia stato riparat', 'gia stata riparat', 'di nuovo rott', 'si e ripresentato', 'si e ripetuto', 'torna sempre', 'seconda volta', 'terza volta', 'ancora una volta', 'gia portato in assistenza', 'gia mandato in assistenza'], ['mai riparat', 'prima volta']);
        if (gia !== null) { r.gia_riparato = gia; g.push({ etichetta: 'Già riparato', valore: gia ? 'sì, senza risultato' : 'no', campi: ['gia_riparato'] }); }
      }
      if (r.caso === 'ripensamento' && r.dove && r.dove !== 'negozio') {
        const ecc = L.opzione(x, [['misura', ['su misura', 'personalizzat', 'fatto apposta', 'con il mio nome']], ['deperibile', ['cibo', 'fiori', 'alimentar', 'deperibil']], ['sigillato', ['sigillat', 'cosmetic', 'intimo', 'trucco']], ['data', ['biglietto', 'concerto', 'hotel', 'albergo', 'noleggio auto', 'ristorante', 'volo ']], ['scaricato', ['scaricat', 'gia visto', 'gia guardato']]]);
        if (ecc) { r.eccezione = ecc; g.push({ etichetta: 'Caso particolare', valore: ECCEZIONI[ecc], campi: ['eccezione'] }); }
        const inf = L.siNo(x, ['mi hanno informato del recesso', 'c\'era il modulo di recesso'], ['non mi hanno informato', 'nessuna informazione sul recesso', 'non mi hanno detto del recesso', 'non c\'era scritto niente sul recesso', 'senza informazioni sul recesso']);
        if (inf !== null) { r.informato = inf; g.push({ etichetta: 'Informato del recesso', valore: inf ? 'sì' : 'no', campi: ['informato'] }); }
      }
    }
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    const cosa = r.cosa_comprato ? r.cosa_comprato.toLowerCase() : r.tipo === 'servizio' ? 'un servizio' : r.tipo === 'digitale' ? 'un contenuto digitale' : 'un acquisto';
    if (r.venditore === 'privato') return `Un acquisto da un privato: ${r.caso ? CASI[r.caso] : 'qualcosa non va'}.`;
    const cosaTra = r.cosa_comprato ? ` (${cosa})` : '';
    const dove = r.dove ? `, fatto ${DOVE[r.dove]}` : '';
    if (r.caso === 'difetto') return `Un acquisto che si è rotto o non funziona${cosaTra}${dove}.`;
    if (r.caso === 'ripensamento') return `Hai cambiato idea su un acquisto${cosaTra}${dove}.`;
    if (r.caso === 'rimborso') return `Hai fatto il recesso${cosaTra}, ma il rimborso non arriva.`;
    return `Un problema con un acquisto${cosaTra}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'caso' },
    { id: 'venditore' },
    { id: 'dove', quando: (r) => r.venditore !== 'privato' && (r.caso === 'ripensamento' || r.caso === 'rimborso') },
    { id: 'data_consegna', testo: 'In che giorno l\'hai ricevuto? Per la garanzia e per il recesso conta la consegna.', quando: (r) => r.venditore !== 'privato' && ['difetto', 'ripensamento'].includes(r.caso) && r.tipo !== 'servizio' && r.tipo !== 'digitale' && !(r.caso === 'ripensamento' && r.dove === 'negozio') },
    { id: 'data_contratto', testo: 'In che giorno hai fatto il contratto?', quando: (r) => r.venditore !== 'privato' && ['difetto', 'ripensamento'].includes(r.caso) && (r.tipo === 'servizio' || r.tipo === 'digitale') },
    { id: 'data_recesso', testo: 'In che giorno hai comunicato il recesso?', quando: (r) => r.venditore !== 'privato' && r.caso === 'rimborso' },
  ],

  async scoperte(r, L, c) {
    // «entro l'11 marzo», «entro il 1° aprile»
    const entro = (d) => { const t = L.lungo(d); return /^(8|11) /.test(t) ? `entro l'${t}` : /^1 /.test(t) ? `entro il 1°${t.slice(1)}` : `entro il ${t}`; };
    if (!r.caso) return [];
    const { valuta, FONTI } = await import('./regole.js');
    const v = valuta(r, { oggi: c.oggi });
    const out = [];
    const frase = (t) => (String(t || '').match(/^[^.]*\./) || [''])[0];
    // la norma di ogni voce del motore, dall'articolo che la regola cita
    const fonteVoce = (t) => (/prova|primo anno|provare/i.test(t) ? FONTI.art135 : /riparazione|estensione/i.test(t) ? FONTI.art133 : /fabbricante/i.test(t) ? FONTI.art127q : /informat/i.test(t) ? FONTI.art53 : /pulsante/i.test(t) ? FONTI.art54bis : /riparazione o sostituzione|prima si chiede/i.test(t) ? FONTI.art135bis : /garanzia/i.test(t) ? FONTI.art133 : /recedere|ripensa/i.test(t) ? FONTI.art52 : /rimborso/i.test(t) ? FONTI.art56 : null);
    const t = v.verdetto;
    if (t && t.tono !== 'dato') {
      out.push({ tono: { si: 'si', forse: 'forse', no: 'info' }[t.tono] || 'info', titolo: `${t.titolo}.`, testo: frase(t.testo), fonte: (fonteVoce(t.titolo) || v.fonti[0])?.titolo || '' });
    }
    for (const voce of v.voci) {
      if (out.length >= 2) break;
      if (voce.esito === 'dato' || out.some((o) => o.titolo.startsWith(voce.titolo))) continue;
      if (/^In garanzia fino al|^Garanzia del venditore finita/.test(voce.titolo) && out.length) continue;
      out.push({ tono: voce.esito === 'si' ? 'si' : voce.esito === 'forse' ? 'forse' : 'info', titolo: `${voce.titolo}.`, testo: voce.spiegazione, fonte: (fonteVoce(voce.titolo) || v.fonti[0])?.titolo || '' });
    }
    const prossima = (v.scadenze || []).find((s) => !s.scaduta && !/^Ricontrolla|^Restituisci|^Il rimborso deve/.test(s.titolo));
    if (prossima) out.push({ tono: 'info', titolo: `${prossima.titolo}: ${entro(prossima.data)}.`, testo: frase(prossima.testo), fonte: (fonteVoce(prossima.titolo) || v.fonti[0])?.titolo || '' });
    return out.slice(0, 3);
  },

  esempi: [
    ['la lavatrice comprata da mediaworld il 10 marzo 2025 si è rotta, non centrifuga più. vorrei che la riparassero', { caso: 'difetto', venditore: 'professionista', dove: 'negozio', categoria: 'lavatrice', data_contratto: '2025-03-10', data_consegna: '2025-03-10', rimedio: 'riparazione' }],
    ['il cellulare comprato su amazon non si accende più, mi è arrivato il 3 febbraio', { caso: 'difetto', dove: 'distanza', categoria: 'telefono', data_consegna: 'AAAA-02-03' }],
    ['ho ordinato online delle scarpe 5 giorni fa, non mi piacciono e voglio fare il reso', { caso: 'ripensamento', dove: 'distanza', tipo: 'bene', cosa_comprato: 'Scarpe' }],
    ['ho fatto il reso su zalando il 10 novembre ma non mi hanno ancora rimborsato', { caso: 'rimborso', dove: 'distanza', data_recesso: 'AAAA-11-10' }],
    ['ho comprato da un privato su subito.it una bici, si è rotta dopo una settimana', { caso: 'difetto', venditore: 'privato' }],
    ['il televisore si è guastato di nuovo dopo la riparazione, rivoglio i soldi', { caso: 'difetto', categoria: 'schermo', gia_riparato: true, rimedio: 'risoluzione' }],
    ['ci ho ripensato sul divano ordinato su misura', { caso: 'ripensamento', dove: 'distanza', eccezione: 'misura' }],
    ['in negozio non vogliono restituirmi i soldi per una giacca che non mi va bene', { caso: 'ripensamento', dove: 'negozio' }],
    ['sono venuti a casa a vendermi un materasso, voglio restituirlo', { caso: 'ripensamento', dove: 'visita', venditore: 'professionista' }],
    ['frigorifero usato ricondizionato preso in negozio un anno fa, adesso non raffredda e non funziona', { caso: 'difetto', usato: true, categoria: 'frigorifero', dove: 'negozio' }],
  ],
};
