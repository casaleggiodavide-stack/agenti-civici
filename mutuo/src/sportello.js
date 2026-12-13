// «Raccontalo al Polpo» per Il mio mutuo: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.

const PCT = / (\d{1,2}(?:,\d{1,3})?) ?(?:%|per ?cento)/g;

export default {
  strumento: 'mutuo',
  nome: 'Il mio mutuo',
  chiave: 'mutuo-v1',
  // Parole del mutuo già acceso: rata, tasso, surroga, estinzione, usura. «mutuo», «surroga», «estinguere il mutuo»
  // e «fondo gasparrini» sono anche di Problemi con la banca: qui servono a battere gli strumenti lontani.
  parole: ['mutuo', 'surroga', 'surrogare', 'fondo gasparrini', 'rata del mutuo', 'rate del mutuo', 'il mio mutuo', 'tasso variabile', 'tasso fisso', 'mutuo variabile', 'mutuo fisso', 'mutuo a tasso', ' spread', 'capitale residuo', 'debito residuo', 'piano di ammortamento', 'ammortamento', 'tasso soglia', ' usura', 'usurai', ' taeg', ' tan ', 'rinegozia', 'da variabile a fisso', 'passare al fisso', 'conteggio estintivo', 'estinzione parziale', 'rimborso anticipato', 'quanto risparmio', 'conviene la surroga', 'giorni lavorativi', 'polizza del mutuo', 'assicurazione del mutuo', 'premio unico', 'pro quota', 'estinzione anticipata', 'mi restano', 'anni di mutuo', 'sospendere il mutuo'],
  peso: 1,

  leggi(x, L, c) {
    const r = {}, g = [];
    const scrivi = (id, v, etichetta, valore) => { r[id] = v; g.push({ etichetta, valore, campi: [id] }); };

    // cosa vuole fare: la prima regola che vale, in ordine di specificità
    const ob = [
      ['usura', ['usura', 'usurai', 'tasso soglia', 'soglia antiusura']],
      ['sospensione', ['sospendere', 'sospensione', 'fondo gasparrini', 'fondo di solidarieta', 'cassa integrazione', 'perso il lavoro', 'licenziat', 'ridotto l\'orario', 'orario ridotto', 'non riesco a pagare']],
      ['rinegoziazione', ['rinegozia', 'da variabile a fisso', 'passare al fisso', 'passare a tasso fisso', 'cambiare tasso con la mia banca']],
      ['reclamo', ['reclamo', 'arbitro bancario', ' abf']],
      ['estinzione', ['estingu', 'estinzione', 'chiudere il mutuo', 'chiudere in anticipo', 'rimborso anticipato', 'restituire in anticipo', 'versare in anticipo', 'anticipare', 'conteggio estintivo']],
      ['surroga', ['surroga', 'surrogare', 'portare il mutuo', 'spostare il mutuo', 'trasferire il mutuo', 'altra banca']],
      ['conti', ['rata', 'piano di ammortamento', 'quanto pago', 'calcola', 'quanti interessi']],
    ].find(([, p]) => L.ce(x, ...p))?.[0];
    const NOMI = { usura: 'controllo dell\'usura', sospensione: 'sospendere le rate', rinegoziazione: 'rinegoziare', reclamo: 'reclamo', estinzione: 'estinzione anticipata', surroga: 'surroga', conti: 'rata e piano' };
    if (ob) scrivi('obiettivo', ob, 'Vuoi', NOMI[ob]);

    // il tasso di oggi e quello nuovo
    const variabileAFisso = L.ce(x, 'da variabile a fisso', 'passare al fisso', 'passare a tasso fisso', 'variabile al fisso');
    const tipo = variabileAFisso ? 'variabile' : L.opzione(x, [['variabile', ['variabile', 'euribor', ' spread']], ['fisso', ['tasso fisso', 'mutuo fisso', 'a tasso fisso', ' fisso ', ' fisso al', ' fisso del']]]);
    if (tipo && ob === 'usura') { r.tipo_tasso = tipo; r.tipo_tasso_firma = tipo; g.push({ etichetta: 'Tasso alla firma', valore: tipo, campi: ['tipo_tasso', 'tipo_tasso_firma'] }); }
    else if (tipo) scrivi('tipo_tasso', tipo, 'Tasso', tipo);
    if (variabileAFisso && ob !== 'usura') { r.tipo_offerto = 'fisso'; g.push({ etichetta: 'Nuovo tasso', valore: 'fisso', campi: ['tipo_offerto'] }); }

    for (const m of x.matchAll(PCT)) {
      const v = L.numero(m[1]), i = m.index, prima = x.slice(Math.max(0, i - 60), i + 2);
      if (/spread/.test(prima) && r.spread === undefined) scrivi('spread', v, 'Spread', `${m[1]}%`);
      else if (/taeg|isc/.test(prima) && ob === 'usura' && r.taeg_contratto === undefined) scrivi('taeg_contratto', v, 'TAEG del contratto', `${m[1]}%`);
      else if (/taeg|isc/.test(prima) && r.taeg_offerto === undefined) scrivi('taeg_offerto', v, 'TAEG dell\'offerta', `${m[1]}%`);
      else if (/euribor|indice/.test(prima) && r.valore_indice === undefined) scrivi('valore_indice', v, 'Indice oggi', `${m[1]}%`);
      else if (/offr|propo|nuova banca|altra banca|surroga|fisso al|passare|a tasso fisso del|preventivo/.test(prima) && r.tasso_offerto === undefined && (ob === 'surroga' || ob === 'rinegoziazione' || variabileAFisso)) scrivi('tasso_offerto', v, 'Nuovo tasso', `${m[1]}%`);
      else if (r.tipo_tasso === 'fisso' && r.tasso_fisso === undefined) scrivi('tasso_fisso', v, 'Tasso fisso', `${m[1]}%`);
      else if (r.tasso_offerto === undefined && (ob === 'surroga' || ob === 'rinegoziazione')) scrivi('tasso_offerto', v, 'Nuovo tasso', `${m[1]}%`);
    }

    // gli importi, secondo le parole vicine
    const usati = new Set();
    const importo = (parole, prima = 35, dopo = 10) => { const s = L.soldi(x).find((s) => !usati.has(s.i) && L.vicino(x, s.i, parole, prima, dopo)); if (s) usati.add(s.i); return s?.euro; };
    const isee = importo(['isee']);
    if (isee) scrivi('isee', isee, 'ISEE', L.euro(isee));
    const rataA = importo(['rata di', 'rata da', 'la rata e', 'pago di rata', 'rata mensile', 'pago al mese', 'al mese']);
    if (rataA) scrivi('rata_attuale', rataA, 'Rata', L.euro(rataA));
    const premio = importo(['polizza', 'assicurazione', 'premio']);
    if (premio) scrivi('premio_polizza', premio, 'Polizza', L.euro(premio));
    const vers = ob === 'estinzione' && importo(['versare', 'anticipat', 'restituire', 'rimborsare', 'rimborso', 'estinguere', 'parziale'], 30, 12);
    const residuo = importo(['resta', 'restano', 'residuo', 'mancano', 'ancora da', 'debito', 'devo ancora', 'mi rimangono', 'rimangono']);
    if (residuo) scrivi('capitale_residuo', residuo, 'Debito residuo', L.euro(residuo));
    const orig = importo(['mutuo di', 'mutuo da', 'preso', 'erogat', 'acceso', 'iniziale', 'era di', 'chiesto']);
    if (orig) scrivi('importo_originario', orig, 'Mutuo alla firma', L.euro(orig));
    if (vers) scrivi('importo_versamento', vers, 'Da versare', L.euro(vers));
    if (!residuo && !orig && ob !== 'sospensione') {
      const s = L.soldi(x).find((s) => !usati.has(s.i));
      if (s && s.euro >= 5000) { usati.add(s.i); scrivi('capitale_residuo', s.euro, 'Debito residuo', L.euro(s.euro)); }
    }

    // anni che mancano
    const parola = '(\\d{1,2}(?:,5)?|un|uno|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici|quindici|venti|trenta)';
    for (const a of x.matchAll(new RegExp(` ${parola} anni(?! fa)`, 'g'))) {
      const n = L.numero(a[1]), prima = x.slice(Math.max(0, a.index - 30), a.index), dopo = x.slice(a.index, a.index + 30);
      if (/ (ho|di|ha|hai|compio) $/.test(prima)) continue; // l'età
      if (!(/mancan|resta|rimang|ancora|residu|altri |durata/.test(prima) || /residui|che mancano|da pagare|di mutuo/.test(dopo))) continue;
      if (n > 0 && n <= 40) { scrivi('anni_residui', n, 'Anni che mancano', `${n}`); break; }
    }

    // date
    for (const d of L.date(x, { oggi: c.oggi })) {
      if (L.vicino(x, d.i, ['reclamo'], 35, 5) && r.data_reclamo === undefined) scrivi('data_reclamo', d.iso, 'Reclamo del', L.breve(d.iso));
      else if (L.vicino(x, d.i, ['surroga', 'chiest', 'richiest', 'avviat', 'nuova banca'], 40, 5) && ob === 'surroga' && r.data_richiesta_surroga === undefined) scrivi('data_richiesta_surroga', d.iso, 'Surroga chiesta il', L.breve(d.iso));
      else if (L.vicino(x, d.i, ['firmato', 'stipul', 'acceso', 'rogito', 'preso il mutuo'], 40, 5) && r.data_stipula === undefined) scrivi('data_stipula', d.iso, 'Firmato il', L.breve(d.iso));
      else if (ob === 'sospensione' && r.data_evento === undefined) scrivi('data_evento', d.iso, 'Evento del', L.breve(d.iso));
    }

    // sospensione: cosa è successo
    if (ob === 'sospensione') {
      const ev = L.opzione(x, [
        ['dimissioni', ['mi sono dimess', 'dimissioni']],
        ['fine_lavoro', ['perso il lavoro', 'licenziat', 'licenziamento', 'disoccupat', 'contratto a termine', 'contratto scaduto', 'scaduto il contratto']],
        ['sospensione_lavoro', ['cassa integrazione', ' cig ', 'sospeso dal lavoro', 'sospesa dal lavoro']],
        ['riduzione_orario', ['orario ridotto', 'ridotto l\'orario', 'riduzione dell\'orario', 'ridotto le ore']],
        ['morte', ['e morto', 'e morta', 'deceduto', 'deceduta', 'e mancato', 'e mancata']],
        ['invalidita', ['invalidita', 'handicap', ' 104']],
      ]);
      const NOMIEV = { dimissioni: 'dimissioni', fine_lavoro: 'perdita del lavoro', sospensione_lavoro: 'cassa integrazione', riduzione_orario: 'orario ridotto', morte: 'morte di un intestatario', invalidita: 'invalidità o handicap grave' };
      if (ev) scrivi('evento', ev, 'Evento', NOMIEV[ev]);
      const gg = x.match(/ (\d{2,3}) giorni/);
      if (gg && ['sospensione_lavoro', 'riduzione_orario'].includes(ev)) scrivi('giorni_evento', Number(gg[1]), 'Giorni lavorativi', gg[1]);
    }

    // a cosa è servito
    const scopo = L.opzione(x, [['prima_casa', ['prima casa', 'casa dove abito', 'casa dove vivo', 'casa in cui vivo', 'abitazione principale']], ['ristrutturazione', ['ristruttura']], ['altro', ['liquidita']]]);
    if (scopo && (ob === 'sospensione' || ob === 'estinzione')) scrivi('scopo', scopo, 'Mutuo per', { prima_casa: 'la casa dove abiti', ristrutturazione: 'ristrutturare', altro: 'liquidità' }[scopo]);

    // sì e no
    if (ob === 'estinzione') {
      const pen = L.siNo(x, ['penale', 'mi chiedono una commissione', 'compenso'], ['senza penale', 'nessuna penale', 'niente penale']);
      if (pen !== null) scrivi('penale_chiesta', pen, 'Penale chiesta', pen ? 'sì' : 'no');
    }
    if ((ob === 'estinzione' || ob === 'surroga') && L.ce(x, 'polizza', 'assicurazione', 'premio unico')) scrivi('polizza', true, 'Polizza', 'premio unico da controllare');
    if (ob === 'surroga' && L.ce(x, 'mi fanno pagare', 'mi chiedono le spese', 'spese di perizia', 'spese di istruttoria', 'il notaio lo pago', 'penale per la surroga', 'commissioni per la surroga')) scrivi('costi_surroga', true, 'Costi chiesti', 'sì');
    if (ob === 'surroga' && L.ce(x, 'vecchia banca non', 'la mia banca non manda', 'non manda il conteggio', 'non risponde', 'la vecchia banca ritarda')) scrivi('colpa', 'vecchia', 'Ritardo', 'della vecchia banca');
    if (ob === 'surroga' && r.data_richiesta_surroga && L.ce(x, 'non e ancora', 'ancora ferma', 'ancora fermo', 'e ferma', 'non si e conclusa', 'non ancora conclusa')) scrivi('surroga_fatta', false, 'Surroga', 'non ancora conclusa');
    if (L.ce(x, 'mia societa', ' srl', ' spa ', 'la mia impresa')) scrivi('intestatario', 'impresa', 'Intestato a', 'un\'impresa');

    // reclamo: per cosa
    if (ob === 'reclamo') {
      const mo = L.opzione(x, [['ritardo_surroga', ['surroga']], ['penale_estinzione', ['penale']], ['polizza', ['polizza', 'assicurazione', 'premio']], ['conteggio', ['conteggio']], ['documenti', ['copia del contratto', 'documenti', 'piano di ammortamento']]]);
      if (mo) scrivi('motivo_reclamo', mo, 'Reclamo per', { ritardo_surroga: 'surroga in ritardo', penale_estinzione: 'penale di estinzione', polizza: 'polizza non rimborsata', conteggio: 'conteggio negato', documenti: 'documenti negati' }[mo]);
    }
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    const cosa = { surroga: 'Una surroga del mutuo', estinzione: 'Un\'estinzione anticipata del mutuo', sospensione: 'Sospendere le rate del mutuo', rinegoziazione: 'Rinegoziare il mutuo', usura: 'Il tasso del mutuo e la soglia dell\'usura', reclamo: 'Un reclamo sul mutuo', conti: 'La rata del mutuo' }[r.obiettivo] || 'Il tuo mutuo';
    const dett = [
      r.capitale_residuo ? `${L.euro(r.capitale_residuo)} da pagare` : '',
      r.anni_residui ? `${r.anni_residui} anni` : '',
      r.tipo_tasso ? `tasso ${r.tipo_tasso}` : '',
      r.tasso_offerto !== undefined ? `offerta al ${String(r.tasso_offerto).replace('.', ',')}%` : '',
    ].filter(Boolean).join(', ');
    return `${cosa}${dett ? `: ${dett}` : ''}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'obiettivo' },
    { id: 'tasso_offerto', testo: 'Che tasso (TAN) ti offrono, in %?', tipo: 'numero', segnaposto: 'es. 2,90', quando: (r) => ['surroga', 'rinegoziazione'].includes(r.obiettivo) },
    { id: 'capitale_residuo', testo: 'Quanto ti resta da pagare?', quando: (r) => ['surroga', 'rinegoziazione', 'estinzione', 'conti'].includes(r.obiettivo) },
    { id: 'tipo_tasso', quando: (r) => ['surroga', 'rinegoziazione', 'conti'].includes(r.obiettivo) },
    { id: 'evento', quando: (r) => r.obiettivo === 'sospensione' },
    { id: 'isee', testo: 'Qual è il tuo ISEE?', segnaposto: 'es. 22.000', quando: (r) => r.obiettivo === 'sospensione' },
    { id: 'importo_originario', testo: 'Di quanto era il mutuo alla firma?', segnaposto: 'es. 180.000', quando: (r) => r.obiettivo === 'sospensione' },
    { id: 'scopo', quando: (r) => r.obiettivo === 'estinzione' },
    { id: 'penale_chiesta', quando: (r) => r.obiettivo === 'estinzione' },
    { id: 'data_stipula', testo: 'Quando hai firmato il mutuo?', quando: (r) => r.obiettivo === 'usura' },
    { id: 'taeg_contratto', testo: 'Qual è il TAEG scritto nel contratto, in %?', tipo: 'numero', segnaposto: 'es. 4,35', quando: (r) => r.obiettivo === 'usura' },
    { id: 'tipo_tasso_firma', quando: (r) => r.obiettivo === 'usura' },
    { id: 'motivo_reclamo', quando: (r) => r.obiettivo === 'reclamo' },
  ],

  async scoperte(r, L, c) {
    const { valutaMutuo, fmtEur } = await import('./regole.js');
    const e = valutaMutuo(r, { oggi: c.oggi });
    const out = [];
    const tono = { si: 'si', no: 'forse', forse: 'forse', dato: 'info' }[e.verdetto.tono] || 'info';
    const norma = (id) => ({ surroga: 'Testo unico bancario, art. 120-quater', estinzione: 'Testo unico bancario, art. 120-ter', sospensione: 'Legge 244/2007, art. 2, commi 475-479; Consap', usura: 'Legge 108/1996, art. 2; d.l. 394/2000, art. 1', rinegoziazione: 'D.l. 70/2011, art. 8, comma 6; TUB, art. 120-quater', reclamo: 'Arbitro Bancario Finanziario', conti: 'Ammortamento alla francese' }[id] || '');
    if (e.verdetto.tono !== 'dato') out.push({ tono, titolo: e.verdetto.titolo.endsWith('.') ? e.verdetto.titolo : `${e.verdetto.titolo}.`, testo: e.verdetto.testo, fonte: norma(r.obiettivo) });
    if (e.calcolo?.rata && r.obiettivo !== 'conti' && !e.confronto) out.push({ tono: 'info', titolo: `Con i tuoi numeri la rata è di ${fmtEur(e.calcolo.rata)}.`, testo: `Restano ${fmtEur(e.calcolo.interessi)} di interessi da pagare.`, fonte: 'Ammortamento alla francese' });
    const sc = e.scadenze.find((s) => !s.scaduta);
    if (sc) out.push({ tono: 'info', titolo: `${sc.titolo}: ${L.entro(sc.data)}.`, testo: sc.testo, fonte: norma(r.obiettivo) });
    if (!out.length) out.push({ tono: 'info', titolo: 'Con capitale residuo, anni e tasso calcolo rata, piano e confronti.', testo: 'Li trovi nel piano di ammortamento o nell\'ultimo avviso di scadenza.', fonte: '' });
    return out.slice(0, 3);
  },

  esempi: [
    ['ho un mutuo a tasso variabile, mi restano 120.000 euro e 18 anni, spread 1,2% e euribor al 2,05%: mi conviene la surroga al 2,9% fisso?', { obiettivo: 'surroga', tipo_tasso: 'variabile', capitale_residuo: 120000, anni_residui: 18, spread: 1.2, valore_indice: 2.05, tasso_offerto: 2.9 }],
    ['vorrei passare da variabile a fisso, la mia banca non vuole rinegoziare il mutuo', { obiettivo: 'rinegoziazione', tipo_tasso: 'variabile', tipo_offerto: 'fisso' }],
    ['voglio fare un rimborso anticipato di 20.000 euro sul mutuo della prima casa, debito residuo 90.000 euro, tasso fisso al 3,5%', { obiettivo: 'estinzione', importo_versamento: 20000, capitale_residuo: 90000, tipo_tasso: 'fisso', tasso_fisso: 3.5, scopo: 'prima_casa' }],
    ['mi hanno messo in cassa integrazione da ottobre, posso sospendere il mutuo? isee 19.000 euro, mutuo di 160.000 euro', { obiettivo: 'sospensione', evento: 'sospensione_lavoro', isee: 19000, importo_originario: 160000 }],
    ['il taeg del mio mutuo firmato il 10 febbraio 2012 era del 6,1%, tasso fisso: e usura?', { obiettivo: 'usura', taeg_contratto: 6.1, data_stipula: '2012-02-10', tipo_tasso_firma: 'fisso' }],
    ['ho chiesto la surroga il 1 settembre, sono passati piu di 30 giorni lavorativi e la vecchia banca non manda il conteggio: quanto mi spetta per il ritardo?', { obiettivo: 'surroga', data_richiesta_surroga: 'AAAA-09-01', colpa: 'vecchia' }],
    ['quanto pago di interessi? mutuo fisso al 3,1%, capitale residuo 110.000 euro, mancano 20 anni', { obiettivo: 'conti', tipo_tasso: 'fisso', tasso_fisso: 3.1, capitale_residuo: 110000, anni_residui: 20 }],
    ['estinzione anticipata del mutuo: avevo pagato la polizza con premio unico di 2.400 euro, me la devono rimborsare pro quota?', { obiettivo: 'estinzione', polizza: true, premio_polizza: 2400 }],
    ['fondo gasparrini: ho perso il lavoro, posso sospendere il mutuo della prima casa? rata di 650 euro e isee di 14.000 euro', { obiettivo: 'sospensione', evento: 'fine_lavoro', rata_attuale: 650, isee: 14000, scopo: 'prima_casa' }],
    ['reclamo perche non mi rimborsano la polizza del mutuo dopo la surroga', { obiettivo: 'reclamo', motivo_reclamo: 'polizza' }],
  ],
};
