// «Raccontalo al Polpo» per Lavoro: i tuoi diritti: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.

const CASI = { licenziamento: 'Licenziamento', contestazione: 'Contestazione disciplinare', dimissioni: 'Dimissioni', termine: 'Contratto a termine', tfr: 'TFR', stipendio: 'Stipendio non pagato', ferie: 'Ferie e permessi', busta_paga: 'Busta paga' };
const MOTIVI = { giusta_causa: 'giusta causa', disciplinare: 'motivo disciplinare', economico: 'motivi economici', prova: 'prova non superata', orale: 'solo a voce', non_so: 'motivo non detto' };
const PAROLA_NUMERO = 'un|una|uno|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici';

// Da quale regola viene ogni scadenza calcolata da valutaLavoro (per citare la norma giusta).
const FONTE_SCADENZA = [
  [/impugnare il licenziamento/, 'impugnazione_60'], [/ricorso/, 'deposito_180'], [/giustificazioni/, 'disciplinare'],
  [/collegio di conciliazione/, 'disciplinare_sanzioni'], [/revocare le dimissioni/, 'dimissioni_revoca'], [/preavviso/, 'preavviso'],
  [/impugnare il contratto a termine/, 'impugnazione_termine'], [/precedenza/, 'precedenza'], [/TFR/, 'tfr_pagamento'],
  [/stipendio|cassazione/, 'prescrizione'], [/ferie/, 'ferie'], [/datore può comunicare/, 'fatti_concludenti'],
];
// Da quale regola viene il verdetto di valutaLavoro.
const FONTE_VERDETTO = [
  [/per iscritto|non scritto/, 'forma_scritta'], [/impugnar/, 'impugnazione_60'], [/diffida/, 'messa_in_mora'], [/anticipo/, 'tfr_anticipo'],
  [/online/, 'dimissioni_telematiche'], [/busta paga/, 'busta_paga'], [/TFR/, 'tfr_pagamento'], [/giustificazioni|sanzione/, 'disciplinare'],
  [/contratto|indeterminato/, 'impugnazione_termine'], [/ferie/, 'ferie'],
];
const frase = (t) => String(t || '').split(/(?<=[.!?]) (?=[A-ZÀ-Ý])/)[0];

export default {
  strumento: 'lavoro',
  nome: 'Lavoro: i tuoi diritti',
  chiave: 'lavoro-v1',
  parole: ['incinta e mi hanno licenziat', 'licenziata incinta', 'licenziata in gravidanza', 'licenziat', 'licenziament', 'licenziarmi', 'mi hanno mandato via', 'mandato a casa', 'dimission', 'dimettermi', 'mi sono dimess', 'preavviso', 'contratto a termine', 'tempo determinato', ' tfr', 'trattamento di fine rapporto', 'stipendio', 'stipendi ', 'non mi pagano', 'busta paga', 'buste paga', 'cedolino', 'contestazione disciplinare', 'lettera di contestazione', 'mi hanno contestato', 'richiamo disciplinare', 'ispettorato del lavoro', 'il mio capo', 'periodo di prova', ' ferie'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const lamenta = L.ce(x, 'non mi hanno', 'non mi pagano', 'non mi paga', 'non mi danno', 'non mi da ', 'non arriva', 'non e arrivat', 'non mi e arrivat', 'ancora arrivat', 'non me l', 'mi devono', 'ancora niente', 'aspetto ancora');
    const tfr = L.ce(x, ' tfr', 'trattamento di fine rapporto', 'liquidazione');
    const stip = L.ce(x, 'stipendi', 'mensilit', 'non mi pagano', 'paga arretrat', 'arretrati');
    let caso = L.ce(x, 'licenziat', 'licenziament', 'mi hanno mandato via', 'mandato a casa') ? 'licenziamento'
      : lamenta && tfr ? 'tfr' : lamenta && stip ? 'stipendio'
      : L.opzione(x, [
        ['contestazione', ['contestazione disciplinare', 'lettera di contestazione', 'mi hanno contestato', 'mi contestano', 'contestazione', 'richiamo disciplinare', 'provvedimento disciplinare']],
        ['dimissioni', ['dimission', 'dimettermi', 'dimetto', 'mi sono dimess', 'licenziarmi', 'mi licenzio']],
        ['termine', ['contratto a termine', 'tempo determinato', 'il contratto scade', 'contratto scaduto', 'proroga', 'proroghe']],
        ['tfr', [' tfr', 'trattamento di fine rapporto', 'liquidazione']],
        ['stipendio', ['stipendi', 'non mi pagano', 'mensilit', 'arretrati']],
        ['busta_paga', ['busta paga', 'buste paga', 'cedolino']],
        ['ferie', [' ferie', 'permessi retribuiti', ' rol ']],
      ]);
    if (caso) { r.caso = caso; g.push({ etichetta: 'Situazione', valore: CASI[caso], campi: ['caso'] }); }

    const date = L.date(x, { oggi: c.oggi, futuro: caso === 'termine' });
    const presa = new Set();
    const dataVicino = (parole, prima = 40) => { const d = date.find((d) => !presa.has(d.i) && L.vicino(x, d.i, parole, prima, 12)); if (d) presa.add(d.i); return d?.iso; };
    const assunto = dataVicino(['assunt', 'lavoro li dal', 'lavoro dal', 'lavoro da quando']);
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null || v === '') return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };

    if (caso === 'licenziamento') {
      const tipo = L.opzione(x, [
        ['giusta_causa', ['giusta causa', 'in tronco', 'senza preavviso']],
        ['economico', ['motivi economici', 'motivo economico', 'crisi', 'riorganizzazione', 'posto soppresso', 'soppress', 'calo di lavoro', 'esubero', 'giustificato motivo oggettivo', 'chiude il reparto', 'chiusura del reparto']],
        ['disciplinare', ['disciplinare', 'per un mio comportamento', 'giustificato motivo soggettivo']],
        ['prova', ['periodo di prova', 'patto di prova', 'superato la prova']],
        ['orale', ['a voce', 'a parole', 'oralmente', 'per telefono', 'me l\'hanno detto e basta', 'senza lettera', 'niente per iscritto', 'nessuna lettera']],
      ]);
      metti('tipo_licenziamento', tipo, 'Motivo', MOTIVI[tipo]);
      if (tipo !== 'orale') {
        const scritta = L.siNo(x, ['lettera', 'raccomandata', ' pec', 'per iscritto'], ['senza lettera', 'nessuna lettera', 'niente per iscritto', 'non ho ricevuto nessuna lettera']);
        metti('forma_scritta', scritta === null ? undefined : scritta, 'Lettera', scritta ? 'ricevuta' : 'nessuna');
        const motivi = L.siNo(x, ['spiega i motivi', 'con i motivi', 'indica i motivi', 'dice il motivo'], ['senza motivo', 'senza motivi', 'non dice il motivo', 'non dice perche', 'non spiega', 'nessun motivo']);
        if (motivi !== null && r.forma_scritta !== false) metti('motivi_indicati', motivi, 'Motivi scritti', motivi ? 'sì' : 'no');
        const ric = dataVicino(['licenzia', 'lettera', 'ricevut', 'arrivat', 'raccomandata', ' pec', 'consegnat', 'mandato via', 'mandato a casa']) || date.find((d) => !presa.has(d.i))?.iso;
        if (ric && r.forma_scritta !== false) metti('data_ricezione', ric, 'Ricevuta', L.breve(ric));
      }
      const protetta = L.opzione(x, [['gravidanza', ['incinta', 'gravidanza', 'in maternita', 'aspetto un bambino']], ['matrimonio', ['mi sono sposata', 'sposata da poco', 'pubblicazioni di matrimonio']]]);
      metti('situazione_protetta', protetta, 'Situazione protetta', { gravidanza: 'gravidanza', matrimonio: 'matrimonio recente' }[protetta]);
      metti('data_assunzione', assunto, 'Assunzione', assunto && L.breve(assunto));
      const n = x.match(/ (\d{1,5}) (?:dipendenti|lavoratori|persone|colleghi)(?= )/);
      const dip = n ? (+n[1] <= 15 ? 'fino15' : +n[1] > 60 ? 'oltre60' : 'oltre15') : L.ce(x, 'piccola azienda', 'pochi dipendenti', 'piccola ditta') ? 'fino15' : null;
      metti('dipendenti', dip, 'Dipendenti', { fino15: 'fino a 15', oltre15: 'più di 15', oltre60: 'più di 60' }[dip]);
    }

    if (caso === 'contestazione') {
      const d = dataVicino(['contest', 'lettera', 'ricevut', 'arrivat', 'consegnat', 'raccomandata', ' pec']) || date.find((d) => !presa.has(d.i))?.iso;
      metti('data_contestazione', d, 'Contestazione', d && L.breve(d));
    }

    if (caso === 'dimissioni') {
      const m = L.opzione(x, [['assenza', ['dicono che mi sono dimess', 'dimissioni per fatti concludenti', 'non vado al lavoro da', 'assente da']], ['giusta_causa', ['giusta causa', 'per colpa del datore', 'non mi pagano', 'mobbing']], ['volontarie', ['voglio dimettermi', 'vorrei dimettermi', 'licenziarmi', 'mi licenzio', 'dare le dimissioni', 'nuovo lavoro']]]);
      metti('motivo_dimissioni', m, 'Dimissioni', { assenza: 'assenza dal lavoro', giusta_causa: 'per giusta causa', volontarie: 'volontarie' }[m]);
      if (L.ce(x, 'colf', 'badante', 'baby sitter', 'babysitter', 'lavoro domestico')) metti('domestico', true, 'Lavoro', 'domestico');
    }

    if (caso === 'termine') {
      const fine = dataVicino(['scade', 'scadut', 'finisce', 'finito', 'fine del contratto', 'termina', 'terminato', 'fino al']);
      const inizio = dataVicino(['iniziato', 'inizio', 'cominciato', 'assunt', 'dal ']);
      metti('data_inizio', inizio, 'Inizio', inizio && L.breve(inizio));
      metti('data_fine', fine, 'Fine', fine && L.breve(fine));
      const pr = x.match(new RegExp(` (\\d+|${PAROLA_NUMERO}) prorog[ah]e?`)) || x.match(new RegExp(` prorogat[oa] (\\d+|${PAROLA_NUMERO}) volt[ae]`));
      const np = pr ? L.numero(pr[1]) : L.ce(x, 'nessuna proroga', 'mai prorogato') ? 0 : null;
      metti('proroghe', np, 'Proroghe', np);
      if (L.ce(x, 'stagional')) metti('stagionale', true, 'Lavoro', 'stagionale');
    }

    if (caso === 'tfr') {
      const d = L.opzione(x, [['anticipo', ['anticipo']], ['insolvente', ['fallit', 'fallimento', 'liquidazione giudiziale', 'ha chiuso', 'e chiusa', 'e chiuso']]]) || (lamenta ? 'pagamento' : null);
      metti('domanda_tfr', d, 'Cosa ti serve', { anticipo: 'un anticipo', insolvente: 'azienda fallita o chiusa', pagamento: 'il TFR non arriva' }[d]);
      if (d !== 'anticipo') {
        const fine = dataVicino(['finito', 'cessat', 'dimess', 'licenziat', 'fine del rapporto', 'ho smesso', 'lasciato', 'andato via', 'andata via']);
        metti('data_cessazione', fine, 'Fine del lavoro', fine && L.breve(fine));
      }
    }

    if (caso === 'stipendio') {
      const m = x.match(new RegExp(` (?:da )?(\\d+|${PAROLA_NUMERO}) (?:mesi|mensilita|stipendi)(?= )`));
      const n = m ? L.numero(m[1]) : null;
      metti('mesi_non_pagati', n, 'Mensilità non pagate', n);
      const e = L.soldi(x)[0];
      metti('importo_dovuto', e?.euro, 'Ti devono', e && L.euro(e.euro));
      if (L.ce(x, 'fallit', 'fallimento', 'liquidazione giudiziale', 'ha chiuso')) metti('azienda_insolvente', true, 'Azienda', 'fallita o chiusa');
    }

    if (['stipendio', 'ferie'].includes(caso)) {
      const finito = L.siNo(x, ['non lavoro piu', 'mi sono dimess', 'ho smesso', 'rapporto e finito', 'contratto e finito', 'ex datore', 'vecchio datore'], ['lavoro ancora', 'ci lavoro ancora']);
      metti('rapporto_finito', finito === null ? undefined : finito, 'Rapporto', finito ? 'finito' : 'in corso');
      if (caso === 'ferie' && finito) {
        const m = x.match(/ (\d+(?:,\d)?) giorni di ferie/);
        metti('giorni_non_goduti', m ? L.numero(m[1]) : undefined, 'Ferie non godute', m && `${m[1]} giorni`);
      }
    }

    // la provincia per l'Ispettorato del lavoro: dal Comune nominato (solo codici pubblici)
    const cm = c.comuni[0];
    if (cm && caso) metti('provincia', cm.sigla, 'Provincia', `${cm.nome} (${cm.sigla})`);
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    const t = {
      licenziamento: `Ti hanno licenziato${r.data_ricezione ? ` (lettera del ${L.lungo(r.data_ricezione)})` : ''}.`,
      contestazione: 'Ti hanno fatto una contestazione disciplinare.',
      dimissioni: r.motivo_dimissioni === 'assenza' ? 'Ti dicono che ti sei dimesso.' : 'Vuoi dare le dimissioni.',
      termine: 'Hai un contratto a termine.',
      tfr: r.domanda_tfr === 'anticipo' ? 'Ti serve un anticipo del TFR.' : 'Il TFR non arriva.',
      stipendio: `Non ti pagano lo stipendio${r.mesi_non_pagati ? ` da ${r.mesi_non_pagati} ${r.mesi_non_pagati === 1 ? 'mese' : 'mesi'}` : ''}.`,
      ferie: 'Una domanda sulle ferie.',
      busta_paga: 'Vuoi capire la busta paga.',
    }[r.caso];
    return t || 'Un problema di lavoro.';
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'caso', quando: (r) => !r.caso },
    { id: 'tipo_licenziamento', quando: (r) => r.caso === 'licenziamento' },
    { id: 'data_ricezione', testo: 'In che giorno hai ricevuto la lettera di licenziamento? Da lì partono i 60 giorni.', quando: (r) => r.caso === 'licenziamento' && r.tipo_licenziamento !== 'orale' && r.forma_scritta !== false },
    { id: 'data_contestazione', testo: 'In che giorno hai ricevuto la contestazione?', quando: (r) => r.caso === 'contestazione' },
    { id: 'data_fine', testo: 'Quando finisce (o è finito) il contratto, con le proroghe?', quando: (r) => r.caso === 'termine' },
  ],

  async scoperte(r, L, c) {
    if (!r.caso) return [];
    const { valutaLavoro, FONTI } = await import('./regole.js');
    const e = valutaLavoro(r, { oggi: c.oggi });
    const norma = (titolo, id = FONTE_SCADENZA.find(([re]) => re.test(titolo))?.[1]) => FONTI.regole[id]?.norma.titolo || e.fonti[0]?.titolo || '';
    const out = [];
    const v = e.verdetto;
    const future = e.scadenze.filter((s) => !s.scaduta);
    const passate = e.scadenze.filter((s) => s.scaduta);
    // prima le scadenze calcolate dal motore: sono la cosa che conta
    for (const s of future.slice(0, 2)) {
      out.push({ tono: /impugnare|ricorso|giustificazioni|revocare/.test(s.titolo) ? 'forse' : 'info', titolo: `${s.titolo}: ${L.lungo(s.data)}.`, testo: s.giorniMancanti === 0 ? 'È oggi.' : s.giorniMancanti <= 365 ? `Mancano ${s.giorniMancanti} giorni.` : '', fonte: norma(s.titolo) });
    }
    if (!future.length && passate.length && /impugnare|giustificazioni/.test(passate[0].titolo)) {
      const s = passate[0];
      out.push({ tono: 'forse', titolo: `${s.titolo}: era il ${L.lungo(s.data)}.`, testo: 'Fatti vedere subito da un sindacato o da un avvocato: lo strumento ti dice cosa resta.', fonte: norma(s.titolo) });
    }
    // poi il verdetto del motore, se dice qualcosa che le scadenze non dicono
    if (v && out.length < 3 && !(out.length && v.tono === 'dato') && !(future.length && v.tono === 'si' && /impugnare|giustificazioni/.test(v.titolo))) {
      const tono = v.tono === 'si' ? 'si' : v.tono === 'dato' ? 'info' : 'forse';
      out.push({ tono, titolo: `${v.titolo}.`, testo: frase(v.testo), fonte: norma(v.titolo, FONTE_VERDETTO.find(([re]) => re.test(v.titolo))?.[1]) });
    }
    // una voce importante (forma scritta, periodo protetto) se c'è posto
    const voce = e.voci.find((x) => x.esito === 'no' && /scritto|protetto|motivi/i.test(x.titolo));
    if (voce && out.length < 3) out.push({ tono: 'si', titolo: `${voce.titolo}: può essere un motivo per contestarlo.`, testo: frase(voce.spiegazione), fonte: norma(voce.titolo, /protetto/.test(voce.titolo) ? (r.situazione_protetta === 'matrimonio' ? 'matrimonio' : 'maternita_divieto') : 'forma_scritta') });
    return out.slice(0, 3);
  },

  esempi: [
    ['mi hanno licenziato con una lettera arrivata il 20 novembre, dicono per motivi economici, siamo 10 dipendenti', { caso: 'licenziamento', tipo_licenziamento: 'economico', forma_scritta: true, data_ricezione: 'AAAA-11-20', dipendenti: 'fino15' }],
    ['il mio capo mi ha licenziato a voce ieri, niente per iscritto', { caso: 'licenziamento', tipo_licenziamento: 'orale' }],
    ['mi e arrivata una contestazione disciplinare il 3 dicembre per un ritardo', { caso: 'contestazione', data_contestazione: 'AAAA-12-03' }],
    ['non mi pagano lo stipendio da 3 mesi, mi devono 4.500 euro', { caso: 'stipendio', mesi_non_pagati: 3, importo_dovuto: 4500 }],
    ['mi sono dimesso il 30 settembre e il tfr non mi e ancora arrivato', { caso: 'tfr', domanda_tfr: 'pagamento', data_cessazione: 'AAAA-09-30' }],
    ['ho un contratto a tempo determinato che scade il 31 dicembre, gia prorogato due volte', { caso: 'termine', proroghe: 2, data_fine: 'AAAA-12-31' }],
    ['voglio dimettermi perche ho trovato un nuovo lavoro, quanto preavviso devo dare?', { caso: 'dimissioni', motivo_dimissioni: 'volontarie' }],
    ['Lavoro a Bari, mi hanno mandato via in tronco con una raccomandata', { caso: 'licenziamento', tipo_licenziamento: 'giusta_causa', forma_scritta: true, provincia: 'BA' }],
    ['sono incinta e mi hanno licenziata', { caso: 'licenziamento', situazione_protetta: 'gravidanza' }],
    ['vorrei un anticipo del tfr per comprare casa', { caso: 'tfr', domanda_tfr: 'anticipo' }],
    ['non ho capito la busta paga di novembre', { caso: 'busta_paga' }],
  ],
};
