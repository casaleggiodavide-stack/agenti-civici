// «Raccontalo al Polpo» per Incidente stradale e assicurazione: dalla frase della persona alle risposte
// del questionario. Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano
// solo per le scoperte. Mai nomi, targhe, codici fiscali o recapiti: solo fatti, date e importi.

const RUOLI = { conducente: 'guidavi tu', trasportato: 'eri passeggero', pedone: 'a piedi o in bici' };
const ALTRI = { assicurato: 'targa italiana, assicurato', estero: 'targa straniera', non_assicurato: 'senza assicurazione', non_identificato: 'è scappato', rubato: 'rubato', liquidazione: 'compagnia in liquidazione', nessuno: 'nessun altro veicolo' };
const DANNI = { cose: 'solo danni alle cose', lievi: 'ferite lievi', gravi: 'ferite gravi', decesso: 'un decesso' };
const RISPOSTE = { nessuna: 'nessuna', offerta: 'un\'offerta', rifiuto: 'un no', controlli: 'altri controlli', integrazioni: 'chiedono documenti', pagato: 'hanno pagato' };

export default {
  strumento: 'incidente',
  nome: 'Incidente stradale e assicurazione',
  chiave: 'incidente-v1',
  parole: ['incidente stradale', 'incidente con la macchina', 'incidente in macchina', 'incidente con l\'auto', 'incidente in moto', 'incidente con lo scooter', 'ho fatto un incidente', 'ho avuto un incidente', 'abbiamo avuto un incidente', 'sinistro', 'tamponat', 'tamponamento', 'constatazione amichevole', ' cai ', ' cid ', 'modulo blu', 'mi ha preso in pieno', 'mi e venuto addosso', 'mi ha urtato', 'mi hanno urtato', 'scontro', 'carrozzier', 'perito', 'perizia', 'liquidatore', 'colpo di frusta', 'mi ha investito', 'mi hanno investito', 'sono stato investito', 'sono stata investita', 'investito da', 'investita da', 'pirata della strada', 'targa straniera', 'targa estera', 'fondo vittime', 'fondo di garanzia', 'vittime della strada', 'non era assicurat', 'senza assicurazione', 'risarcimento diretto', 'assicurazione dell\'altro', 'compagnia dell\'altro', 'arbitro assicurativo', ' ivass', 'paraurti', 'fiancata', 'non mi hanno ancora risarcito', 'offerta di risarcimento', 'risarcimento dei danni della macchina', 'danni alla macchina', 'danni all\'auto', 'danni alla moto'],
  peso: 1.5,

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === null || v === undefined) return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };

    // come eri coinvolto
    const ruolo = L.ce(x, 'investito da', 'investita da', 'mi ha investito', 'mi hanno investito', 'stato investito', 'stata investita', 'ero a piedi', 'sulle strisce', 'attraversavo', 'pedone', 'in bici', 'in bicicletta', 'monopattino')
      ? 'pedone'
      : L.ce(x, 'ero passeggero', 'ero passeggera', 'come passeggero', 'come passeggera', 'mi dava un passaggio', 'ero seduto dietro', 'ero seduta dietro', 'ero in macchina con')
        ? 'trasportato'
        : L.ce(x, 'tamponat', 'guidavo', 'ero alla guida', 'la mia macchina', 'la mia auto', 'la mia moto', 'il mio scooter', 'il mio furgone', 'mia macchina', 'ero fermo', 'ero ferma', 'mi ha urtato', 'mi hanno urtato', 'mi e venuto addosso', 'ho fatto un incidente', 'ho avuto un incidente', 'ho urtato', 'mi ha preso', 'mi hanno preso', 'constatazione', ' cai ', ' cid ', 'carrozzier', 'paraurti', 'fiancata')
          ? 'conducente' : null;
    metti('ruolo', ruolo, 'Tu', RUOLI[ruolo]);

    // l'altro veicolo
    const altro = L.ce(x, 'scappat', 'fuggit', 'pirata', 'non si e fermat', 'senza fermarsi', 'non ho preso la targa', 'non ho la targa', 'senza targa', 'non identificat') ? 'non_identificato'
      : L.ce(x, 'senza assicurazione', 'non assicurat', 'non era assicurat', 'assicurazione scaduta', 'non aveva l\'assicurazione', 'non aveva assicurazione') ? 'non_assicurato'
        : L.ce(x, 'rubat') ? 'rubato'
          : L.ce(x, 'in liquidazione', 'compagnia fallita', 'assicurazione fallita') ? 'liquidazione'
            : L.ce(x, 'targa straniera', 'targa estera', 'targa tedesca', 'targa francese', 'targa polacca', 'targa rumena', 'targa svizzera', 'targa bulgara', 'targa spagnola', 'targa austriaca', 'immatricolat all\'estero', 'immatricolato all\'estero') ? 'estero'
              : L.ce(x, ' buca', 'tombino', 'cinghiale', ' cervo', 'animale', 'ghiaccio', 'olio sulla strada', 'sono uscito di strada', 'sono uscita di strada', 'da solo contro', 'da sola contro') ? 'nessuno'
                : L.ce(x, 'tamponat', 'constatazione', ' cai ', ' cid ', 'l\'altro', 'l\'altra', 'altra auto', 'altra macchina', 'un\'auto', 'una macchina', 'un furgone', 'un camion', 'una moto', 'scontro', 'mi ha urtato', 'mi hanno urtato', 'mi e venuto addosso', 'mi ha preso') ? 'assicurato' : null;
    metti('altro_veicolo', altro, 'L\'altro veicolo', ALTRI[altro]);

    // dove
    if (L.ce(x, 'all\'estero', 'in francia', 'in germania', 'in spagna', 'in austria', 'in svizzera', 'in croazia', 'in slovenia', 'in grecia', 'in portogallo', 'in olanda', 'in belgio')) metti('dove', 'estero', 'Dove', 'all\'estero');

    // i danni
    const danni = L.ce(x, 'e morto', 'e morta', 'deceduto', 'deceduta', 'ha perso la vita', 'e mancato', 'e mancata') ? 'decesso'
      : L.ce(x, 'ricover', 'frattur', 'operat', 'rotto la gamba', 'rotto il braccio', 'rotta la gamba', 'rotto il bacino', 'trauma cranico', 'rianimazione', 'in coma', 'invalidit') ? 'gravi'
        : L.ce(x, 'nessun ferito', 'nessuno si e fatto male', 'nessuno e rimasto ferito', 'non mi sono fatto niente', 'non mi sono fatta niente', 'solo danni', 'solo la macchina') ? 'cose'
          : L.ce(x, 'colpo di frusta', 'contusion', 'ferit', 'male al collo', 'dolore al collo', 'mal di schiena', 'pronto soccorso', 'cervical', 'lesion', 'punti di sutura', 'collare') ? 'lievi'
            : L.ce(x, 'paraurti', 'fiancata', 'carrozzer', 'ammaccat', 'graffi', 'specchietto', 'portiera', 'danni alla macchina', 'danni all\'auto', 'danni alla moto', 'cofano', 'fanale', 'lunotto') ? 'cose' : null;
    metti('danni', danni, 'Danni', DANNI[danni]);

    // la colpa, secondo chi scrive
    if (ruolo === 'conducente') {
      const colpa = L.ce(x, 'colpa mia', 'e stata colpa mia', 'ho tamponato', 'ho sbagliato io', 'non ho visto lo stop', 'sono passato col rosso', 'sono passata col rosso', 'ho torto') ? 'mia'
        : L.ce(x, 'concorso di colpa', 'colpa di tutti e due', 'colpa di entrambi', 'meta per uno', 'cinquanta e cinquanta', 'concorso') ? 'entrambi'
          : L.ce(x, 'mi ha tamponato', 'mi hanno tamponato', 'sono stato tamponato', 'sono stata tamponata', 'colpa sua', 'colpa dell\'altro', 'colpa dell\'altra', 'non ha rispettato', 'non si e fermato allo stop', 'e passato col rosso', 'e passata col rosso', 'mi e venuto addosso', 'mi ha preso', 'mi ha urtato', 'mi hanno urtato', 'ero fermo', 'ero ferma', 'ho ragione') ? 'altro' : null;
      metti('colpa', colpa, 'La colpa', { mia: 'tua', entrambi: 'di tutti e due', altro: 'dell\'altro' }[colpa]);
      if (L.ce(x, 'tamponamento a catena', 'carambola', 'tre macchine', 'tre auto', 'tre veicoli', 'quattro macchine', 'piu macchine', 'piu veicoli')) metti('due_veicoli', false, 'Veicoli', 'più di due');
      const cai = L.ce(x, 'non ha voluto firmare', 'non ha firmato', 'non abbiamo fatto la constatazione', 'senza constatazione', 'nessuna constatazione', 'niente constatazione', 'senza cai', 'senza cid', 'niente cai', 'niente cid', 'non abbiamo firmato') ? 'no'
        : L.ce(x, 'firmato solo io', 'solo io ho firmato', 'firmata solo da me') ? 'uno'
          : L.ce(x, 'firmato la constatazione', 'firmata la constatazione', 'constatazione firmata', 'constatazione amichevole firmata', 'firmato il cai', 'firmato il cid', 'cai firmato', 'cid firmato', 'abbiamo firmato', 'firmato tutti e due', 'firmata da entrambi', 'firmato entrambi', 'firmata da tutti e due') ? 'entrambi' : null;
      metti('cai', cai, 'Constatazione amichevole', { no: 'non firmata', uno: 'firmata da uno solo', entrambi: 'firmata da tutti e due' }[cai]);
    }
    const t = L.siNo(x, ['testimon', 'c\'era gente', 'hanno visto tutto'], ['nessun testimone', 'senza testimoni', 'non ci sono testimoni', 'non c\'erano testimoni', 'nessuno ha visto']);
    metti('testimoni', t, 'Testimoni', t ? 'sì' : 'no');
    const pol = L.siNo(x, ['vigili', 'polizia', 'carabinieri', 'stradale'], ['senza polizia', 'non e venuta la polizia', 'non sono venuti i vigili', 'nessuna pattuglia']);
    metti('polizia', pol, 'Autorità sul posto', pol ? 'sì' : 'no');

    // le date: incidente, richiesta, reclamo
    const date = L.date(x, { oggi: c.oggi });
    const usate = new Set();
    const dataVicino = (parole, prima = 40, dopo = 12) => { const d = date.find((d) => !usate.has(d.i) && L.vicino(x, d.i, parole, prima, dopo)); if (d) usate.add(d.i); return d?.iso; };
    const dr = dataVicino(['reclamo']);
    const drich = dataVicino(['richiesta', 'raccomandata', ' pec', 'ho scritto', 'ho mandato', 'ho chiesto il risarcimento', 'ricevuto la mia']);
    const dinc = dataVicino(['incidente', 'sinistro', 'successo', 'tamponat', 'investit', 'scontro', 'urtat', 'preso', 'addosso', 'scappat']) || date.find((d) => !usate.has(d.i))?.iso;
    if (dinc) metti('data_incidente', dinc, 'Incidente del', L.breve(dinc));
    if (drich) metti('data_richiesta', drich, 'Richiesta arrivata il', L.breve(drich));
    if (dr && drich) metti('data_reclamo', dr, 'Reclamo del', L.breve(dr));

    // la risposta dell'assicurazione
    const risp = L.ce(x, 'mi hanno pagato', 'mi ha pagato', 'ho ricevuto il bonifico', 'ho gia incassato') ? 'pagato'
      : L.ce(x, 'antifrode', 'approfondiment', 'sospetto di frode', 'sospettano una frode') ? 'controlli'
        : L.ce(x, 'altri documenti', 'documenti in piu', 'integrazion') ? 'integrazioni'
          : L.ce(x, 'offerto', 'offerta di', 'mi offrono', 'mi danno solo', 'proposto', 'propongono') ? 'offerta'
            : L.ce(x, 'rifiutat', 'respint', 'non vogliono pagare', 'non vuole pagare', 'non pagano', 'dicono che la colpa', 'contestano', 'hanno detto di no') ? 'rifiuto'
              : L.ce(x, 'non risponde', 'non rispondono', 'non mi ha risposto', 'non mi hanno risposto', 'nessuna risposta', 'non si fa sentire', 'non si fanno sentire', 'nessuna offerta', 'ancora niente', 'non mi hanno ancora risarcito') ? 'nessuna' : null;
    metti('risposta', risp, 'Risposta', RISPOSTE[risp]);

    // gli importi
    const soldi = L.soldi(x);
    const vicinoA = (parole) => soldi.find((s) => L.vicino(x, s.i, parole, 30, 20));
    const off = risp === 'offerta' ? vicinoA(['offert', 'offrono', 'propost', 'propongono', 'danno solo']) : null;
    if (off) metti('importo_offerto', off.euro, 'Offerta', L.euro(off.euro));
    const ric = soldi.find((s) => s !== off && L.vicino(x, s.i, ['preventivo', 'chiesto', 'chiedo', 'danno di', 'danni per', 'fattura', 'spese', 'carrozzier', 'costa', 'riparazione', 'danni da'], 30, 20)) || (soldi.length === 1 && !off ? soldi[0] : null);
    if (ric) metti('importo_richiesto', ric.euro, 'Danno', L.euro(ric.euro));
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    const parti = [];
    if (r.ruolo === 'pedone') parti.push('Un incidente da pedone o ciclista');
    else if (r.ruolo === 'trasportato') parti.push('Un incidente da passeggero');
    else parti.push('Un incidente stradale');
    if (r.altro_veicolo === 'non_identificato') parti.push('con un veicolo scappato');
    else if (r.altro_veicolo === 'estero') parti.push('con un veicolo con targa straniera');
    else if (r.altro_veicolo === 'non_assicurato') parti.push('con un veicolo senza assicurazione');
    if (r.danni) parti.push(`e ${DANNI[r.danni]}`);
    return `${parti.join(' ')}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'ruolo' },
    { id: 'altro_veicolo' },
    { id: 'danni' },
    { id: 'data_incidente', testo: 'In che giorno è successo?', quando: (r) => !r.data_richiesta },
    { id: 'data_richiesta', testo: 'Quando l\'assicurazione ha ricevuto la tua richiesta di risarcimento?', quando: (r) => Boolean(r.risposta) },
  ],

  async scoperte(r, L, c) {
    if (!r.ruolo || !r.altro_veicolo) return [];
    const { valutaIncidente, FONTI } = await import('./regole.js');
    const e = valutaIncidente(r, { oggi: c.oggi });
    const R = FONTI.regole;
    const out = [];
    const punto = (t) => (/[.?!]$/.test(t) ? t : `${t}.`);
    const frasi = (t, n = 2) => (String(t || '').match(/[^.]+\./g) || []).slice(0, n).join('').trim();
    const p = e.procedura;
    if (p) {
      const tono = ['strada', 'colpa_mia', 'fondo_no'].includes(p.id) ? (p.id === 'strada' ? 'info' : 'forse') : 'si';
      out.push({ tono, titolo: punto(p.titolo), testo: frasi(p.testo), fonte: R[{ diretto: 'diretto', ordinaria: 'ordinaria', trasportato: 'trasportato', uci: 'uci', estero: 'estero', fondo: 'fondo', fondo_no: 'fondo', colpa_mia: 'responsabilita', strada: 'custodia' }[p.id]].norma.titolo });
    }
    const off = e.termini.offerta;
    if (off && !['pagato', 'offerta'].includes(r.risposta)) {
      const passato = off.scadenza < c.oggi;
      out.push({ tono: passato ? 'si' : 'info', titolo: passato ? `Il termine per l'offerta è finito il ${L.lungo(off.scadenza)}: puoi sollecitare.` : `L'assicurazione deve fare l'offerta ${L.entro(off.scadenza)}.`, testo: `${off.perche}.`, fonte: R[off.regola]?.norma.titolo || '' });
    } else if (e.verdetto && e.verdetto.titolo !== p?.titolo && !['strada', 'colpa_mia', 'fondo_no'].includes(p?.id)) {
      out.push({ tono: e.verdetto.tono === 'no' ? 'forse' : e.verdetto.tono === 'dato' ? 'info' : e.verdetto.tono, titolo: punto(e.verdetto.titolo), testo: frasi(e.verdetto.testo, 1), fonte: '' });
    }
    const avviso = e.scadenze.find((s) => s.tipo === 'avviso' && !s.scaduta);
    const pr = e.termini.prescrizione;
    if (avviso) out.push({ tono: 'info', titolo: `Avvisa la tua assicurazione ${L.entro(avviso.data)}.`, testo: R.avviso_3_giorni.testo, fonte: R.avviso_3_giorni.norma.titolo });
    else if (pr && !['strada', 'colpa_mia', 'fondo_no'].includes(p?.id)) out.push({ tono: pr.scadenza < c.oggi ? 'forse' : 'info', titolo: pr.scadenza < c.oggi ? `I due anni della prescrizione sono finiti il ${L.lungo(pr.scadenza)}.` : `Due anni per il risarcimento: fino al ${L.lungo(pr.scadenza)}.`, testo: 'Ogni richiesta scritta che arriva all\'assicurazione li fa ripartire.', fonte: R.prescrizione.norma.titolo });
    return out.slice(0, 3);
  },

  esempi: [
    ['il 2 dicembre mi hanno tamponato al semaforo, abbiamo firmato la constatazione amichevole, solo danni al paraurti', { ruolo: 'conducente', altro_veicolo: 'assicurato', colpa: 'altro', cai: 'entrambi', danni: 'cose', data_incidente: 'AAAA-12-02' }],
    ['ho avuto un incidente il 3 settembre, colpo di frusta, la raccomandata con la richiesta e arrivata il 10 settembre e l assicurazione non mi ha risposto', { ruolo: 'conducente', danni: 'lievi', data_incidente: 'AAAA-09-03', data_richiesta: 'AAAA-09-10', risposta: 'nessuna' }],
    ['sono stato investito sulle strisce da una macchina che e scappata, sono andato al pronto soccorso', { ruolo: 'pedone', altro_veicolo: 'non_identificato', danni: 'lievi' }],
    ['un furgone con targa straniera mi ha urtato la fiancata della macchina il 28 novembre', { ruolo: 'conducente', altro_veicolo: 'estero', danni: 'cose', data_incidente: 'AAAA-11-28' }],
    ['ero passeggera nella macchina di mia sorella e c e stato uno scontro, ho una frattura al polso', { ruolo: 'trasportato', danni: 'gravi' }],
    ['la mia auto e stata presa da uno senza assicurazione, danni alla macchina per 2.400 euro di preventivo del carrozziere', { ruolo: 'conducente', altro_veicolo: 'non_assicurato', danni: 'cose', importo_richiesto: 2400 }],
    ['ho chiesto il risarcimento con raccomandata arrivata il 2 ottobre, il preventivo del carrozziere era di 3.400 euro e mi hanno offerto 1.900 euro', { data_richiesta: 'AAAA-10-02', risposta: 'offerta', importo_offerto: 1900, importo_richiesto: 3400 }],
    ['ho fatto un incidente ma e stata colpa mia, ho tamponato una macchina, posso avere qualcosa dalla mia assicurazione', { ruolo: 'conducente', colpa: 'mia' }],
    ['incidente in moto in croazia con una macchina tedesca, mi sono rotto la gamba', { dove: 'estero', danni: 'gravi' }],
    ['l assicurazione dell altro non risponde da tre mesi, il sinistro e del 5 agosto, ho fatto reclamo il 20 novembre', { data_incidente: 'AAAA-08-05', risposta: 'nessuna' }],
  ],
};
