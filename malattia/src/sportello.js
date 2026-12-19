// «Raccontalo al Polpo» per Malattia: visite fiscali e stipendio: dalla frase della persona alle risposte del
// questionario. Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per
// le scoperte. Mai nomi, recapiti o diagnosi: solo fatti, date e importi.

const TEMI = { adesso: 'sono malato', visita: 'visita fiscale', comporto: 'giorni di posto conservato', grave: 'malattia seria o terapie', ferie: 'malattia in ferie', estero: 'malattia all\'estero', figlio: 'figlio malato', rifiuto: 'l\'INPS non paga' };
const CHI = { privato: 'dipendente privato', pubblico: 'dipendente pubblico', domestico: 'colf o badante', separata: 'Gestione separata', autonomo: 'autonomo', cessato: 'senza lavoro da poco' };
const CAT = { operaio: 'operaio', impiegato: 'impiegato', esercizi: 'bar, ristorante o pasticceria', industria: 'quadro o dirigente' };
const MOTIVI = { medica: 'dal medico o in ospedale', casa: 'ero in casa', indirizzo: 'indirizzo sbagliato' };
const MESI_PAROLE = { due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8 };

export default {
  strumento: 'malattia',
  nome: 'Malattia: visite fiscali e stipendio',
  chiave: 'malattia-v1',
  parole: [
    'visita fiscale', 'visite fiscali', 'medico fiscale', 'controllo fiscale', 'reperibilita per malattia', 'reperibile per malattia', 'fasce di reperibilita', 'orari di reperibilita', 'visita di controllo inps', 'visita di controllo dell\'inps', 'visita di controllo dell inps',
    'certificato di malattia', 'certificato malattia', 'in malattia', ' mutua ', 'giorni di malattia', 'giorno di malattia', 'indennita di malattia', 'indennita malattia', 'pagata la malattia', 'pagano la malattia', 'paga la malattia', 'pagare la malattia', 'pagato la malattia', 'malattia pagata', 'per la malattia', 'assenza per malattia', 'assente per malattia', 'assenze per malattia', 'prolungare la malattia', 'ricaduta',
    'comporto', 'conservazione del posto', 'aspettativa', 'troppa malattia',
    'influenza', 'febbre', 'bronchite', 'non posso andare al lavoro', 'non riesco ad andare al lavoro', 'non vado al lavoro', 'a casa dal lavoro', 'convalescenza',
    'chemio', 'radioterapia', 'salvavita', 'terapie oncologiche', '10 ore di permesso', 'dieci ore di permesso', 'congedo di 24 mesi', 'legge 106',
    'ammalato in ferie', 'ammalata in ferie', 'ammalato durante le ferie', 'ammalata durante le ferie', 'ammalato mentre ero in ferie', 'ammalata mentre ero in ferie', 'malattia in ferie', 'malattia durante le ferie', 'malato in ferie', 'malata in ferie',
    'malattia del bambino', 'malattia del figlio', 'malattia bambino', 'malattia figlio', 'figlio malato', 'figlia malata', 'bambino malato', 'bambina malata',
  ],
  peso: 2,

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === null || v === undefined) return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };
    const male = L.ce(x, 'malat', 'malattia', 'influenza', 'febbre', 'bronchite');

    const figlio = male && L.ce(x, 'mio figlio', 'mia figlia', 'il bambino', 'la bambina', 'il bimbo', 'la bimba', 'i miei figli', 'malattia del figlio', 'malattia bambino', 'malattia del bambino', 'figlio malato', 'figlia malata', 'bambino malato', 'bambina malata');
    const tema = L.ce(x, 'inps non mi paga', 'inps non ha pagato', 'inps non mi ha pagato', 'inps mi ha rifiutato', 'inps mi ha respinto', 'inps ha respinto', 'inps dice di no', 'respinto la malattia', 'negato la malattia', 'non mi riconosce la malattia', 'ricorso all\'inps', 'ricorso all inps') ? 'rifiuto'
      : L.ce(x, 'visita fiscale', 'visite fiscali', 'medico fiscale', 'controllo fiscale', 'reperibilita', 'reperibile', 'visita di controllo', 'non mi hanno trovat', 'non mi ha trovat') ? 'visita'
        : L.ce(x, 'comporto', 'posto conservato', 'conservazione del posto', 'aspettativa', 'troppa malattia', 'troppi giorni di malattia', 'perdere il posto', 'perdo il posto', 'licenziarmi') ? 'comporto'
          : L.ce(x, 'chemio', 'radioterapia', 'salvavita', 'oncologic', 'tumore', '10 ore di permesso', 'dieci ore di permesso', 'congedo di 24 mesi', 'legge 106', 'sclerosi', 'dialisi') ? 'grave'
            : figlio ? 'figlio'
              : male && L.ce(x, 'in ferie', 'durante le ferie', 'le ferie') ? 'ferie'
                : male && L.ce(x, 'all\'estero', 'all estero', 'in spagna', 'in francia', 'in germania', 'in grecia', 'in croazia', 'in albania', 'in romania', 'in marocco', 'in egitto', 'in tunisia', 'in svizzera', 'negli stati uniti', 'in brasile') ? 'estero'
                  : male || L.ce(x, ' mutua ', 'certificato', 'non vado al lavoro', 'non posso andare al lavoro', 'non riesco ad andare al lavoro', 'a casa dal lavoro', 'convalescenza', 'ricaduta') ? 'adesso' : null;
    metti('tema', tema, 'Che cosa', TEMI[tema]);

    const chi = L.ce(x, ' colf', 'badante', 'baby sitter', 'babysitter', 'lavoro domestico', 'la famiglia dove lavoro', 'la signora che assisto') ? 'domestico'
      : L.ce(x, 'statale', 'dipendente pubblic', 'impiegato pubblic', 'impiegata pubblic', 'insegnante', 'sono maestra', 'docente', 'bidell', 'personale ata', 'lavoro in comune', 'lavoro al comune', 'ministero', 'infermier', 'agenzia delle entrate', 'pubblico impiego') ? 'pubblico'
        : L.ce(x, 'gestione separata', 'co.co.co', 'cococo', 'collaborazione coordinata', 'sono collaboratrice', 'sono collaboratore') ? 'separata'
          : L.ce(x, 'sono artigian', 'sono commerciant', 'ho un negozio', 'coltivatore diretto', 'sono idraulic', 'sono elettricist') ? 'autonomo'
            : L.ce(x, 'ho perso il lavoro', 'sono disoccupat', 'contratto e finito', 'mi e scaduto il contratto') ? 'cessato'
              : L.ce(x, 'operai', 'impiegat', 'commess', 'magazzinier', 'camerier', 'cuoco', 'cuoca', 'barista', 'apprendista', 'in fabbrica', 'la ditta', 'azienda', 'il mio datore', 'il datore', 'il mio capo', 'supermercato', 'tempo determinato', 'tempo indeterminato', 'metalmeccanic', 'lavoro in un bar', 'ristorante', 'pasticceria', 'sono quadro', 'sono dirigente', 'ccnl') ? 'privato' : null;
    metti('chi', chi, 'Lavoro', CHI[chi]);
    if ((chi === 'privato' || chi === 'cessato') && !['ferie', 'figlio'].includes(tema)) {
      const cat = L.ce(x, 'camerier', 'barista', 'lavoro in un bar', 'ristorante', 'pasticceria', 'cuoco', 'cuoca') ? 'esercizi'
        : L.ce(x, 'sono quadro', 'sono dirigente', 'impiegato in fabbrica', 'impiegata in fabbrica', 'impiegato metalmeccanic', 'impiegata metalmeccanic') ? 'industria'
          : L.ce(x, 'operai', 'magazzinier', 'in fabbrica', 'muratore') ? 'operaio'
            : L.ce(x, 'impiegat', 'commess') ? 'impiegato' : null;
      metti('categoria', cat, 'Gruppo', CAT[cat]);
      if (['adesso', 'grave'].includes(tema) && cat !== 'industria') {
        const con = L.ce(x, 'tempo indeterminato') ? 'indeterminato' : L.ce(x, 'tempo determinato', 'contratto a termine', 'stagionale') ? 'termine' : null;
        metti('contratto', con, 'Contratto', con === 'termine' ? 'a termine' : 'a tempo indeterminato');
      }
    }

    // le date: «dal 3 al 14 dicembre», «dal 5 dicembre», «fino al 20 dicembre», «da ieri», «da 5 mesi»
    const oggi = L.iso(L.oggiDi(c.oggi));
    const passate = L.date(x, { oggi: c.oggi });
    const avanti = L.date(x, { oggi: c.oggi, futuro: true });
    const conPrefisso = (lista, re) => lista.find((d) => re.test(x.slice(Math.max(0, d.i - 10), d.i + 5)));
    let inizio = null, fine = null;
    if (['adesso', 'visita', 'comporto', 'grave', 'ferie', 'rifiuto'].includes(tema)) {
      const intervallo = x.match(/ dal (\d{1,2}) (?:al|fino al) (\d{1,2}) (gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)/);
      const d0 = conPrefisso(passate, / (dal|dall'|da) ?/), d1 = conPrefisso(avanti, / (al|all'|fino al) /);
      if (intervallo) {
        const u = L.date(` ${intervallo[1]} ${intervallo[3]} `, { oggi: c.oggi })[0], w = L.date(` ${intervallo[2]} ${intervallo[3]} `, { oggi: c.oggi, futuro: true })[0];
        inizio = u?.iso || null; fine = w?.iso || null;
      } else {
        inizio = d0?.iso || null;
        if (d1 && d1.iso !== inizio) fine = d1.iso;
      }
      if (!inizio && L.ce(x, 'da ieri', 'ieri mi sono ammalat', 'mi sono ammalato ieri', 'mi sono ammalata ieri')) inizio = L.iso(L.piuGiorni(c.oggi, -1));
      if (!inizio && tema === 'adesso' && L.ce(x, 'da oggi', 'da stamattina', 'mi sono svegliat')) inizio = oggi;
      const mesi = x.match(/ da (\d{1,2}|due|tre|quattro|cinque|sei|sette|otto) mesi /);
      if (!inizio && mesi && ['comporto', 'grave', 'adesso'].includes(tema)) inizio = L.iso(L.piuMesi(c.oggi, -(MESI_PAROLE[mesi[1]] || Number(mesi[1]))));
      if (!inizio && tema === 'ferie' && passate.length === 1) inizio = passate[0].iso;
      if (inizio && inizio > oggi) inizio = null;
      metti('data_inizio', inizio, 'Malato dal', inizio ? L.lungo(inizio) : '');
      const pr = x.match(/ (\d{1,3}) giorni di (?:malattia|prognosi|mutua|riposo)/);
      if (!fine && inizio && pr && tema === 'adesso') fine = L.iso(L.piuGiorni(inizio, Number(pr[1]) - 1));
      if (fine && inizio && fine < inizio) fine = null;
      if (tema !== 'rifiuto') metti('fine_prognosi', fine, 'Fino al', fine ? L.lungo(fine) : '');
    }
    const libera = passate.find((d) => d.iso !== inizio && d.iso !== fine && d.iso <= oggi);

    if (tema === 'adesso' && L.ce(x, 'non ho il certificato', 'senza certificato', 'non ho ancora il certificato', 'non trovo il medico', 'il medico non risponde')) metti('certificato_tipo', 'nessuno', 'Certificato', 'non ancora');

    // la visita fiscale
    if (tema === 'visita') {
      if (L.ce(x, 'non mi hanno trovat', 'non mi ha trovat', 'non ero in casa', 'non ero a casa', 'ero uscit', 'non c\'ero', 'ero fuori', 'ero dal medico', 'ero al pronto soccorso', 'ero in farmacia', 'assente alla visita', 'citofono', 'non ho sentito')) {
        const due = L.ce(x, 'seconda volta', 'due volte');
        metti('assenze', due ? '2' : '1', 'Assenze', due ? 'due' : 'una');
        const m = L.ce(x, 'dal medico', 'pronto soccorso', 'in ospedale', 'fare un esame', 'fare una visita', 'fare le analisi', 'fare una radiografia', 'dallo specialista') ? 'medica'
          : L.ce(x, 'citofono', 'non ho sentito', 'dormivo') ? 'casa'
            : L.ce(x, 'indirizzo sbagliat', 'indirizzo errat') ? 'indirizzo' : null;
        metti('motivo', m, 'Motivo', MOTIVI[m]);
        metti('data_visita', libera?.iso, 'Visita', libera ? L.lungo(libera.iso) : '');
      }
      if (L.ce(x, 'salvavita', 'chemio')) metti('esenzione', 'salvavita', 'Esenzione', 'terapie salvavita');
    }

    // i giorni di comporto
    if (tema === 'comporto') {
      const lim = x.match(/ comporto (?:e |di |del contratto e |del mio contratto e )*(\d{2,4}) giorni/) || x.match(/ (\d{2,4}) giorni di comporto/);
      const fatti = x.match(/ (?:gia fatto|ho fatto|avevo fatto) (\d{1,3}) giorni/);
      if (lim && chi !== 'domestico') metti('comporto_limite', Number(lim[1]), 'Limite', `${lim[1]} giorni`);
      if (fatti) metti('comporto_fatti', Number(fatti[1]), 'Già fatti', `${fatti[1]} giorni`);
    }

    // le malattie serie: solo il tipo, mai la diagnosi
    if (tema === 'grave') {
      const tipo = L.ce(x, 'chemio', 'radioterapia', 'oncologic', 'tumore') ? 'oncologica' : L.ce(x, 'sclerosi', 'dialisi', 'cronic', 'invalidant') ? 'cronica' : null;
      metti('malattia_tipo', tipo, 'Tipo', tipo === 'oncologica' ? 'oncologica' : 'invalidante o cronica');
      const inv = x.match(/ (\d{2,3}) ?(?:%|per cento)/) || x.match(/ invalid\w* (?:al |del |all'|dell')?(\d{2,3}) /);
      if (inv && Number(inv[1]) <= 100) metti('invalidita', Number(inv[1]), 'Invalidità', `${inv[1]}%`);
    }

    if (tema === 'figlio') {
      const e = L.eta(x), m = x.match(/ di (\d{1,2}) mesi /);
      if (e !== null && e < 18) metti('figlio_eta', e, 'Età', e === 1 ? '1 anno' : `${e} anni`);
      else if (m && Number(m[1]) < 36) metti('figlio_eta', Math.floor(Number(m[1]) / 12), 'Età', `${m[1]} mesi`);
    }
    if (tema === 'estero') {
      const dove = L.ce(x, 'spagna', 'francia', 'germania', 'grecia', 'romania', 'svizzera', 'croazia', 'portogallo', 'austria', 'polonia', 'olanda', 'belgio', 'norvegia') ? 'ue'
        : L.ce(x, 'albania', 'argentina', 'brasile', 'serbia', 'tunisia', 'turchia', 'canada', 'uruguay', 'venezuela', 'bosnia', 'kosovo', 'montenegro') ? 'convenzione'
          : L.ce(x, 'marocco', 'egitto', 'stati uniti', 'thailandia', 'giappone', 'senegal') ? 'altro' : null;
      metti('estero_dove', dove, 'Paese', { ue: 'Europa', convenzione: 'con un accordo con l\'Italia', altro: 'senza accordo' }[dove]);
    }
    if (tema === 'rifiuto') metti('data_rifiuto', libera?.iso, 'No ricevuto', libera ? L.lungo(libera.iso) : '');

    // la paga mensile, se serve alla stima
    if (['adesso', 'grave'].includes(tema) && !['pubblico', 'separata', 'autonomo'].includes(chi) && L.ce(x, 'al mese', 'stipendio', 'guadagno', 'prendo', 'lordi')) {
      const s = L.soldi(x).map((y) => y.euro).find((n) => n >= 300 && n <= 15000);
      metti('paga_mensile', s, 'Paga', s ? L.euro(s) : '');
    }
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    const di = r.data_inizio ? ` dal ${L.lungo(r.data_inizio)}` : '';
    if (r.tema === 'visita') return r.assenze ? 'Non ti hanno trovato alla visita fiscale: vediamo se il motivo ti giustifica.' : 'Ti dico gli orari delle visite fiscali e quando puoi uscire.';
    if (r.tema === 'comporto') return `Malattia lunga${di}: conto i giorni prima che il posto sia a rischio.`;
    if (r.tema === 'grave') return 'Malattia seria o terapie: guardo congedo, permessi ed esenzioni.';
    if (r.tema === 'figlio') return 'Tuo figlio è malato: guardo quanti giorni puoi stare a casa.';
    if (r.tema === 'ferie') return 'Malattia durante le ferie: i giorni si possono recuperare.';
    if (r.tema === 'estero') return 'Malattia all\'estero: ti dico che certificato serve e a chi mandarlo.';
    if (r.tema === 'rifiuto') return 'L\'INPS non paga la malattia: calcolo il termine per il ricorso.';
    return `Sei in malattia${di}: cosa fare, quando restare in casa, quanto prendi.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'tema', scelte: [['adesso', 'Sono malato: cosa faccio e quanto prendo'], ['visita', 'La visita fiscale'], ['comporto', 'Assenza lunga: rischio il posto?'], ['grave', 'Malattia seria o terapie'], ['ferie', 'Malato durante le ferie'], ['figlio', 'È malato mio figlio'], ['rifiuto', 'L\'INPS non mi paga']] },
    { id: 'chi' },
    { id: 'motivo', quando: (r) => r.tema === 'visita' && Number(r.assenze) > 0 },
    { id: 'data_rifiuto', quando: (r) => r.tema === 'rifiuto' && !['pubblico', 'domestico', 'autonomo'].includes(r.chi) && r.categoria !== 'industria' },
  ],

  async scoperte(r, L, c) {
    if (!r.tema || !r.chi) return [];
    const { valutaMalattia, FONTI } = await import('./regole.js');
    const e = valutaMalattia(r, { oggi: c.oggi });
    const R = FONTI.regole;
    const out = [];
    const punto = (t) => (/[.?!]$/.test(t) ? t : `${t}.`);
    const prima = (t) => (String(t || '').match(/^.*?[.!?](?= [A-ZÈ]|$)/) || [''])[0];
    const tono = (t) => ({ si: 'si', no: 'forse', forse: 'forse' }[t] || 'info');
    const paga = { domestico: 'colf_paga', pubblico: 'pubblico_10', separata: 'importi_anno', autonomo: 'autonomi', cessato: 'disoccupati' }[r.chi] || (r.categoria === 'industria' ? 'esclusi' : 'indennita');
    const id = { adesso: paga, visita: r.assenze ? 'giustificati' : r.chi === 'pubblico' ? 'fasce_pubblico' : 'fasce', comporto: r.chi === 'domestico' ? 'colf_posto' : 'comporto', grave: 'congedo_24', ferie: 'ferie', estero: 'estero_ue', figlio: r.chi === 'domestico' ? 'figlio_domestico' : 'figlio', rifiuto: 'ricorso' }[r.tema];
    out.push({ tono: tono(e.verdetto.tono), titolo: punto(e.verdetto.titolo), testo: prima(e.verdetto.testo), fonte: R[id].norma.titolo });
    const s = e.scadenze.find((x) => !x.scaduta && !['rientro', 'prescrizione'].includes(x.regola));
    if (s && !out[0].titolo.includes(L.lungo(s.data))) out.push({ tono: 'info', titolo: `${s.titolo}: ${L.lungo(s.data)}.`, testo: prima(s.testo), fonte: R[s.regola].norma.titolo });
    const v = e.voci.find((x) => ['si', 'no'].includes(x.esito) && x.titolo !== e.verdetto.titolo);
    if (v) out.push({ tono: tono(v.esito), titolo: punto(v.titolo), testo: prima(v.spiegazione), fonte: '' });
    if (e.reperibilita?.obbligo === 'si' && !['visita', 'comporto'].includes(r.tema)) { const f = r.chi === 'pubblico' ? 'fasce_pubblico' : 'fasce'; out.push({ tono: 'info', titolo: 'In casa dalle 10 alle 12 e dalle 17 alle 19.', testo: 'Tutti i giorni del certificato, anche sabato, domenica e festivi.', fonte: R[f].norma.titolo }); }
    return out.slice(0, 3);
  },

  esempi: [
    ['ho l influenza da ieri, sono operaio, cosa devo fare per la malattia e quanto mi pagano?', { tema: 'adesso', chi: 'privato', categoria: 'operaio', data_inizio: 'AAAA-12-05' }],
    ['sono in malattia dal 3 al 14 dicembre, faccio la commessa e prendo 1.500 euro al mese', { tema: 'adesso', chi: 'privato', categoria: 'impiegato', data_inizio: 'AAAA-12-03', fine_prognosi: 'AAAA-12-14', paga_mensile: 1500 }],
    ['e passata la visita fiscale e non ero in casa, ero dal medico. lavoro in un supermercato', { tema: 'visita', chi: 'privato', assenze: '1', motivo: 'medica' }],
    ['a che ora passa il medico fiscale? sono un insegnante', { tema: 'visita', chi: 'pubblico' }],
    ['sono a casa in malattia da 5 mesi, l azienda puo licenziarmi? il comporto e 180 giorni', { tema: 'comporto', chi: 'privato', comporto_limite: 180 }],
    ['faccio la chemio e ho il 100 per cento di invalidita, sono impiegata, quanti permessi ho dal lavoro?', { tema: 'grave', chi: 'privato', malattia_tipo: 'oncologica', invalidita: 100 }],
    ['mi sono ammalata durante le ferie, perdo i giorni? lavoro in comune', { tema: 'ferie', chi: 'pubblico' }],
    ['mio figlio di 6 anni ha la febbre, posso stare a casa dal lavoro? sono operaia', { tema: 'figlio', chi: 'privato', figlio_eta: 6 }],
    ['sono badante e ho la bronchite, la famiglia mi deve pagare i giorni di malattia?', { tema: 'adesso', chi: 'domestico' }],
    ['sono in vacanza in spagna con la febbre alta, che certificato di malattia devo mandare al datore?', { tema: 'estero', estero_dove: 'ue' }],
    ['l inps non mi ha pagato la malattia, la lettera mi e arrivata il 20 novembre, sono magazziniere', { tema: 'rifiuto', chi: 'privato', data_rifiuto: 'AAAA-11-20' }],
    ['mi sono svegliato con 39 di febbre e il medico non risponde, non posso andare al lavoro', { tema: 'adesso', certificato_tipo: 'nessuno' }],
  ],
};
