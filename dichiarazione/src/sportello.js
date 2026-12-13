// «Raccontalo al Polpo» per Il 730 senza perdere soldi: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.

// Le voci e come la gente le nomina. L'ordine conta: una parola già presa da una voce prima non vale per quelle dopo
// («scuola di musica» è musica, non scuola; «contributi della badante» sono i contributi, non la badante).
const VOCI = [
  ['previdenza', ['fondo pension', 'previdenza complementare', 'pensione integrativa', 'fondo integrativo']],
  ['colf', ['contributi inps', 'contributi della colf', 'contributi della badante', 'contributi per la colf', 'contributi per la badante', 'contributi colf', 'contributi della domestica']],
  ['badante', ['badante', 'assistenza a mia madre', 'assistenza a mio padre', 'assistente familiare']],
  ['ass_lct', ['non autosufficienza', 'long term care']],
  ['ass_vita', ['polizza vita', 'assicurazione vita', 'assicurazione sulla vita', 'polizza infortuni', 'assicurazione infortuni']],
  ['calamita', ['catastrofal', 'calamita', 'terremoto', 'alluvione', 'polizza sulla casa', 'assicurazione della casa']],
  ['affitto_studenti', ['affitto da studente', 'affitto dello studente', 'affitto di mio figlio', 'affitto di mia figlia', 'fuori sede']],
  ['universita', ['tasse universitarie', 'universita', 'ateneo']],
  ['asilo_nido', ['asilo nido', ' nido']],
  ['musica', ['conservatorio', 'scuola di musica', 'lezioni di musica', ' coro', ' banda']],
  ['sport', ['piscina', 'palestra', 'calcio', 'nuoto', 'danza', 'pallavolo', 'basket', 'sport']],
  ['scuola', [' mensa', 'gite', ' gita', ' retta', 'spese scolastiche', 'scuola']],
  ['veterinario', ['veterinari', ' cane', ' gatto', 'animale']],
  ['ausili', ['carrozzina', 'montascale', 'deambulatore', 'sussidi tecnici']],
  ['sanitarie', ['spese mediche', 'spese sanitarie', 'farmac', 'medicin', 'dentist', 'oculist', 'occhiali', 'analisi', 'visite', 'visita', 'ticket', 'fisioterap', 'apparecchio']],
  ['funerali', ['funeral', 'funebr']],
  ['mutuo', ['interessi del mutuo', 'interessi passivi', 'mutuo']],
  ['agenzia', ['agenzia immobiliare', 'mediatore', 'provvigione']],
  ['ets', ['donazion', 'donato', 'onlus', 'terzo settore', 'volontariato', 'beneficenza', 'erogazion']],
  ['trasporti', ['abbonamento ai mezzi', 'abbonamento del bus', 'abbonamento al treno', 'abbonamento annuale', 'trasporto pubblico', 'metro', 'autobus']],
  ['affitto', ['sono in affitto', 'pago l\'affitto', 'pago di affitto', 'inquilin', 'canone concordato', 'affitto']],
];
const NOMI = {
  previdenza: 'fondo pensione', colf: 'contributi per colf e badanti', badante: 'addetti all\'assistenza', ass_lct: 'assicurazione non autosufficienza',
  ass_vita: 'assicurazione vita o infortuni', calamita: 'assicurazione contro le calamità', affitto_studenti: 'affitto dello studente fuori sede',
  universita: 'università', asilo_nido: 'asilo nido', musica: 'musica dei figli', sport: 'sport dei figli', scuola: 'scuola', veterinario: 'veterinario',
  ausili: 'ausili per la disabilità', sanitarie: 'spese mediche', funerali: 'funerale', mutuo: 'interessi del mutuo', agenzia: 'agenzia immobiliare',
  ets: 'donazioni', trasporti: 'abbonamento ai mezzi pubblici', affitto: 'affitto della casa',
};
const CON_IMPORTO = Object.keys(NOMI).filter((k) => k !== 'affitto');
const breveNorma = (t) => String(t || '').split(':')[0];
const maiuscola = (t) => t.replace(/^./, (y) => y.toUpperCase());

export default {
  strumento: 'dichiarazione',
  nome: 'Il 730 senza perdere soldi',
  chiave: 'dichiarazione-v1',
  parole: [' 730', 'dichiarazione dei redditi', 'precompilata', 'spese mediche', 'spese sanitarie', 'scontrini', 'scontrino parlante', 'spese detraibili',
    'detraibil', 'detrazion', 'detrarre', 'detrarl', 'detragg', 'deducibil', 'dedurre', 'deduco', 'dedurl', 'scaricare', 'scaricarl', 'scaricabil', 'franchigia',
    'veterinari', 'spese funebri', 'contributi inps della', 'contributi della colf', 'contributi della badante', 'fondo pensione', 'previdenza complementare',
    'pensione integrativa', 'interessi del mutuo', 'interessi passivi', 'tasse universitarie', ' mensa', 'gite scolastiche', 'spese scolastiche', ' retta',
    'donazion', 'erogazioni liberali', 'terzo settore', 'assicurazione vita', 'polizza vita', 'abbonamento ai mezzi', 'abbonamento del bus', 'trasporto pubblico',
    ' caf ', 'oneri detraibili', 'spese dimenticate', 'ho dimenticato', 'canone concordato', 'studente fuori sede', 'studenti fuori sede', 'affitto da fuori sede', 'sport dei', 'piscina'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null || v === '') return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };
    const annoOggi = +c.oggi.slice(0, 4);

    const a = x.match(/ (?:nel|del|per il|anno) (2025|2026)(?= )/);
    const anno = a ? a[1] : L.ce(x, 'l\'anno scorso', 'l\'altro anno', 'dell\'anno scorso') ? String(annoOggi - 1) : L.ce(x, 'quest\'anno', 'questo anno') ? String(annoOggi) : null;
    metti('anno', ['2025', '2026'].includes(anno) ? anno : undefined, 'Spese del', anno);

    // le voci nominate, con le posizioni nel testo (una parola già presa da una voce prima non conta)
    const citate = [];
    const prese = [];
    for (const [id, parole] of VOCI) {
      const pos = [];
      for (const p of parole) for (let i = x.indexOf(p); i >= 0; i = x.indexOf(p, i + 1)) if (!prese.some(([s, e]) => s <= i && i < e)) { pos.push(i); prese.push([i, i + p.length]); }
      if (pos.length) citate.push({ id, pos });
    }
    const distanza = (k, i) => Math.min(...k.pos.map((p) => (p <= i ? i - p : 2 * (p - i))));
    const studente = citate.some((k) => k.id === 'affitto_studenti');
    for (const s of L.soldi(x)) {
      if (L.vicino(x, s.i, ['reddito', 'guadagno', 'guadagnamo', 'dichiaro', ' ral '], 30, 0)) { if (r.reddito === undefined) metti('reddito', s.euro, 'Reddito', L.euro(s.euro)); continue; }
      const k = citate.filter((q) => r[q.id === 'affitto' ? 'affitto_canone' : q.id] === undefined && !(q.id === 'affitto' && studente)).sort((p, q) => distanza(p, s.i) - distanza(q, s.i))[0];
      if (!k) continue;
      const mese = L.intorno(x, s.i, 0, 30).includes('al mese');
      const v = mese ? s.euro * 12 : s.euro;
      const valore = mese ? `${L.euro(s.euro)} al mese, ${L.euro(v)} l'anno` : L.euro(v);
      if (k.id === 'affitto') metti('affitto_canone', v, 'Affitto', valore);
      else metti(k.id, v, maiuscola(NOMI[k.id]), valore);
    }
    const senza = citate.filter((k) => k.id !== 'affitto' && r[k.id] === undefined).map((k) => k.id);
    if (senza.length) { r.voci_citate = senza; g.push({ etichetta: 'Voci', valore: senza.map((t) => NOMI[t]).join(', '), campi: ['voci_citate'] }); }

    // l'affitto della casa dove abiti: che contratto
    if (citate.some((k) => k.id === 'affitto') && !studente) {
      const eta = L.eta(x);
      const tipo = L.ce(x, 'canone concordato', ' 3+2', 'concordato') ? 'concordato'
        : L.ce(x, 'trasferit') && L.ce(x, 'lavoro') ? 'trasferito'
          : eta !== null && eta >= 20 && eta < 31 ? 'giovani' : L.ce(x, ' 4+4', 'contratto libero') ? 'libero' : null;
      metti('affitto_tipo', tipo, 'Contratto', { concordato: 'canone concordato', trasferito: 'trasferito per lavoro', giovani: `giovane, ${eta} anni`, libero: 'libero 4+4' }[tipo]);
      if (!tipo) { r.voci_citate = [...(r.voci_citate || []), 'affitto']; g.push({ etichetta: 'Affitto', valore: 'casa dove abiti', campi: ['voci_citate'] }); }
    }

    const n = L.conta(x, 'figli') ?? L.conta(x, 'bambini') ?? L.conta(x, 'ragazzi');
    if (n) {
      metti('figli_carico', n, 'Figli', String(n));
      if (r.scuola !== undefined || r.voci_citate?.includes('scuola')) r.scuola_n = n;
      if (r.sport !== undefined || r.voci_citate?.includes('sport')) r.sport_n = n;
      if (r.asilo_nido !== undefined || r.voci_citate?.includes('asilo_nido')) r.nido_n = n;
    }
    const tr = L.siNo(x, ['con la carta', 'con il bancomat', 'col bancomat', 'con bonifico', 'con il bonifico', 'con un bonifico', 'con il pos', 'col pos', 'tracciabil', 'con carta', 'con pagopa'], ['in contanti', 'contanti', 'cash']);
    metti('tracciabile', tr ?? undefined, 'Pagamento', tr ? 'tracciabile' : 'in contanti');
    if (r.ets !== undefined || r.voci_citate?.includes('ets')) { if (L.ce(x, 'volontariato')) metti('ets_odv', true, 'Ente', 'organizzazione di volontariato'); }
    if (r.universita !== undefined || r.voci_citate?.includes('universita')) {
      const u = L.opzione(x, [['non_statale', ['non statale', 'privata', 'bocconi', 'cattolica', 'luiss']], ['statale', ['statale', 'pubblica']]]);
      metti('universita_tipo', u, 'Università', { statale: 'statale', non_statale: 'non statale' }[u]);
    }
    const m = x.match(/ mutuo (?:del|nel|stipulato nel|acceso nel|preso nel|fatto nel) (\d{4})/);
    if (m) metti('mutuo_dal_2025', Number(m[1]) >= 2025, 'Mutuo del', m[1]);
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    const con = CON_IMPORTO.filter((k) => Number(r[k]) > 0).map((k) => `${NOMI[k]} ${L.euro(Number(r[k]))}`);
    const senza = (r.voci_citate || []).map((k) => NOMI[k]);
    const cosa = [...con, ...senza].join(', ') || 'spese da mettere nella dichiarazione';
    return `Spese ${r.anno ? `del ${r.anno}` : 'dell\'anno'} da non dimenticare nel 730: ${cosa}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'anno', testo: 'Di che anno sono le spese? Conta il giorno in cui hai pagato.' },
    { id: 'affitto_tipo', quando: (r) => (r.voci_citate || []).includes('affitto') },
    { id: 'tracciabile', quando: (r) => CON_IMPORTO.some((k) => k !== 'sanitarie' && (Number(r[k]) > 0 || (r.voci_citate || []).includes(k))) },
    { id: 'reddito', tipo: 'euro', testo: 'Qual è il tuo reddito dell\'anno, più o meno?', segnaposto: 'es. 32.000', quando: (r) => CON_IMPORTO.some((k) => Number(r[k]) > 0) || !!r.affitto_tipo || !!r.affitto_canone },
  ],

  async scoperte(r, L, c) {
    const [{ calcola, VOCI: V, FONTI }, { daRisposte }] = await Promise.all([import('./regole.js'), import('./domande.js')]);
    const e = calcola({ ...daRisposte(r), oggi: c.oggi });
    const out = [];
    const frase = (t) => String(t || '').split(/(?<=[.!?]) (?=[A-ZÀ-Ý])/)[0];
    if (e.voci.length && e.verdetto.tono !== 'neutro') {
      out.push({ tono: e.verdetto.tono === 'si' ? 'si' : e.verdetto.tono === 'no' ? 'forse' : 'forse', titolo: `${e.verdetto.titolo}.`, testo: frase(e.verdetto.testo), fonte: breveNorma(e.voci[0].norma?.titolo) });
      const ferma = e.voci.find((v) => v.stato === 'no' || v.stato === 'dato');
      if (ferma) out.push({ tono: 'forse', titolo: `${maiuscola(NOMI[ferma.id] || ferma.etichetta)}: ${ferma.stato === 'no' ? 'niente' : 'serve un dato'}.`, testo: frase(ferma.motivo), fonte: breveNorma(ferma.norma?.titolo) });
    }
    // voci nominate senza importo: percentuale e tetto dalla tabella delle regole
    for (const id of (r.voci_citate || []).filter((k) => V[k]).slice(0, 2)) {
      if (out.length >= 2) break;
      const d = V[id];
      const quanto = d.tipo === 'deduzione' ? 'si deduce dal reddito' : d.tipo === 'affitto' ? 'detrazione fissa secondo contratto e reddito' : `detrazione del ${d.aliquota}%`;
      out.push({ tono: 'info', titolo: `${maiuscola(NOMI[id])}: ${quanto}.`, testo: `${maiuscola(d.tetto)}. ${d.chi}`, fonte: breveNorma(FONTI[d.fonte]?.titolo) });
    }
    const prossima = e.scadenze.find((s) => !s.scaduta && /pagare|730|integrativa/.test(s.titolo));
    if (prossima && out.length < 3) out.push({ tono: /pagare/.test(prossima.titolo) ? 'forse' : 'info', titolo: `${prossima.titolo}: ${L.lungo(prossima.data)}.`, testo: prossima.giorniMancanti <= 365 ? `Mancano ${prossima.giorniMancanti} giorni.` : frase(prossima.testo), fonte: breveNorma(FONTI[prossima.fonte]?.titolo) });
    return out.slice(0, 3);
  },

  esempi: [
    ['ho dimenticato di mettere nel 730 le spese mediche, circa 1.500 euro tra farmaci e dentista', { sanitarie: 1500 }],
    ['il veterinario del mio cane mi e costato 600 euro, posso scaricarlo nel 730?', { veterinario: 600 }],
    ['nel 730 posso mettere la mensa e le gite dei miei due figli? 1.800 euro pagati con il bancomat', { scuola: 1800, scuola_n: 2, tracciabile: true }],
    ['mio figlio studia a bologna fuori sede, pago 450 euro al mese di affitto: quanto detraggo nel 730?', { affitto_studenti: 5400 }],
    ['sono in affitto a canone concordato e guadagno 14.000 euro, cosa metto nella dichiarazione dei redditi?', { affitto_tipo: 'concordato', reddito: 14000 }],
    ['verso 6.000 euro l\'anno al fondo pensione e ho un reddito di 45.000 euro, quanto deduco?', { previdenza: 6000, reddito: 45000 }],
    ['nel 730 posso dedurre i contributi inps della colf, 1.300 euro, e detrarre la badante di mia madre, 7.000 euro? ho un reddito di 38.000 euro', { colf: 1300, badante: 7000, reddito: 38000 }],
    ['interessi del mutuo 2.300 euro e assicurazione vita 600 euro, reddito di 130.000 euro e un figlio', { mutuo: 2300, ass_vita: 600, reddito: 130000, figli_carico: 1 }],
    ['l\'anno scorso ho dimenticato nel 730 la piscina dei bambini, 400 euro per due figli', { anno: '2025', sport: 400, sport_n: 2 }],
    ['ho fatto donazioni per 500 euro a un\'associazione di volontariato con bonifico, sono detraibili?', { ets: 500, ets_odv: true, tracciabile: true }],
    ['le spese funebri di mio padre, 4.000 euro, si possono detrarre?', { funerali: 4000 }],
  ],
};
