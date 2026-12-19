// «Raccontalo al Polpo» per Iscrivere i figli a scuola e al nido: dalla frase alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.

const CASI = { iscrivere: 'iscrizione a scuola', nido: 'asilo nido e bonus', rifiuto: 'domanda non accolta', trasferire: 'cambio di scuola', soldi: 'contributi e spese', parentale: 'istruzione a casa' };
const CLASSI = { nessuna: 'non ancora a scuola', nido: 'nido', infanzia: 'scuola dell\'infanzia', primaria: 'elementari', primaria5: 'quinta elementare', media12: 'prima o seconda media', media3: 'terza media', superiore1: 'prima superiore', superiore2: 'seconda superiore', superiore3: 'terza superiore', superiore4: 'quarta superiore', superiore5: 'quinta superiore' };
const RIFIUTI = { posti: 'posti finiti', anticipo: 'è un anticipo', ordine: 'altri prima di noi', test: 'test d\'ingresso', documenti: 'documenti mancanti', nessuno: 'nessuna spiegazione' };
const RICHIESTE = { contributo: 'contributo volontario', gia_pagato: 'contributo già pagato', tasse: 'tasse scolastiche', aiuti: 'libri, mensa e aiuti' };
const FIGLIO = ['mio figlio', 'mia figlia', 'miei figli', 'figlio', 'figlia', 'bambin', 'nipote', 'il piccolo', 'la piccola'];

export default {
  strumento: 'iscrizioni',
  nome: 'Iscrivere i figli a scuola e al nido',
  chiave: 'iscrizioni-v1',
  ancora: (r) => (r.istat ? `istat=${r.istat}` : ''),
  // frasi intere, non «scuola», «iscrizione» o «nido» da sole: ruberebbero ad altri strumenti
  parole: ['iscrivere mio figlio', 'iscrivere mia figlia', 'iscrivere i figli', 'iscrivere i miei figli', 'iscrivere il bambino', 'iscrivere la bambina', 'iscrivere a scuola', 'iscriverlo a scuola', 'iscriverla a scuola', 'iscriverlo alla', 'iscriverla alla', 'iscriverlo in', 'iscriverla in', 'iscriverlo al nido', 'iscriverla al nido', 'iscrivere al nido', 'iscrizione a scuola', 'iscrizioni a scuola', 'iscrizione alla scuola', 'iscrizioni scolastiche', 'iscrizione scolastica', 'iscrizione alla prima', 'iscrizione al nido', 'iscrizioni 2027', 'prima elementare', 'in prima media', 'scelta della scuola superiore', 'alle superiori', 'scuola dell\'obbligo', 'obbligo scolastico', 'obbligo di istruzione',
    'anticipatari', 'primina', 'un anno prima', 'in anticipo a scuola', 'alla materna', 'scuola materna', 'scuola dell\'infanzia', 'tempo pieno a scuola', 'tempo pieno alle elementari', 'lista d\'attesa della scuola', 'lista d\'attesa dell\'asilo', 'lista d\'attesa del nido', 'non c\'e posto a scuola', 'scuola e piena', 'scuola piena', 'scuola ha rifiutato', 'scuola ha respinto', 'non hanno preso mio figlio', 'non hanno preso mia figlia', 'non prende mio figlio', 'criteri di precedenza',
    'nulla osta', 'cambiare scuola', 'cambio scuola', 'cambio di scuola', 'trasferire mio figlio', 'trasferire mia figlia', 'cambiare indirizzo di studi', 'contributo volontario', 'contributo scolastico', 'tasse scolastiche', 'istruzione parentale', 'scuola parentale', 'homeschooling', 'studiare a casa', 'istruzione a casa',
    'al nido', 'asilo nido', 'bonus nido', 'bonus asilo', 'retta del nido', 'retta dell\'asilo', 'sezione primavera', 'ora di religione', 'mensa scolastica', 'libri scolastici', 'scuolabus', 'vaccini per la scuola', 'vaccinazioni per la scuola', 'senza vaccini',
    'dell\'infanzia ha rifiutato', 'dell\'infanzia e piena', 'contributo alla scuola', 'contributo per l\'iscrizione', 'contributo della scuola', 'anno delle superiori', 'la scuola che ho scelto', 'scuola di nostro figlio', 'scuola di nostra figlia'],
  peso: 1.5, // le parole sono frasi intere, molto specifiche

  leggi(x, L, c) {
    const r = {}, g = [];
    const nido = L.ce(x, ' nido', 'sezione primavera', 'bonus asilo', 'retta dell\'asilo');
    const caso = L.ce(x, 'istruzione parentale', 'scuola parentale', 'homeschooling', 'studiare a casa', 'istruzione a casa', 'istruirlo a casa', 'istruirla a casa') ? 'parentale'
      : L.ce(x, 'contributo volontario', 'contributo scolastico', 'tasse scolastiche', 'mensa scolastica', 'libri scolastici', 'libri di testo', 'scuolabus') ? 'soldi'
        : L.ce(x, 'nulla osta', 'cambiare scuola', 'cambio scuola', 'cambio di scuola', 'trasferire mio figlio', 'trasferire mia figlia', 'cambiare indirizzo') ? 'trasferire'
          : L.ce(x, 'rifiutat', 'respint', 'non c\'e posto', 'non ci sono posti', 'lista d\'attesa', 'non hanno preso', 'non prende ', 'scuola e piena', 'scuola piena', 'non accolta', 'esclus') ? 'rifiuto'
            : nido && L.ce(x, 'bonus', 'retta', 'inps', 'rimbors', 'isee', 'quanto', ' euro') ? 'nido'
              : L.ce(x, 'iscri', 'prima elementare', 'in prima media', 'alle superiori', 'anticip', 'primina', 'un anno prima', 'materna', 'infanzia', 'obbligo', 'tempo pieno', 'ora di religione', 'vaccin', 'criteri di precedenza') ? 'iscrivere' : nido ? 'nido' : null;
    if (caso) { r.caso = caso; g.push({ etichetta: 'Ti serve', valore: CASI[caso], campi: ['caso'] }); }

    // la data di nascita: solo se la frase parla del bambino e dice quando è nato
    const d = L.date(x, { oggi: c.oggi }).find((k) => L.vicino(x, k.i, ['nat', 'nasc', 'compie'], 30, 0));
    if (d && caso !== 'soldi') { r.nascita = d.iso; g.push({ etichetta: 'Data di nascita', valore: L.lungo(d.iso), campi: ['nascita'] }); }

    const classe = L.opzione(x, [
      ['media3', ['terza media', 'finisce le medie', 'dopo le medie', 'dopo la terza']], ['primaria5', ['quinta elementare', 'finisce le elementari', 'quinta primaria']],
      ['superiore5', ['quinta superiore', 'quinto superiore', 'ultimo anno delle superiori']], ['superiore4', ['quarta superiore', 'quarto superiore', 'quarto anno delle superiori']], ['superiore3', ['terza superiore', 'terzo superiore']], ['superiore2', ['seconda superiore', 'secondo superiore']], ['superiore1', ['prima superiore', 'primo superiore']],
      ['media12', ['fa la prima media', 'fa la seconda media', 'frequenta la prima media', 'e in prima media', 'seconda media']],
      ['primaria', ['fa la prima elementare', 'fa la seconda elementare', 'seconda elementare', 'terza elementare', 'quarta elementare', 'va alle elementari', 'fa le elementari']],
      ['infanzia', ['va alla materna', 'va alla scuola dell\'infanzia', 'frequenta la materna', 'fa la materna', 'ultimo anno di materna', 'adesso alla materna']],
      ['nido', caso === 'nido' ? [] : ['va al nido', 'frequenta il nido', 'adesso al nido', 'ora al nido']],
      ['nessuna', ['appena arrivat', 'arrivato da poco', 'arrivata da poco', 'non va ancora', 'mai andato a scuola', 'mai andata a scuola']],
    ]);
    if (classe && caso !== 'nido') { r.classe = classe; g.push({ etichetta: 'Adesso', valore: CLASSI[classe], campi: ['classe'] }); }

    if (caso === 'iscrivere') {
      if (L.ce(x, 'stranier', 'permesso di soggiorno', 'senza documenti', 'irregolar', 'codice fiscale', 'appena arrivat', 'arrivato da poco', 'arrivata da poco')) { r.straniero = true; g.push({ etichetta: 'Cittadinanza', valore: 'non italiana', campi: ['straniero'] }); }
      if (L.ce(x, 'senza documenti', 'non ha il permesso', 'non ha ancora il permesso', 'senza permesso', 'non ha il codice fiscale', 'senza codice fiscale', 'mancano i documenti', 'non abbiamo i documenti', 'irregolar')) { r.senza_documenti = true; r.straniero = true; g.push({ etichetta: 'Documenti', valore: 'ne manca qualcuno', campi: ['senza_documenti'] }); }
      const b = L.ce(x, ' 104 ', 'legge 104', 'disabil', 'insegnante di sostegno') ? 'disabilita' : L.ce(x, ' dsa', 'dislessi', 'disgrafi', 'discalculi') ? 'dsa' : null;
      if (b) { r.bisogno = b; g.push({ etichetta: 'Bisogni', valore: b === 'dsa' ? 'DSA' : 'disabilità', campi: ['bisogno'] }); }
      if (L.ce(x, 'vaccin')) {
        const v = L.siNo(x, ['ha fatto i vaccini', 'ha tutti i vaccini', 'in regola con i vaccini', 'in regola con le vaccinazioni'], ['senza vaccin', 'non vaccinat', 'non ha fatto', 'non ha i vaccini', 'non e vaccinat', 'mancano i vaccini', 'non e in regola']);
        if (v !== null) { r.vaccini = v; g.push({ etichetta: 'Vaccinazioni', valore: v ? 'in regola' : 'non in regola', campi: ['vaccini'] }); }
      }
      if (L.ce(x, 'separat', 'divorziat', 'ex marito', 'ex moglie', 'mio ex', 'mia ex')) { r.separati = true; g.push({ etichetta: 'Genitori', valore: 'separati', campi: ['separati'] }); }
    }

    if (caso === 'nido') {
      const soldi = L.soldi(x);
      const isee = soldi.find((s) => L.vicino(x, s.i, ['isee'], 25, 0))?.euro ?? (x.match(/isee(?: di| da| e| a| minorenni)* (\d{1,3}(?:\.\d{3})+|\d{4,6})/) || [])[1];
      const I = typeof isee === 'string' ? Number(isee.replace(/\./g, '')) : isee;
      if (I) { r.isee = I; g.push({ etichetta: 'ISEE', valore: L.euro(I), campi: ['isee'] }); }
      const retta = soldi.find((s) => s.euro !== I && s.euro < 2500 && L.vicino(x, s.i, ['retta', 'pago', 'paghiamo', 'costa', 'al mese'], 35, 22));
      if (retta) { r.retta = retta.euro; g.push({ etichetta: 'Retta', valore: `${L.euro(retta.euro)} al mese`, campi: ['retta'] }); }
      const m = x.match(/ (?:per )?(\d{1,2}|dieci|undici|nove|otto|sette|sei|cinque) mesi(?! (?:di vita|ha|compiuti))/);
      if (m && !L.vicino(x, m.index, [' ha ', 'eta', 'bambino di', 'bambina di', 'figlio di', 'figlia di'], 14, 0)) { const n = Number(m[1]) || { dieci: 10, undici: 11, nove: 9, otto: 8, sette: 7, sei: 6, cinque: 5 }[m[1]]; if (n >= 1 && n <= 12) { r.mesi = n; g.push({ etichetta: 'Mesi', valore: String(n), campi: ['mesi'] }); } }
    }

    if (caso === 'rifiuto') {
      const m = L.opzione(x, [['ordine', ['fatto domanda prima', 'arrivati prima', 'iscritti prima', 'prima di noi', 'chi ha fatto prima', 'ordine di arrivo']], ['test', ['test d\'ingresso', 'test di ingresso', 'prova d\'ingresso']], ['documenti', ['documenti', 'permesso di soggiorno', 'codice fiscale']], ['anticipo', ['anticip']], ['nessuno', ['senza spiegazion', 'senza motivo', 'non mi ha detto perche', 'non ci hanno detto perche', 'non spiega', 'non dice perche']], ['posti', ['posto', 'posti', 'piena', 'lista d\'attesa', 'non hanno preso']]]);
      if (m) { r.motivo_rifiuto = m; g.push({ etichetta: 'Risposta', valore: RIFIUTI[m], campi: ['motivo_rifiuto'] }); }
      const q = L.date(x, { oggi: c.oggi }).find((k) => k.iso !== r.nascita && k.iso <= c.oggi && !L.vicino(x, k.i, ['nat', 'nasc'], 25, 0));
      if (q) { r.data_rifiuto = q.iso; g.push({ etichetta: 'Comunicato il', valore: L.breve(q.iso), campi: ['data_rifiuto'] }); }
    }

    if (caso === 'trasferire') {
      if (L.ce(x, 'trasfer', 'trasloc', 'cambiamo citta', 'cambiamo casa')) { r.trasloco = true; g.push({ etichetta: 'Motivo', valore: 'la famiglia si sposta', campi: ['trasloco'] }); }
      const q = L.ce(x, 'l\'anno prossimo', 'anno prossimo', 'dal prossimo anno') ? 'prossimo' : L.ce(x, 'meta anno', 'in corso d\'anno', 'durante l\'anno', 'a gennaio', 'a febbraio', 'a marzo', 'adesso', 'subito') ? 'corso' : null;
      if (q) { r.momento = q; g.push({ etichetta: 'Quando', valore: q === 'corso' ? 'ad anno avanzato' : 'per l\'anno prossimo', campi: ['momento'] }); }
      if (L.ce(x, 'altro indirizzo', 'cambiare indirizzo', 'dal liceo', 'passare al')) { r.altro_indirizzo = true; if (!/^superiore/.test(r.classe || '')) delete r.altro_indirizzo; else g.push({ etichetta: 'Indirizzo', valore: 'diverso', campi: ['altro_indirizzo'] }); }
      if (L.ce(x, 'non mi da il nulla osta', 'non mi danno il nulla osta', 'non da il nulla osta', 'nega il nulla osta', 'negato il nulla osta', 'rifiuta il nulla osta')) { r.nulla_osta_negato = true; g.push({ etichetta: 'Nulla osta', valore: 'non lo danno', campi: ['nulla_osta_negato'] }); }
    }

    if (caso === 'soldi') {
      const q = L.ce(x, 'tasse scolastiche') ? 'tasse' : L.ce(x, 'contributo') ? (L.ce(x, 'ho gia pagato', 'ho pagato', 'indietro', 'rimbors', 'abbiamo pagato') ? 'gia_pagato' : 'contributo') : 'aiuti';
      r.richiesta = q; g.push({ etichetta: 'Si tratta di', valore: RICHIESTE[q], campi: ['richiesta'] });
      const s = L.soldi(x);
      const isee = s.find((k) => L.vicino(x, k.i, ['isee'], 25, 0));
      if (isee && ['tasse', 'aiuti'].includes(q)) { r.isee_scuola = isee.euro; g.push({ etichetta: 'ISEE', valore: L.euro(isee.euro), campi: ['isee_scuola'] }); }
      const imp = s.find((k) => k !== isee);
      if (imp && q !== 'aiuti') { r.importo = imp.euro; g.push({ etichetta: 'Importo', valore: L.euro(imp.euro), campi: ['importo'] }); }
    }

    if (L.ce(x, 'scuola paritaria', 'scuola privata')) { if (['iscrivere', 'rifiuto', 'soldi'].includes(caso)) { r.tipo_scuola = 'paritaria'; g.push({ etichetta: 'Scuola', valore: 'paritaria', campi: ['tipo_scuola'] }); } }
    const cm = (c.comuni || [])[0];
    if (cm) { Object.assign(r, { istat: cm.istat, comune: cm.nome, sigla: cm.sigla }); g.push({ etichetta: 'Comune', valore: `${cm.nome} (${cm.sigla})`, campi: ['istat', 'comune', 'sigla'] }); }
    if (!caso && L.ce(x, ...FIGLIO)) r.caso = undefined;
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    const chi = r.classe && CLASSI[r.classe] ? ` (adesso: ${CLASSI[r.classe]})` : '';
    if (r.caso === 'nido') return `Il nido e il bonus INPS${r.isee ? ` con ISEE di ${L.euro(r.isee)}` : ''}.`;
    if (r.caso === 'rifiuto') return `Una domanda di iscrizione non accolta${r.motivo_rifiuto ? `: ${RIFIUTI[r.motivo_rifiuto]}` : ''}.`;
    if (r.caso === 'trasferire') return `Un cambio di scuola${chi}.`;
    if (r.caso === 'soldi') return `Soldi e scuola: ${RICHIESTE[r.richiesta] || 'cosa si paga'}.`;
    if (r.caso === 'parentale') return 'L\'istruzione a casa.';
    return `L'iscrizione a scuola${r.nascita ? ` di chi è nato il ${L.lungo(r.nascita)}` : ''}${chi}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'caso' },
    { id: 'classe', tipo: 'scelta', testo: 'Cosa frequenta adesso?', scelte: [['nessuna', 'Non va ancora a scuola'], ['nido', 'Nido'], ['infanzia', 'Scuola dell\'infanzia'], ['primaria', 'Prima-quarta elementare'], ['primaria5', 'Quinta elementare'], ['media3', 'Terza media'], ['superiore1', 'Superiori']], quando: (r) => ['iscrivere', 'trasferire'].includes(r.caso) && !r.classe },
    { id: 'nascita', tipo: 'data', testo: 'Quando è nato o nata?', quando: (r) => ['nido', 'rifiuto', 'parentale'].includes(r.caso) || (r.caso === 'iscrivere' && ['nessuna', 'nido', 'infanzia', undefined].includes(r.classe)) },
    { id: 'isee', tipo: 'euro', testo: 'Qual è il tuo ISEE per minorenni?', segnaposto: 'es. 22.000', quando: (r) => r.caso === 'nido' },
    { id: 'retta', tipo: 'euro', testo: 'Quanto paghi di nido al mese?', segnaposto: 'es. 420', quando: (r) => r.caso === 'nido' },
    { id: 'motivo_rifiuto', quando: (r) => r.caso === 'rifiuto' },
    { id: 'momento', quando: (r) => r.caso === 'trasferire' },
    { id: 'richiesta', quando: (r) => r.caso === 'soldi' },
  ],

  async scoperte(r, L, c) {
    if (!r.caso) return [];
    const { valutaIscrizione } = await import('./regole.js');
    const comune = r.istat ? { istat: r.istat, nome: r.comune, sigla: r.sigla } : null;
    const e = valutaIscrizione(r, { oggi: c?.oggi, comune });
    const out = [];
    const frasi = (t, n = 2) => (String(t || '').match(/[^.]+(?:\.(?=\d)[^.]+)*\./g) || [String(t || '')]).slice(0, n).join('').trim();
    const punto = (t) => (/[.?!]$/.test(t) ? t : `${t}.`);
    const fonte = e.fonti[0]?.titolo || '';
    const v = e.verdetto;
    if (v.tono !== 'dato') out.push({ tono: { si: 'si', forse: 'forse', no: 'info' }[v.tono], titolo: punto(v.titolo), testo: frasi(v.testo), fonte });
    const voce = e.voci.find((x) => x.esito === 'si' && x.titolo !== v.titolo) || e.voci.find((x) => x.esito === 'forse');
    if (voce) out.push({ tono: voce.esito, titolo: punto(voce.titolo), testo: frasi(voce.spiegazione, 2), fonte: e.fonti[1]?.titolo || fonte });
    const s = e.scadenze.find((x) => !x.scaduta);
    if (s) out.push({ tono: 'info', titolo: `${s.titolo}: ${L.lungo(s.data)}.`, testo: frasi(s.testo, 1), fonte });
    return out.slice(0, 3);
  },

  esempi: [
    ['devo iscrivere mia figlia in prima elementare, è nata il 14 giugno 2021 e adesso va alla materna a Bologna, quando si aprono le iscrizioni?', { caso: 'iscrivere', nascita: '2021-06-14', classe: 'infanzia', istat: '037006' }],
    ['mio figlio compie 6 anni a marzo 2028, posso iscriverlo alla scuola elementare un anno prima?', { caso: 'iscrivere' }],
    ['mia figlia fa la terza media ed è dislessica, come funziona l\'iscrizione alle superiori?', { caso: 'iscrivere', classe: 'media3', bisogno: 'dsa' }],
    ['mio nipote e appena arrivato in italia senza documenti, posso iscriverlo a scuola lo stesso?', { caso: 'iscrivere', classe: 'nessuna', straniero: true, senza_documenti: true }],
    ['quanto mi da l\'inps di bonus nido? la retta dell\'asilo nido e di 420 euro al mese e ho un isee di 22.000 euro', { caso: 'nido', isee: 22000, retta: 420 }],
    ['la scuola dell\'infanzia ha rifiutato la domanda il 9 dicembre, dicono che non ci sono posti e siamo in lista d\'attesa', { caso: 'rifiuto', motivo_rifiuto: 'posti', data_rifiuto: 'AAAA-12-09' }],
    ['ci trasferiamo a Modena a gennaio, mi serve il nulla osta per cambiare scuola a mio figlio che fa la terza elementare', { caso: 'trasferire', classe: 'primaria', trasloco: true, momento: 'corso', istat: '036023' }],
    ['il liceo mi chiede 150 euro di contributo volontario per l\'iscrizione, sono obbligato a pagare?', { caso: 'soldi', richiesta: 'contributo', importo: 150 }],
    ['vogliamo fare istruzione parentale con nostro figlio, a chi va comunicato?', { caso: 'parentale' }],
    ['posso mandare mia figlia alla scuola materna senza vaccini?', { caso: 'iscrivere', vaccini: false }],
    ['tasse scolastiche del quarto anno delle superiori: con un isee di 14.000 euro si pagano?', { caso: 'soldi', richiesta: 'tasse', isee_scuola: 14000 }],
    ['sono separata e il mio ex non vuole la scuola che ho scelto io, come faccio con l\'iscrizione a scuola di nostro figlio?', { caso: 'iscrivere', separati: true }],
  ],
};
