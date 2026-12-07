// «Raccontalo al Polpo» per Quanto pago di IMU?: dalla frase della persona ai dati di un immobile.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.
// Lo strumento non usa creaModulo: web/app.js prende il passaggio con la stessa chiave e scrive
// i campi vuoti del primo immobile ancora vuoto (il Comune arriva come codice ISTAT, l'app lo traduce
// nel codice catastale con il suo elenco).

const CATEGORIE = new Set([...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((n) => `A/${n}`), ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `B/${n}`), ...[1, 2, 3, 4, 5, 6, 7].map((n) => `C/${n}`), ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `D/${n}`), ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `E/${n}`)]);
const USI = {
  abitazione_principale: 'ci abiti (abitazione principale)', pertinenza: 'pertinenza della casa in cui abiti', disposizione: 'seconda casa o a disposizione',
  locato: 'affittata', concordato: 'affittata a canone concordato', comodato: 'in comodato a un figlio o a un genitore', ricoverato: 'casa di chi è ricoverato in istituto',
  pensionato_estero: 'unica casa in Italia di chi vive all\'estero', impresa: 'per un\'attività', occupato: 'occupata abusivamente', rurale: 'fabbricato rurale strumentale',
};
const TIPI = { fabbricato: 'fabbricato', terreno: 'terreno agricolo', area: 'area fabbricabile' };
const breveFonte = (f) => String(f?.titolo || '').replace(/ \(.*$/, '');
const perc = (n) => `${String(n).replace('.', ',')}%`;

export default {
  strumento: 'imu',
  nome: 'Quanto pago di IMU?',
  chiave: 'imu-v1',
  parole: [' imu ', "'imu ", 'rendita catastale', 'aliquota imu', 'acconto imu', 'saldo imu', 'categoria catastale', 'area edificabile', 'area fabbricabile', 'terreno agricolo', 'casa in comodato', 'visura catastale', 'prima casa', 'esenzione imu', 'pago di imu', "pagare l'imu", ' imu 20', ' imu del 20'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const tipo = L.opzione(x, [
      ['area', ['area edificabile', 'area fabbricabile', 'terreno edificabile', 'terreno fabbricabile', 'lotto edificabile']],
      ['terreno', ['terreno agricolo', 'terreni agricoli', 'terreno', 'terreni', 'uliveto', 'vigneto']],
      ['fabbricato', ['casa', 'appartamento', 'villa', 'box', 'garage', 'cantina', 'negozio', 'ufficio', 'capannone', 'fabbricato', 'immobile', 'magazzino', 'posto auto']],
    ]);
    if (tipo) { r.tipo = tipo; g.push({ etichetta: 'Che cos\'è', valore: TIPI[tipo], campi: ['tipo'] }); }

    // la categoria: «A/2», «a2», «categoria c6»; altrimenti dalle parole più sicure (box, cantina, negozio)
    const m = x.match(/ (?:categoria |cat\.? )?([abcde]) ?\/ ?(\d{1,2})(?= )/) || x.match(/ (?:categoria |cat\.? )([abcde]) ?(\d{1,2})(?= )/) || x.match(/ ([ac])(\d{1,2})(?= )/);
    let cat = m ? `${m[1].toUpperCase()}/${Number(m[2])}` : null;
    if (cat && !CATEGORIE.has(cat)) cat = null;
    if (!cat && (r.tipo || 'fabbricato') === 'fabbricato') cat = L.opzione(x, [['C/6', [' box', 'garage', 'posto auto']], ['C/2', ['cantina', 'soffitta']], ['C/1', ['negozio', 'bottega']]]);
    if (cat) { r.categoria = cat; if (!r.tipo) r.tipo = 'fabbricato'; g.push({ etichetta: 'Categoria', valore: cat, campi: ['categoria'] }); }

    // l'uso: dal più preciso al più generico
    const usi = [
      ['concordato', ['canone concordato', 'concordato', ' 3+2']],
      ['comodato', ['comodato', 'ci abita mio figlio', 'ci abita mia figlia', 'ci vive mio figlio', 'ci vive mia figlia', 'ci abitano i miei', 'data a mio figlio', 'data a mia figlia', 'ci abita mia madre', 'ci abita mio padre']],
      ['locato', ['affittat', 'in affitto', 'locat', 'la affitto', 'lo affitto', 'inquilin']],
      ['ricoverato', ['ricoverat', 'casa di riposo', ' rsa ']],
      ['pensionato_estero', ["vivo all'estero", "abito all'estero", 'pensione estera', 'iscritto aire', 'iscritta aire']],
      ['occupato', ['occupata abusivamente', 'occupato abusivamente', 'abusivi']],
      ['pertinenza', ['pertinenza', 'box della casa', 'cantina della casa', 'garage della casa', 'box sotto casa', 'garage sotto casa']],
      ['disposizione', ['seconda casa', 'casa al mare', 'casa in montagna', 'casa delle vacanze', 'sfitt', 'vuota', 'a disposizione', 'non ci abita nessuno', 'ereditat']],
      ['abitazione_principale', ['ci abito', 'ci vivo', 'abitazione principale', 'prima casa', 'dove abito', 'dove vivo', 'ho la residenza', 'casa mia dove']],
      ['impresa', ['negozio', 'ufficio', 'laboratorio', 'capannone', 'per la mia attivita', 'per la ditta']],
    ];
    let uso = null;
    for (const [v, parole] of usi) if (L.ce(x, ...parole)) { uso = v; break; }
    if (uso === 'abitazione_principale' && ['C/2', 'C/6', 'C/7'].includes(r.categoria)) uso = 'pertinenza';
    if (uso && (r.tipo || 'fabbricato') === 'fabbricato') { r.uso = uso; if (!r.tipo) r.tipo = 'fabbricato'; g.push({ etichetta: 'Uso', valore: USI[uso], campi: ['uso'] }); }

    // gli importi: rendita, reddito dominicale, valore dell'area
    for (const s of L.soldi(x)) {
      const prima = x.slice(Math.max(0, s.i - 30), s.i + 1);
      if (r.rendita === undefined && L.ce(prima, 'rendita')) r.rendita = s.euro;
      else if (r.reddito_dominicale === undefined && L.ce(prima, 'dominicale')) r.reddito_dominicale = s.euro;
      else if (r.valore_venale === undefined && r.tipo === 'area' && L.ce(prima, 'valore', 'vale', 'valutat', 'stima')) r.valore_venale = s.euro;
    }
    // «rendita 545,06» senza la parola euro
    if (r.rendita === undefined) { const k = x.match(/ rendita (?:catastale )?(?:di |e |e di |: )?(?:€ ?)?(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|\d+(?:,\d{1,2})?)(?= )/); if (k) r.rendita = L.numero(k[1]); }
    if (r.rendita !== undefined) g.push({ etichetta: 'Rendita', valore: L.euro(r.rendita), campi: ['rendita'] });
    if (r.reddito_dominicale !== undefined) g.push({ etichetta: 'Reddito dominicale', valore: L.euro(r.reddito_dominicale), campi: ['reddito_dominicale'] });
    if (r.valore_venale !== undefined) g.push({ etichetta: 'Valore dell\'area', valore: L.euro(r.valore_venale), campi: ['valore_venale'] });

    // la quota: «al 50%», «a metà con mio fratello»
    const q = x.match(/ (?:al |per il |quota del |quota di |il )?(\d{1,3}(?:,\d+)?) ?(?:%|per cento)/);
    let quota = q ? L.numero(q[1]) : null;
    if (quota === null && L.ce(x, ' a meta', ' per meta', ' meta mia', ' al cinquanta per cento')) quota = 50;
    if (quota !== null && quota > 0 && quota <= 100) { r.quota = quota; g.push({ etichetta: 'La tua quota', valore: `${String(quota).replace('.', ',')}%`, campi: ['quota'] }); }

    if (L.ce(x, 'inagibile', 'inabitabile', 'pericolante', 'diroccat')) { r.inagibile = true; g.push({ etichetta: 'Inagibile', valore: 'sì', campi: ['inagibile'] }); }
    if (L.ce(x, 'vincolo storico', 'interesse storico', 'immobile storico', 'vincolata dalla soprintendenza', 'vincolato dalla soprintendenza')) { r.storico = true; g.push({ etichetta: 'Storico', valore: 'sì', campi: ['storico'] }); }
    if (r.tipo === 'terreno' && L.ce(x, 'coltivatore diretto', 'coltivatrice diretta', ' iap ', 'imprenditore agricolo')) { r.coltivatore = true; g.push({ etichetta: 'Coltivatore diretto o IAP', valore: 'sì', campi: ['coltivatore'] }); }

    // l'anno: «imu 2025»; le date di acquisto o di vendita nell'anno
    const a = x.match(/ imu (?:del |per il |dell'anno )?(20\d\d)(?= )/) || x.match(/ (?:anno|nel) (20(?:2[5-7]))(?= )/);
    if (a) { r.anno = Number(a[1]); g.push({ etichetta: 'Anno', valore: String(r.anno), campi: ['anno'] }); }
    const anno = r.anno || Number(c.oggi.slice(0, 4));
    for (const d of L.date(x, { oggi: c.oggi })) {
      if (Number(d.iso.slice(0, 4)) !== anno) continue;
      if (!r.dal && L.vicino(x, d.i, ['comprat', 'acquistat', 'rogito', 'ereditat', 'successione', 'donazione', 'mia dal'], 35, 4)) r.dal = d.iso;
      else if (!r.al && L.vicino(x, d.i, ['vendut', 'ceduto', 'ceduta'], 35, 4)) r.al = d.iso;
    }
    if (r.dal) g.push({ etichetta: 'Tuo dal', valore: L.breve(r.dal), campi: ['dal'] });
    if (r.al) g.push({ etichetta: 'Venduto il', valore: L.breve(r.al), campi: ['al'] });

    const cm = c.comuni[0];
    if (cm) { r.istat = cm.istat; r.comune = cm.nome; r.sigla = cm.sigla; g.push({ etichetta: 'Dove', valore: cm.nome, campi: ['istat', 'comune', 'sigla'] }); }
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    const cosa = r.categoria ? `Un immobile ${r.categoria}` : r.tipo === 'terreno' ? 'Un terreno agricolo' : r.tipo === 'area' ? 'Un\'area fabbricabile' : 'Un immobile';
    return `IMU: ${cosa.charAt(0).toLowerCase() + cosa.slice(1)}${r.comune ? ` a ${r.comune}` : ''}${r.uso ? `, ${USI[r.uso]}` : ''}${r.rendita ? `, rendita ${L.euro(r.rendita)}` : ''}.`;
  },

  decisive: [
    {
      id: 'uso', tipo: 'scelta', testo: 'Come lo usi?', quando: (r) => (r.tipo || 'fabbricato') === 'fabbricato',
      scelte: [['abitazione_principale', 'Ci abito: è la mia prima casa'], ['pertinenza', 'Box o cantina della casa in cui abito'], ['disposizione', 'Seconda casa, sfitta o a disposizione'], ['locato', 'Affittata'], ['concordato', 'Affittata a canone concordato'], ['comodato', 'In comodato a un figlio o a un genitore'], ['impresa', 'Per un\'attività: negozio, ufficio, capannone']],
    },
    {
      id: 'categoria', tipo: 'scelta', testo: 'Che categoria catastale è? La trovi nella visura o nell\'atto.', quando: (r) => (r.tipo || 'fabbricato') === 'fabbricato',
      scelte: [['A/2', 'A/2 · abitazione civile'], ['A/3', 'A/3 · abitazione economica'], ['A/4', 'A/4 · abitazione popolare'], ['A/7', 'A/7 · villino'], ['A/8', 'A/8 · villa'], ['C/6', 'C/6 · box o posto auto'], ['C/2', 'C/2 · cantina o soffitta']],
    },
    { id: 'rendita', tipo: 'euro', segnaposto: 'es. 520,46', testo: 'Qual è la rendita catastale? È scritta nella visura.', quando: (r) => (r.tipo || 'fabbricato') === 'fabbricato' && !(r.uso === 'abitazione_principale' && !['A/1', 'A/8', 'A/9'].includes(r.categoria)) },
    { id: 'istat', tipo: 'comune', testo: 'In quale Comune si trova?', imposta: (r, cm) => { r.istat = cm.istat; r.comune = cm.nome; r.sigla = cm.sigla; } },
  ],

  async scoperte(r, L, c) {
    if (!r.tipo && !r.uso && !r.categoria) return [];
    const { calcolaImu, ALIQUOTE_BASE, FORCHETTA, FONTI } = await import('./regole.js');
    const im = { tipo: r.tipo || 'fabbricato', quota: r.quota || 100, comune: r.istat || 'comune', sigla: r.sigla };
    for (const k of ['categoria', 'rendita', 'reddito_dominicale', 'valore_venale', 'uso', 'storico', 'inagibile', 'coltivatore', 'dal', 'al']) if (r[k] !== undefined) im[k] = r[k];
    const anno = r.anno || Number(c.oggi.slice(0, 4));
    const prima = calcolaImu([im], { anno, oggi: c.oggi, comuni: {} }).righe[0];
    const out = [];
    if (prima.stato === 'non_imu') return [{ tono: 'info', titolo: prima.esente, testo: 'Lo strumento calcola l\'IMU: lì vale un\'imposta locale diversa.', fonte: breveFonte(FONTI.territorio) }];
    if (prima.stato === 'esente') {
      out.push({ tono: 'si', titolo: prima.esente, testo: 'Vale se ci hai la residenza e ci abiti davvero. Box, cantine e tettoie della casa sono esenti con lei, una per categoria.', fonte: breveFonte(['pertinenza'].includes(r.uso) ? FONTI.definizioni : FONTI.presupposto) });
      return out;
    }
    if (prima.baseRidotta === undefined) return out;
    // la stima con l'aliquota di base della legge: quella del Comune la trova lo strumento nel prospetto
    const base = ALIQUOTE_BASE[prima.voce];
    const [min, max] = FORCHETTA[prima.voce] || [];
    if (prima.riduzioni?.length) out.push({ tono: 'si', titolo: 'La base imponibile si dimezza.', testo: `Riduzione del 50% per ${prima.riduzioni.join('; ')}: lo strumento ti chiede di confermare le condizioni.`, fonte: breveFonte(FONTI.riduzioni) });
    if (Number.isFinite(base)) {
      const e = calcolaImu([{ ...im, aliquota: base }], { anno, oggi: c.oggi, comuni: {} });
      const riga = e.righe[0];
      if (riga.stato === 'calcolato') {
        out.unshift({ tono: 'info', titolo: `Con l'aliquota di base della legge (${perc(base)}) sarebbero circa ${L.euro(Math.round(riga.imposta))} per il ${anno}.`, testo: `Base imponibile ${L.euro(riga.baseRidotta)} (${prima.calcoloBase}${prima.riduzioni?.length ? ', ridotta del 50%' : ''}). Il Comune può fissare l'aliquota tra ${perc(min)} e ${perc(max)}: lo strumento usa quella del prospetto del tuo Comune.`, fonte: breveFonte(FONTI.base) });
        const saldo = (e.scadenze || []).find((s) => !s.scaduta);
        if (saldo) out.push({ tono: 'info', titolo: `${saldo.titolo}: ${L.entro(saldo.data)}.`, testo: 'Con l\'aliquota vera del Comune l\'importo può cambiare: lo strumento prepara anche le righe del modello F24.', fonte: breveFonte(FONTI.rate) });
      }
    }
    return out.slice(0, 3);
  },

  esempi: [
    ['quanto pago di imu per la seconda casa a Rimini? rendita catastale 545 euro, categoria A/3', { tipo: 'fabbricato', categoria: 'A/3', uso: 'disposizione', rendita: 545, comune: 'Rimini' }],
    ['devo pagare l\'imu sulla prima casa dove abito a Bergamo? e un a2', { tipo: 'fabbricato', categoria: 'A/2', uso: 'abitazione_principale', comune: 'Bergamo' }],
    ['ho un appartamento affittato a canone concordato a Bologna, rendita 480 euro: quanto pago di imu?', { uso: 'concordato', rendita: 480, comune: 'Bologna' }],
    ['casa data in comodato a mio figlio, ci abita mio figlio con la residenza, imu?', { uso: 'comodato' }],
    ['ho un terreno agricolo a Lucera, reddito dominicale 210 euro', { tipo: 'terreno', reddito_dominicale: 210, comune: 'Lucera' }],
    ['imu su un\'area edificabile, il comune dice che vale 85.000 euro', { tipo: 'area', valore_venale: 85000 }],
    ['ho ereditato al 50% con mio fratello una casa a Napoli, imu 2026', { quota: 50, uso: 'disposizione', anno: 2026, comune: 'Napoli' }],
    ['il box sotto casa paga l\'imu?', { categoria: 'C/6', uso: 'pertinenza' }],
    ['imu per un negozio c1 di mia proprieta per la mia attivita, rendita 1.850 euro', { categoria: 'C/1', uso: 'impresa', rendita: 1850 }],
    ['casa inagibile in montagna, non ci abita nessuno, quanto pago di imu', { inagibile: true, uso: 'disposizione' }],
  ],
};
