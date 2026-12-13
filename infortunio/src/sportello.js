// «Raccontalo al Polpo» per Infortunio sul lavoro e malattia professionale: dalla frase della persona
// alle risposte del questionario. Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole
// si caricano solo per le scoperte. Mai nomi, codici fiscali, recapiti o diagnosi: solo fatti, date e importi.

const EVENTI = { lavoro: 'mentre lavoravi', itinere: 'nel tragitto casa-lavoro', malattia: 'malattia legata al lavoro' };
const CHI = { dipendente: 'dipendente', collaboratore: 'collaboratore', domestico: 'colf, badante o baby sitter', studente: 'studente' };
const MEZZI = { piedi: 'a piedi o con i mezzi', bici: 'in bicicletta', privato: 'con un mezzo privato' };
const DECISIONI = { riconosciuto: 'ha riconosciuto', respinto: 'ha respinto', fine_temporanea: 'ha chiuso la temporanea', postumi: 'ha valutato i postumi' };

export default {
  strumento: 'infortunio',
  nome: 'Infortunio sul lavoro e malattia professionale',
  chiave: 'infortunio-v1',
  parole: ['infortunio', 'infortunat', ' inail', 'malattia professionale', 'malattie professionali', 'malattia da lavoro', 'malattia causata dal lavoro', 'mi sono fatto male al lavoro', 'mi sono fatta male al lavoro', 'mi sono fatto male sul lavoro', 'mi sono fatta male sul lavoro', 'mi sono fatto male lavorando', 'mi sono fatta male lavorando', 'mi sono infortunat', 'caduto al lavoro', 'caduta al lavoro', 'caduto dalla scala', 'caduta dalla scala', 'caduto dal ponteggio', 'in cantiere', 'sul posto di lavoro', 'andando al lavoro', 'tornando dal lavoro', 'mentre andavo al lavoro', 'mentre tornavo dal lavoro', 'tragitto casa', 'in itinere', 'danno biologico', 'postumi', 'indennita di temporanea', ' temporanea', 'alternanza scuola', 'scuola lavoro', 'scuola-lavoro', ' pcto', 'ipoacusia', 'sordita da rumore', 'asbestosi', 'mesotelioma', 'silicosi', 'tunnel carpale', 'giorni di prognosi'],
  peso: 2,

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === null || v === undefined) return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };

    // che cosa è successo
    const ev = L.ce(x, 'malattia professionale', 'malattie professionali', 'malattia da lavoro', 'malattia causata dal lavoro', 'ipoacusia', 'sordita', 'asbestosi', 'mesotelioma', 'silicosi', 'tunnel carpale', 'per colpa del lavoro mi', 'a forza di sollevare', 'per il rumore')
      ? 'malattia'
      : L.ce(x, 'andando al lavoro', 'tornando dal lavoro', 'tornando a casa dal lavoro', 'mentre andavo al lavoro', 'mentre tornavo dal lavoro', 'tragitto', 'in itinere', 'per andare al lavoro', 'per andare in azienda', 'uscito dal lavoro', 'uscita dal lavoro', 'per andare a scuola lavoro', 'per andare all\'azienda')
        ? 'itinere'
        : L.ce(x, 'infortunio', 'infortunat', 'al lavoro', 'sul lavoro', 'lavorando', 'in cantiere', 'in fabbrica', 'in magazzino', 'in reparto', 'in ufficio', 'dalla scala', 'dal ponteggio', 'mi sono fatt', 'mi sono tagliat', 'scivolat', 'caduto', 'caduta')
          ? 'lavoro' : null;
    metti('tipo_evento', ev, 'Che cosa', EVENTI[ev]);

    // chi sei
    const chi = L.ce(x, 'alternanza', 'scuola lavoro', 'scuola-lavoro', ' pcto', 'studente', 'studentessa', 'stage della scuola', 'tirocinio della scuola')
      ? 'studente'
      : L.ce(x, ' colf', 'badante', 'baby sitter', 'babysitter', 'lavoro domestico', 'collaboratrice domestica', 'assistente familiare', 'la signora che assisto', 'la famiglia dove lavoro')
        ? 'domestico'
        : L.ce(x, 'co.co.co', 'cococo', 'collaborazione coordinata', 'sono collaboratore', 'sono collaboratrice', 'contratto di collaborazione')
          ? 'collaboratore'
          : L.ce(x, 'dipendente', 'operaio', 'operaia', 'impiegat', 'apprendista', 'magazzinier', 'muratore', 'commess', 'il mio datore', 'il mio capo', 'la ditta', 'l\'azienda', 'in fabbrica', 'in cantiere', 'tempo indeterminato', 'tempo determinato', 'busta paga', 'stipendio')
            ? 'dipendente' : null;
    metti('chi', chi, 'Lavoro', CHI[chi]);

    // il tragitto
    if (ev === 'itinere') {
      const mezzo = L.ce(x, 'in bici', 'bicicletta') ? 'bici'
        : L.ce(x, 'in macchina', 'in auto', 'in moto', 'scooter', 'motorino', 'monopattino', 'con la mia auto', 'con la macchina') ? 'privato'
          : L.ce(x, 'a piedi', 'autobus', 'in metro', ' tram', 'sulle strisce', 'alla fermata') ? 'piedi' : null;
      metti('mezzo', mezzo, 'Mezzo', MEZZI[mezzo]);
      if (chi === 'studente' && L.ce(x, 'alternanza', 'scuola lavoro', 'scuola-lavoro', ' pcto', 'stage')) metti('scuola_lavoro', true, 'Tragitto', 'verso la formazione scuola-lavoro');
    }

    // prognosi
    const pm = x.match(/ (\d{1,3}) giorni di prognosi/) || x.match(/ prognosi di (\d{1,3}) giorni/) || x.match(/ prognosi (\d{1,3}) giorni/);
    if (pm && ev !== 'malattia') metti('prognosi_giorni', Number(pm[1]), 'Prognosi', `${pm[1]} giorni`);

    // la decisione dell'INAIL
    const dec = !L.ce(x, ' inail') ? null
      : L.ce(x, 'percentuale', 'postumi', 'danno biologico', 'per cento', '%') ? 'postumi'
        : L.ce(x, 'respint', 'rifiutat', 'non riconosc', 'non e un infortunio', 'non e infortunio', 'hanno negato', 'ha negato', 'dice che non') ? 'respinto'
          : L.ce(x, 'chiuso la temporanea', 'chiuso l\'infortunio', 'dichiarato guarit', 'mi ha mandato a lavorare', 'rimandato al lavoro', 'tornare al lavoro anche se') ? 'fine_temporanea'
            : L.ce(x, 'mi paga', 'mi sta pagando', 'mi ha riconosciuto', 'ha riconosciuto') ? 'riconosciuto' : null;
    metti('decisione', dec, 'L\'INAIL', DECISIONI[dec]);
    if (dec === 'postumi') {
      const gm = x.match(/ (\d{1,2})(?: ?%| per cento)/);
      if (gm) metti('grado', Number(gm[1]), 'Percentuale', `${gm[1]}%`);
    }

    // le date
    const date = L.date(x, { oggi: c.oggi });
    const usate = new Set();
    const dataVicino = (lista, parole, prima = 40, dopo = 12) => { const d = lista.find((d) => !usate.has(d.i) && L.vicino(x, d.i, parole, prima, dopo)); if (d) usate.add(d.i); return d?.iso; };
    const future = L.date(x, { oggi: c.oggi, futuro: true });
    let fine = dataVicino(future, ['fino al', 'fino a ', 'a casa fino', 'prognosi fino'], 20, 4);
    const ddec = dec && dec !== 'riconosciuto' ? dataVicino(date, ['lettera', 'comunicazione', 'ricevuto', 'mi e arrivat', 'mi ha scritto', 'risposta']) : null;
    const dev = dataVicino(date, ['infortunio', 'caduto', 'caduta', 'successo', 'mi sono fatt', 'scivolat', 'tagliat', 'incidente', 'diagnos', 'malattia', 'investit', 'andando', 'tornando']) || date.find((d) => !usate.has(d.i))?.iso;
    if (dev) metti('data_evento', dev, ev === 'malattia' ? 'Manifestata il' : 'Successo il', L.breve(dev));
    if (fine && dev && fine <= dev) fine = L.iso(L.piuMesi(L.daIso(fine), 12));
    if (fine && fine > (dev || '')) metti('fine_inabilita', fine, 'A casa fino al', L.breve(fine));
    if (ddec) metti('data_decisione', ddec, 'Lettera INAIL del', L.breve(ddec));

    // la paga
    const soldi = L.soldi(x);
    const s = soldi.find((s) => L.vicino(x, s.i, ['stipendio', 'prendo', 'guadagno', 'al mese', 'busta paga', 'netti', 'lordi'], 30, 20));
    if (s && chi !== 'studente') { metti('tipo_paga', 'mensile', 'Paga', 'mensile'); metti('paga_mensile', s.euro, 'Stipendio', L.euro(s.euro)); }
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    const chi = r.chi ? ` (${CHI[r.chi]})` : '';
    if (r.tipo_evento === 'malattia') return `Una malattia che può dipendere dal lavoro${chi}.`;
    if (r.tipo_evento === 'itinere') return `Un infortunio nel tragitto tra casa e lavoro${r.mezzo ? `, ${MEZZI[r.mezzo]}` : ''}${chi}.`;
    return `Un infortunio sul lavoro${chi}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'tipo_evento' },
    { id: 'chi' },
    { id: 'data_evento', testo: 'In che giorno è successo?' },
    { id: 'mezzo', quando: (r) => r.tipo_evento === 'itinere' },
    { id: 'data_decisione', quando: (r) => ['respinto', 'fine_temporanea', 'postumi'].includes(r.decisione) },
  ],

  async scoperte(r, L, c) {
    if (!r.tipo_evento || !r.chi) return [];
    const { valutaInfortunio, FONTI } = await import('./regole.js');
    const e = valutaInfortunio(r, { oggi: c.oggi });
    const R = FONTI.regole;
    const out = [];
    const punto = (t) => (/[.?!]$/.test(t) ? t : `${t}.`);
    const prima = (t) => (String(t || '').match(/[^.]+\./) || [''])[0].trim();
    const v = e.verdetto;
    if (v && v.tono !== 'dato') out.push({ tono: v.tono === 'no' ? 'forse' : v.tono, titolo: punto(v.titolo), testo: prima(v.testo), fonte: '' });
    const opp = e.scadenze.find((s) => s.regola === 'opposizione' && s.tipo === 'tuo' && !s.scaduta);
    const den = e.scadenze.find((s) => ['denuncia', 'denuncia_malattia', 'colf_denuncia'].includes(s.regola));
    const pr = e.scadenze.find((s) => s.regola === 'prescrizione');
    if (opp && !/opposizione/.test(v?.titolo || '')) out.push({ tono: 'si', titolo: `Opposizione all'INAIL ${L.entro(opp.data)}.`, testo: prima(R.opposizione.testo), fonte: R.opposizione.norma.titolo });
    if (r.tipo_evento === 'malattia' && r.data_evento) {
      const av = e.scadenze.find((s) => s.regola === 'avviso_malattia');
      if (av) out.push({ tono: av.scaduta ? 'forse' : 'info', titolo: av.scaduta ? `I 15 giorni per avvisare il datore sono finiti il ${L.lungo(av.data)}.` : `Comunica la malattia al datore ${L.entro(av.data)}.`, testo: R.avviso_malattia.testo, fonte: R.avviso_malattia.norma.titolo });
    } else if (den) out.push({ tono: 'info', titolo: `La denuncia all'INAIL va fatta ${L.entro(den.data)}.`, testo: prima(R.denuncia_tua.testo), fonte: R.denuncia.norma.titolo });
    else if (!r.data_evento) out.push({ tono: 'info', titolo: 'Avvisa subito il datore e fatti fare il certificato.', testo: prima(R.avviso_datore.testo), fonte: R.avviso_datore.norma.titolo });
    if (pr && out.length < 3) out.push({ tono: pr.scaduta ? 'forse' : 'info', titolo: `Tre anni per le prestazioni INAIL: fino al ${L.lungo(pr.data)}.`, testo: 'Mentre l\'INAIL esamina la pratica, la prescrizione è sospesa.', fonte: R.prescrizione.norma.titolo });
    return out.slice(0, 3);
  },

  esempi: [
    ['il 3 dicembre sono caduto dalla scala in magazzino, ho 25 giorni di prognosi, sono operaio', { tipo_evento: 'lavoro', chi: 'dipendente', data_evento: 'AAAA-12-03', prognosi_giorni: 25 }],
    ['mi sono fatta male al lavoro ieri, mi sono tagliata la mano in cucina al ristorante, il mio datore dice di non dire niente all inail', { tipo_evento: 'lavoro', chi: 'dipendente' }],
    ['il 20 novembre andando al lavoro in bici una macchina mi ha fatto cadere, e infortunio in itinere?', { tipo_evento: 'itinere', mezzo: 'bici', data_evento: 'AAAA-11-20' }],
    ['faccio la badante, il 10 dicembre alzando la signora mi sono fatta male alla schiena, chi paga i primi giorni? infortunio', { tipo_evento: 'lavoro', chi: 'domestico', data_evento: 'AAAA-12-10' }],
    ['lavoro da vent anni in fabbrica col rumore, mi hanno diagnosticato una ipoacusia il 5 ottobre, e malattia professionale?', { tipo_evento: 'malattia', chi: 'dipendente', data_evento: 'AAAA-10-05' }],
    ['l inail mi ha dato il 4 per cento di danno biologico, la lettera mi e arrivata il 25 novembre, il mio medico dice almeno 8', { decisione: 'postumi', grado: 4, data_decisione: 'AAAA-11-25' }],
    ['mio figlio fa alternanza scuola lavoro, e caduto con il motorino il 9 dicembre mentre andava all azienda, tragitto coperto dall inail?', { tipo_evento: 'itinere', chi: 'studente', mezzo: 'privato', scuola_lavoro: true, data_evento: 'AAAA-12-09' }],
    ['infortunio in cantiere il 2 dicembre, sono a casa fino al 15 gennaio, prendo 1.800 euro al mese di stipendio, quanto mi paga l inail', { tipo_evento: 'lavoro', chi: 'dipendente', data_evento: 'AAAA-12-02', tipo_paga: 'mensile', paga_mensile: 1800 }],
    ['l inail ha respinto la mia domanda, dice che non e un infortunio sul lavoro, la comunicazione l ho ricevuta il 30 novembre', { tipo_evento: 'lavoro', decisione: 'respinto', data_decisione: 'AAAA-11-30' }],
    ['sono collaboratore con contratto di collaborazione e mi sono infortunato guidando per lavoro', { tipo_evento: 'lavoro', chi: 'collaboratore' }],
  ],
};
