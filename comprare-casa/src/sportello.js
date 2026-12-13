// «Raccontalo al Polpo» per Comprare casa: tasse e controlli: dalla frase della persona alle risposte
// del questionario. Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si
// caricano solo per le scoperte.

const breveNorma = (t) => String(t || '').split(':')[0];
const VENDITORI = { privato: 'un privato', impresa_iva: 'un\'impresa, con IVA', impresa_esente: 'un\'impresa, senza IVA' };
const FONDO = { under36: 'sotto i 36 anni', coppia: 'giovane coppia', monogenitore: 'genitore solo', iacp: 'inquilino casa popolare', numerosa: 'famiglia numerosa', disabile: 'disabilità grave' };

export default {
  strumento: 'comprare-casa',
  nome: 'Comprare casa: tasse e controlli',
  chiave: 'comprare-casa-v1',
  parole: ['comprare casa', 'comprare una casa', 'compro casa', 'compro una casa', 'comprato casa', 'comprato una casa', 'compriamo casa', 'acquisto casa', 'acquisto della casa', 'acquisto di una casa', 'acquistare casa', 'acquistare una casa', 'comprare un appartamento', 'compro un appartamento', 'comprato un appartamento', 'acquisto un appartamento', 'acquistare un appartamento', 'ricompro', 'rogito', 'costa il rogito', 'spese del rogito', 'spese per il rogito', 'tasse del rogito', 'tasse al rogito', 'tasse sul rogito', 'tasse per comprare', 'imposte per comprare', 'compromesso', 'preliminare di vendita', 'preliminare di compravendita', 'compravendita', 'caparra', 'imposta di registro', 'prezzo valore', 'prezzo-valore', 'agevolazioni prima casa', 'agevolazione prima casa', 'agevolazioni per la prima casa', 'bonus prima casa', 'requisiti prima casa', 'requisiti della prima casa', 'mutuo prima casa', 'iva al 4', 'fondo prima casa', 'fondo di garanzia', 'garanzia consap', 'consap', 'credito d\'imposta', 'agenzia immobiliare', 'provvigione', 'under 36', 'visura ipotecaria', 'perdo le agevolazioni', 'perdere le agevolazioni', 'decadenza', 'dal costruttore', 'cambio casa'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null || v === '') return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };

    // chi vende
    const ven = L.ce(x, 'costruttore', 'impresa edile', 'nuova costruzione', 'appena costruit', 'con iva', 'iva al 4', 'iva al 10') ? 'impresa_iva'
      : L.ce(x, 'da un privato', 'da privato', 'da una signora', 'da un signore', 'tra privati') ? 'privato' : null;
    metti('venditore', ven, 'Chi vende', VENDITORI[ven]);

    // prima casa sì o no
    const pc = L.ce(x, 'seconda casa', 'casa al mare', 'casa in montagna', 'casa vacanze', 'da affittare', 'per investimento', 'non e prima casa', 'non e la prima casa') ? false
      : L.ce(x, 'prima casa', 'casa dove andro a vivere', 'casa dove andremo a vivere', 'per andarci a vivere', 'abitazione principale') ? true : null;
    metti('prima_casa', pc ?? undefined, 'Prima casa', pc ? 'sì' : 'no');

    // residenza
    const res = L.ce(x, 'spostare la residenza', 'spostero la residenza', 'sposto la residenza', 'trasferire la residenza', 'trasferiro la residenza', 'prendere la residenza', 'residenza entro 18 mesi', 'residenza entro diciotto mesi') ? 'entro18'
      : L.ce(x, 'ho gia la residenza', 'sono gia residente', 'sono residente', 'abito gia nel comune', 'ho la residenza') ? 'gia' : null;
    metti('residenza', res, 'Residenza', { entro18: 'da spostare entro 18 mesi', gia: 'già nel Comune' }[res]);

    // la vecchia casa
    if (L.ce(x, 'vendo la vecchia', 'vendere la vecchia', 'vendo quella vecchia', 'vendere quella vecchia', 'cambio casa', 'cambiare casa', 'vendo la mia prima casa', 'vendere la mia prima casa')) {
      metti('altra_casa_agevolata', true, 'Ho già una casa', 'comprata con la prima casa');
      if (L.ce(x, 'entro due anni', 'entro 2 anni', 'vendo la vecchia', 'vendo quella vecchia', 'vendo la mia prima casa')) metti('vendo_vecchia', true, 'La vecchia casa', 'la vendo entro due anni');
    }
    if (L.ce(x, 'ho venduto la mia prima casa', 'ho venduto la prima casa', 'ho venduto la vecchia', 'ho venduto casa', 'venduto la mia casa', 'abbiamo venduto casa', 'abbiamo venduto la')) {
      metti('venduta_agevolata', true, 'Casa venduta', 'comprata con la prima casa');
      const dv = L.date(x, { oggi: c.oggi }).find((d) => L.vicino(x, d.i, ['vendut'], 40, 5));
      metti('data_vendita', dv?.iso, 'Venduta il', dv && L.breve(dv.iso));
    }

    // categoria catastale
    const cat = x.match(/ (?:categoria )?a ?\/ ?(1[01]|[1-9])(?=[ ,.;:])/);
    if (cat) metti('categoria', `A/${cat[1]}`, 'Categoria', `A/${cat[1]}`);
    if (L.ce(x, ' box', 'garage', 'cantina', 'posto auto')) metti('pertinenza', true, 'Pertinenza', 'box o cantina');
    if (L.ce(x, 'prezzo valore', 'prezzo-valore', 'valore catastale')) metti('prezzo_valore', true, 'Prezzo-valore', 'sul valore catastale');

    // gli importi, secondo le parole vicine
    const liberi = [];
    for (const s of L.soldi(x)) {
      const vic = (p, prima = 35, dopo = 5) => L.vicino(x, s.i, p, prima, dopo);
      if (vic(['isee'])) { if (r.isee === undefined) metti('isee', s.euro, 'ISEE', L.euro(s.euro)); }
      else if (vic(['rendita'])) { if (r.rendita === undefined) metti('rendita', s.euro, 'Rendita catastale', L.euro(s.euro)); }
      else if (vic(['mutuo', 'finanziamento', 'prestito'], 30)) { if (r.mutuo === undefined) metti('mutuo', s.euro, 'Mutuo', L.euro(s.euro)); }
      else if (vic(['caparra', 'acconto'], 30)) { if (r.caparra === undefined) metti('caparra', s.euro, 'Caparra', L.euro(s.euro)); }
      else if (vic(['notaio', 'parcella'], 30) && s.euro < 20000) { if (r.notaio_preventivo === undefined) metti('notaio_preventivo', s.euro, 'Notaio', L.euro(s.euro)); }
      else if (vic(['registro pagat', 'imposta pagat', 'avevo pagato', 'pagato di registro', 'pagato di imposte'], 40)) { if (r.imposta_pagata_prima === undefined) metti('imposta_pagata_prima', s.euro, 'Imposta pagata la prima volta', L.euro(s.euro)); }
      else liberi.push(s);
    }
    const prezzo = liberi.filter((s) => s.euro >= 10000).sort((a, b) => b.euro - a.euro)[0];
    if (prezzo) metti('prezzo', prezzo.euro, 'Prezzo', L.euro(prezzo.euro));

    // mutuo: tasso e durata
    const t = x.match(/ (?:tasso|tan)(?: del| al| fisso| variabile| di)* (\d+(?:[,.]\d+)?) ?%/) || x.match(/ (\d+(?:[,.]\d+)?) ?% (?:di )?(?:tasso|tan|fisso|variabile)/);
    if (t) metti('tasso', Number(t[1].replace(',', '.')), 'Tasso', `${t[1]}%`);
    const du = x.match(/ mutuo[^.]{0,40}? (?:a|in|per|di|da) (\d{2}) anni/);
    if (du && +du[1] >= 5 && +du[1] <= 40) metti('durata', +du[1], 'Durata', `${du[1]} anni`);

    // età, figli, Fondo prima casa
    const eta = L.eta(x);
    const etaOk = eta !== null && !(du && +du[1] === eta);
    if (etaOk) metti('eta', eta, 'Età', `${eta} anni`);
    const figli = L.conta(x, 'figli');
    const fondo = L.ce(x, 'consap', 'fondo di garanzia', 'fondo prima casa', 'garanzia statale', 'garanzia dello stato');
    if (figli !== null && figli >= 3 && (fondo || r.mutuo !== undefined || r.isee !== undefined)) { metti('figli_under21', figli, 'Figli', String(figli)); metti('categoria_fondo', 'numerosa', 'Fondo prima casa', FONDO.numerosa); }
    else if (L.ce(x, 'under 36', 'sotto i 36') || (etaOk && eta < 36 && (fondo || r.mutuo !== undefined))) metti('categoria_fondo', 'under36', 'Fondo prima casa', FONDO.under36);
    else if (fondo && L.ce(x, 'case popolari', 'casa popolare', ' aler', ' ater', ' iacp')) metti('categoria_fondo', 'iacp', 'Fondo prima casa', FONDO.iacp);
    else if (fondo && L.ce(x, 'legge 104', 'disabilita grave', 'invalidita grave')) metti('categoria_fondo', 'disabile', 'Fondo prima casa', FONDO.disabile);

    // agenzia
    const pv = x.match(/ (\d(?:[,.]\d)?) ?% (?:di )?(?:provvigione|all'agenzia|di agenzia|piu iva)/) || x.match(/ (?:provvigione|agenzia)[^.%]{0,40}? (\d(?:[,.]\d)?) ?%/);
    if (pv) metti('provvigione_percento', Number(pv[1].replace(',', '.')), 'Provvigione', `${pv[1]}%`);

    // date
    const dd = L.date(x, { oggi: c.oggi, futuro: true });
    const dr = dd.find((d) => L.vicino(x, d.i, ['rogito', 'dal notaio', 'atto'], 30, 5));
    metti('data_rogito', dr?.iso, 'Rogito', dr && L.breve(dr.iso));
    const dp = L.date(x, { oggi: c.oggi }).find((d) => L.vicino(x, d.i, ['compromesso', 'preliminare'], 40, 5));
    metti('data_preliminare', dp?.iso, 'Preliminare', dp && L.breve(dp.iso));
    if (r.caparra !== undefined || L.ce(x, 'caparra')) {
      const tc = L.opzione(x, [['confirmatoria', ['confirmatoria']], ['penitenziale', ['penitenziale']]]);
      metti('tipo_caparra', tc, 'Caparra', tc);
    }
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    const p = [];
    p.push(r.prima_casa === true ? 'Una prima casa' : r.prima_casa === false ? 'Una seconda casa' : 'Una casa');
    if (r.venditore) p.push(`da ${VENDITORI[r.venditore]}`);
    if (r.prezzo) p.push(`a ${L.euro(r.prezzo)}`);
    if (r.mutuo) p.push(`con un mutuo di ${L.euro(r.mutuo)}`);
    return `${p.join(' ')}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'venditore', testo: 'Chi vende la casa?' },
    { id: 'prezzo', tipo: 'euro', testo: 'A che prezzo?', segnaposto: 'es. 220.000', quando: (r) => r.prezzo === undefined && r.mutuo === undefined },
    { id: 'prima_casa', tipo: 'si_no', testo: 'La compri come prima casa (con l\'agevolazione)?' },
    { id: 'residenza', quando: (r) => r.prima_casa === true },
  ],

  async scoperte(r, L, c) {
    const { valutaAcquisto, FONTI, alla } = await import('./regole.js');
    const e = valutaAcquisto({ ...r, venditore: r.venditore || 'privato' }, { oggi: c.oggi });
    const out = [];
    const conf = e.confronto;
    const chi = r.venditore ? '' : 'Da un privato, ';
    const minuscola = (t) => (chi ? t.charAt(0).toLowerCase() + t.slice(1) : t);
    if (conf.senza.totale !== null) {
      const f = breveNorma((conf.senza.regime === 'iva' ? FONTI.iva10 : FONTI.registro).titolo);
      const nome = (x) => (x.regime === 'iva' ? `IVA ${alla(x.aliquota)} (${L.euro(x.iva)})` : `registro ${alla(x.aliquota)}`);
      if (r.prima_casa === false || !conf.con) out.push({ tono: 'info', titolo: `${chi}${minuscola(`Imposte: ${L.euro(conf.senza.totale)}.`)}`, testo: `${nome(conf.senza).replace(/^./, (y) => y.toUpperCase())}, più ipotecaria e catastale.`, fonte: f });
      else if (r.prima_casa === true) out.push({ tono: e.esito_requisiti === 'no' ? 'forse' : 'si', titolo: `${chi}${minuscola(`Con la prima casa paghi ${L.euro(conf.con.totale)} di imposte invece di ${L.euro(conf.senza.totale)}.`)}`, testo: `${nome(conf.con).replace(/^./, (y) => y.toUpperCase())}, più ipotecaria e catastale${e.esito_requisiti === 'no' ? ', ma manca un requisito' : ', se hai i requisiti'}.`, fonte: f });
      else out.push({ tono: 'info', titolo: `${chi}${minuscola(`Prima casa: ${L.euro(conf.con.totale)} di imposte; altrimenti ${L.euro(conf.senza.totale)}.`)}`, testo: 'Dipende dai requisiti: residenza nel Comune, nessun\'altra casa lì, nessuna casa già comprata con l\'agevolazione.', fonte: f });
    }
    const pv = e.voci.find((v) => v.id === 'prezzo_valore');
    if (pv && out.length < 3 && (pv.esito === 'si' || r.prezzo)) out.push({ tono: pv.esito === 'si' ? 'si' : 'info', titolo: pv.titolo + '.', testo: pv.testo.split('. ')[0] + '.', fonte: breveNorma(FONTI.prezzoValore.titolo) });
    const no = e.requisiti.find((x) => x.esito === 'no' || (x.esito === 'forse' && x.id !== 'pertinenze'));
    if (no && out.length < 3) out.push({ tono: 'forse', titolo: `${no.titolo}: ${no.esito === 'no' ? 'qui manca' : 'da controllare'}.`, testo: no.spiegazione, fonte: breveNorma(no.fonte.titolo) });
    const f = e.mutuo?.fondo;
    if (f && out.length < 3) out.push({ tono: f.esito === 'no' ? 'forse' : f.esito === 'si' ? 'si' : 'info', titolo: f.percentuale ? `Fondo prima casa: garanzia ${f.esito === 'forse' ? 'almeno ' : ''}${alla(f.percentuale)}${f.garanzia ? ` del mutuo (${L.euro(f.garanzia)})` : ''}.` : f.esito === 'no' ? 'Fondo prima casa: non spetta.' : 'Fondo prima casa: serve un dato.', testo: f.motivi[0], fonte: breveNorma(f.fonti[f.fonti.length - 1].titolo) });
    if (e.credito && out.length < 3) out.push({ tono: e.credito.esito === 'si' ? 'si' : 'forse', titolo: e.credito.entro ? `Credito d'imposta: ricompra entro il ${L.lungo(e.credito.entro)}.` : 'Credito d\'imposta per il riacquisto.', testo: 'Vale fino all\'imposta pagata sulla casa venduta, se anche la nuova è prima casa.', fonte: breveNorma(FONTI.credito.titolo) });
    if (e.under36 && out.length < 3) out.push({ tono: 'forse', titolo: 'L\'esenzione under 36 non c\'è più.', testo: 'Valeva per i rogiti fino al 2023 (2024 con preliminare registrato entro il 2023). Resta il Fondo di garanzia Consap.', fonte: breveNorma(FONTI.under36.titolo) });
    for (const s of e.scadenze.filter((x) => !x.scaduta && !(x.id === 'riacquisto' && e.credito))) { if (out.length >= 3) break; out.push({ tono: 'forse', titolo: `${s.titolo}: ${L.entro(s.data)}.`, testo: s.testo.split('. ')[0].replace(/\.?$/, '.'), fonte: breveNorma(s.fonte.titolo) }); }
    if (out.length < 3 && (r.caparra || r.data_preliminare) && !e.scadenze.some((x) => x.id === 'registrazione' && !x.scaduta)) out.push({ tono: 'info', titolo: 'Il preliminare si registra entro 30 giorni.', testo: '200 euro più lo 0,5% della caparra, che poi si scala dal registro del rogito.', fonte: breveNorma(FONTI.preliminare.titolo) });
    return out.slice(0, 3);
  },

  esempi: [
    ['voglio comprare casa da un privato a 220.000 euro, e la mia prima casa: quanto pago di tasse al rogito?', { venditore: 'privato', prezzo: 220000, prima_casa: true }],
    ['compro un appartamento nuovo dal costruttore a 310 mila euro con iva, prima casa', { venditore: 'impresa_iva', prezzo: 310000, prima_casa: true }],
    ['seconda casa al mare da 150.000 euro, rendita catastale 480 euro, quanto costa il rogito?', { prima_casa: false, prezzo: 150000, rendita: 480 }],
    ['ho 31 anni e compro casa con un mutuo di 180.000 euro, posso avere la garanzia consap?', { eta: 31, mutuo: 180000, categoria_fondo: 'under36' }],
    ['abbiamo 4 figli, isee 38.000 euro, mutuo prima casa di 230.000 euro: come funziona il fondo di garanzia?', { figli_under21: 4, isee: 38000, mutuo: 230000, categoria_fondo: 'numerosa', prima_casa: true }],
    ['cambio casa: compro la nuova e vendo la vecchia entro due anni, perdo le agevolazioni prima casa?', { prima_casa: true, altra_casa_agevolata: true, vendo_vecchia: true }],
    ['ho venduto la mia prima casa il 10 marzo e ricompro a settembre, mi spetta il credito d\'imposta?', { venduta_agevolata: true, data_vendita: 'AAAA-03-10' }],
    ['firmato il compromesso il 5 dicembre con caparra confirmatoria di 20.000 euro, rogito a marzo', { data_preliminare: 'AAAA-12-05', caparra: 20000, tipo_caparra: 'confirmatoria' }],
    ['l\'agenzia immobiliare vuole il 3% di provvigione su una casa da 200.000 euro, si puo detrarre?', { provvigione_percento: 3, prezzo: 200000 }],
    ['devo spostare la residenza entro 18 mesi dal rogito per non perdere le agevolazioni prima casa?', { prima_casa: true, residenza: 'entro18' }],
  ],
};
