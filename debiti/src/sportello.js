// «Raccontalo al Polpo» per Troppi debiti: come uscirne: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole (con i tassi soglia e i tribunali)
// si caricano con import() solo per le scoperte.

const CHI = { consumatore: 'privato', professionista: 'professionista con partita IVA', impresa: 'piccolo imprenditore', agricolo: 'imprenditore agricolo' };
const TIPO = { mutuo: 'mutuo', prestiti: 'prestiti', carte: 'carte revolving', finanziarie: 'finanziamenti per acquisti', fisco: 'tasse e cartelle', fornitori: 'fornitori e altri' };
const CASA = { proprieta_mutuo: 'di proprietà, con mutuo', proprieta: 'di proprietà', affitto: 'in affitto', altro: 'di altri' };
const CATEGORIA = { revolving: 'carta revolving', personale: 'prestito personale', finalizzato: 'finanziamento per un acquisto', quinto: 'cessione del quinto', carte: 'rate con carta di credito', fido: 'fido', scoperto: 'scoperto di conto' };
const N = { un: 1, uno: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8 };
const numero = (t) => N[t] ?? Number(t);

// parole che dicono di che debito si parla, guardando prima dell'importo
const TIPI = [
  ['mutuo', ['mutuo']],
  ['carte', ['revolving', 'carta di credito', 'carte di credito', 'carta ', 'carte ']],
  ['finanziarie', ['finanziari', 'finanziament', 'a rate per', 'rate dell\'auto', 'rate della macchina']],
  ['prestiti', ['prestit', 'cessione del quinto', 'quinto']],
  ['fisco', ['cartell', 'tasse', 'fisco', 'agenzia delle entrate', 'riscossione', 'equitalia', ' inps', 'imu', 'tari', 'contributi']],
  ['fornitori', ['fornitor', 'bollette', 'affitti arretrati', 'affitto arretrato', 'condominio']],
];

export default {
  strumento: 'debiti',
  nome: 'Troppi debiti: come uscirne',
  chiave: 'debiti-v1',
  ancora: (r) => (r.istat ? `istat=${r.istat}` : ''),
  parole: ['troppi debiti', 'tanti debiti', 'pieno di debiti', 'piena di debiti', 'pieni di debiti', 'sommerso dai debiti', 'sommersa dai debiti', 'sommersi dai debiti', 'ho debiti', 'i miei debiti', 'debiti con i fornitori', 'debiti con fornitori', 'debiti con le banche', 'uscire dai debiti', 'uscirne dai debiti', 'rientrare dai debiti', 'sovraindebitat', 'sovraindebitament', 'sovra indebitat', 'esdebitazion', 'esdebitat', 'incapiente', 'salva suicidi', 'salvasuicidi', 'composizione della crisi', 'organismo di composizione', ' occ ', 'concordato minore', 'liquidazione controllata', 'liquidazione del patrimonio', 'piano del consumatore', 'ristrutturazione dei debiti', 'ristrutturare i debiti', 'piano di rientro', 'non riesco a pagare le rate', 'non riesco piu a pagare', 'non riesco a pagare i debiti', 'non ce la faccio con le rate', 'troppe rate', 'troppe finanziarie', 'finanziarie', 'finanziaria', 'carta revolving', 'carte revolving', 'revolving', 'prestiti', 'prestito personale', 'consolidamento', 'strozzin', 'usuraio', 'cravattar', 'prestito a usura'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null || v === '' || Number.isNaN(v)) return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };

    // chi: privato o attività
    const chi = L.opzione(x, [
      ['agricolo', ['azienda agricola', 'imprenditore agricolo', 'imprenditrice agricola', 'coltivatore diretto', 'agricoltore']],
      ['professionista', ['libero professionista', 'libera professionista', 'professionista', 'lavoratore autonomo', 'lavoratrice autonoma', 'consulente con partita iva']],
      ['impresa', ['artigian', 'commerciant', 'ho un negozio', 'avevo un negozio', 'il mio negozio', 'la mia ditta', 'ditta individuale', 'la mia impresa', 'la mia azienda', 'la mia attivita', 'il mio bar', 'il mio ristorante', 'imprenditore', 'imprenditrice', 'partita iva']],
      ['consumatore', ['pensionat', 'sono in pensione', 'dipendente', 'operaio', 'operaia', 'impiegat', 'disoccupat', 'casalinga', 'privato', 'famiglia', 'stipendio']],
    ]);
    metti('chi', chi, 'Debiti da', CHI[chi]);
    if (chi === 'impresa' || chi === 'professionista') {
      const p = L.siNo(x, ['lavoro ancora', 'continuo a lavorare', 'ancora aperto', 'ancora aperta', 'vado avanti'], ['ho chiuso', 'abbiamo chiuso', 'chiuso l\'attivita', 'chiuso la partita iva', 'avevo un negozio', 'fallit']);
      metti('attivita_prosegue', p ?? undefined, 'Attività', p ? 'va avanti' : 'chiusa');
    }

    // gli importi: reddito, spese, e per tipo di debito il residuo o la rata
    const soldi = L.soldi(x);
    const presi = new Set();
    for (const s of soldi) {
      const prima = x.slice(Math.max(0, s.i - 45), s.i);
      const dopo = x.slice(s.i, s.i + 45);
      const ultima = (parole) => Math.max(-1, ...parole.map((p) => prima.lastIndexOf(p)));
      const alMese = /^ [^ ]+ (?:euro|€|eur)? ?(?:al mese|mensili|di rata|di rate|ogni mese)/.test(dopo) || /^ \S+ ?(?:€|euro) ?(?:al mese|ogni mese|mensili|di rat)/.test(dopo);
      const dReddito = ultima(['guadagn', 'prendo', 'prendiamo', 'stipendio', 'pensione', 'entrano', 'entra ', 'reddito', 'porto a casa', 'percepisco', 'incasso']);
      const dSpese = ultima(['spes', 'spendo', 'spendiamo', 'per vivere']);
      const tipi = TIPI.map(([t, parole]) => [t, ultima(parole)]).filter(([, d]) => d >= 0).sort((a, b) => b[1] - a[1]);
      const dopoTipo = TIPI.find(([, parole]) => parole.some((p) => dopo.slice(0, 40).includes(` di ${p.trim()}`) || dopo.slice(0, 40).includes(`di rate di ${p.trim()}`)));
      const cand = [['reddito', dReddito], ['spese', dSpese], ...(tipi[0] ? [['tipo', tipi[0][1]]] : [])].filter(([, d]) => d >= 0).sort((a, b) => b[1] - a[1]);
      let cosa = cand[0]?.[0];
      let tipo = tipi[0]?.[0];
      if (/^ \S+ ?(?:€|euro|eur) (?:al mese )?(?:di pensione|di stipendio|di reddito|netti)/.test(dopo)) cosa = 'reddito';
      if (cosa === 'tipo' && tipi.length > 1 && / tra [^.]*$/.test(prima)) cosa = null; // «tra prestiti e carte pago 760 euro»: non si sa di quale
      if (dopoTipo && (!cosa || cosa === 'tipo')) { cosa = 'tipo'; tipo = dopoTipo[0]; }
      if (cosa === 'reddito' && !('reddito_mensile' in r)) { metti('reddito_mensile', s.euro, 'Entrate al mese', L.euro(s.euro)); presi.add(s.i); }
      else if (cosa === 'spese' && !('spese' in r)) { metti('spese', s.euro, 'Spese per vivere', L.euro(s.euro)); presi.add(s.i); }
      else if (cosa === 'tipo' && tipo) {
        const rata = alMese || /\brat[ae]\b[^.]{0,15}$/.test(prima.slice(-20)) || / (?:pago|paghiamo) $/.test(prima.slice(-10));
        const id = `${tipo}_${rata ? 'rata' : 'residuo'}`;
        if (!(id in r)) { metti(id, s.euro, `${TIPO[tipo][0].toUpperCase()}${TIPO[tipo].slice(1)}: ${rata ? 'rata' : 'da pagare'}`, `${L.euro(s.euro)}${rata ? ' al mese' : ''}`); presi.add(s.i); }
      }
    }

    // quante persone in famiglia
    let persone = null;
    const m = x.match(/ siamo in (\d+|due|tre|quattro|cinque|sei|sette|otto) /) || x.match(/ famiglia di (\d+|due|tre|quattro|cinque|sei|sette|otto) /);
    if (m) persone = numero(m[1]);
    else if (L.ce(x, 'vivo da sol', 'vivo sol', 'sono sola', 'sono solo ')) persone = 1;
    else {
      const figli = L.conta(x, 'figli');
      const coppia = L.ce(x, 'mia moglie', 'mio marito', 'mia compagna', 'mio compagno', 'mio marito e io', 'io e mio marito', 'io e mia moglie');
      if (figli) persone = 1 + figli + (coppia ? 1 : 0);
      else if (coppia) persone = 2;
    }
    if (persone && persone > 0 && persone < 15) metti('persone', persone, 'In famiglia', persone === 1 ? 'vivi da solo' : `${persone} persone`);

    // casa
    const casa = L.ce(x, 'in affitto', 'pago l\'affitto', 'paghiamo l\'affitto') ? 'affitto'
      : L.ce(x, 'mutuo') ? 'proprieta_mutuo'
        : L.ce(x, 'casa di proprieta', 'casa mia', 'casa e mia', 'abbiamo una casa', 'ho una casa') ? 'proprieta'
          : L.ce(x, 'dai miei genitori', 'casa dei miei', 'in comodato') ? 'altro' : null;
    metti('casa', casa, 'Casa', CASA[casa]);
    if (casa === 'proprieta_mutuo') {
      const pari = L.siNo(x, ['in pari con il mutuo', 'pago regolarmente il mutuo', 'il mutuo lo pago', 'il mutuo lo pago regolarmente'], ['rate del mutuo arretrate', 'non pago il mutuo', 'indietro con il mutuo', 'saltato le rate del mutuo', 'arretrati del mutuo']);
      metti('mutuo_in_regola', pari ?? undefined, 'Mutuo in pari', pari ? 'sì' : 'no');
    }
    const beni = L.siNo(x, ['ho dei risparmi', 'ho un terreno', 'ho un\'altra casa', 'seconda casa'], ['non ho niente', 'non ho nulla', 'nessun bene', 'non ho beni', 'nullatenente', 'non possiedo niente', 'non possiedo nulla']);
    metti('beni', beni ?? undefined, 'Altri beni', beni ? 'sì' : 'nessuno');
    const pign = L.ce(x, 'pignorat', 'pignoramento', 'mi pignorano') ? true : null;
    metti('pignoramenti', pign ?? undefined, 'Pignoramento in corso', 'sì');

    // il tasso
    const t = x.match(/ (?:taeg|tasso|interessi?)(?: annuo| effettivo)?(?: e)?(?: del| al| di)? (\d{1,2}(?:,\d{1,2})?) ?(?:%|per cento)/) || x.match(/ al (\d{1,2}(?:,\d{1,2})?) ?(?:%|per cento)(?! al mese)/);
    if (t) {
      const v = Number(t[1].replace(',', '.'));
      if (v > 0 && v < 100) metti('taeg', v, 'Tasso', `${t[1]}%`);
      const cat = L.opzione(x, [['revolving', ['revolving']], ['quinto', ['cessione del quinto']], ['personale', ['prestito personale', 'prestito della', 'prestito dalla', 'prestito con']], ['finalizzato', ['per la macchina', 'per l\'auto', 'per i mobili', 'a rate per', 'finanziamento per']], ['scoperto', ['scoperto']], ['fido', [' fido']]]);
      metti('categoria_taeg', cat, 'Tipo di finanziamento', CATEGORIA[cat]);
    }

    const cm = c.comuni[0];
    if (cm) { Object.assign(r, { istat: cm.istat }); g.push({ etichetta: 'Comune', valore: `${cm.nome} (${cm.sigla})`, campi: ['istat'] }); }
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    const pezzi = [];
    if (r.reddito_mensile) pezzi.push(`entrano ${L.euro(r.reddito_mensile)} al mese`);
    const debiti = Object.keys(TIPO).filter((k) => r[`${k}_residuo`] || r[`${k}_rata`]).map((k) => TIPO[k]);
    if (debiti.length) pezzi.push(`hai debiti per ${debiti.join(', ')}`);
    if (r.taeg) pezzi.push(`un tasso del ${String(r.taeg).replace('.', ',')}% da confrontare con la soglia dell'usura`);
    return pezzi.length ? `Troppi debiti: ${pezzi.join('; ')}. Facciamo i conti e cerchiamo la strada.` : 'Troppi debiti: facciamo i conti del mese e cerchiamo la strada per uscirne.';
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'chi', testo: 'I debiti li hai fatti da privato o per un\'attività?' },
    { id: 'reddito_mensile', testo: 'Quanto entra al mese in famiglia, al netto?' },
    { id: 'spese', testo: 'Quanto spendete al mese per vivere, senza le rate?' },
    { id: 'istat', tipo: 'comune', testo: 'In quale Comune abiti? Serve per il tribunale e l\'OCC.', imposta: (r, cm) => { r.istat = cm.istat; } },
  ],

  async scoperte(r, L, c) {
    const { valutaDebiti, FONTI } = await import('./regole.js');
    const e = valutaDebiti(r, { oggi: c.oggi });
    const out = [];
    const k = e.conti;
    if (k.redditoMese !== null && k.spese !== null && (k.rate || k.residui)) {
      out.push({ tono: e.verdetto.tono === 'si' ? 'si' : e.verdetto.tono === 'dato' ? 'info' : 'forse', titolo: `${e.verdetto.titolo}.`, testo: String(e.verdetto.testo).split(/(?<=[.!?]) (?=[A-ZÀ-Ý])/)[0], fonte: FONTI.regole.sovraindebitamento.norma.titolo });
    }
    const buona = e.strade.find((s) => s.esito === 'si');
    if (buona) out.push({ tono: 'si', titolo: `Strada possibile: ${buona.titolo.toLowerCase()}.`, testo: buona.perche.split(/(?<=[.!?]) (?=[A-ZÀ-Ý])/)[0], fonte: `D.lgs. 14/2019, ${buona.articoli}` });
    if (e.usura && e.usura.esito !== 'dato') out.push({ tono: e.usura.esito === 'sotto' ? 'info' : 'forse', titolo: `${e.usura.titolo}.`, testo: e.usura.esito === 'sotto' ? 'Il tasso è sotto la soglia del trimestre della firma.' : 'È un segnale da far verificare, non una prova.', fonte: FONTI.regole.usura_soglia.norma.titolo });
    if (e.tribunale && out.length < 3) out.push({ tono: 'info', titolo: `Il tuo tribunale è il ${e.tribunale.nome.replace(/^Tribunale /, 'Tribunale ')}.`, testo: 'La domanda passa da un Organismo di composizione della crisi (OCC) di questo circondario, senza avvocato.', fonte: FONTI.regole.occ.norma.titolo });
    if (!out.length) out.push({ tono: 'info', titolo: 'La legge prevede quattro strade per chi non riesce più a pagare.', testo: 'Ristrutturazione dei debiti, concordato minore, liquidazione controllata e liberazione dai debiti per chi non ha niente: lo strumento ti dice quali fanno per te.', fonte: FONTI.regole.sovraindebitamento.norma.titolo });
    return out.slice(0, 3);
  },

  esempi: [
    ['ho troppi debiti, prendo 1.450 euro al mese di stipendio e tra prestiti e carte revolving pago 760 euro di rate, siamo in 3, viviamo a Bari in affitto', { chi: 'consumatore', reddito_mensile: 1450, persone: 3, casa: 'affitto', istat: '072006' }],
    ['sono pensionata e vivo da sola a Roma, con 780 euro di pensione non riesco piu a pagare la finanziaria e il prestito personale', { chi: 'consumatore', reddito_mensile: 780, persone: 1, istat: '058091' }],
    ['ho la partita iva da artigiano, debiti con i fornitori per 21.000 euro e cartelle per 38.000 euro, posso fare il concordato minore?', { chi: 'impresa', fornitori_residuo: 21000, fisco_residuo: 38000 }],
    ['cos\'e l\'esdebitazione del debitore incapiente? sono disoccupato e non ho niente', { chi: 'consumatore', beni: false }],
    ['sono sommerso dai debiti, ho il mutuo della casa, tre finanziarie e due carte revolving, guadagno 2.300 euro', { casa: 'proprieta_mutuo', reddito_mensile: 2300 }],
    ['come funziona la legge salva suicidi? devo trovare un occ a Torino', { istat: '001272' }],
    ['io e mio marito abbiamo due figli, prendiamo 1.900 euro al mese, spendiamo 1.300 euro per vivere e abbiamo prestiti per 900 euro al mese: piano di rientro o liquidazione controllata?', { reddito_mensile: 1900, spese: 1300, persone: 4, prestiti_rata: 900 }],
    ['debiti con la carta revolving: devo 6.500 euro, pago 220 euro al mese e il tasso e del 23,9%', { carte_residuo: 6500, carte_rata: 220, taeg: 23.9, categoria_taeg: 'revolving' }],
    ['la finanziaria mi ha fatto un prestito personale al 27% e adesso non riesco a pagare i debiti, e usura?', { taeg: 27, categoria_taeg: 'personale' }],
  ],
};
