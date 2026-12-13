// «Raccontalo al Polpo» per Università: tasse e borse di studio: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.

const CASI = { tasse: 'tasse universitarie', borsa: 'borsa di studio', esito: 'esclusione o revoca della borsa', detrazioni: 'detrazioni nel 730' };
const ESITI = { escluso: 'escluso dalla graduatoria', idoneo: 'idoneo senza borsa', revoca: 'borsa revocata', importo: 'importo o condizione sbagliati' };
const CORSI = { laurea: 'triennale', magistrale: 'magistrale', ciclo5: 'ciclo unico (5 anni)', ciclo6: 'ciclo unico (6 anni)' };
const ABITAZIONI = { fuori_sede: 'fuori sede', pendolare: 'pendolare', in_sede: 'in sede' };
const MOTIVI = { merito: 'crediti', isee: 'ISEE o ISPE', documenti: 'documenti', scadenza: 'domanda fuori tempo' };

// Le aree come in universita/src/regole.js (Regioni e Province autonome), con i nomi che la gente usa.
const AREE = [
  ['piemonte', 'Piemonte', ['piemonte', 'edisu']], ['valle-aosta', "Valle d'Aosta", ["valle d'aosta", 'valle d aosta', 'valdostan']],
  ['lombardia', 'Lombardia', ['lombardia']], ['liguria', 'Liguria', ['liguria', 'aliseo']], ['trento', 'Trento', ['trentino', 'opera universitaria']],
  ['bolzano', 'Bolzano', ['alto adige', 'sudtirol']], ['veneto', 'Veneto', ['veneto']], ['friuli', 'Friuli Venezia Giulia', ['friuli', 'ardis']],
  ['emilia', 'Emilia-Romagna', ['emilia', 'romagna', 'er.go']], ['toscana', 'Toscana', ['toscana', 'dsu toscana']], ['umbria', 'Umbria', ['umbria']],
  ['marche', 'Marche', ['marche', 'erdis']], ['lazio', 'Lazio', ['lazio', 'disco lazio', 'laziodisco']], ['abruzzo', 'Abruzzo', ['abruzzo']], ['molise', 'Molise', ['molise']],
  ['campania', 'Campania', ['campania', 'adisurc']], ['puglia', 'Puglia', ['puglia', 'adisu puglia']], ['basilicata', 'Basilicata', ['basilicata', 'ardsu']],
  ['calabria', 'Calabria', ['calabria', 'unical']], ['sicilia', 'Sicilia', ['sicilia']], ['sardegna', 'Sardegna', ['sardegna']],
];
const NOME = Object.fromEntries(AREE.map(([id, n]) => [id, n]));
const DA_REGIONE = { piemonte: 'piemonte', "valle d'aosta": 'valle-aosta', lombardia: 'lombardia', liguria: 'liguria', veneto: 'veneto', 'friuli venezia giulia': 'friuli', 'emilia-romagna': 'emilia', toscana: 'toscana', umbria: 'umbria', marche: 'marche', lazio: 'lazio', abruzzo: 'abruzzo', molise: 'molise', campania: 'campania', puglia: 'puglia', basilicata: 'basilicata', calabria: 'calabria', sicilia: 'sicilia', sardegna: 'sardegna' };
// Nelle aree con più enti o atenei: la città dell'università → l'ente (come in universita/dati/enti.json).
const ENTE_PER_CITTA = {
  palermo: 'ERSU Palermo', agrigento: 'ERSU Palermo', caltanissetta: 'ERSU Palermo', trapani: 'ERSU Palermo', catania: 'ERSU Catania', siracusa: 'ERSU Catania', ragusa: 'ERSU Catania', messina: 'ERSU Messina', enna: 'ERSU Enna',
  cagliari: 'ERSU Cagliari', sassari: 'ERSU Sassari', olbia: 'ERSU Sassari', "l'aquila": "ADSU L'Aquila", chieti: 'ADSU Chieti-Pescara', pescara: 'ADSU Chieti-Pescara', teramo: 'ADSU Teramo',
  padova: 'UniPD', verona: 'UniVR', rende: 'Unical', cosenza: 'Unical', catanzaro: 'Fondazione UMG', 'reggio di calabria': 'UniRC',
};
const PAROLA_ANNO = { primo: 1, secondo: 2, terzo: 3, quarto: 4, quinto: 5, sesto: 6, settimo: 7 };

/** Un numero vicino a una parola: «isee di 18.500», «isee 18500 euro», «isee: 9.800». */
function valoreDopo(x, parola) {
  const m = x.match(new RegExp(`${parola}(?: universitario| corrente)?(?: e| di| da| a| sui| sotto i| intorno ai| circa| :|:)* ?(\\d{1,3}(?:\\.\\d{3})+|\\d{3,6})(?:,\\d{1,2})?`));
  return m ? Number(m[1].replace(/\./g, '')) : null;
}

export default {
  strumento: 'universita',
  nome: 'Università: tasse e borse di studio',
  chiave: 'universita-v1',
  parole: ['universita', 'ateneo', 'tasse universitarie', 'retta universitaria', 'no tax area', 'notax', 'borsa di studio', 'borse di studio', 'diritto allo studio', 'tassa regionale', ' ersu', "'ersu", 'adisu', 'adisurc', 'disco lazio', 'edisu', 'er.go', 'ardis', 'erdis', 'aliseo', 'fuori corso', 'immatricol', 'matricola', ' cfu', 'crediti formativi', 'studio a ', 'studia a ', 'laurea triennale', 'triennale', 'magistrale', 'ciclo unico', 'idoneo non beneficiario', 'idonea non beneficiaria', 'contributo onnicomprensivo', 'posto alloggio', 'residenza universitaria', 'mensa universitaria', 'graduatoria della borsa', 'revoca della borsa', 'isee universitario'],
  peso: 1,

  leggi(x, L, c) {
    const r = {}, g = [];
    const caso = L.ce(x, 'revoc', 'restituire la borsa', 'restituire i soldi della borsa', 'esclus', 'idoneo non beneficiar', 'idonea non beneficiar', 'senza borsa', 'non mi hanno dato la borsa', 'non mi danno la borsa', 'riesame') ? 'esito'
      : L.ce(x, ' 730', 'detrazion', 'detrarre', 'detraggo', 'dichiarazione dei redditi', 'scaricare le tasse', 'scaricare l\'affitto', 'modello redditi') ? 'detrazioni'
        : L.ce(x, 'borsa', 'posto alloggio', 'residenza universitaria', 'mensa', ' ersu', ' adisu', 'adisurc', 'disco lazio', 'edisu', 'er.go', 'ardis', 'erdis', 'aliseo', 'diritto allo studio') ? 'borsa'
          : L.ce(x, 'tasse', 'no tax', 'notax', 'contributo', 'retta', 'quanto pago', 'quanto devo pagare', 'rata', 'tassa regionale') ? 'tasse' : null;
    if (caso) { r.caso = caso; g.push({ etichetta: 'Ti serve', valore: CASI[caso], campi: ['caso'] }); }

    // dove si studia: la Regione nominata, l'ente o la città dell'università
    let area = null, ente = null;
    for (const [id, , parole] of AREE) if (!area && L.ce(x, ...parole)) area = id;
    const citta = (c.comuni || []).find((k) => DA_REGIONE[String(k.regione).toLowerCase()] || ['TN', 'BZ'].includes(k.sigla));
    if (!area && citta) area = citta.sigla === 'BZ' ? 'bolzano' : citta.sigla === 'TN' ? 'trento' : DA_REGIONE[String(citta.regione).toLowerCase()];
    if (citta && area) ente = ENTE_PER_CITTA[citta.nome.toLowerCase()] || null;
    if (!ente) { const m = x.match(/ ersu (?:di )?(palermo|catania|messina|enna|cagliari|sassari)/); if (m) { ente = ENTE_PER_CITTA[m[1]]; area = ['cagliari', 'sassari'].includes(m[1]) ? 'sardegna' : 'sicilia'; } }
    if (area && caso !== 'detrazioni') {
      r.area = area; g.push({ etichetta: 'Studi in', valore: citta ? `${citta.nome} (${NOME[area]})` : NOME[area], campi: ['area', 'ente'] });
      if (ente) r.ente = ente;
    }

    const corso = L.ce(x, 'medicina', 'odontoiatria') && L.ce(x, 'medicina') ? 'ciclo6' : L.ce(x, 'ciclo unico', 'giurisprudenza', 'farmacia', 'architettura', 'veterinaria', 'odontoiatria') ? 'ciclo5' : L.ce(x, 'magistrale', 'specialistica') ? 'magistrale' : L.ce(x, 'triennale', 'laurea breve', 'corso di laurea') ? 'laurea' : null;
    if (corso && caso !== 'detrazioni') { r.corso = corso; g.push({ etichetta: 'Corso', valore: CORSI[corso], campi: ['corso'] }); }

    const ma = x.match(/ (primo|secondo|terzo|quarto|quinto|sesto|settimo|[1-7])(?:°|o)? anno/);
    const anno = ma ? (PAROLA_ANNO[ma[1]] || Number(ma[1])) : L.ce(x, 'matricola', 'immatricol', 'mi iscrivo all\'universita', 'appena iscritt') ? 1 : null;
    if (anno && caso !== 'detrazioni') { r.anno = anno; g.push({ etichetta: 'Anno', valore: `${anno}° anno`, campi: ['anno'] }); }

    const mc = x.match(/ (\d{1,3}) (?:cfu|crediti)/) || x.match(/ (?:cfu|crediti)[^.;]{0,25}? ne (?:ho|avevo|ha) (?:solo |appena )?(\d{1,3})(?! ?(?:euro|€|anni))/);
    if (mc && caso !== 'detrazioni') {
      const n = Number(mc[1]);
      const id = r.caso === 'esito' && L.ce(x, 'revoc', 'primo anno') && n <= 60 ? 'cfu_30nov' : r.caso === 'tasse' ? 'cfu_anno' : 'cfu_totali';
      r[id] = n; g.push({ etichetta: 'Crediti', valore: String(n), campi: [id] });
    }

    const isee = valoreDopo(x, 'isee') ?? L.soldi(x).find((s) => L.vicino(x, s.i, ['isee'], 25, 0))?.euro;
    if (isee && caso !== 'detrazioni') { r.isee = isee; g.push({ etichetta: 'ISEE', valore: L.euro(isee), campi: ['isee'] }); }
    const ispe = valoreDopo(x, 'ispe');
    if (ispe && caso !== 'detrazioni') { r.ispe = ispe; g.push({ etichetta: 'ISPE', valore: L.euro(ispe), campi: ['ispe'] }); }

    const ab = L.ce(x, 'fuori sede', 'fuorisede') ? 'fuori_sede' : L.ce(x, 'pendolare', 'faccio avanti e indietro', 'vado e torno') ? 'pendolare' : L.ce(x, ' in sede') ? 'in_sede' : null;
    if (ab && (caso === 'borsa' || caso === 'esito')) { r.abitazione = ab; g.push({ etichetta: 'Vivi', valore: ABITAZIONI[ab], campi: ['abitazione'] }); }

    const st = L.siNo(x, ['universita statale', 'ateneo statale', 'una statale', 'alla statale'], ['telematica', 'universita privata', 'non statale', 'ateneo privato']);
    if (st !== null && (caso === 'tasse' || caso === 'detrazioni')) { r.statale = st; g.push({ etichetta: 'Università', valore: st ? 'statale' : 'non statale', campi: ['statale'] }); }
    if (L.ce(x, 'legge 104', ' 104 ', 'invalidita', 'disabil') && caso !== 'detrazioni') { r.disabilita = true; g.push({ etichetta: 'Disabilità', valore: 'sì', campi: ['disabilita'] }); }

    if (caso === 'esito') {
      const t = L.ce(x, 'revoc', 'restituire') ? 'revoca' : L.ce(x, 'idoneo non beneficiar', 'idonea non beneficiar', 'idoneo ma', 'idonea ma', 'senza borsa per mancanza', 'mancanza di fondi') ? 'idoneo' : L.ce(x, 'come pendolare', 'come in sede', 'importo sbagliat', 'importo piu basso', 'meno soldi del previsto') ? 'importo' : L.ce(x, 'esclus', 'non mi hanno dato la borsa', 'non mi danno la borsa') ? 'escluso' : null;
      if (t) { r.esito_tipo = t; g.push({ etichetta: 'Esito', valore: ESITI[t], campi: ['esito_tipo'] }); }
      if (t === 'escluso') {
        const m = L.opzione(x, [['merito', ['crediti', ' cfu', 'esami', 'merito']], ['isee', ['isee', 'ispe', 'reddito', 'patrimonio']], ['documenti', ['document', 'contratto', 'allegat']], ['scadenza', ['fuori tempo', 'in ritardo', 'dopo la scadenza', 'oltre la scadenza']]]);
        if (m) { r.motivo = m; g.push({ etichetta: 'Motivo', valore: MOTIVI[m], campi: ['motivo'] }); }
      }
      const d = L.date(x, { oggi: c.oggi }).find((k) => L.vicino(x, k.i, ['graduatoria', 'comunicazione', 'pec', 'mail', 'arrivat', 'uscit', 'pubblicat', 'esclus', 'revoc'], 45, 15)) || L.date(x, { oggi: c.oggi })[0];
      if (d && t && t !== 'idoneo') { r.data_esito = d.iso; g.push({ etichetta: 'Comunicazione del', valore: L.breve(d.iso), campi: ['data_esito'] }); }
    }

    if (caso === 'detrazioni') {
      const tasse = L.soldi(x).find((s) => L.vicino(x, s.i, ['tasse', 'contribut', 'universita', 'rate'], 35, 0));
      if (tasse) { r.tasse_pagate = tasse.euro; g.push({ etichetta: 'Tasse pagate', valore: L.euro(tasse.euro), campi: ['tasse_pagate'] }); }
      const aff = L.soldi(x).find((s) => s !== tasse && L.vicino(x, s.i, ['affitto', 'stanza', 'casa', 'alloggio', 'canone'], 35, 0));
      if (aff) { r.affitto = aff.euro; g.push({ etichetta: 'Affitto', valore: L.euro(aff.euro), campi: ['affitto'] }); }
      const km = x.match(/ (\d{2,4}) ?(?:km|chilometri)/);
      if (km) { r.distanza = Number(km[1]) >= 100; g.push({ etichetta: 'Almeno 100 km', valore: r.distanza ? 'sì' : 'no', campi: ['distanza'] }); }
      const prov = L.siNo(x, ['altra provincia', 'provincia diversa', 'altra regione', 'fuori regione'], ['stessa provincia']);
      if (prov !== null) { r.provincia_diversa = prov; g.push({ etichetta: 'Altra provincia', valore: prov ? 'sì' : 'no', campi: ['provincia_diversa'] }); }
      const contr = L.siNo(x, ['contratto registrato', 'contratto regolare', 'residenza universitaria', 'collegio'], ['senza contratto', 'in nero', 'contratto non registrato']);
      if (contr !== null) { r.contratto = contr; g.push({ etichetta: 'Contratto', valore: contr ? 'regolare' : 'non regolare', campi: ['contratto'] }); }
      const tr = L.siNo(x, ['bonifico', 'con la carta', 'pagopa', 'bollettino'], ['contanti']);
      if (tr !== null) { r.tracciabile = tr; g.push({ etichetta: 'Pagato con', valore: tr ? 'mezzi tracciabili' : 'contanti', campi: ['tracciabile'] }); }
    }
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    const dove = r.area ? ` in ${NOME[r.area]}` : '';
    if (r.caso === 'esito') return `Una borsa di studio${dove}: ${ESITI[r.esito_tipo] || 'esito da capire'}.`;
    if (r.caso === 'detrazioni') return 'Le detrazioni per tasse universitarie e affitto da fuori sede.';
    if (r.caso === 'borsa') return `La borsa di studio${dove}${r.isee ? `, con ISEE di ${L.euro(r.isee)}` : ''}.`;
    if (r.caso === 'tasse') return `Le tasse universitarie${r.isee ? ` con ISEE di ${L.euro(r.isee)}` : ''}.`;
    return 'Tasse e borse di studio all\'università.';
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'caso' },
    { id: 'area', tipo: 'comune', testo: 'In quale città è la tua università?', quando: (r) => ['borsa', 'esito'].includes(r.caso) && !r.area, imposta: (r, comune) => { r.area = comune.sigla === 'BZ' ? 'bolzano' : comune.sigla === 'TN' ? 'trento' : DA_REGIONE[String(comune.regione).toLowerCase()]; const e = ENTE_PER_CITTA[comune.nome.toLowerCase()]; if (e) r.ente = e; } },
    { id: 'isee', tipo: 'euro', testo: 'Qual è il tuo ISEE per le prestazioni universitarie?', quando: (r) => ['tasse', 'borsa'].includes(r.caso) },
    { id: 'anno', tipo: 'numero', testo: 'Da quanti anni sei iscritto a questo corso, contando quest\'anno?', quando: (r) => ['tasse', 'borsa'].includes(r.caso) },
    { id: 'abitazione', quando: (r) => r.caso === 'borsa' },
    { id: 'esito_tipo', quando: (r) => r.caso === 'esito' },
    { id: 'data_esito', testo: 'Quando ti è arrivata la comunicazione (o è uscita la graduatoria)?', quando: (r) => r.caso === 'esito' && r.esito_tipo && r.esito_tipo !== 'idoneo' },
    { id: 'tasse_pagate', tipo: 'euro', testo: 'Quanto hai pagato di tasse universitarie nell\'anno?', quando: (r) => r.caso === 'detrazioni' },
    { id: 'affitto', tipo: 'euro', testo: 'Quanto hai pagato di affitto da fuori sede nell\'anno? (0 se niente)', quando: (r) => r.caso === 'detrazioni' },
  ],

  async scoperte(r, L, c) {
    if (!r.caso) return [];
    const { valutaUniversita } = await import('./regole.js');
    const e = valutaUniversita(r, { oggi: c.oggi });
    const out = [];
    const frasi = (t, n = 2) => (String(t || '').match(/[^.]+\./g) || []).slice(0, n).join('').trim();
    const punto = (t) => (/[.?!]$/.test(t) ? t : `${t}.`);
    const fonte = e.fonti[0]?.titolo || '';
    const v = e.verdetto;
    if (v && v.tono !== 'dato') out.push({ tono: { si: 'si', forse: 'forse', no: 'info' }[v.tono] || 'info', titolo: punto(v.titolo), testo: frasi(v.testo), fonte });
    const voce = e.voci.find((x) => (x.esito === 'si' || x.esito === 'forse') && !out.some((o) => o.titolo.includes(x.titolo)));
    if (voce) out.push({ tono: voce.esito === 'si' ? 'si' : 'forse', titolo: punto(voce.titolo), testo: frasi(voce.spiegazione, 1), fonte: e.fonti[1]?.titolo || fonte });
    if (e.ente?.breve) out.push({ tono: 'info', titolo: `La borsa la gestisce ${e.ente.breve}.`, testo: frasi(e.ente.testo, 2), fonte: 'Siti degli enti per il diritto allo studio, letti il 13 dicembre 2026' });
    else {
      const prossima = e.scadenze.find((s) => !s.scaduta);
      if (prossima) out.push({ tono: 'info', titolo: `${prossima.titolo}: ${L.entro(prossima.data)}.`, testo: frasi(prossima.testo, 1), fonte });
    }
    return out.slice(0, 3);
  },

  esempi: [
    ['quanto pago di tasse universitarie con un isee di 25.000 euro? sono al secondo anno della triennale con 30 crediti, universita statale', { caso: 'tasse', isee: 25000, anno: 2, corso: 'laurea', cfu_anno: 30, statale: true }],
    ['sono fuori corso al quinto anno di una triennale, isee 16000, devo pagare tutte le tasse?', { caso: 'tasse', anno: 5, corso: 'laurea', isee: 16000 }],
    ['vorrei la borsa di studio dell\'ersu, sono fuori sede a Catania al terzo anno con 70 crediti, isee 12.000 euro', { caso: 'borsa', area: 'sicilia', ente: 'ERSU Catania', abitazione: 'fuori_sede', anno: 3, cfu_totali: 70, isee: 12000 }],
    ['mi immatricolo a medicina a bologna, isee 9.800 e ispe 15.000, posso avere la borsa e il posto alloggio?', { caso: 'borsa', area: 'emilia', corso: 'ciclo6', anno: 1, isee: 9800, ispe: 15000 }],
    ['mi hanno escluso dalla graduatoria della borsa ersu per i crediti, ne ho 27 al secondo anno, graduatoria uscita il 20 novembre', { caso: 'esito', esito_tipo: 'escluso', motivo: 'merito', cfu_totali: 27, anno: 2, data_esito: 'AAAA-11-20' }],
    ['adisu mi ha revocato la borsa del primo anno e devo restituire i soldi, ho solo 15 cfu', { caso: 'esito', esito_tipo: 'revoca', cfu_30nov: 15, anno: 1 }],
    ['sono idoneo non beneficiario della borsa in toscana, devo pagare le tasse?', { caso: 'esito', esito_tipo: 'idoneo', area: 'toscana' }],
    ['nel 730 posso detrarre le tasse universitarie di mio figlio, 1.250 euro, e l\'affitto da fuori sede di 4.200 euro? l\'universita e a 300 km', { caso: 'detrazioni', tasse_pagate: 1250, affitto: 4200, distanza: true }],
    ['studio alla magistrale a padova, isee universitario 20000, quanto vale la borsa per un pendolare?', { caso: 'borsa', area: 'veneto', ente: 'UniPD', corso: 'magistrale', isee: 20000, abitazione: 'pendolare' }],
    ['no tax area: con isee 18000 non pago il contributo all\'universita?', { caso: 'tasse', isee: 18000 }],
  ],
};
