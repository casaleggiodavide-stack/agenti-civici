// «Raccontalo al Polpo» per Quanto pago di TARI: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.
// Il Comune passa nell'indirizzo come codice ISTAT (#istat=), che è pubblico; il resto resta nel passaggio.

const CASI = { capire: 'capire quanto paghi', errore: 'un errore nell\'avviso', accertamento: 'un avviso di accertamento', rimborso: 'un rimborso', cessazione: 'una casa lasciata o venduta' };
const ERRORI = { mq: 'metri quadri sbagliati', occupanti: 'occupanti sbagliati', riduzione: 'riduzione non applicata', bonus: 'bonus sociale non applicato', non_servita: 'zona non servita', venduto: 'casa non più tua', gia_pagato: 'già pagato' };
const breveFonte = (f) => String(f?.norma?.titolo || '').split(';')[0];

/** I dati dello strumento: nel browser con fetch, nei test (Node) dal disco. */
async function datiJSON(percorso) {
  const url = new URL(percorso, import.meta.url);
  if (typeof process !== 'undefined' && process.versions?.node && typeof window === 'undefined') {
    const { readFileSync } = await import('node:fs');
    return JSON.parse(readFileSync(url, 'utf8'));
  }
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

/** I numeri seguiti da metri quadri: { n, i }. */
function metri(x) {
  const out = [];
  for (const m of x.matchAll(/ (\d{1,4}(?:,\d{1,2})?) ?(?:metri quadr[io]|metri|mq|m2|m²)(?= )/g)) out.push({ n: Number(m[1].replace(',', '.')), i: m.index });
  return out;
}

export default {
  strumento: 'tari',
  nome: 'Quanto pago di TARI',
  chiave: 'tari-v1',
  ancora: (r) => (/^\d{6}$/.test(r.istat || '') ? `istat=${r.istat}` : ''),
  parole: [' tari ', 'pago di tari', 'pagare la tari', 'pago la tari', 'pagato la tari', 'pagato due volte la tari', 'bolletta della tari', 'avviso della tari', 'avviso tari', 'accertamento tari', 'la tari e ', 'tari della mia', 'calcolo della tari', 'tari sbagliat', 'riduzione della tari', 'riduzione tari', 'sconto sulla tari', 'esenzione tari', 'chiudere la tari', 'disdire la tari', 'cessazione della tari', 'cessazione tari', 'tassa rifiuti', 'tassa sui rifiuti', 'tassa della spazzatura', 'tassa sulla spazzatura', 'tassa spazzatura', 'tassa dei rifiuti', 'tassa della monnezza', 'bolletta dei rifiuti', 'bolletta rifiuti', 'bonus rifiuti', 'bonus sociale rifiuti', 'bonus tari', 'tariffa rifiuti', 'tariffa puntuale', 'tariffa corrispettiva', ' tares ', ' tarsu ', 'quota fissa', 'quota variabile', 'compostaggio', 'compostiera', 'tributo provinciale', ' tefa '],

  leggi(x, L, c) {
    const r = {}, g = [];
    const caso = L.opzione(x, [
      ['accertamento', ['avviso di accertamento', 'accertamento', 'omessa dichiarazione', 'omesso versamento', 'mi contestano']],
      ['rimborso', ['pagato due volte', 'pagata due volte', 'pagato 2 volte', 'pagato doppio', 'doppio pagamento', 'pagato di piu', 'pagato troppo', 'rimborso', 'rimborsare', 'restituire']],
      ['cessazione', ['ho venduto', 'abbiamo venduto', 'venduto casa', 'venduto la casa', 'venduto l\'appartamento', 'ho lasciato', 'lasciato la casa', 'lasciato l\'appartamento', 'mi sono trasferit', 'ci siamo trasferit', 'trasloc', 'chiudere la tari', 'disdire la tari', 'disdetta della tari', 'cessazione', 'restituito le chiavi', 'riconsegnato le chiavi']],
      ['errore', ['sbagliat', 'errore', 'errato', 'non torna', 'non tornano', 'troppi metri', 'piu metri', 'non mi hanno applicato', 'non mi hanno messo', 'non mi hanno dato']],
      ['capire', ['quanto pago', 'quanto si paga', 'quanto costa', 'quanto dovrei pagare', 'come si calcola', 'calcolare la tari', 'perche pago', 'cosi cara', 'cosi alta', 'troppo alta', 'troppo cara']],
    ]);
    if (caso) { r.caso = caso; g.push({ etichetta: 'Ti serve', valore: CASI[caso], campi: ['caso'] }); }

    const mq = metri(x);
    const errore = L.opzione(x, [
      ['mq', ['metri quadr', ' mq ', 'superficie', 'metratura', 'troppi metri']],
      ['occupanti', ['occupanti', 'componenti', 'persone in piu', 'una persona in piu', 'residenti in piu']],
      ['bonus', ['bonus']],
      ['riduzione', ['riduzione', 'compostaggio', 'sconto']],
      ['non_servita', ['non passa', 'non passano', 'zona non servita', 'troppo lontan', 'cassonetto lontan', 'non c\'e la raccolta']],
      ['venduto', ['venduto', 'non era piu mia', 'non era piu mio', 'non ci abitavo piu', 'non ci abito piu']],
      ['gia_pagato', ['gia pagato', 'gia pagata', 'avevo pagato', 'avevo gia']],
    ]);
    if (errore && (r.caso === 'errore' || r.caso === 'accertamento')) { r.tipo_errore = errore; g.push({ etichetta: 'Cosa non torna', valore: ERRORI[errore], campi: ['tipo_errore'] }); }
    if (!r.caso && errore === 'mq' && mq.length >= 2) { r.caso = 'errore'; r.tipo_errore = 'mq'; g.push({ etichetta: 'Ti serve', valore: CASI.errore, campi: ['caso'] }, { etichetta: 'Cosa non torna', valore: ERRORI.mq, campi: ['tipo_errore'] }); }

    // metri quadri: con due cifre, quella dell'avviso è quella vicina ad «avviso», «contano», «invece di» (prima)
    if (mq.length >= 2 && r.tipo_errore === 'mq') {
      const [a, b] = mq;
      const dellAvviso = (q) => L.vicino(x, q.i, ['avviso', 'bolletta', 'contano', 'contato', 'scritto', 'risultano', 'mi fanno pagare', 'mi mettono', 'calcolat'], 40, 30);
      const tra = x.slice(a.i, b.i);
      let av = a, vero = b;
      if (/invece d|anziche|al posto d/.test(tra)) { av = a; vero = b; } else if (dellAvviso(b) && !dellAvviso(a)) { av = b; vero = a; }
      r.mq_avviso = av.n; r.mq = vero.n;
      g.push({ etichetta: 'Metri quadri veri', valore: `${vero.n} m²`, campi: ['mq'] }, { etichetta: 'Nell\'avviso', valore: `${av.n} m²`, campi: ['mq_avviso'] });
    } else if (mq.length) { r.mq = mq[0].n; g.push({ etichetta: 'Casa', valore: `${mq[0].n} m²`, campi: ['mq'] }); }

    // occupanti
    let n = null;
    if (L.ce(x, 'vivo da solo', 'vivo da sola', 'abito da solo', 'abito da sola', 'sono da solo', 'sono da sola', 'vivo sola', 'vivo solo ', 'single')) n = 1;
    else {
      const m = x.match(/ siamo in (\d+|due|tre|quattro|cinque|sei|sette|otto)(?= )/) || x.match(/ famiglia di (\d+|due|tre|quattro|cinque|sei|sette|otto)(?= )/);
      n = m ? L.numero(m[1]) : L.conta(x, 'persone') ?? L.conta(x, 'occupanti') ?? L.conta(x, 'componenti');
    }
    if (r.tipo_errore === 'occupanti') {
      const m = x.match(/ (\d+|due|tre|quattro|cinque|sei|sette) (?:occupanti|persone|componenti)(?= )/);
      const a = m ? L.numero(m[1]) : null;
      if (a && a !== n) { r.occupanti_avviso = a; g.push({ etichetta: 'Occupanti nell\'avviso', valore: String(a), campi: ['occupanti_avviso'] }); }
      if (a && a === n && !/ siamo in | famiglia di /.test(x)) n = null;
    }
    if (n && n > 0 && n < 20) { r.componenti = n; g.push({ etichetta: 'Occupanti', valore: String(n), campi: ['componenti'] }); }

    // uso
    const uso = L.opzione(x, [
      ['vuota', ['casa vuota', 'appartamento vuoto', 'e vuota', 'e vuoto', 'sfitta', 'sfitto', 'senza mobili', 'disabitat', 'non ci abita nessuno']],
      ['disposizione', ['seconda casa', 'casa al mare', 'casa in montagna', 'casa vacanze', 'casa delle vacanze', 'a disposizione', 'non ho la residenza']],
    ]);
    if (uso) { r.uso = uso; g.push({ etichetta: 'La casa', valore: uso === 'vuota' ? 'vuota, senza mobili e allacci' : 'seconda casa', campi: ['uso'] }); }
    if (L.ce(x, 'compost')) { r.compostaggio = true; g.push({ etichetta: 'Compostaggio', valore: 'sì', campi: ['compostaggio'] }); }

    // anno della TARI
    const an = x.match(/ (?:tari|tassa (?:sui |dei )?rifiuti|accertamento|rifiuti) (?:del |dell'anno |anno |per il )?(20[12]\d)(?= )/) || x.match(/ (?:del|per il|dell'anno|anno) (20[12]\d)(?= )/);
    if (an && r.caso && r.caso !== 'capire') { r.anno_tari = Number(an[1]); g.push({ etichetta: 'Anno', valore: an[1], campi: ['anno_tari'] }); }

    // importi: l'ISEE e il resto
    for (const s of L.soldi(x)) {
      const prima = x.slice(Math.max(0, s.i - 25), s.i + 1);
      if (L.ce(prima, 'isee')) { if (r.isee === undefined) { r.isee = s.euro; g.push({ etichetta: 'ISEE', valore: L.euro(s.euro), campi: ['isee'] }); } continue; }
      if (r.caso === 'rimborso' && r.importo_rimborso === undefined) { r.importo_rimborso = s.euro; g.push({ etichetta: 'Pagato in più', valore: L.euro(s.euro), campi: ['importo_rimborso'] }); continue; }
      if ((r.caso === 'errore' || r.caso === 'accertamento') && r.importo === undefined) { r.importo = s.euro; g.push({ etichetta: 'Importo', valore: L.euro(s.euro), campi: ['importo'] }); }
    }
    if (r.isee === undefined) {
      const m = x.match(/ isee (?:di |da |a |e |sotto i |sotto |intorno a |circa )?(\d{1,3}(?:\.\d{3})+|\d{3,6})(?= )/);
      if (m) { r.isee = Number(m[1].replace(/\./g, '')); g.push({ etichetta: 'ISEE', valore: L.euro(r.isee), campi: ['isee'] }); }
    }
    if (L.ce(x, 'quattro figli', '4 figli', 'cinque figli', '5 figli', 'sei figli')) { r.figli4 = true; g.push({ etichetta: 'Figli a carico', valore: 'almeno quattro', campi: ['figli4'] }); }

    // le date
    for (const d of L.date(x, { oggi: c.oggi })) {
      if (r.caso === 'accertamento' && !r.data_notifica && L.vicino(x, d.i, ['notificat', 'arrivat', 'ricevut', 'consegnat', 'raccomandata', ' pec'], 40, 20)) { r.data_notifica = d.iso; g.push({ etichetta: 'Notificato il', valore: L.lungo(d.iso), campi: ['data_notifica'] }); continue; }
      if (!r.data_cessazione && L.vicino(x, d.i, ['vendut', 'rogito', 'lasciat', 'trasferit', 'trasloc', 'chiavi', 'uscit'], 40, 20)) { r.data_cessazione = d.iso; g.push({ etichetta: 'Lasciata il', valore: L.lungo(d.iso), campi: ['data_cessazione'] }); continue; }
      if (!r.data_pagamento && L.vicino(x, d.i, ['pagat', 'versat', 'pagamento', 'f24'], 40, 20)) { r.data_pagamento = d.iso; g.push({ etichetta: 'Pagato il', valore: L.lungo(d.iso), campi: ['data_pagamento'] }); continue; }
      if (r.caso === 'accertamento' && !r.data_notifica) { r.data_notifica = d.iso; g.push({ etichetta: 'Notificato il', valore: L.lungo(d.iso), campi: ['data_notifica'] }); }
    }
    if (r.data_cessazione && r.caso === 'cessazione' && L.ce(x, 'vendut')) r.motivo_cessazione = 'vendita';
    else if (r.caso === 'cessazione' && L.ce(x, 'affitto', 'in affitto', 'inquilin')) r.motivo_cessazione = 'fine_affitto';
    if (r.motivo_cessazione) g.push({ etichetta: 'Motivo', valore: r.motivo_cessazione === 'vendita' ? 'vendita' : 'fine dell\'affitto', campi: ['motivo_cessazione'] });

    const cm = c.comuni[0];
    if (cm) { r.istat = cm.istat; r.comune = cm.nome; r.sigla = cm.sigla; r.regione = cm.regione; g.push({ etichetta: 'Comune', valore: cm.nome, campi: ['istat', 'comune', 'sigla', 'regione'] }); }
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    const cosa = { capire: 'Quanto paghi di TARI', errore: 'Un errore nella TARI', accertamento: 'Un avviso di accertamento della TARI', rimborso: 'Un rimborso della TARI', cessazione: 'La TARI di una casa che hai lasciato' }[r.caso] || 'La tua TARI';
    const dett = [r.tipo_errore ? ERRORI[r.tipo_errore] : '', r.mq ? `${r.mq} m²` : '', r.componenti ? `${r.componenti} ${r.componenti === 1 ? 'occupante' : 'occupanti'}` : '', r.anno_tari ? `anno ${r.anno_tari}` : ''].filter(Boolean).join(', ');
    return `${cosa}${dett ? ` (${dett})` : ''}${r.comune ? `, a ${r.comune}` : ''}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'caso' },
    { id: 'istat', tipo: 'comune', testo: 'In quale Comune è la casa?', imposta: (r, cm) => { r.istat = cm.istat; r.comune = cm.nome; r.sigla = cm.sigla; r.regione = cm.regione; } },
    { id: 'data_notifica', testo: 'In che giorno ti è stato notificato l\'avviso?', quando: (r) => r.caso === 'accertamento' },
    { id: 'data_pagamento', testo: 'In che giorno hai pagato?', quando: (r) => r.caso === 'rimborso' },
    { id: 'data_cessazione', testo: 'In che giorno hai lasciato o venduto la casa?', quando: (r) => r.caso === 'cessazione' },
  ],

  async scoperte(r, L) {
    const R = await import('./regole.js');
    const F = R.FONTI.regole;
    const out = [];
    if (r.caso === 'accertamento' && r.data_notifica) {
      const d = R.ultimoGiornoRicorso(r.data_notifica);
      out.push({ tono: 'si', titolo: `Per pagare o fare ricorso hai tempo fino al ${L.lungo(d)}.`, testo: 'Sono 60 giorni dalla notifica, agosto escluso. La domanda di autotutela al Comune non ferma il termine.', fonte: breveFonte(F.ricorso_tributario) });
    }
    if ((r.caso === 'rimborso' || r.tipo_errore === 'gia_pagato') && r.data_pagamento) {
      const d = R.ultimoGiornoRimborso(r.data_pagamento);
      out.push({ tono: d >= L.iso(L.oggiDi()) ? 'si' : 'forse', titolo: `Il rimborso si può chiedere fino al ${L.lungo(d)}.`, testo: `Cinque anni dal pagamento; il Comune deve rimborsare entro ${F.rimborso.giorni_ente} giorni, con gli interessi.`, fonte: breveFonte(F.rimborso) });
    }
    if ((r.caso === 'cessazione' || r.tipo_errore === 'venduto') && r.data_cessazione) {
      const d = R.ultimoGiornoCessazione(r.data_cessazione);
      out.push({ tono: 'info', titolo: `Comunica la cessazione entro il ${L.lungo(d)}.`, testo: 'Entro 90 giorni la TARI si ferma dal giorno in cui hai lasciato la casa; dopo, di solito dal giorno della richiesta.', fonte: breveFonte(F.cessazione_tqrif) });
    }
    if (r.tipo_errore === 'mq' && r.mq && r.mq_avviso && r.mq_avviso > r.mq) {
      out.push({ tono: 'si', titolo: `Nell'avviso ci sono ${r.mq_avviso - r.mq} m² in più della superficie calpestabile.`, testo: 'Per le abitazioni conta la superficie calpestabile: si chiede la rettifica con la planimetria.', fonte: breveFonte(F.superficie) });
    }
    if (r.isee !== undefined) {
      const b = R.bonusSociale(r);
      if (b.esito !== 'dato' || b.dato === 'figli4') out.push({ tono: b.esito === 'si' ? 'si' : b.esito === 'no' ? 'info' : 'forse', titolo: `${b.titolo}.`, testo: b.testo, fonte: 'D.P.C.M. 24/2025 e delibere ARERA sul bonus rifiuti' });
    }
    if (out.length < 3 && /^\d{6}$/.test(r.istat || '') && r.sigla) {
      try {
        const [prov, conf] = await Promise.all([datiJSON(`../dati/p/${r.sigla}.json`), datiJSON('../dati/confronto.json')]);
        const s = R.schedaComune({ istat: r.istat, nome: r.comune || '', sigla: r.sigla, regione: r.regione || '' }, prov[r.istat] || null, conf);
        if (s.costo) out.push({ tono: 'info', titolo: `A ${s.nome} il servizio rifiuti costa ${R.fmtEur(s.costo.euro)} per abitante (${s.costo.anno}).`, testo: s.costo.mediana ? `Valore tipico dei ${s.costo.ambito}: ${R.fmtEur(s.costo.mediana)}, qui ${s.costo.rispetto.parola}.` : 'Non abbastanza Comuni simili per un confronto.', fonte: 'ISPRA, Catasto rifiuti' });
      } catch { /* senza dati, niente scoperta */ }
    }
    return out.slice(0, 3);
  },

  esempi: [
    ['quanto pago di tari a bologna? siamo in 3 in una casa di 90 metri quadri', { caso: 'capire', componenti: 3, mq: 90, istat: '037006' }],
    ['nella bolletta della tari mi contano 110 mq ma la casa è di 85 metri quadri, abito a Roma', { caso: 'errore', tipo_errore: 'mq', mq_avviso: 110, mq: 85, istat: '058091' }],
    ['mi è arrivato un avviso di accertamento tari 2021 per una casa che ho venduto, notificato il 20 novembre 2026, 486 euro', { caso: 'accertamento', tipo_errore: 'venduto', anno_tari: 2021, data_notifica: '2026-11-20', importo: 486 }],
    ['ho pagato due volte la tari 2023 a torino, il pagamento era del 16/12/2023, 214 euro', { caso: 'rimborso', anno_tari: 2023, data_pagamento: '2023-12-16', importo_rimborso: 214, istat: '001272' }],
    ['ho venduto casa a milano il 3 novembre, come chiudo la tassa rifiuti?', { caso: 'cessazione', data_cessazione: 'AAAA-11-03', motivo_cessazione: 'vendita', istat: '015146' }],
    ['ho un isee di 8.900 euro, il bonus tari me lo fanno da solo sulla tassa rifiuti?', { isee: 8900 }],
    ['faccio il compostaggio in giardino ma nella tari non mi hanno applicato la riduzione', { caso: 'errore', tipo_errore: 'riduzione', compostaggio: true }],
    ['vivo da sola a bari in 55 mq, perche la tari è cosi alta', { caso: 'capire', componenti: 1, mq: 55, istat: '072006' }],
    ['la tari della mia seconda casa al mare: come si calcola la quota fissa e la quota variabile?', { caso: 'capire', uso: 'disposizione' }],
    ['tassa sui rifiuti sbagliata: mi mettono 4 occupanti ma siamo in 2', { caso: 'errore', tipo_errore: 'occupanti', componenti: 2 }],
  ],
};
