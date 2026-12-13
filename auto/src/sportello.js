// «Raccontalo al Polpo» per Bollo, RC e revisione dell'auto: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.
// Mai la targa né altri dati personali: solo Regione, caratteristiche dell'auto e date.

// Le Regioni e come la gente le nomina → id del questionario (per il Trentino-Alto Adige serve la Provincia).
const REGIONI = [
  ['valle_aosta', ['valle d\'aosta', 'val d\'aosta', 'valle daosta']],
  ['friuli', ['friuli']],
  ['emilia_romagna', ['emilia romagna', 'emilia-romagna', 'in emilia', 'in romagna']],
  ['bolzano', ['alto adige', 'provincia di bolzano', 'sudtirol']],
  ['trento', ['provincia di trento', 'in trentino']],
  ['abruzzo', ['abruzzo']], ['basilicata', ['basilicata']], ['calabria', ['calabria']], ['campania', ['campania']],
  ['lazio', ['lazio']], ['liguria', ['liguria']], ['lombardia', ['lombardia']], ['marche', ['nelle marche', 'marche']],
  ['molise', ['molise']], ['piemonte', ['piemonte']], ['puglia', ['puglia']], ['sardegna', ['sardegna']],
  ['sicilia', ['sicilia']], ['toscana', ['toscana']], ['umbria', ['umbria']], ['veneto', ['veneto']],
];
const NOMI_REGIONE = {
  abruzzo: 'Abruzzo', basilicata: 'Basilicata', calabria: 'Calabria', campania: 'Campania', emilia_romagna: 'Emilia-Romagna', friuli: 'Friuli Venezia Giulia',
  lazio: 'Lazio', liguria: 'Liguria', lombardia: 'Lombardia', marche: 'Marche', molise: 'Molise', piemonte: 'Piemonte', puglia: 'Puglia', sardegna: 'Sardegna',
  sicilia: 'Sicilia', toscana: 'Toscana', umbria: 'Umbria', valle_aosta: 'Valle d\'Aosta', veneto: 'Veneto', trento: 'Provincia di Trento', bolzano: 'Provincia di Bolzano',
};
const DA_NOME = Object.fromEntries(Object.entries(NOMI_REGIONE).map(([id, n]) => [n.toLowerCase(), id]));
/** Dal Comune trovato nella frase all'id della Regione. */
const regioneDi = (cm) => (cm ? (cm.sigla === 'TN' ? 'trento' : cm.sigla === 'BZ' ? 'bolzano' : DA_NOME[String(cm.regione || '').toLowerCase()] || null) : null);
const ALIM = { benzina: 'benzina', gasolio: 'gasolio', ibrida: 'ibrida', gpl_metano: 'benzina e gas', solo_gas: 'solo gas', elettrica: 'elettrica' };
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const breveNorma = (t) => String(t || '').split(':')[0];

export default {
  strumento: 'auto',
  nome: 'Bollo, RC e revisione dell\'auto',
  chiave: 'auto-v1',
  ancora: (r) => (r.regione ? `regione=${r.regione}` : ''),
  parole: ['bollo auto', 'bollo della macchina', 'bollo dell\'auto', 'bollo macchina', 'bollo della mia auto', 'il bollo scade', 'scadenza del bollo', 'superbollo', 'tassa automobilistica', 'esenzione bollo', 'esente dal bollo', 'classe di merito', 'classe cu', 'legge bersani', 'rc familiare', 'attestato di rischio', 'preventivass', 'malus', 'revisione auto', 'revisione della macchina', 'revisione dell\'auto', 'revisione scaduta', 'fare la revisione', 'prima revisione', 'auto storica', 'rilevanza storica', 'ultratrentennal', 'ultraventennal', ' cavalli', 'immatricolat', 'pagato il bollo', 'pagare il bollo', 'di merito', 'quante classi', 'salgo di classe', 'scendo di classe', 'non vuole rinnovare', 'non mi rinnova', 'tolleranza di 15 giorni', '15 giorni di tolleranza', 'giorni di tolleranza'],
  peso: 1.5,

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null || v === '') return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };
    const annoOggi = +c.oggi.slice(0, 4), meseOggi = +c.oggi.slice(5, 7);

    // la Regione: nominata o dal Comune
    let reg = null;
    for (const [id, parole] of REGIONI) if (parole.some((p) => x.includes(p))) { reg = id; break; }
    if (!reg && c.comuni?.length) reg = regioneDi(c.comuni[0]);
    metti('regione', reg, 'Regione', NOMI_REGIONE[reg]);

    // potenza: kW, o cavalli (CV) divisi per 1,36
    const k = x.match(/(\d{2,3}(?:[.,]\d)?) ?(?:kw|kilowatt)\b/);
    const cv = !k && x.match(/(\d{2,3}) ?(?:cv|cavalli)\b/);
    const kw = k ? Number(k[1].replace(',', '.')) : cv ? Math.round(Number(cv[1]) / 1.36) : null;
    metti('kw', kw && kw > 3 && kw < 1200 ? kw : undefined, 'Potenza', cv ? `${kw} kW (da ${cv[1]} cavalli)` : `${kw} kW`);

    // classe Euro: «euro 6», «euro6» (non «60 euro»)
    for (const m of x.matchAll(/euro ?([0-6])(?![\d.,])/g)) {
      if (/\d[.,]?\d* ?$/.test(x.slice(0, m.index))) continue; // «60 euro 5 anni fa»: sono soldi
      metti('euro', m[1], 'Classe', `Euro ${m[1]}`);
      break;
    }

    const alim = L.ce(x, 'ibrid', 'plug-in', 'plug in') ? 'ibrida'
      : L.ce(x, 'elettrica', 'elettrico', 'tesla', 'a batteria') ? 'elettrica'
      : L.ce(x, 'solo gpl', 'solo a gpl', 'solo metano', 'solo a metano') ? 'solo_gas'
      : L.ce(x, ' gpl', 'metano', 'bifuel') ? 'gpl_metano'
      : L.ce(x, 'diesel', 'gasolio') ? 'gasolio'
      : L.ce(x, 'benzina') ? 'benzina' : null;
    metti('alimentazione', alim, 'Alimentazione', ALIM[alim]);

    if (L.ce(x, 'rilevanza storica', 'certificato di storicita', 'iscritta all\'asi', 'iscritta asi', 'targa oro', ' crs')) metti('storica', true, 'Auto storica', 'con certificato');
    if (L.ce(x, 'legge 104', 'disabil', 'invalid', 'handicap')) metti('disabilita', true, 'Disabilità', 'con le agevolazioni');
    if (L.ce(x, 'intestata alla societa', 'intestata alla ditta', 'auto aziendale', 'partita iva', 'della mia ditta')) metti('intestatario', 'societa', 'Intestata a', 'una società');
    else if (L.ce(x, 'intestata a me', 'e mia', 'la mia auto', 'la mia macchina')) metti('intestatario', 'persona', 'Intestata a', 'te');
    if (L.ce(x, 'unica auto', 'unica macchina', 'solo questa auto', 'solo una macchina', 'una sola auto')) metti('altra_auto', false, 'Altre auto', 'nessuna');

    // immatricolazione: mese e anno vicini a «immatricolata», «del», «comprata nuova»
    const im = x.match(/(?:immatricolat[ao]|targata|presa nuova|comprata nuova|acquistata nuova)(?: (?:nel|a|ad|il|in))? ?(?:(\d{1,2}) )?(gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)?(?: del| nel)? ?(19[5-9]\d|20[0-2]\d)/);
    if (im && im[2]) {
      const d = `${im[3]}-${String(MESI.indexOf(im[2]) + 1).padStart(2, '0')}-${String(Math.min(28, Number(im[1] || 1))).padStart(2, '0')}`;
      metti('immatricolazione', d, 'Immatricolata', `${im[1] ? `${im[1]} ` : ''}${im[2]} ${im[3]}`);
    } else if (im) { r.anno_auto = Number(im[3]); g.push({ etichetta: 'Immatricolata nel', valore: im[3], campi: ['anno_auto'] }); }

    // il bollo: mese di scadenza
    const mb = x.match(/bollo[^.]{0,40}?(scade|scadeva|e scaduto|in scadenza|scadenza)[^.]{0,12}?(?:a |ad |di |il mese di |a fine )?(gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)(?: (?:del )?(20[2-3]\d))?/);
    if (mb) {
      const m = MESI.indexOf(mb[2]) + 1;
      const passato = /scaduto|scadeva/.test(mb[1]);
      const a = mb[3] ? Number(mb[3]) : passato ? (m <= meseOggi ? annoOggi : annoOggi - 1) : (m >= meseOggi ? annoOggi : annoOggi + 1);
      metti('mese_bollo', String(m), 'Bollo in scadenza', `${mb[2]} ${a}`);
      r.anno_bollo = a; g[g.length - 1].campi.push('anno_bollo');
    }
    // un bollo mai pagato: l'anno
    const ar = x.match(/(?:bollo (?:del|dell'anno) (20[0-2]\d)[^.]{0,40}?(?:non (?:l'ho |lo ho |ho )?pagat|mai pagat|arretrat|prescri))|(?:(?:non ho pagato|non avevo pagato|mai pagato|arretrato)[^.]{0,20}?bollo[^.]{0,20}?(?:del|nel) (20[0-2]\d))/);
    if (ar) metti('arretrato_anno', Number(ar[1] || ar[2]), 'Bollo non pagato', ar[1] || ar[2]);

    // RC auto: classe CU, Bersani, sinistri, scadenza, mancato rinnovo
    const bersani = L.ce(x, 'bersani', 'rc familiare', 'classe di mio', 'classe di mia', 'classe dei miei', 'classe del mio', 'classe della mia', 'stessa classe', 'seconda auto', 'seconda macchina', 'auto in piu', 'macchina in piu');
    if (bersani) metti('nuova_auto', true, 'Veicolo in più', 'con la legge Bersani');
    const cl = x.match(/(?:classe(?: di merito)?(?: cu)?|in) (1[0-8]|[1-9])(?:a|esima)?(?![\d.,])/) || (x.includes('prima classe') ? [null, '1'] : null);
    if (cl && (x.includes('classe') || x.includes('prima classe'))) metti(bersani ? 'classe_familiare' : 'classe_cu', Number(cl[1]), bersani ? 'Classe del familiare' : 'Classe CU', cl[1]);
    if (!bersani) {
      if (L.ce(x, 'senza sinistri', 'nessun sinistro', 'nessun incidente', 'mai fatto incidenti')) metti('sinistri', 0, 'Sinistri con colpa', 'nessuno');
      else if (L.ce(x, 'un sinistro', 'un incidente', 'tamponato io', 'colpa mia', 'per colpa mia', 'con colpa')) metti('sinistri', L.ce(x, 'due sinistri', 'due incidenti') ? 2 : 1, 'Sinistri con colpa', L.ce(x, 'due sinistri', 'due incidenti') ? '2' : '1');
    } else if (L.ce(x, 'senza sinistri', 'nessun sinistro', 'nessun incidente')) metti('sinistri_familiare', false, 'Sinistri del familiare', 'nessuno');
    if (L.ce(x, 'non vuole rinnovare', 'non mi rinnova', 'non vogliono rinnovare', 'non rinnovano', 'rifiutato il rinnovo', 'non mi vuole assicurare', 'non vogliono assicurarmi', 'disdetta dalla compagnia')) metti('non_rinnova', true, 'Rinnovo', 'la compagnia non vuole');
    const dRc = L.date(x, { oggi: c.oggi, futuro: true }).find((y) => L.vicino(x, y.i, ['assicurazione', 'rc ', 'rca', 'polizza'], 50, 5) && !L.vicino(x, y.i, ['revisione', 'bollo'], 25, 5));
    metti('scadenza_rc', dRc?.iso, 'Scadenza RC auto', dRc && L.breve(dRc.iso));

    // revisione: data dell'ultima
    const dRv = L.date(x, { oggi: c.oggi }).find((y) => L.vicino(x, y.i, ['revisione'], 45, 5) && y.iso <= c.oggi);
    metti('ultima_revisione', dRv?.iso, 'Ultima revisione', dRv && L.breve(dRv.iso));
    if (L.ce(x, 'mai fatto la revisione', 'mai fatta la revisione', 'mai revisionata')) metti('mai_revisionata', true, 'Revisione', 'mai fatta');
    if (L.ce(x, ' taxi', ' ncc', 'noleggio con conducente')) metti('uso', 'taxi_ncc', 'Uso', 'taxi o noleggio con conducente');
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    const auto = [r.kw ? `${r.kw} kW` : '', r.euro !== undefined ? `Euro ${r.euro}` : '', r.alimentazione ? ALIM[r.alimentazione] : ''].filter(Boolean).join(', ');
    const cosa = [r.mese_bollo || r.kw ? 'bollo' : '', r.classe_cu || r.nuova_auto || r.scadenza_rc || r.non_rinnova ? 'RC auto' : '', r.ultima_revisione || r.mai_revisionata ? 'revisione' : ''].filter(Boolean);
    return `Auto${auto ? ` da ${auto}` : ''}${r.regione ? ` in ${NOMI_REGIONE[r.regione]}` : ''}${cosa.length ? `: ${cosa.join(', ')}` : ''}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'regione', tipo: 'comune', testo: 'In quale Comune abiti? Il bollo dipende dalla Regione.', imposta: (r, comune) => { const id = regioneDi(comune); if (id) r.regione = id; }, quando: (r) => !r.regione && (r.kw || r.mese_bollo || r.arretrato_anno === undefined) && !r.classe_cu && !r.nuova_auto && !r.ultima_revisione },
    { id: 'kw', testo: 'Quanti kW ha l\'auto? È scritto sulla carta di circolazione, riga P.2.', quando: (r) => !!r.regione && !r.nuova_auto },
    { id: 'euro', testo: 'Che classe Euro è?', quando: (r) => !!r.kw && r.alimentazione !== 'elettrica' },
    { id: 'immatricolazione', testo: 'Quando è stata immatricolata la prima volta?', quando: (r) => !r.mese_bollo && !r.ultima_revisione && !r.nuova_auto },
  ],

  async scoperte(r, L, c) {
    const [{ valuta, FONTI }, { daRisposte }] = await Promise.all([import('./regole.js'), import('./domande.js')]);
    const ri = { ...r };
    if (ri.anno_auto && !ri.immatricolazione) delete ri.anno_auto;
    const e = valuta({ ...daRisposte(ri), oggi: c.oggi });
    const out = [];
    const b = e.bollo;
    // il bollo
    if (b.totale !== null && b.totale !== undefined) {
      const esente = b.voci.find((v) => /^Esenzione 2027: il bollo/.test(v.titolo));
      if (esente) out.push({ tono: esente.esito === 'si' ? 'si' : 'forse', titolo: esente.titolo + '.', testo: `Senza esenzione sarebbero ${L.euro(b.esenzione2027.pieno)}.`, fonte: breveNorma(FONTI.dl162_2.titolo) });
      else if (b.scadenza && !e.bollo.prossimo?.passata) out.push({ tono: b.stato === 'si' ? 'info' : 'forse', titolo: b.totale > 0 ? `Bollo: ${L.euro(b.totale)}, ${L.entro(b.scadenza.entro)}.` : `Bollo: niente da pagare per il periodo ${b.scadenza.periodo}.`, testo: b.motivo ? `Bollo ${b.motivo}.` : (b.superbollo?.importo ? `Compreso il superbollo di ${L.euro(b.superbollo.importo)}.` : ''), fonte: breveNorma(FONTI.l296_321.titolo) });
      else out.push({ tono: b.stato === 'si' ? 'info' : 'forse', titolo: b.totale > 0 ? `Bollo: ${L.euro(b.totale)} l'anno.` : 'Bollo: niente da pagare.', testo: b.superbollo?.importo ? `Compreso il superbollo di ${L.euro(b.superbollo.importo)}.` : b.motivo ? `Bollo ${b.motivo}.` : '', fonte: breveNorma((b.superbollo ? FONTI.dl98_23 : FONTI.l296_321).titolo) });
    }
    if (b.prescrizione) out.push({ tono: b.prescrizione.passata ? 'forse' : 'info', titolo: b.prescrizione.passata ? `Il bollo del ${b.prescrizione.anno} può essere prescritto.` : `Il bollo del ${b.prescrizione.anno} si prescrive il ${L.lungo(b.prescrizione.data)}.`, testo: b.prescrizione.passata ? 'Se entro la fine del terzo anno dopo non ti hanno notificato un avviso o una cartella.' : 'Fino ad allora la Regione può chiederlo, con sanzioni.', fonte: breveNorma(FONTI.dl953_5.titolo) });
    // RC auto
    if (r.nuova_auto && e.rc.classe) out.push({ tono: e.rc.classe < 14 ? 'si' : 'forse', titolo: `Veicolo in più: classe ${e.rc.classe}${e.rc.classe < 14 ? ', non 14' : ''}.`, testo: e.rc.classe < 14 ? 'Con la legge Bersani, se su quella polizza non ci sono sinistri con colpa negli ultimi cinque anni.' : 'Con sinistri con colpa negli ultimi cinque anni si parte dalla 14.', fonte: breveNorma(FONTI.cap_134.titolo) });
    else if (r.nuova_auto) out.push({ tono: 'info', titolo: 'Veicolo in più: puoi partire dalla classe di un familiare convivente.', testo: 'Senza la legge Bersani si parte dalla classe 14.', fonte: breveNorma(FONTI.cap_134.titolo) });
    else if (e.rc.prossima) out.push({ tono: e.rc.prossima > e.rc.classe ? 'forse' : 'si', titolo: `Classe CU al rinnovo: ${e.rc.prossima} (oggi ${e.rc.classe}).`, testo: e.rc.prossima > e.rc.classe ? 'Un sinistro con colpa principale costa due classi.' : 'Senza sinistri con colpa scendi di una classe.', fonte: breveNorma(FONTI.ivass58.titolo) });
    if (r.non_rinnova) out.push({ tono: 'forse', titolo: 'La compagnia deve accettare la tua proposta di RC auto.', testo: 'Obbligo a contrarre, anche al rinnovo: se rifiuta, reclamo all\'IVASS con tempi dimezzati.', fonte: breveNorma(FONTI.cap_132.titolo) });
    if (e.rc.tolleranza) out.push({ tono: 'info', titolo: `RC auto: coperto al massimo fino al ${L.lungo(e.rc.tolleranza)}.`, testo: 'Niente tacito rinnovo: 15 giorni di tolleranza dopo la scadenza.', fonte: breveNorma(FONTI.cap_170bis.titolo) });
    // revisione
    if (e.revisione.entro) out.push({ tono: e.revisione.scaduta ? 'forse' : 'info', titolo: e.revisione.scaduta ? `Revisione scaduta il ${L.lungo(e.revisione.entro)}.` : `Revisione ${L.entro(e.revisione.entro)}.`, testo: e.revisione.scaduta ? 'Puoi usare l\'auto solo per andare a farla: multa da 173 a 694 euro.' : '', fonte: breveNorma(FONTI.cds_80.titolo) });
    return out.slice(0, 3);
  },

  esempi: [
    ['quanto pago di bollo auto in lombardia per una benzina euro 6 da 85 kw?', { regione: 'lombardia', kw: 85, euro: '6', alimentazione: 'benzina' }],
    ['ho una diesel euro 5 di 110 kw, abito a Bari, il bollo scade a marzo', { regione: 'puglia', kw: 110, euro: '5', alimentazione: 'gasolio', mese_bollo: '3' }],
    ['devo pagare il superbollo? la mia auto ha 250 cavalli ed e immatricolata a giugno 2019', { kw: 184, immatricolazione: '2019-06-01' }],
    ['auto elettrica in piemonte, devo pagare il bollo auto?', { regione: 'piemonte', alimentazione: 'elettrica' }],
    ['ho un\'auto storica del 2003 con certificato di rilevanza storica, quanto pago in toscana?', { storica: true, regione: 'toscana' }],
    ['non ho pagato il bollo del 2022, e prescritto o me lo possono ancora chiedere?', { arretrato_anno: 2022 }],
    ['sono in classe 9 di merito e ho fatto un sinistro per colpa mia, di quante classi salgo?', { classe_cu: 9, sinistri: 1 }],
    ['ho comprato una seconda auto, posso usare la classe di mio padre con la legge bersani? lui e in classe 1', { nuova_auto: true, classe_familiare: 1 }],
    ['la compagnia non vuole rinnovare la rc auto, cosa posso fare?', { non_rinnova: true }],
    ['quando devo fare la revisione auto? l\'ultima revisione l\'ho fatta il 10 marzo 2025', { ultima_revisione: '2025-03-10' }],
    ['l\'assicurazione mi scade il 20 gennaio, ho 15 giorni di tolleranza?', { scadenza_rc: 'AAAA-01-20' }],
  ],
};
