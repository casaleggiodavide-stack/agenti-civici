// «Raccontalo al Polpo» per L'avvocato pagato dallo Stato: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.
// Chi scrive qui spesso ha paura di non potersi difendere o ha subito un reato: frasi brevi, niente battute.

const TIPO = { civile: 'causa civile', lavoro: 'lavoro o previdenza', separazione: 'separazione o divorzio', volontaria: 'volontaria giurisdizione', penale_indagato: 'penale, sei indagato o imputato', penale_offeso: 'penale, hai subito un reato', amministrativo: 'ricorso al TAR', tributario: 'ricorso tributario' };
const REATO = { maltrattamenti: 'maltrattamenti in famiglia', violenza_sessuale: 'violenza sessuale', stalking: 'stalking', tentato_omicidio: 'tentato omicidio o femminicidio', mgf: 'mutilazioni genitali', minori: 'reato contro un minore', caporalato: 'caporalato', orfano: 'orfano di crimine domestico', altro: 'altro reato' };
const FASE_PENALE = { indagini: 'indagini', processo: 'processo in corso', cassazione: 'Cassazione', esecuzione: 'esecuzione della pena' };
const NUMERI = { un: 1, uno: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10 };
const n = (t) => (t in NUMERI ? NUMERI[t] : Number(t));

export default {
  strumento: 'patrocinio',
  nome: 'L\'avvocato pagato dallo Stato',
  chiave: 'patrocinio-v1',
  ancora: (r) => (r.istat ? `istat=${r.istat}` : ''),
  parole: ['gratuito patrocinio', 'patrocinio gratuito', 'patrocinio a spese', 'patrocinio legale', 'avvocato gratis', 'avvocato gratuito', 'avvocato gratuitamente', 'avvocato pagato dallo stato', 'avvocato a spese dello stato', 'avvocato lo paga lo stato', 'pagarmi l\'avvocato', 'pagare l\'avvocato', 'pagare un avvocato', 'pagarmi un avvocato', 'paga l\'avvocato', 'soldi per l\'avvocato', 'soldi per un avvocato', 'permettermi un avvocato', 'permettermi l\'avvocato', 'avvocato d\'ufficio', 'difensore d\'ufficio', 'non abbient', 'ordine degli avvocati', 'consiglio dell\'ordine', 'spese legali'],
  peso: 2,

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null || v === '') return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };

    // che causa è: prima chi ha subito un reato, poi chi è accusato, poi il resto
    const reato = L.opzione(x, [
      ['maltrattamenti', ['maltratt', 'mi picchia', 'ci picchia', 'violenza domestica', 'violenza in famiglia']],
      ['violenza_sessuale', ['violenza sessuale', 'violentat', 'stupr', 'abusi sessuali', 'abusato sessualmente', 'abusata sessualmente']],
      ['stalking', ['stalking', 'stalker', 'mi perseguita', 'atti persecutori']],
      ['tentato_omicidio', ['tentato omicidio', 'tentato femminicidio', 'cercato di uccidermi', 'provato a uccidermi', 'provato ad uccidermi', 'tentato di uccidermi']],
      ['mgf', ['mutilazion', 'infibulaz']],
      ['caporalato', ['caporal', 'sfruttamento del lavoro', 'sfruttato nei campi', 'sfruttata nei campi']],
      ['orfano', ['ha ucciso mia madre', 'ha ucciso mio padre', 'ucciso la mamma', 'ucciso il papa', 'orfano di femminicidio', 'orfana di femminicidio', 'orfani di femminicidio']],
      ['minori', ['pedopornogra', 'adescament', 'abusi su mio figlio', 'abusi su mia figlia', 'prostituzione minorile']],
      ['altro', ['mi hanno rubato', 'furto', 'truffat', 'rapina', 'lesioni', 'diffamat', 'diffamazion', 'minacciat', 'aggredit', 'investit']],
    ]);
    const offeso = reato || L.ce(x, 'vittima', 'persona offesa', 'parte civile', 'ho fatto denuncia', 'ho fatto la denuncia', 'ho denunciato', 'ho querelato', 'ho sporto querela', 'ho subito un reato');
    const accusato = L.ce(x, 'indagato', 'indagata', 'imputato', 'imputata', 'avviso di garanzia', 'informazione di garanzia', 'mi hanno denunciato', 'mi hanno querelato', 'sono accusato', 'sono accusata', 'rinvio a giudizio', 'decreto penale', 'arrestato', 'arrestata', 'agli arresti', 'in carcere', 'detenuto', 'detenuta', 'condannato', 'condannata');
    const tipo = offeso && !accusato ? 'penale_offeso' : accusato ? 'penale_indagato'
      : L.opzione(x, [
        ['separazione', ['separar', 'separazion', 'divorz', 'affidamento', 'affido', 'mantenimento', 'mio ex', 'mia ex']],
        ['lavoro', ['licenzia', 'datore di lavoro', 'stipendi', ' tfr', 'contributi non versati', 'causa di lavoro', 'inps', 'invalidita civile', 'previdenz']],
        ['tributario', ['cartella', 'avviso di accertamento', 'agenzia delle entrate', 'ricorso tributario', 'giudice tributario', 'giustizia tributaria', ' tasse', ' imu', ' tari']],
        ['amministrativo', [' tar ', 'ricorso al tar', 'ricorso al consiglio di stato', 'esclus dal concorso', 'graduatoria', 'permesso di costruire', 'ordinanza del comune', 'provvedimento del comune']],
        ['volontaria', ['volontaria giurisdizione', 'tutore', 'tutela del minore', 'autorizzazione del giudice', 'rettifica', 'cambio del cognome']],
        ['civile', ['sfratt', 'causa civile', 'fare causa', 'fatto causa', 'citazione', 'citato in giudizio', 'decreto ingiuntivo', 'condominio', 'risarcimento', ' affitto', 'debito', 'credito', 'eredita', 'vicino di casa', 'incidente']],
      ]);
    metti('tipo', tipo, 'Causa', TIPO[tipo]);
    if (tipo === 'penale_offeso' && reato) metti('reato', reato, 'Reato subito', REATO[reato]);

    if (tipo === 'penale_offeso' || tipo === 'penale_indagato') {
      const fp = L.opzione(x, [
        ['cassazione', ['cassazione']],
        ['esecuzione', ['sorveglianza', 'esecuzione della pena', 'condanna definitiva', 'in carcere', 'detenuto', 'detenuta']],
        ['processo', ['udienza', 'processo', 'rinvio a giudizio', 'dibattimento', 'decreto di citazione']],
        ['indagini', ['avviso di garanzia', 'informazione di garanzia', 'indagin', 'indagato', 'indagata', 'ho fatto denuncia', 'ho fatto la denuncia', 'ho denunciato', 'ho querelato', 'querela']],
      ]);
      metti('fase_penale', fp, 'A che punto', FASE_PENALE[fp]);
    } else if (tipo) {
      const fase = L.opzione(x, [
        ['impugnazione', ['appello', 'impugnare la sentenza', 'ho perso la causa', 'sentenza sfavorevole']],
        ['in_corso', ['prossima udienza', 'udienza', 'causa in corso', 'gia iniziata', 'pendente']],
        ['prima', ['voglio fare causa', 'vorrei fare causa', 'devo fare causa', 'voglio fare ricorso', 'vorrei fare ricorso', 'non e ancora iniziata']],
      ]);
      metti('fase', fase, 'A che punto', { impugnazione: 'appello', in_corso: 'causa in corso', prima: 'da iniziare' }[fase]);
    }
    if (['civile', 'lavoro', 'separazione'].includes(tipo)) {
      const ruolo = L.opzione(x, [
        ['convenuto', ['mi hanno fatto causa', 'mi ha fatto causa', 'mi hanno citato', 'mi ha citato', 'citato in giudizio', 'citata in giudizio', 'devo difendermi', 'decreto ingiuntivo', 'sfratt', 'mi chiedono i danni', 'mi chiede i danni']],
        ['attore', ['voglio fare causa', 'vorrei fare causa', 'devo fare causa', 'fare causa a', 'voglio chiedere i danni', 'chiedere il risarcimento', 'impugnare il licenziamento', 'voglio separarmi', 'voglio divorziare', 'chiedere il divorzio', 'chiedere la separazione']],
      ]);
      metti('ruolo', ruolo, 'Tu', { convenuto: 'ti difendi', attore: 'fai causa' }[ruolo]);
    }
    if (tipo === 'civile' && L.ce(x, 'cessione del credito', 'credito ceduto', 'crediti ceduti', 'ho comprato il credito')) metti('cessione_crediti', true, 'Credito ceduto', 'sì');
    if (tipo === 'penale_indagato' && L.ce(x, 'due avvocati', 'due difensori', 'secondo avvocato')) metti('piu_difensori', true, 'Avvocati di fiducia', 'più di uno');

    // cittadinanza: solo se è detta
    const citt = L.opzione(x, [
      ['senza', ['senza permesso di soggiorno', 'senza documenti', 'irregolare', 'clandestin', 'permesso scaduto']],
      ['permesso', ['con permesso di soggiorno', 'ho il permesso di soggiorno', 'permesso di soggiorno', 'carta di soggiorno']],
      ['apolide', ['apolide']],
      ['italiana', ['sono italiano', 'sono italiana', 'cittadino italiano', 'cittadina italiana']],
    ]);
    metti('cittadinanza', citt, 'Cittadinanza', { senza: 'senza permesso di soggiorno', permesso: 'con permesso di soggiorno', apolide: 'apolide', italiana: 'italiana' }[citt]);

    // chi vive con te (non serve se il reddito non conta)
    const deroga = tipo === 'penale_offeso' && reato && reato !== 'altro';
    if (!deroga) {
      let conv = null;
      const parola = '(\\d+|un|uno|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci)';
      const siamo = x.match(new RegExp(` siamo in ${parola} `)) || x.match(new RegExp(` famiglia di ${parola} `));
      const fam = x.match(new RegExp(` ${parola} (?:familiari|persone) (?:a carico|conviventi|con me|in casa)`)) || x.match(new RegExp(` vivo con ${parola} (?:familiari|persone)`));
      if (L.ce(x, 'vivo da solo', 'vivo da sola', 'vivo sola ', 'vivo solo ', 'abito da solo', 'abito da sola')) conv = 0;
      else if (siamo) conv = Math.max(0, n(siamo[1]) - 1);
      else if (fam) conv = n(fam[1]);
      else if (L.ce(x, 'vivo con', 'abito con', 'convivo con', 'a carico', 'stiamo insieme')) {
        let k = 0;
        if (L.ce(x, 'mia moglie', 'mio marito', 'mia compagna', 'mio compagno', 'la mia ragazza', 'il mio ragazzo', 'convivente')) k += 1;
        const figli = x.match(new RegExp(` ${parola} figli`));
        if (figli) k += n(figli[1]);
        else if (L.ce(x, ' un figlio', ' una figlia', 'mio figlio', 'mia figlia')) k += 1;
        if (L.ce(x, 'i miei genitori', 'i miei')) k += 2;
        else { if (L.ce(x, 'mia madre', 'mia mamma')) k += 1; if (L.ce(x, 'mio padre', 'mio papa')) k += 1; }
        if (k > 0) conv = k;
      }
      if (conv !== null && Number.isFinite(conv) && conv < 20) metti('conviventi', conv, 'Vivono con te', conv === 0 ? 'nessuno' : `${conv} person${conv === 1 ? 'a' : 'e'}`);

      // il reddito: solo un importo annuo detto chiaramente (mai lo stipendio mensile moltiplicato)
      if (L.ce(x, 'non ho nessun reddito', 'non ho redditi', 'non ho reddito', 'reddito zero', 'zero reddito', 'nessun reddito')) metti('reddito_tuo', 0, 'Il tuo reddito', '0 €');
      else {
        const s = L.soldi(x).find((m) => !L.vicino(x, m.i, ['al mese', 'mensil', 'a settimana'], 5, 22) && L.vicino(x, m.i, ['guadagn', 'reddito', 'imponibile', 'dichiar', ' 730', 'all\'anno', 'l\'anno', 'annui', 'annuali', 'percepisco', 'prendo'], 30, 22));
        if (s) metti('reddito_tuo', s.euro, 'Il tuo reddito', L.euro(s.euro));
      }
    }

    // il Comune: solo il codice pubblico, nell'ancora
    const cm = c.comuni.find((k) => /(?:^| )(?:a|ad|in|di|vivo a|abito a|sto a|residente a|tribunale di|comune di) $/.test(x.slice(Math.max(0, k.i - 14), k.i))) || c.comuni[0];
    if (cm && !cm.omonimi) { r.istat = cm.istat; g.push({ etichetta: 'Comune', valore: `${cm.nome} (${cm.sigla})`, campi: ['istat'] }); }
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    if (r.tipo === 'penale_offeso' && r.reato && r.reato !== 'altro') return 'Per il reato che hai subito l\'avvocato può pagarlo lo Stato anche sopra la soglia. Ti preparo l\'istanza.';
    if (r.tipo) return 'Faccio il conto con la soglia di reddito, ti dico dove si presenta la domanda e ti preparo l\'istanza.';
    return 'Ti dico se lo Stato può pagarti l\'avvocato e ti preparo l\'istanza.';
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'tipo', testo: 'Che causa è?', tipo: 'scelta', scelte: [['civile', 'Causa civile (soldi, casa, contratti, danni)'], ['lavoro', 'Lavoro o previdenza'], ['separazione', 'Separazione, divorzio, figli'], ['penale_indagato', 'Penale: sono indagato o imputato'], ['penale_offeso', 'Penale: ho subito un reato'], ['amministrativo', 'Ricorso al TAR'], ['tributario', 'Ricorso contro tasse o cartelle']] },
    { id: 'reato', testo: 'Che reato hai subito?', tipo: 'scelta', quando: (r) => r.tipo === 'penale_offeso', scelte: [['maltrattamenti', 'Maltrattamenti in famiglia'], ['violenza_sessuale', 'Violenza sessuale'], ['stalking', 'Stalking'], ['tentato_omicidio', 'Tentato omicidio o femminicidio'], ['minori', 'Un reato contro un minore'], ['orfano', 'Sono orfano di un crimine domestico'], ['altro', 'Un altro reato']] },
    { id: 'conviventi', testo: 'Quante persone vivono con te, oltre a te?', tipo: 'numero', segnaposto: 'es. 2', quando: (r) => Boolean(r.tipo) && !(r.tipo === 'penale_offeso' && r.reato && r.reato !== 'altro') },
    { id: 'reddito_tuo', testo: 'Il tuo reddito imponibile dell\'ultima dichiarazione?', tipo: 'euro', segnaposto: 'es. 9.800', quando: (r) => Boolean(r.tipo) && !(r.tipo === 'penale_offeso' && r.reato && r.reato !== 'altro') },
    { id: 'istat', tipo: 'comune', testo: 'In quale Comune si svolge la causa?', quando: (r) => !['amministrativo', 'tributario'].includes(r.tipo), imposta: (r, comune) => { r.istat = comune.istat; } },
  ],

  async scoperte(r, L, c) {
    const { valutaPatrocinio, sogliaPer, ordineDi, tribunaleDi, euro, penale, FONTI } = await import('./regole.js');
    const out = [];
    if (!r.tipo) {
      out.push({ tono: 'info', titolo: `La soglia è ${euro(sogliaPer('civile').totale)} di reddito all'anno.`, testo: 'Si sommano i redditi di chi vive con te; nel penale la soglia sale per ogni familiare.', fonte: FONTI.soglia.titolo });
      return out;
    }
    const e = valutaPatrocinio({ ...r }, { oggi: c.oggi });
    if (e.deroga) out.push({ tono: 'si', titolo: 'Per questo reato il reddito non conta.', testo: 'La persona offesa può avere l\'avvocato pagato dallo Stato anche sopra la soglia.', fonte: FONTI[r.reato === 'orfano' ? 'orfani' : 'vittime'].titolo });
    else if (e.verdetto.tono === 'no' && !e.reddito.completo) out.push({ tono: 'forse', titolo: `${e.verdetto.titolo}.`, testo: e.verdetto.testo.split('. ')[0] + '.', fonte: (FONTI[r.cessione_crediti ? 'cessione_crediti' : 'esclusione_penale']).titolo });
    else {
      const s = sogliaPer(r.tipo, r.conviventi, false);
      const tuo = typeof r.reddito_tuo === 'number' ? r.reddito_tuo : null;
      if (tuo !== null && tuo > s.totale) out.push({ tono: 'forse', titolo: `Il tuo reddito supera già la soglia di ${euro(s.totale)}.`, testo: 'Con questi redditi, di regola, lo Stato non paga l\'avvocato.', fonte: FONTI.soglia.titolo });
      else if (tuo !== null) out.push({ tono: 'forse', titolo: `Il tuo reddito è sotto la soglia di ${euro(s.totale)}.`, testo: 'Si aggiungono quello dei familiari che vivono con te e i redditi esenti.', fonte: FONTI[penale(r.tipo) && s.maggiorazione ? 'elevazione' : 'familiari'].titolo });
      else out.push({ tono: 'info', titolo: `La soglia per te è ${euro(s.totale)} di reddito all'anno.`, testo: penale(r.tipo) ? (s.maggiorazione ? `Comprende ${euro(s.maggiorazione)} per i familiari che vivono con te.` : 'Nel penale sale di 1.032,91 euro per ogni familiare che vive con te.') : 'Si sommano i redditi di chi vive con te.', fonte: FONTI[penale(r.tipo) ? 'elevazione' : 'soglia'].titolo });
    }
    if (r.istat && !penale(r.tipo) && !['amministrativo', 'tributario'].includes(r.tipo)) {
      const o = ordineDi(r.istat);
      if (o) out.push({ tono: 'info', titolo: `La domanda va al ${o.nome}.`, testo: 'Lì c\'è anche l\'elenco degli avvocati per il patrocinio.', fonte: FONTI.coa.titolo });
    } else if (penale(r.tipo)) {
      const t = r.istat ? tribunaleDi(r.istat) : null;
      out.push({ tono: 'info', titolo: 'Nel penale la domanda va al giudice del processo.', testo: t ? `Per il Comune che hai indicato, la cancelleria del ${t.nome}.` : 'Alla sua cancelleria, anche tramite il tuo avvocato.', fonte: FONTI.presentazione_penale.titolo });
    } else if (r.tipo === 'tributario') out.push({ tono: 'info', titolo: 'Decide la commissione presso la Corte di giustizia tributaria.', testo: 'Se la respinge, non si può riproporre al giudice.', fonte: FONTI.tributario.titolo });
    else if (r.tipo === 'amministrativo') out.push({ tono: 'info', titolo: 'Decide la commissione per il patrocinio del TAR.', testo: 'C\'è presso ogni TAR e sezione staccata.', fonte: FONTI.tar.titolo });
    if (out.length < 3 && !penale(r.tipo)) out.push({ tono: 'info', titolo: 'Se perdi, le spese dell\'altra parte restano a te.', testo: 'Lo Stato paga il tuo avvocato e le spese del processo, non quelle della controparte.', fonte: FONTI.spese_controparte.titolo });
    return out.slice(0, 3);
  },

  esempi: [
    ['non ho i soldi per l\'avvocato, mi hanno fatto causa per lo sfratto e vivo con mia moglie e due figli a Napoli', { tipo: 'civile', ruolo: 'convenuto', conviventi: 3, istat: '063049' }],
    ['come si chiede il gratuito patrocinio? sono indagato, mi e arrivato un avviso di garanzia', { tipo: 'penale_indagato', fase_penale: 'indagini' }],
    ['sono vittima di stalking, posso avere l\'avvocato gratis anche se guadagno 20.000 euro all\'anno?', { tipo: 'penale_offeso', reato: 'stalking' }],
    ['voglio separarmi ma non posso permettermi un avvocato, il mio reddito e di 11.000 euro l\'anno e vivo da sola', { tipo: 'separazione', ruolo: 'attore', reddito_tuo: 11000, conviventi: 0 }],
    ['patrocinio a spese dello stato per impugnare il licenziamento, reddito imponibile 14.500 euro, siamo in tre in famiglia', { tipo: 'lavoro', ruolo: 'attore', reddito_tuo: 14500, conviventi: 2 }],
    ['vorrei fare ricorso al tar contro il comune che mi ha escluso dalla graduatoria, l\'avvocato lo paga lo stato?', { tipo: 'amministrativo', fase: 'prima' }],
    ['mi e arrivato un avviso di accertamento dell\'agenzia delle entrate, esiste il gratuito patrocinio per il ricorso tributario?', { tipo: 'tributario' }],
    ['mio marito mi picchia da anni, ho fatto denuncia per maltrattamenti a Bari: chi mi paga l\'avvocato? non ho soldi per un avvocato', { tipo: 'penale_offeso', reato: 'maltrattamenti', istat: '072006' }],
    ['il consiglio dell\'ordine degli avvocati di Milano mi chiede l\'autocertificazione dei redditi per il patrocinio, ho una causa per il condominio', { tipo: 'civile', istat: '015146' }],
    ['sono imputato e senza permesso di soggiorno, ho diritto a un avvocato gratuito? abito a Torino', { tipo: 'penale_indagato', cittadinanza: 'senza', istat: '001272' }],
  ],
};
