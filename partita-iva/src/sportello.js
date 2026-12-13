// «Raccontalo al Polpo» per Aprire la partita IVA: quanto pago. Dalla frase di chi apre (o ha) una
// partita IVA alle risposte del questionario. Contratto comune: sportello/LEGGIMI.md.
// Nessun import statico: le regole si caricano solo per le scoperte.

// mestieri → gruppo dell'allegato 4 (codici ATECO 2007): solo quelli senza dubbi
const MESTIERI = [
  ['8', ['avvocat', 'commercialist', 'consulente del lavoro', 'ingegner', 'architett', 'geometra', 'psicolog', 'fisioterapist', 'logopedist', 'nutrizionist', 'infermier', 'tradutt', 'traduzioni', 'interprete', 'grafic', 'web designer', 'designer', 'fotograf', 'copywriter', 'social media manager', 'marketing', 'ripetizioni', 'insegnante privat', 'formatore', 'formatrice', 'veterinari', 'consulente finanziari', 'agente assicurativ']],
  ['9', ['programmatore', 'programmatrice', 'sviluppatore', 'sviluppatrice', 'consulente informatic', 'informatico', 'parrucchier', 'barbiere', 'estetist', 'tatuator', 'videomaker', 'musicist', 'artista', 'giardinier', 'pulizie', 'autotrasport', 'tassista', ' ncc ', 'fabbro', 'falegnam', 'sart']],
  ['5', ['murator', 'imbianchin', 'idraulic', 'elettricist', 'piastrellist', 'impresa edile', 'edilizia', 'agente immobiliare', 'agenzia immobiliare']],
  ['6', ['agente di commercio', 'agenti di commercio', 'rappresentante di commercio', 'procacciatore', 'procacciatrice']],
  ['7', ['bed and breakfast', ' b&b', ' bnb', 'affittacamere', 'casa vacanze', 'ristorante', 'trattoria', 'pizzeria', ' bar ', 'catering']],
  ['3', ['ambulante di frutta', 'ambulante alimentar', 'banco di frutta', 'street food', 'mercato rionale con alimentari']],
  ['4', ['ambulante', 'banco al mercato', 'ai mercati', 'mercatino']],
  ['2', ['negozio', 'e-commerce', 'ecommerce', 'vendita online', 'vendere online', 'vendo online', 'shop online']],
];
const NOMI_GRUPPO = { 1: 'alimentari e bevande (40%)', 2: 'commercio (40%)', 3: 'ambulante di alimentari (40%)', 4: 'ambulante di altri prodotti (54%)', 5: 'costruzioni e immobili (86%)', 6: 'intermediari del commercio (62%)', 7: 'alloggio e ristorazione (40%)', 8: 'attività professionali (78%)', 9: 'altre attività (67%)' };
const NOMI_PREV = { gestione_separata: 'Gestione separata INPS', artigiani: 'artigiani INPS', commercianti: 'commercianti INPS', cassa: 'cassa del tuo ordine' };
const frase = (t) => String(t || '').split(/(?<=[.!?]) (?=[A-ZÀ-Ý])/)[0];

export default {
  strumento: 'partita-iva',
  nome: 'Aprire la partita IVA: quanto pago',
  chiave: 'partita-iva-v1',
  parole: ['partita iva', 'partite iva', 'con la partita iva', 'con partita iva', 'p.iva', ' piva', 'regime forfettario', 'regime forfetario', 'flat tax', ' ateco', 'gestione separata', 'imposta sostitutiva', 'coefficiente di redditivita', 'libero professionista', 'libera professionista', 'freelance', 'lavoro autonomo', 'lavoratore autonomo', 'lavoratrice autonoma', 'aprire la partita', 'apro la partita', 'aperto la partita', 'aprirla', 'inps artigiani', 'inps commercianti', 'come artigiano', 'come artigiana', 'come commerciante', 'riduzione del 35', 'bollo sulle fatture', 'bollo sulla fattura', 'marca da bollo in fattura', 'fattura elettronica', 'fatturare', 'fatturo', 'fatturero', 'quanto pago di tasse e contributi', 'ritenuta d\'acconto', 'forfettaria', 'forfettista'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null || v === '') return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };
    const anno = Number(c.oggi.slice(0, 4));

    // l'attività
    const gruppo = L.opzione(x, MESTIERI);
    metti('gruppo', gruppo, 'Attività', gruppo ? NOMI_GRUPPO[gruppo] : '');

    // dove si versano i contributi: solo se detto
    const prev = L.opzione(x, [
      ['gestione_separata', ['gestione separata']],
      ['cassa', ['cassa forense', 'inarcassa', 'enpam', 'cassa dei geometri', 'cassa geometri', 'cassa dei commercialisti', 'cassa del mio ordine', 'cassa professionale', 'enpapi', 'enpap ']],
      ['artigiani', ['inps artigiani', 'come artigian', 'impresa artigiana', 'sono artigian', 'albo artigiani', 'gestione artigiani']],
      ['commercianti', ['inps commercianti', 'come commerciante', 'gestione commercianti', 'sono commerciante']],
    ]);
    metti('previdenza', prev, 'Contributi', prev ? NOMI_PREV[prev] : '');
    if ((prev === 'artigiani' || prev === 'commercianti') && L.ce(x, 'riduzione del 35', 'sconto del 35', 'contributi ridotti')) metti('riduzione_35', true, 'Riduzione del 35%', 'sì');

    // l'anno di apertura
    let inizio = null;
    const m = x.match(/ (?:nel|dal|a|ad|in|di) (?:gennaio |febbraio |marzo |aprile |maggio |giugno |luglio |agosto |settembre |ottobre |novembre |dicembre )?(20[12]\d)(?= )/);
    if (m && L.ce(x, 'apr', 'apert', 'inizi', 'partita', 'p.iva', 'piva', 'attivita', 'regime')) inizio = Number(m[1]);
    else if (L.ce(x, 'anno prossimo', 'il prossimo anno', 'da gennaio', 'a gennaio')) inizio = anno + 1;
    else if (L.ce(x, 'quest\'anno', 'questo anno')) inizio = anno;
    metti('anno_inizio', inizio, 'Apertura', inizio ? String(inizio) : '');

    // stipendio o pensione dell'anno prima
    const altro = L.opzione(x, [
      ['pensione', ['sono in pensione', 'pensionat', 'prendo la pensione', 'ho la pensione']],
      ['dipendente', ['dipendente', 'stipendio', 'busta paga', 'contratto a tempo', 'lavoro in azienda', 'licenziat', 'mi sono dimess', 'ho lasciato il lavoro']],
    ]);
    metti('altro_reddito', altro, 'Stipendio o pensione', altro === 'pensione' ? 'pensione' : altro ? 'lavoro dipendente' : '');
    if (altro === 'dipendente') {
      const cess = L.siNo(x, ['licenziat', 'mi sono dimess', 'ho lasciato il lavoro', 'ho perso il lavoro', 'contratto e finito', 'contratto finito', 'non lavoro piu'], ['ancora dipendente', 'continuo a lavorare', 'resto dipendente', 'mantengo il lavoro', 'tengo il lavoro']);
      metti('cessato', cess, 'Lavoro dipendente', cess ? 'finito' : 'in corso');
      if (cess === false && L.ce(x, 'secondo lavoro', 'ancora dipendente', 'resto dipendente', 'continuo a lavorare')) metti('altra_copertura', prev === 'gestione_separata' || !prev ? true : undefined, 'Già assicurato come dipendente', 'sì');
    }

    // i soldi: ricavi e, se distinto, lo stipendio
    for (const s of L.soldi(x)) {
      const prima = L.intorno(x, s.i, 45, 0), dopo = x.slice(s.i, s.i + 40);
      const stip = /stipendio|ral |lordi da dipendente|busta paga|pensione/.test(prima) || /di stipendio|da dipendente|di pensione/.test(dopo);
      if (stip && altro) { if (r.reddito_dip === undefined) metti('reddito_dip', s.euro, 'Stipendio o pensione dell\'anno prima', L.euro(s.euro)); continue; }
      if (/spes/.test(prima) || /di spese/.test(dopo)) { if (r.spese === undefined) metti('spese', s.euro, 'Spese', L.euro(s.euro)); continue; }
      if (r.ricavi === undefined && s.euro >= 1000) metti('ricavi', s.euro, 'Ricavi in un anno', L.euro(s.euro));
    }

    // cause che escludono e requisiti del 5%
    if (L.ce(x, 'per il mio ex datore', 'per il mio datore', 'per la stessa azienda', 'per l\'azienda dove lavoravo', 'per la mia ex azienda', 'stesso datore')) metti('ex_datore', true, 'Clienti', 'l\'ex datore di lavoro');
    if (L.ce(x, 'socio di una snc', 'socia di una snc', 'quote di una snc', 'quote di una sas', 'socio di una sas', 'impresa familiare')) metti('partecipazioni', true, 'Quote in società', 'sì');
    const prima = L.siNo(x, ['avevo gia la partita iva', 'avevo gia una partita iva', 'ho chiuso la partita iva', 'ho gia avuto la partita iva'], ['prima partita iva', 'mai avuto la partita iva', 'mai avuto partita iva', 'per la prima volta']);
    metti('attivita_prima', prima, 'Attività nei tre anni prima', prima ? 'sì' : 'no');
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    const chi = r.gruppo ? `un'attività del gruppo ${NOMI_GRUPPO[r.gruppo]}` : 'una partita IVA';
    return `Vuoi sapere quanto paghi con ${chi}${r.ricavi ? ` e ${L.euro(r.ricavi)} di ricavi l'anno` : ''}${r.anno_inizio ? `, aperta nel ${r.anno_inizio}` : ''}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'gruppo', testo: 'Che lavoro fai?', scelte: [['8', 'Professionista: consulenza, progetti, salute, istruzione (78%)'], ['9', 'Informatica, servizi alla persona, artigianato, trasporti (67%)'], ['5', 'Costruzioni, impianti, immobili (86%)'], ['2', 'Negozio o commercio, anche online (40%)'], ['7', 'Bar, ristorante, B&B (40%)'], ['6', 'Agente o rappresentante di commercio (62%)'], ['4', 'Ambulante, non alimentari (54%)']] },
    { id: 'ricavi', testo: 'Quanto pensi di incassare in un anno?', segnaposto: 'es. 30.000' },
    { id: 'previdenza' },
    { id: 'anno_inizio', testo: 'In che anno apri (o hai aperto) la partita IVA?', segnaposto: 'es. 2027' },
  ],

  async scoperte(r, L, c) {
    if (!r.gruppo || !r.ricavi) return [];
    const { calcola, FONTI } = await import('./regole.js');
    const e = calcola(r, { oggi: c.oggi });
    const out = [];
    const v = e.verdetto;
    out.push({ tono: v.tono === 'si' ? 'si' : v.tono === 'neutro' ? 'info' : 'forse', titolo: `${v.titolo}.`, testo: frase(v.testo), fonte: FONTI.l190_64.titolo.split(':')[0] });
    if (e.conto && e.possibile) out.push({ tono: e.startUp.esito === 'si' ? 'si' : 'info', titolo: e.startUp.esito === 'si' ? `Imposta al 5% fino al ${e.startUp.fino}.` : e.startUp.esito === 'no' ? 'Imposta al 15%.' : 'Il 5% dei primi cinque anni è da verificare.', testo: frase(e.startUp.perche), fonte: FONTI.l190_65.titolo.split(':')[0] });
    const s = (e.calendario || []).find((x) => !x.scaduta && x.importo !== null);
    if (s) out.push({ tono: 'info', titolo: `${s.titolo}: ${L.lungo(s.data)}.`, testo: `Circa ${L.euro(Math.round(s.importo))}, se i ricavi restano questi.`, fonte: FONTI[s.fonte]?.titolo.split(':')[0] || '' });
    else if (e.esclusioni.some((x) => x.esito === 'si')) { const x = e.esclusioni.find((y) => y.esito === 'si'); out.push({ tono: 'forse', titolo: `${x.titolo}.`, testo: frase(x.testo), fonte: FONTI[x.fonte].titolo.split(':')[0] }); }
    return out.slice(0, 3);
  },

  esempi: [
    ['voglio aprire la partita iva come grafica nel 2027, penso di fatturare 25.000 euro: quanto pago?', { gruppo: '8', anno_inizio: 2027, ricavi: 25000 }],
    ['sono un programmatore e apro la partita iva nel forfettario, gestione separata, 40 mila euro l\'anno', { gruppo: '9', previdenza: 'gestione_separata', ricavi: 40000 }],
    ['parrucchiera, apro il negozio come artigiana con la riduzione del 35, incasso 38.000 euro', { gruppo: '9', previdenza: 'artigiani', riduzione_35: true, ricavi: 38000 }],
    ['sono dipendente con 32.000 euro di stipendio e vorrei aprire la partita iva per un secondo lavoro da freelance', { altro_reddito: 'dipendente', reddito_dip: 32000 }],
    ['ho la p.iva in regime forfettario dal 2024 come ambulante, quanto devo pagare a giugno di acconti?', { gruppo: '4', anno_inizio: 2024 }],
    ['agente di commercio, aprire la partita iva conviene? 60000 euro di provvigioni', { gruppo: '6', ricavi: 60000 }],
    ['mi sono dimesso e voglio lavorare come consulente per la stessa azienda con la partita iva, posso?', { altro_reddito: 'dipendente', cessato: true, ex_datore: true }],
    ['quanto si paga di imposta sostitutiva e gestione separata come libero professionista con 30 mila euro di compensi', { previdenza: 'gestione_separata', ricavi: 30000 }],
    ['apro un b&b con partita iva nel 2027, prima partita iva, ricavi 20.000 euro', { gruppo: '7', anno_inizio: 2027, attivita_prima: false, ricavi: 20000 }],
    ['devo mettere il bollo sulle fatture con la partita iva forfettaria?', {}],
  ],
};
