// «Raccontalo al Polpo» per Ditte e artigiani: lavori fatti male. Dalla frase alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.

const CASI = {
  vizi: 'lavori fatti male', in_corso: 'lavori in corso che vanno male', ritardo: 'ritardo o cantiere fermo', sparita: 'acconto pagato e ditta sparita',
  prezzo: 'conto più alto', documenti: 'documenti non consegnati', detrazione: 'detrazione persa', recesso: 'vuoi fermare i lavori', prima: 'devi ancora cominciare',
};
const LAVORI = {
  ristrutturazione: 'ristrutturazione', idraulico: 'idraulico', elettrico: 'impianto elettrico', caldaia: 'caldaia o climatizzatore', fotovoltaico: 'fotovoltaico',
  infissi: 'infissi', mobili: 'mobili su misura', tetto: 'tetto o facciata', finiture: 'pavimenti e pittura',
};
const TONO = { si: 'si', forse: 'forse', no: 'info', dato: 'info', info: 'info' };
const ACCONTO = ['acconto', 'anticipo', 'caparra', 'ho gia pagato', 'ho pagato meta', 'ho dato'];

export default {
  strumento: 'lavori-fatti-male',
  nome: 'Ditte e artigiani: lavori fatti male',
  chiave: 'lavori-fatti-male-v1',
  parole: [
    'un lavoro pessimo', 'un pessimo lavoro', 'un lavoro fatto male', 'ha lavorato male', 'lavoro fatto coi piedi',
    'lavori fatti male', 'lavoro fatto male', 'fatto male i lavori', 'fatto male il', 'fatto male la', 'ha lavorato male', 'hanno lavorato male', 'lavori male', 'lavoro malfatto', 'lavori malfatti', 'a regola d\'arte',
    'ditta edile', 'colpa della ditta', 'la ditta non', 'la ditta vuole', 'la ditta chiede', 'la ditta ne vuole', 'la ditta mi chiede', 'la ditta mi ha rifatto', 'la ditta mi ha fatto', 'la ditta ha fatto', 'la ditta ha montato', 'la ditta ha installato', 'la ditta ha lasciato', 'la ditta ha abbandonato', 'la ditta e sparita', 'la ditta e in ritardo', 'la ditta doveva', 'la ditta dice', 'la ditta che ha', 'la ditta che doveva', 'la ditta di infissi', 'acconto alla ditta', 'acconto a una ditta', 'pagato la ditta', 'fermare la ditta', 'mandare via la ditta', 'cambiare ditta', 'lavori a una ditta', 'a una ditta', 'affidare i lavori', 'lavori alla ditta', 'diffida alla ditta', 'fatti dalla ditta', 'problema con la ditta', 'problema con una ditta', 'sparita la ditta', 'l\'impresa edile', 'l\'impresa che', 'all\'impresa', 'l\'impresa ha', 'l\'impresa e ',
    'l\'idraulico', 'un idraulico', 'l\'elettricista', 'un elettricista', 'il muratore', 'i muratori', 'un muratore', 'il piastrellista', 'l\'imbianchino', 'il falegname', 'un falegname', 'l\'artigiano', 'un artigiano ha', 'un artigiano che ha', 'all\'artigiano', 'gli operai', 'il serramentista', 'l\'installatore', 'l\'appaltatore',
    'cantiere fermo', 'cantiere e fermo', 'cantiere e ancora fermo', 'cantiere di casa', 'non finisce i lavori di', 'mettere le finestre', 'non chiudono', 'acconto e sono spariti', 'acconto ed e sparit', 'dopo la ristrutturazione', 'pagato la ristrutturazione', 'abbandonato il cantiere', 'lasciato il cantiere', 'abbandonato i lavori', 'lasciato i lavori', 'lavori a meta', 'lavoro a meta', 'lavori fermi', 'in ritardo con i lavori', 'lavori in ritardo', 'non finisce i lavori', 'non finiscono i lavori', 'mai cominciato i lavori', 'mai iniziato i lavori',
    'piu del preventivo', 'rispetto al preventivo', 'il preventivo era', 'preventivo iniziale', 'lavori extra', 'lavori in piu', 'extra non concordat',
    'dichiarazione di conformita', 'certificato di conformita', 'certificazione dell\'impianto', 'diffida ad adempiere', 'vizi dell\'opera', 'contratto d\'appalto', 'contratto di appalto', 'contratto con la ditta', 'penale per il ritardo',
    'piastrelle si', 'piastrelle che si', 'le piastrelle', 'mobili su misura', 'cucina su misura', 'montato male', 'montati male', 'montata male', 'montate male', 'posati male', 'posato male', 'installato male', 'installata male', 'installati male',
  ],
  peso: 1.5,

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null || v === '') return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };

    const sparito = L.ce(x, 'sparit', 'non risponde piu', 'non rispondono piu', 'non si fa piu', 'non si fanno piu', 'non si e piu', 'non si sono piu', 'irreperibil', 'mai cominciat', 'mai iniziat', 'mai venut', 'mai arrivat');
    const male = L.ce(x, 'fatto male', 'fatti male', 'fatta male', 'fatte male', 'malfatt', 'lavorato male', 'lavori male', ' male ', 'difett', ' vizi', 'si stacca', 'si sono staccat', 'si e staccat', 'perde', 'non funziona', 'crepe', 'crepa', 'storte', 'storti', 'storta', 'infiltrazion', 'non chiudono', 'non chiude', 'entra acqua', 'entra l\'acqua', 'a regola d\'arte', 'gia rott', 'scollat', 'si scrosta', 'si solleva');
    const inCorso = L.ce(x, 'stanno facendo', 'sta facendo', 'stanno lavorando', 'sta lavorando', 'lavori in corso', 'non hanno ancora finito', 'non ha ancora finito', 'stanno ristrutturando', 'stanno posando', 'sta posando');
    let caso = null;
    if (L.ce(x, 'dichiarazione di conformita', 'certificato di conformita', 'certificazione dell\'impianto', 'non mi fa la fattura', 'non mi fanno la fattura', 'non mi ha fatto la fattura', 'non vuole fare la fattura', 'non vuole farmi la fattura', 'senza fattura')) caso = 'documenti';
    else if (L.ce(x, 'detrazione', 'bonus') && L.ce(x, 'perso', 'perdo', 'perdere', 'persa', 'per colpa')) caso = 'detrazione';
    else if (L.ce(x, 'come scrivo un contratto', 'devo iniziare', 'devo cominciare', 'devo affidare', 'prima di cominciare', 'prima di iniziare', 'prima di firmare', 'sto per firmare', 'sto per affidare', 'sto per cominciare', 'cosa controllare', 'cosa devo controllare', 'come scelgo', 'che contratto', 'quale contratto', 'traccia di contratto', 'come evitare')) caso = 'prima';
    else if (L.ce(x, 'piu del preventivo', 'rispetto al preventivo', 'il preventivo era', 'preventivo iniziale', 'lavori extra', 'lavori in piu', 'extra non concordat', 'chiede di piu', 'chiedono di piu', 'vuole di piu', 'vogliono di piu', 'conto piu alto', 'prezzo e lievitato', 'aumentato il prezzo', 'alzato il prezzo', 'mai concordat', 'non avevamo concordat')) caso = 'prezzo';
    else if (sparito && L.ce(x, ...ACCONTO)) caso = 'sparita';
    else if (L.ce(x, 'cambiato idea', 'ripensat', 'voglio fermare i lavori', 'voglio recedere', 'posso recedere', 'cambiare ditta', 'mandare via la ditta', 'interrompere i lavori')) caso = 'recesso';
    else if (L.ce(x, 'ritardo', 'cantiere fermo', 'cantiere e fermo', 'lavori fermi', 'abbandonat', 'lasciato i lavori', 'lasciato il cantiere', 'a meta', 'non finisc', 'dovevano finire', 'doveva finire', 'dovevano essere finiti', 'non vengono piu', 'non viene piu') || sparito) caso = 'ritardo';
    else if (male) caso = inCorso ? 'in_corso' : 'vizi';
    metti('caso', caso, 'Problema', CASI[caso]);

    const lavoro = L.opzione(x, [
      ['fotovoltaico', ['fotovoltaic', 'pannelli solari']],
      ['caldaia', ['caldaia', 'climatizzator', 'condizionator', 'pompa di calore']],
      ['elettrico', ['elettricista', 'impianto elettrico', 'quadro elettrico']],
      ['infissi', ['infissi', 'finestre', 'serrament', 'tapparelle', ' porte', 'persiane']],
      ['mobili', ['su misura', 'falegname', 'armadio', 'mobili']],
      ['tetto', [' tetto', 'facciata', 'cappotto', 'terrazzo', 'guaina']],
      ['ristrutturazione', ['ristruttur', 'rifatto il bagno', 'rifare il bagno', 'bagno nuovo', 'bagno rifatto', 'rifatto la cucina', 'bagno']],
      ['finiture', ['piastrell', 'paviment', 'parquet', 'imbianchin', 'pittura', 'intonaco', 'cartongesso']],
      ['idraulico', ['idraulic', 'tubi', 'scarico', 'rubinett']],
    ]);
    metti('lavoro', lavoro, 'Lavoro', LAVORI[lavoro]);

    const chi = L.opzione(x, [
      ['venditore', ['negozio', 'mobilificio', 'venditore', 'rivenditore', 'showroom']],
      ['impresa', ['impresa', ' ditta', 'societa', ' srl', 'gli operai']],
      ['artigiano', ['artigian', 'idraulico', 'elettricista', 'muratore', 'piastrellista', 'imbianchino', 'falegname', 'serramentista']],
    ]);
    metti('esecutore', chi, 'Chi', { impresa: 'un\'impresa', artigiano: 'un artigiano', venditore: 'un negozio' }[chi]);

    const date = L.date(x, { oggi: c.oggi });
    const presso = (parole, prima = 45, dopo = 12) => date.find((d) => L.vicino(x, d.i, parole, prima, dopo))?.iso;
    const soldi = L.soldi(x);
    const vicinoA = (parole, prima = 40, dopo = 30) => soldi.find((s) => L.vicino(x, s.i, parole, prima, dopo))?.euro;

    if (caso === 'vizi') {
      // prima le parole attaccate alla data («finiti il 10 settembre»), poi quelle più lontane
      const FINE = ['finit', 'consegnat', 'terminat', 'conclus', 'montat', 'installat', 'posat'], SCOPERTA = ['scopert', 'accort', ' visto', ' vista', 'comincia', 'iniziat', 'staccat', 'uscit', 'compars'];
      const cons = presso(FINE, 24, 0) || date.find((d) => L.vicino(x, d.i, [...FINE, 'rifatto', 'fatti ', 'fatto '], 60, 0) && !L.vicino(x, d.i, SCOPERTA, 35, 0))?.iso;
      const scop = date.find((d) => d.iso !== cons && L.vicino(x, d.i, SCOPERTA, 60, 25))?.iso;
      metti('data_consegna', cons, 'Consegna', cons && L.breve(cons));
      metti('data_scoperta', scop, 'Scoperta', scop && L.breve(scop));
      const gr = L.opzione(x, [
        ['edificio', ['crepe', 'crepa', 'crollo', 'crolla', 'piove in casa', 'infiltrazioni dal tetto', 'pericolo', 'cedimento']],
        ['inutile', ['inutilizzabil', 'tutto da rifare', 'da rifare tutto', 'va rifatto']],
        ['serio', ['perde', 'non funziona', 'non chiudono', 'non chiude', 'si stacca', 'staccat', 'entra acqua', 'entra l\'acqua']],
      ]);
      metti('gravita', gr, 'Quanto è grave', { edificio: 'riguarda l\'edificio', inutile: 'va rifatto', serio: 'non funziona bene' }[gr]);
      if (L.ce(x, 'ha ammesso', 'hanno ammesso', 'ha riconosciuto', 'hanno riconosciuto', 'ha promesso di sistemar', 'ha promesso di ripassare', 'hanno promesso di sistemar', 'verranno a sistemar', 'dice che viene a sistemar')) metti('riconosciuto', true, 'La ditta', 'ha ammesso il difetto');
    }
    if (caso === 'ritardo') {
      const t = presso(['dovevano', 'doveva', 'entro', 'consegna prevista', 'promess', 'fine lavori']);
      metti('data_termine', t, 'Dovevano finire', t && L.breve(t));
      const stato = L.opzione(x, [['mai', ['mai cominciat', 'mai iniziat', 'non hanno mai', 'non ha mai']], ['fermo', ['fermo', 'fermi', 'abbandonat', 'lasciato', 'sparit', 'non viene piu', 'non vengono piu', 'a meta']], ['rilento', ['rilento', 'ogni tanto', 'una volta a settimana']]]);
      metti('cantiere', stato, 'Cantiere', { mai: 'mai cominciato', fermo: 'fermo', rilento: 'a rilento' }[stato]);
    }
    if (['ritardo', 'sparita', 'in_corso'].includes(caso) && L.ce(x, 'diffida')) {
      const fatta = L.ce(x, 'mandato una diffida', 'mandato la diffida', 'inviato una diffida', 'inviato la diffida', 'gia diffidat', 'ho diffidato');
      if (fatta) {
        metti('diffidato', true, 'Diffida', 'già mandata');
        const d = presso(['diffida'], 45, 45);
        metti('data_diffida', d, 'Diffida del', d && L.breve(d));
      }
    }
    if (['sparita', 'ritardo'].includes(caso)) {
      const p = vicinoA([...ACCONTO, 'pagato', 'versato'], 45, 45) ?? (caso === 'sparita' ? soldi[0]?.euro : undefined);
      metti('pagato', p, 'Hai pagato', p && L.euro(p));
      const a = L.opzione(x, [['caparra', ['caparra confirmatoria', 'caparra']], ['acconto', ['acconto', 'anticipo']]]);
      metti('anticipo', a, 'Versati come', a);
      if (caso === 'sparita') {
        const d = date[0]?.iso;
        metti('data_pagamento', d, 'Pagamento', d && L.breve(d));
      }
    }
    if (caso === 'prezzo') {
      const due = soldi.map((s) => s.euro);
      const iniziale = vicinoA(['preventivo era', 'preventivo di', 'preventivo da', 'preventivo iniziale', 'concordat', 'pattuit', 'da '], 30, 0);
      if (due.length >= 2) {
        const p = iniziale ?? Math.min(...due), q = due.find((n) => n !== p);
        metti('prezzo', p, 'Concordato', L.euro(p));
        if (q > p) metti('prezzo_chiesto', q, 'Ti chiedono', L.euro(q));
      } else if (due.length === 1 && L.ce(x, 'preventivo era', 'preventivo di', 'preventivo da')) metti('prezzo', due[0], 'Concordato', L.euro(due[0]));
      if (L.ce(x, 'mai concordat', 'non avevamo concordat', 'senza preventivo')) metti('tipo_prezzo', 'nessuno', 'Prezzo', 'mai concordato');
      else if (L.ce(x, 'a corpo', 'prezzo fisso', 'chiavi in mano')) metti('tipo_prezzo', 'corpo', 'Prezzo', 'unico per tutto');
      const m = L.opzione(x, [['costi', ['materiali sono aumentat', 'aumento dei materiali', 'rincar', 'costo dei materiali', 'materiali costano']], ['ditta', ['mai chiest', 'non ho chiesto', 'non ho autorizzat', 'mai autorizzat', 'senza dirmi', 'senza chieder', 'extra non concordat']], ['mie', ['ho chiesto delle modifiche', 'modifiche che ho chiesto', 'ho chiesto io']]]);
      metti('motivo_extra', m, 'Motivo', { costi: 'rincari', ditta: 'decisi dalla ditta', mie: 'modifiche tue' }[m]);
      if (m === 'ditta') metti('extra_scritto', false, 'Autorizzati', 'no');
    }
    if (caso === 'documenti') {
      const f = L.ce(x, 'fattura'), k = L.ce(x, 'conformita', 'certificazione dell\'impianto');
      const d = f && k ? 'entrambi' : f ? 'fattura' : 'conformita';
      metti('documento', d, 'Manca', { entrambi: 'conformità e fattura', fattura: 'la fattura', conformita: 'la dichiarazione di conformità' }[d]);
      const fine = presso(['finit', 'installat', 'montat', 'consegnat', 'terminat']);
      metti('data_consegna', fine, 'Lavori finiti', fine && L.breve(fine));
    }
    if (caso === 'detrazione') {
      const k = L.opzione(x, [['fattura', ['fattura']], ['carte', ['certificaz', 'asseveraz', 'document']], ['lavori', ['non hanno finito', 'non ha finito', 'mai finit', 'requisiti']]]);
      metti('causa_bonus', k, 'Motivo', { fattura: 'la fattura', carte: 'documenti mancanti', lavori: 'lavori non finiti o non a norma' }[k]);
      metti('importo_bonus', soldi[0]?.euro, 'Persi', soldi[0] && L.euro(soldi[0].euro));
    }
    if (caso === 'recesso') {
      const d = date[0]?.iso;
      metti('data_contratto', d, 'Contratto del', d && L.breve(d));
      const dove = L.opzione(x, [['casa', ['a casa mia', 'firmato a casa', 'venuti a casa', 'venuto a casa']], ['distanza', ['online', 'per email', 'al telefono', 'per telefono']], ['sede', ['nella loro sede', 'in negozio', 'nel loro ufficio']]]);
      metti('dove_firmato', dove, 'Firmato', { casa: 'a casa', distanza: 'a distanza', sede: 'nella loro sede' }[dove]);
    }
    if (caso === 'prima') metti('prezzo', soldi[0]?.euro, 'Prezzo', soldi[0] && L.euro(soldi[0].euro));
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    const t = {
      vizi: 'Lavori finiti, ma fatti male.', in_corso: 'Lavori in corso che stanno andando male.', ritardo: 'Una ditta in ritardo o che ha lasciato i lavori.',
      sparita: `Hai pagato${r.pagato ? ` ${L.euro(r.pagato)}` : ' un acconto'} e la ditta non si fa più viva.`, prezzo: `Un conto più alto del previsto${r.prezzo && r.prezzo_chiesto ? `: da ${L.euro(r.prezzo)} a ${L.euro(r.prezzo_chiesto)}` : ''}.`,
      documenti: 'La ditta non ti dà i documenti dei lavori.', detrazione: 'Una detrazione persa per colpa della ditta.', recesso: 'Vuoi fermare i lavori o cambiare ditta.', prima: 'Devi affidare dei lavori e vuoi partire bene.',
    }[r.caso];
    return t || 'Un problema con una ditta o un artigiano.';
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'caso', tipo: 'scelta', scelte: [['vizi', 'Lavori finiti ma fatti male'], ['ritardo', 'In ritardo o cantiere fermo'], ['sparita', 'Acconto pagato e ditta sparita'], ['prezzo', 'Chiedono più del previsto'], ['documenti', 'Mancano conformità o fattura'], ['prima', 'Devo ancora cominciare']], quando: (r) => !r.caso },
    { id: 'esecutore', tipo: 'scelta', scelte: [['impresa', 'Un\'impresa con operai'], ['artigiano', 'Un artigiano che lavora da solo'], ['venditore', 'Un negozio che ha venduto e montato'], ['non_so', 'Non lo so']], quando: (r) => ['vizi', 'in_corso', 'prezzo', 'recesso'].includes(r.caso) },
    { id: 'data_scoperta', testo: 'In che giorno hai scoperto il difetto?', quando: (r) => r.caso === 'vizi' },
    { id: 'data_consegna', testo: 'In che giorno ti hanno consegnato i lavori finiti?', quando: (r) => r.caso === 'vizi' },
    { id: 'diffidato', quando: (r) => ['ritardo', 'sparita', 'in_corso'].includes(r.caso) },
    { id: 'data_diffida', testo: 'In che giorno hanno ricevuto la diffida?', quando: (r) => r.diffidato === true },
    { id: 'tipo_prezzo', quando: (r) => r.caso === 'prezzo' },
    { id: 'motivo_extra', quando: (r) => r.caso === 'prezzo' && r.tipo_prezzo !== 'nessuno' },
    { id: 'documento', quando: (r) => r.caso === 'documenti' },
    { id: 'causa_bonus', quando: (r) => r.caso === 'detrazione' },
    { id: 'dove_firmato', quando: (r) => r.caso === 'recesso' },
  ],

  async scoperte(r, L, c) {
    if (!r.caso) return [];
    const { valutaLavori } = await import('./regole.js');
    const e = valutaLavori(r, { oggi: c.oggi });
    const punto = (t) => (/[.?!]$/.test(t) ? t : `${t}.`);
    const prima = (t) => t.split(/(?<=\.) /)[0];
    const out = [];
    const v = e.verdetto;
    if (v.tono !== 'dato') out.push({ tono: TONO[v.tono], titolo: punto(v.titolo), testo: prima(v.testo), fonte: e.legge[0]?.fonte?.titolo || '' });
    else if (r.caso === 'vizi') out.push({ tono: 'forse', titolo: punto(v.titolo), testo: prima(v.testo), fonte: e.legge[0]?.fonte?.titolo || '' });
    const s = e.scadenze.find((x) => !x.scaduta && x.giorniMancanti < 800 && !v.titolo.includes(L.lungo(x.data)));
    if (s) out.push({ tono: 'forse', titolo: `${s.titolo}: ${L.lungo(s.data)}.`, testo: prima(s.testo), fonte: s.fonte?.titolo || '' });
    const utile = e.voci.find((x) => x.esito === 'si') || e.voci.find((x) => x.esito === 'forse' || x.esito === 'info');
    if (utile && out.length < 3) out.push({ tono: TONO[utile.esito], titolo: punto(utile.titolo), testo: prima(utile.spiegazione), fonte: utile.fonte?.titolo || '' });
    return out.slice(0, 3);
  },

  esempi: [
    ['la ditta mi ha rifatto il bagno e le piastrelle si sono staccate, lavori finiti il 10 settembre', { caso: 'vizi', esecutore: 'impresa', lavoro: 'ristrutturazione', data_consegna: 'AAAA-09-10' }],
    ['l\'idraulico ha fatto male il lavoro, il tubo perde, me ne sono accorto 3 giorni fa', { caso: 'vizi', esecutore: 'artigiano', lavoro: 'idraulico', gravita: 'serio' }],
    ['ho dato 4.500 euro di acconto alla ditta per le finestre e sono spariti, non rispondono piu al telefono', { caso: 'sparita', pagato: 4500, anticipo: 'acconto', lavoro: 'infissi' }],
    ['il cantiere è fermo da un mese, la ditta doveva finire la ristrutturazione entro il 30 ottobre', { caso: 'ritardo', cantiere: 'fermo', data_termine: 'AAAA-10-30', lavoro: 'ristrutturazione' }],
    ['il preventivo era 18.000 euro e adesso la ditta ne vuole 23.500 euro per lavori extra che non ho autorizzato', { caso: 'prezzo', prezzo: 18000, prezzo_chiesto: 23500, motivo_extra: 'ditta', extra_scritto: false }],
    ['hanno installato la caldaia ma l\'installatore non mi da la dichiarazione di conformità', { caso: 'documenti', documento: 'conformita', lavoro: 'caldaia' }],
    ['l\'elettricista non mi ha fatto la fattura e nemmeno la dichiarazione di conformita', { caso: 'documenti', documento: 'entrambi', esecutore: 'artigiano', lavoro: 'elettrico' }],
    ['devo affidare i lavori di casa a una ditta, cosa devo controllare prima di firmare?', { caso: 'prima', esecutore: 'impresa' }],
    ['per colpa della ditta che ha sbagliato la fattura ho perso la detrazione di 9.000 euro', { caso: 'detrazione', causa_bonus: 'fattura', importo_bonus: 9000 }],
    ['ho firmato con un\'impresa a casa mia il 10 dicembre per rifare il tetto ma ho cambiato idea, voglio fermare la ditta', { caso: 'recesso', data_contratto: 'AAAA-12-10', dove_firmato: 'casa', lavoro: 'tetto' }],
    ['gli infissi sono stati montati male, entra acqua e la ditta dice che viene a sistemare ma non viene mai', { caso: 'vizi', lavoro: 'infissi', riconosciuto: true }],
    ['il muratore ha lasciato i lavori a meta e non viene piu, gli ho gia pagato 6000 euro', { caso: 'ritardo', cantiere: 'fermo', esecutore: 'artigiano', pagato: 6000 }],
    ['il falegname mi chiede 900 euro per un armadio su misura ma non avevamo concordato il prezzo', { caso: 'prezzo', tipo_prezzo: 'nessuno', lavoro: 'mobili', esecutore: 'artigiano' }],
  ],
};
