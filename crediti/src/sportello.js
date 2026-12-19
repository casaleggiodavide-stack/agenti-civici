// «Raccontalo al Polpo» per Mi devono dei soldi: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.

const TIPO = { prestito: 'un prestito', fattura: 'una fattura', occasionale: 'un lavoro occasionale', vendita: 'una vendita', caparra: 'una caparra o un acconto', deposito: 'un deposito', danno: 'un danno', sentenza: 'una sentenza già vinta', altro: 'altro' };
const DEBITORE = { privato: 'una persona', impresa: 'un\'impresa o un professionista', pa: 'un ente pubblico' };
const PROVA = { firmato: 'un foglio firmato', fattura: 'la fattura elettronica', titolo: 'cambiale o assegno', messaggi: 'messaggi', bonifico: 'il bonifico', testimoni: 'testimoni', niente: 'nessuna' };
const ATTO = { parole: 'chiesto a voce', messaggio: 'chiesto con un messaggio', mora: 'richiesta scritta', riconoscimento: 'ha riconosciuto il debito' };
const NATURA = { lezioni: 'lezioni', professione: 'opera professionale', trasporto: 'un trasporto', beni: 'merce', servizio: 'un lavoro o servizio' };

export default {
  strumento: 'crediti',
  nome: 'Mi devono dei soldi',
  chiave: 'crediti-v1',
  peso: 2, // frasi molto specifiche: chi aspetta soldi da un altro
  parole: ['mi devono dei soldi', 'mi deve dei soldi', 'mi deve dare', 'amico mi deve', 'amica mi deve', 'conoscente mi deve', 'parente mi deve', 'cugino mi deve', 'cugina mi deve', 'fratello mi deve', 'sorella mi deve', 'collega mi deve', 'cliente mi deve', 'clienti mi devono', 'amici mi devono', 'mi deve restituire', 'non me li rida', 'non me li restituisce', 'non me li ha ridati', 'non me li ha restituiti', 'mi deve ancora', 'mi devono ancora', 'mi doveva dei soldi', 'soldi prestati', 'ho prestato', 'gli ho prestato', 'le ho prestato', 'prestito a un amico', 'prestito a un\'amica', 'prestito tra privati', 'non mi restituisce', 'non mi ha restituito', 'non mi ridanno', 'non mi ha ridato', 'fattura non pagata', 'fatture non pagate', 'fattura insoluta', 'fatture insolute', 'non mi ha pagato la fattura', 'non mi paga la fattura', 'non mi pagano la fattura', 'non paga la fattura', 'non paga le fatture', 'non pagano le fatture', 'cliente non paga', 'cliente non mi paga', 'cliente non mi ha pagato', 'clienti che non pagano', 'recuperare un credito', 'recuperare i miei soldi', 'recupero del credito', 'decreto ingiuntivo contro', 'fare un decreto ingiuntivo', 'chiedere un decreto ingiuntivo', 'messa in mora', 'interessi di mora', 'riconoscimento di debito', 'lavoro occasionale', 'prestazione occasionale', 'non mi hanno pagato il lavoro', 'non mi ha pagato il lavoro', 'ridarmi la caparra', 'restituire la caparra', 'restituirmi la caparra', 'doppio della caparra', 'ho vinto la causa', 'credito prescritto'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null || v === '') return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };

    const tipo = L.ce(x, 'ho vinto la causa', 'sentenza', 'decreto definitivo', 'decreto ingiuntivo definitivo') ? 'sentenza'
      : L.ce(x, 'occasional') ? 'occasionale'
        : L.ce(x, 'fattur', 'parcella') ? 'fattura'
          : L.ce(x, 'caparra', 'acconto') ? 'caparra'
            : L.ce(x, 'prestat', 'prestito') ? 'prestito'
              : L.ce(x, 'ho venduto') ? 'vendita'
                : L.ce(x, 'deposito', 'cauzione') ? 'deposito' : null;
    metti('tipo', tipo, 'Ti devono i soldi per', TIPO[tipo]);

    const debitore = L.ce(x, 'il comune', 'al comune', 'dal comune', ' asl', 'ospedale', 'ministero', 'ente pubblico', 'una scuola', 'la regione', 'pubblica amministrazione') ? 'pa'
      : L.ce(x, 'impresa', 'una ditta', 'la ditta', 'un\'azienda', 'l\'azienda', 'una societa', 'la societa', ' srl', ' spa ', 'un negozio', 'il negozio', 'un ristorante', 'un\'agenzia', 'concessionari', 'mobilificio', 'un professionista') ? 'impresa'
        : L.ce(x, 'amico', 'amica', 'conoscente', 'cugin', 'fratello', 'sorella', 'un collega', 'una collega', 'un privato', 'tra privati', 'una persona', 'cognat', 'un parente', 'mio marito', 'mia moglie', 'compagno', 'compagna', 'un signore', 'una signora') ? 'privato' : null;
    metti('debitore', debitore, 'Chi li deve', DEBITORE[debitore]);

    if (tipo === 'fattura' || tipo === 'occasionale') {
      const natura = L.ce(x, 'ripetizioni', 'lezioni') ? 'lezioni'
        : L.ce(x, 'geometra', 'architett', 'ingegner', 'psicolog', 'commercialista', 'parcella') ? 'professione'
          : L.ce(x, 'trasporto', 'spedizione') ? 'trasporto'
            : L.ce(x, 'merce', 'fornitura') ? 'beni'
              : L.ce(x, 'grafic', 'sito web', 'pulizi', 'lavori di', 'manutenzione', 'volantin', 'artigian', 'idraulic', 'elettricist', 'imbianchin', 'traduzion', 'fotograf', 'giardin') ? 'servizio' : null;
      metti('natura', natura, 'Per', NATURA[natura]);
    }

    const s = L.soldi(x);
    const importo = (s.find((e) => L.vicino(x, e.i, ['deve', 'devono', 'prestat', 'prestito', 'fattur', 'caparra', 'acconto', 'vendut', 'paga'], 45, 30)) || s[0])?.euro;
    metti('importo', importo, 'Somma', importo !== undefined && L.euro(importo));
    if (tipo === 'caparra' && L.ce(x, 'colpa loro', 'colpa sua', 'per colpa del venditore', 'non hanno consegnato', 'non ha consegnato', 'hanno annullato', 'ha cambiato idea', 'si e tirato indietro', 'doppio della caparra')) metti('caparra_doppio', true, 'L\'accordo è saltato', 'per colpa dell\'altro');

    // quello che è già successo, poi le date: ultimo contatto, scadenza, inizio
    const date = L.date(x, { oggi: c.oggi });
    const usate = new Set();
    const prendi = (parole, prima, dopo) => { const d = date.find((e) => !usate.has(e.i) && (!parole || L.vicino(x, e.i, parole, prima, dopo))); if (d) usate.add(d.i); return d; };
    const progetto = L.ce(x, 'come si scrive', 'come si fa', 'come faccio', 'voglio mandare', 'vorrei mandare', 'devo mandare', 'posso mandare');
    const atto = !progetto && L.ce(x, 'raccomandata', ' pec ', 'messa in mora', 'diffida') ? 'mora'
      : L.ce(x, 'ha riconosciuto', 'ha ammesso', 'mi ha ridato una parte', 'mi ha restituito una parte', 'ha pagato una parte', 'ha pagato solo una parte') ? 'riconoscimento'
        : L.ce(x, 'gli ho scritto', 'le ho scritto', 'con un messaggio') ? 'messaggio'
          : L.ce(x, 'a voce', 'al telefono', 'per telefono') ? 'parole' : null;
    metti('ultimo_atto', atto, 'Finora', ATTO[atto]);
    if (atto && atto !== 'parole') { const d = prendi(['raccomandata', ' pec', 'mora', 'diffida', 'riconosciuto', 'ammesso', 'una parte', 'scritto', 'messaggio'], 30, 25); metti('data_atto', d?.iso, 'Ultimo contatto', d && L.lungo(d.iso)); }
    if (tipo === 'sentenza') { const d = prendi(); metti('data_titolo', d?.iso, 'Decisione del', d && L.lungo(d.iso)); } else {
      const sc = prendi(['entro', 'scadut', 'scadenza', 'scadeva', 'doveva pagar', 'doveva ridar', 'doveva restituir', 'dovevano pagar'], 30, 5);
      if (sc) { r.termine = true; r.data_scadenza = sc.iso; g.push({ etichetta: 'Da pagare entro', valore: L.lungo(sc.iso), campi: ['termine', 'data_scadenza'] }); } else {
        const d = prendi();
        if (d) { r.termine = false; r.data_inizio = d.iso; g.push({ etichetta: 'Dal', valore: L.lungo(d.iso), campi: ['termine', 'data_inizio'] }); }
      }
    }

    const prova = tipo === 'sentenza' ? null : L.ce(x, 'cambiale', 'assegno') ? 'titolo'
      : L.ce(x, 'niente di scritto', 'nessuna prova', 'non ho prove', 'senza prove') ? 'niente'
        : L.ce(x, 'contratto firmato', 'foglio firmato', 'scrittura privata', 'ha firmato', 'lettera di incarico', 'contratto scritto') ? 'firmato'
          : L.ce(x, 'fattura elettronica') ? 'fattura'
            : L.ce(x, 'ho i messaggi', 'nei messaggi', 'ho la chat', 'messaggi in cui') ? 'messaggi'
              : L.ce(x, 'bonifico') ? 'bonifico'
                : L.ce(x, 'testimon') ? 'testimoni' : null;
    metti('prova', prova, 'Prova', PROVA[prova]);
    if (L.ce(x, 'in germania', 'in francia', 'in spagna', 'in belgio', 'in austria', 'in olanda', 'in polonia', 'in romania', 'in portogallo')) metti('estero', 'ue', 'Vive', 'in un altro Paese dell\'Unione');
    if (L.ce(x, 'non ha niente', 'nullatenente', 'e disoccupat')) metti('beni', false, 'Stipendio o beni', 'no');
    else if (L.ce(x, 'ha uno stipendio', 'ha un lavoro fisso', 'ha una casa')) metti('beni', true, 'Stipendio o beni', 'sì');
    if (tipo === 'prestito' && L.ce(x, 'a mio marito', 'a mia moglie')) metti('legame', 'coniuge', 'Siete', 'sposati');
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    return `Ti devono${r.importo ? ` ${L.euro(r.importo)}` : ' dei soldi'}${r.tipo && r.tipo !== 'altro' ? ` per ${TIPO[r.tipo]}` : ''}${r.debitore ? `: li deve ${DEBITORE[r.debitore]}` : ''}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'tipo', testo: 'Perché ti devono dei soldi?', scelte: [['prestito', 'Un prestito'], ['fattura', 'Una fattura'], ['occasionale', 'Un lavoro occasionale'], ['vendita', 'Ho venduto qualcosa'], ['caparra', 'Caparra o acconto'], ['sentenza', 'Ho già una sentenza'], ['altro', 'Altro']] },
    { id: 'debitore', testo: 'Chi ti deve i soldi?', scelte: [['privato', 'Una persona'], ['impresa', 'Un\'impresa o un professionista'], ['pa', 'Un ente pubblico']] },
    { id: 'importo', testo: 'Quanto ti devono?', tipo: 'euro', segnaposto: 'es. 900' },
    { id: 'termine', testo: 'C\'era un giorno fissato per pagare?', tipo: 'si_no', quando: (r) => Boolean(r.tipo) && r.tipo !== 'sentenza' && !r.data_inizio },
  ],

  async scoperte(r, L, c) {
    if (!r.tipo || !r.importo) return [];
    const { valutaCredito, fmtEur, lungo } = await import('./regole.js');
    const e = valutaCredito(r, { oggi: c.oggi });
    const out = [], p = e.prescrizione, i = e.interessi;
    const fonte = (id) => e.fonti.find((f) => f.id === id)?.titolo || e.fonti[0]?.titolo || '';
    if (p?.scade && p.stato === 'scaduta') out.push({ tono: 'forse', titolo: `Il termine sembra passato il ${lungo(p.scade)}.`, testo: 'Controlla se prima c\'è stata una richiesta scritta o un pagamento parziale: farebbero ripartire il conto.', fonte: fonte(p.regola.id) });
    else if (p?.scade && p.stato !== 'ferma') out.push({ tono: p.stato === 'vicina' ? 'forse' : 'si', titolo: `Sei in tempo fino al ${lungo(p.scade)}.`, testo: 'Una richiesta scritta che arriva prima di quella data fa ripartire il conto.', fonte: fonte(p.regola.id) });
    if (i?.totale > 0) out.push({ tono: 'si', titolo: `Oggi può valere ${fmtEur(e.totale)}.`, testo: `Ci sono ${fmtEur(i.totale)} di interessi ${i.regime === 'mora' ? 'di mora' : 'legali'}${i.forfait ? ` e ${fmtEur(i.forfait)} di spese di recupero` : ''}.`, fonte: fonte(i.regime === 'mora' ? 'mora_commerciale' : 'tasso_legale') });
    if (e.giudice && r.tipo !== 'sentenza' && r.estero !== 'ue') out.push({ tono: 'info', titolo: e.giudice.daSolo ? 'Dal giudice di pace puoi andare anche senza avvocato.' : `Decide il ${e.giudice.nome}, di regola con un avvocato.`, testo: `Un decreto ingiuntivo costa ${fmtEur(e.costi.vive)} di spese vive, oltre alla notifica. Serve una prova scritta.`, fonte: fonte('gdp_da_soli') });
    return out.slice(0, 3);
  },

  esempi: [
    ['ho prestato 900 euro a un amico, doveva ridarmeli entro il 30 giugno 2025 e non mi ha restituito niente, ho i messaggi', { tipo: 'prestito', debitore: 'privato', importo: 900, termine: true, data_scadenza: '2025-06-30', prova: 'messaggi' }],
    ['un cliente non mi paga la fattura di 3.400 euro, e una srl, scaduta il 30 aprile', { tipo: 'fattura', debitore: 'impresa', importo: 3400, data_scadenza: 'AAAA-04-30' }],
    ['Mi devono dei soldi per un lavoro occasionale, 600 euro, la ditta non risponde', { tipo: 'occasionale', debitore: 'impresa', importo: 600 }],
    ['il venditore non vuole ridarmi la caparra di 1500 euro, hanno annullato loro', { tipo: 'caparra', importo: 1500, caparra_doppio: true }],
    ['come si scrive una messa in mora per un prestito tra privati di 2.000 euro?', { tipo: 'prestito', debitore: 'privato', importo: 2000 }],
    ['Il Comune di Bari non paga la fattura di 7.800 euro per la manutenzione del verde', { tipo: 'fattura', debitore: 'pa', importo: 7800, natura: 'servizio' }],
    ['ho vinto la causa ma lui non paga, la sentenza e del 10 febbraio 2025, mi deve dare 4200 euro', { tipo: 'sentenza', importo: 4200, data_titolo: '2025-02-10' }],
    ['gli ho prestato 5000 euro con bonifico nove anni fa, non mi ha ridato niente', { tipo: 'prestito', importo: 5000, prova: 'bonifico', termine: false }],
    ['un amico mi deve 900 euro e non me li ridà', { debitore: 'privato', importo: 900 }],
    ['mia cugina mi deve ancora 350 euro, niente di scritto', { debitore: 'privato', importo: 350, prova: 'niente' }],
    ['posso fare un decreto ingiuntivo contro un cliente che vive in Germania per una fattura non pagata da 1.800 euro', { tipo: 'fattura', importo: 1800, estero: 'ue' }],
  ],
};
