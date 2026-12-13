// «Raccontalo al Polpo» per Sanità: i tuoi diritti. Dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.
// Legge solo la situazione (cosa serve, date, struttura pubblica o privata): mai diagnosi, nomi o dati personali.
// I tempi d'attesa per visite ed esami sono di «La visita nei tempi» (liste-attesa), il ticket di «Mi spetta».

const CASI = { cartella: 'cartella clinica', fse: 'Fascicolo sanitario elettronico', medico: 'medico di famiglia o pediatra', reclamo: 'reclamo all\'ASL o all\'ospedale', danno: 'danno da cure', dat: 'consenso e DAT', estero: 'cure all\'estero' };
// le Regioni come le scrive lo strumento (sanita/dati/fonti.json, difensori civici): Trento e Bolzano a parte;
// l'elenco dei Comuni dello sportello dice «Trentino-Alto Adige», e decide la sigla della provincia
const REGIONI = ['Abruzzo', 'Basilicata', 'Calabria', 'Campania', 'Emilia-Romagna', 'Friuli Venezia Giulia', 'Lazio', 'Liguria', 'Lombardia', 'Marche', 'Molise', 'Piemonte', 'Puglia', 'Sardegna', 'Sicilia', 'Toscana', 'Provincia autonoma di Bolzano', 'Provincia autonoma di Trento', 'Umbria', 'Valle d\'Aosta', 'Veneto'];
const regioneDi = (nome, sigla) => (nome === 'Trentino-Alto Adige' ? `Provincia autonoma di ${sigla === 'BZ' ? 'Bolzano' : 'Trento'}` : REGIONI.includes(nome) ? nome : null);
const norma = (t) => t.toLowerCase().replace(/[-']/g, ' ');
const PAESI = ['Austria', 'Belgio', 'Bulgaria', 'Cipro', 'Croazia', 'Danimarca', 'Estonia', 'Finlandia', 'Francia', 'Germania', 'Grecia', 'Irlanda', 'Islanda', 'Lettonia', 'Liechtenstein', 'Lituania', 'Lussemburgo', 'Malta', 'Norvegia', 'Paesi Bassi', 'Olanda', 'Polonia', 'Portogallo', 'Repubblica Ceca', 'Romania', 'Slovacchia', 'Slovenia', 'Spagna', 'Svezia', 'Svizzera', 'Ungheria'];
const punto = (t) => (/[.?!]$/.test(t) ? t : `${t}.`);

export default {
  strumento: 'sanita',
  nome: 'Sanità: i tuoi diritti',
  chiave: 'sanita-v1',
  parole: ['il testamento biologico', 'cartella clinica', 'chiedo la cartella', 'chiedere la cartella', 'in ospedale', 'documentazione sanitaria', 'copia della cartella', 'fascicolo sanitario', ' fse ', 'medico di famiglia', 'medico di base', 'pediatra', 'cambiare medico', 'cambio medico', 'cambio del medico', 'reclamo all\'asl', 'reclamo asl', 'reclamo all\'ospedale', 'reclamo al pronto soccorso', 'pronto soccorso', 'malasanita', 'errore medico', 'errore dei medici', 'danno da cure', 'operazione andata male', 'intervento andato male', 'testamento biologico', 'biologico', 'fine vita', 'disposizioni anticipate', 'consenso informato', 'tessera europea', 'cure all\'estero', 'curarmi all\'estero', 'farmi operare all\'estero', 'farmi operare in', 'curarmi in', 'ricoverato all\'estero', 'direttore sanitario', 'direzione sanitaria'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const caso = [
      ['danno', ['malasanita', 'errore medico', 'errore dei medici', 'danno da cure', 'operazione andata male', 'intervento andato male', 'sbagliato l\'operazione', 'sbagliato la diagnosi', 'infezione ospedaliera', 'risarcimento']],
      ['cartella', ['cartella clinica', 'documentazione sanitaria', 'copia della cartella', 'cartella del ricovero', 'referti del ricovero']],
      ['dat', ['testamento biologico', 'disposizioni anticipate', ' dat ', 'consenso informato', 'rifiutare le cure', 'rifiutare un trattamento', 'accanimento', 'pianificazione condivisa']],
      ['estero', ['all\'estero', 'tessera europea', ' team ', 'in un altro paese', ...PAESI.map((p) => ` in ${norma(p)}`)]],
      ['fse', ['fascicolo sanitario', ' fse ', 'fascicolo elettronico']],
      ['medico', ['medico di famiglia', 'medico di base', 'pediatra', 'cambiare medico', 'cambio medico', 'cambio del medico', 'scegliere il medico', 'mio medico']],
      ['reclamo', ['reclamo', 'lamentarmi', 'lamentela', 'pronto soccorso', 'maleducat', 'trattato male', 'trattata male', ' urp']],
    ].find(([, p]) => L.ce(x, ...p))?.[0];
    if (caso) { r.caso = caso; g.push({ etichetta: 'Ti serve', valore: CASI[caso], campi: ['caso'] }); }
    const date = L.date(x, { oggi: c.oggi });
    const figlio = L.ce(x, 'mio figlio', 'mia figlia', 'il bambino', 'la bambina', 'mio bambino');
    const morto = L.ce(x, 'morto', 'morta', 'deceduto', 'deceduta', 'scomparso', 'scomparsa', 'e mancato', 'e mancata');

    if (caso === 'cartella') {
      const p = L.parente(x);
      const chi = morto ? 'erede' : figlio ? 'genitore' : L.ce(x, 'amministratore di sostegno', 'tutore') ? 'tutore' : L.ce(x, 'delega', 'delegat') ? 'delegato' : p ? null : L.ce(x, 'la mia cartella', 'mia cartella', 'sono stato ricoverato', 'sono stata ricoverata', 'per me', 'miei referti') ? 'io' : null;
      if (chi) { r.chi = chi; g.push({ etichetta: 'Chi la chiede', valore: { io: 'tu, per te', delegato: 'tu, con delega', genitore: 'tu, per un figlio minorenne', tutore: 'tu, come tutore o amministratore', erede: 'tu, per un familiare morto' }[chi], campi: ['chi'] }); }
      const inviata = ['chiest', 'richiest', 'mandat', 'inviat', 'spedit', ' pec', 'raccomandata'];
      for (const d of date) if (!r.data_richiesta && L.vicino(x, d.i, inviata, 40, 25)) r.data_richiesta = d.iso;
      if (r.data_richiesta) {
        g.push({ etichetta: 'Richiesta arrivata', valore: L.breve(r.data_richiesta), campi: ['data_richiesta'] });
        const ricevuto = L.opzione(x, [['parziale', ['solo in parte', 'solo una parte', 'incomplet', 'mancano']], ['no', ['non me l\'hanno', 'non mi hanno', 'non l\'ho ricevuta', 'non ho ricevuto', 'ancora niente', 'nessuna risposta', 'non rispondono']], ['si', ['l\'ho ricevuta', 'me l\'hanno data', 'ho ricevuto tutto']]]);
        if (ricevuto) { r.ricevuto = ricevuto; g.push({ etichetta: 'Ricevuta', valore: { no: 'no', parziale: 'solo in parte', si: 'sì' }[ricevuto], campi: ['ricevuto'] }); }
      }
    }
    if (caso === 'cartella' || caso === 'danno') {
      const struttura = L.opzione(x, [['privata', ['clinica privata', 'struttura privata', 'convenzionat', 'privata']], ['pubblica', ['ospedale pubblico', 'struttura pubblica', ' asl', 'policlinico', 'azienda ospedaliera']]]);
      if (struttura) { r.struttura = struttura; g.push({ etichetta: 'Struttura', valore: struttura, campi: ['struttura'] }); }
      const formato = L.opzione(x, [['digitale', [' pdf', 'per email', 'per pec', 'digitale', 'elettronic']], ['carta', ['su carta', 'cartacea', 'fotocopi']]]);
      if (formato) { r.formato = formato; g.push({ etichetta: 'Formato', valore: formato === 'digitale' ? 'elettronico' : 'su carta', campi: ['formato'] }); }
    }

    if (caso === 'fse') {
      const cosa = L.opzione(x, [['oscurare', ['oscurare', 'nascond', 'oscuramento']], ['delega', ['delega', 'delegare']], ['consenso', ['consenso', 'revocare']], ['accessi', ['chi l\'ha consultato', 'chi ha consultato', 'chi ha visto', 'chi ha guardato', 'accessi al']], ['manca_documento', ['manca', 'non c\'e il referto', 'non trovo il referto', 'non compare', 'non e stato caricato']], ['minore', ['mio figlio', 'mia figlia']], ['accedere', ['entrare', 'accedere', 'come si usa', 'come funziona']]]);
      if (cosa) { r.fse_cosa = cosa; g.push({ etichetta: 'Sul fascicolo', valore: { oscurare: 'nascondere un documento', delega: 'delegare una persona', consenso: 'consenso alla consultazione', accessi: 'chi l\'ha consultato', manca_documento: 'manca un documento', minore: 'il fascicolo di un figlio', accedere: 'entrare e capire' }[cosa], campi: ['fse_cosa'] }); }
      if (cosa === 'manca_documento') for (const d of date) if (!r.data_prestazione_fse) { r.data_prestazione_fse = d.iso; g.push({ etichetta: 'Prestazione del', valore: L.breve(d.iso), campi: ['data_prestazione_fse'] }); }
      if (cosa === 'delega') for (const d of date) if (!r.data_delega) { r.data_delega = d.iso; g.push({ etichetta: 'Delega del', valore: L.breve(d.iso), campi: ['data_delega'] }); }
    }

    if (caso === 'medico') {
      const perChi = figlio || L.ce(x, 'pediatra') ? 'figlio' : L.ce(x, 'per me', 'il mio medico', 'mio medico', 'cambiare medico', 'cambio medico', 'il medico di famiglia', 'medico di base') ? 'io' : null;
      if (perChi) { r.per_chi = perChi; g.push({ etichetta: 'Per chi', valore: perChi === 'io' ? 'per te' : 'per un figlio', campi: ['per_chi'] }); }
      if (perChi === 'io') {
        const azione = L.opzione(x, [['ricusato', ['non vuole piu', 'ricusat', 'mi ha cacciato', 'non mi vuole piu']], ['trasferimento', ['mi sono trasferit', 'ho cambiato residenza', 'nuova asl', 'cambiato asl']], ['cambiare', ['cambiare', 'cambio']], ['scegliere', ['scegliere', 'non ho il medico', 'non ho un medico', 'senza medico', 'andato in pensione']]]);
        if (azione) { r.azione = azione; g.push({ etichetta: 'Cosa fare', valore: { ricusato: 'il medico non ti segue più', trasferimento: 'trasferimento', cambiare: 'cambiare medico', scegliere: 'scegliere il medico' }[azione], campi: ['azione'] }); }
        const dove = L.opzione(x, [['extra_ue', ['permesso di soggiorno']], ['domicilio', ['fuori sede', 'domicilio', 'studio a', 'lavoro a', 'non sono residente', 'residenza altrove', 'residenza e in', 'residente in un altro']], ['residente', ['sono residente', 'abito qui']]]);
        if (dove) { r.dove_vivi = dove; g.push({ etichetta: 'Dove vivi', valore: { extra_ue: 'con permesso di soggiorno', domicilio: 'qui, ma residente altrove', residente: 'residente' }[dove], campi: ['dove_vivi'] }); }
        if (azione === 'ricusato') for (const d of date) if (!r.data_ricusazione) { r.data_ricusazione = d.iso; g.push({ etichetta: 'Ricusazione', valore: L.breve(d.iso), campi: ['data_ricusazione'] }); }
      }
    }

    if (caso === 'reclamo') {
      const motivo = L.opzione(x, [['negata', ['negat', 'rifiutat', 'non mi hanno fatto', 'non hanno voluto', 'non mi hanno visitat']], ['tempi', ['ore di attesa', 'ore ad aspettare', 'ore in attesa', 'aspettato', 'atteso', 'attesa lunga', 'tempi di attesa']], ['comportamento', ['maleducat', 'scortes', 'trattato male', 'trattata male', 'urlat', 'offes']], ['disservizio', ['sporc', 'pulizia', 'disorganizz', 'nessuna informazione', 'senza informazioni', 'bagni']]]);
      if (motivo) { r.motivo_reclamo = motivo; g.push({ etichetta: 'Motivo', valore: { negata: 'prestazione negata', tempi: 'tempi d\'attesa', comportamento: 'comportamento del personale', disservizio: 'disservizio' }[motivo], campi: ['motivo_reclamo'] }); }
      for (const d of date) {
        if (!r.data_reclamo && L.vicino(x, d.i, ['ho fatto reclamo', 'ho fatto il reclamo', 'ho presentato', 'ho mandato', 'reclamo il', 'reclamo del'], 40, 0)) r.data_reclamo = d.iso;
        else if (!r.data_fatto) r.data_fatto = d.iso;
      }
      if (r.data_fatto) g.push({ etichetta: 'Quando', valore: L.breve(r.data_fatto), campi: ['data_fatto'] });
      if (r.data_reclamo) {
        g.push({ etichetta: 'Reclamo presentato', valore: L.breve(r.data_reclamo), campi: ['data_reclamo'] });
        const risposta = L.opzione(x, [['no', ['nessuna risposta', 'non mi hanno rispost', 'non rispondono', 'ancora niente']], ['insoddisfacente', ['non risolve', 'risposta generica', 'mi hanno risposto ma']], ['si', ['hanno risolto', 'risolto']]]);
        if (risposta) { r.risposta = risposta; g.push({ etichetta: 'Risposta', valore: { no: 'nessuna', insoddisfacente: 'non risolve', si: 'risolto' }[risposta], campi: ['risposta'] }); }
      }
      const reg = REGIONI.find((n) => x.includes(` ${norma(n)} `)) || regioneDi(c.comuni[0]?.regione, c.comuni[0]?.sigla);
      if (reg) { r.regione = reg; g.push({ etichetta: 'Regione', valore: reg, campi: ['regione'] }); }
    }

    if (caso === 'danno') {
      for (const d of date) if (!r.data_cure) r.data_cure = d.iso;
      if (r.data_cure) g.push({ etichetta: 'Cure del', valore: L.breve(r.data_cure), campi: ['data_cure'] });
      const chi = L.opzione(x, [['libero_professionista', ['studio privato', 'dentista privato', 'medico privato', 'chirurgo privato', 'privatamente', 'che ho pagato io', 'dal dentista']], ['struttura', ['ospedale', 'clinica', 'policlinico', 'pronto soccorso', 'reparto']]]);
      if (chi) { r.chi_danno = chi; g.push({ etichetta: 'Chi ti ha curato', valore: chi === 'struttura' ? 'un ospedale o una clinica' : 'un professionista privato', campi: ['chi_danno'] }); }
      const cartella = L.siNo(x, ['ho la cartella', 'ho gia la cartella', 'ho avuto la cartella'], ['non ho la cartella', 'senza la cartella', 'non mi danno la cartella', 'non mi hanno dato la cartella']);
      if (cartella !== null) { r.cartella_avuta = cartella; g.push({ etichetta: 'Cartella clinica', valore: cartella ? 'ce l\'hai' : 'da chiedere', campi: ['cartella_avuta'] }); }
    }

    if (caso === 'dat') {
      const cosa = L.opzione(x, [['minore_incapace', ['chi decide', 'incapace', 'minorenne', 'non puo decidere', 'in coma']], ['pianificare', ['pianificazione', 'pianificare']], ['rifiutare', ['rifiutare', 'rifiuto', 'revocare il consenso', 'non voglio essere', 'non voglio la']], ['modificare', ['cambiare le dat', 'modificare le dat', 'revocare le dat', 'cambiare il testamento biologico']], ['redigere', ['testamento biologico', 'disposizioni anticipate', 'fare le dat', 'scrivere le dat', ' dat ']]]);
      if (cosa) { r.dat_cosa = cosa; g.push({ etichetta: 'Cosa vuoi fare', valore: { redigere: 'scrivere le DAT', modificare: 'cambiare le DAT', rifiutare: 'rifiutare un trattamento', minore_incapace: 'chi decide per chi non può', pianificare: 'pianificare le cure' }[cosa], campi: ['dat_cosa'] }); }
      if (cosa === 'redigere' || cosa === 'modificare') {
        const modo = L.opzione(x, [['notaio', ['notaio']], ['consolato', ['consolato']], ['comune', ['in comune', 'al comune', 'all\'anagrafe', 'ufficio di stato civile']]]);
        if (modo) { r.modo_dat = modo; g.push({ etichetta: 'Dove', valore: { notaio: 'dal notaio', consolato: 'al consolato', comune: 'in Comune' }[modo], campi: ['modo_dat'] }); }
      }
    }

    if (caso === 'estero') {
      const cosa = L.opzione(x, [['programmata', ['andare a curarmi', 'farmi operare', 'farmi curare', 'apposta', 'programmat', 'voglio curarmi', 'vorrei curarmi', 'mi voglio operare']], ['viaggio', ['in vacanza', 'in viaggio', 'durante', 'mi sono ammalat', 'incidente', 'in gita', 'erasmus']]]);
      if (cosa) { r.estero_cosa = cosa; g.push({ etichetta: 'Cure', valore: cosa === 'viaggio' ? 'durante un soggiorno' : 'programmate, apposta', campi: ['estero_cosa'] }); }
      const paese = PAESI.find((p) => x.includes(` ${norma(p)} `));
      if (paese) { r.paese = paese === 'Olanda' ? 'Paesi Bassi' : paese; g.push({ etichetta: 'Paese', valore: r.paese, campi: ['paese'] }); }
      if (cosa === 'programmata' && L.ce(x, 'ricover', 'operazione', 'intervento', 'operare', 'notte')) { r.ricovero_notte = true; g.push({ etichetta: 'Con ricovero', valore: 'sì: serve l\'autorizzazione', campi: ['ricovero_notte'] }); }
    }
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    const frasi = { cartella: 'Vuoi la cartella clinica o altri documenti sanitari', fse: 'Una cosa da fare sul Fascicolo sanitario elettronico', medico: r.per_chi === 'figlio' ? 'Il pediatra o il medico di tuo figlio' : 'Scegliere o cambiare il medico di famiglia', reclamo: 'Un reclamo all\'ASL o all\'ospedale', danno: 'Pensi di aver subito un danno dalle cure', dat: 'Il consenso alle cure e le disposizioni anticipate (DAT)', estero: `Cure all'estero${r.paese ? `, in ${r.paese}` : ''}` };
    return `${frasi[r.caso] || 'Un diritto in sanità'}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'caso' },
    { id: 'struttura', quando: (r) => r.caso === 'cartella' || r.caso === 'danno' },
    { id: 'data_richiesta', testo: 'Hai già mandato la richiesta? In che giorno è arrivata alla struttura?', quando: (r) => r.caso === 'cartella' },
    { id: 'data_fatto', quando: (r) => r.caso === 'reclamo' },
    { id: 'regione', tipo: 'comune', testo: 'In quale Comune è la struttura? Serve per il difensore civico della Regione.', quando: (r) => r.caso === 'reclamo', imposta: (r, cm) => { const reg = regioneDi(cm.regione, cm.sigla); if (reg) r.regione = reg; } },
    { id: 'data_cure', quando: (r) => r.caso === 'danno' },
    { id: 'per_chi', quando: (r) => r.caso === 'medico' },
    { id: 'fse_cosa', quando: (r) => r.caso === 'fse' },
    { id: 'dat_cosa', quando: (r) => r.caso === 'dat' },
    { id: 'estero_cosa', quando: (r) => r.caso === 'estero' },
  ],

  async scoperte(r, L, c) {
    if (!r.caso) return [];
    const { valutaSanita } = await import('./regole.js');
    const e = valutaSanita(r, { oggi: c.oggi });
    const fonte = e.fonti[0]?.titolo || '';
    const fonteDi = (...ids) => (ids.map((id) => e.fonti.find((f) => f.id === id)).find(Boolean) || e.fonti[0])?.titolo || '';
    const out = [];
    const v = e.verdetto;
    if (v?.titolo && v.tono !== 'dato') out.push({ tono: v.tono === 'si' ? 'si' : 'forse', titolo: punto(v.titolo), testo: v.testo, fonte });
    else if (v?.titolo && !/\?$/.test(v.titolo)) out.push({ tono: 'info', titolo: punto(v.titolo), testo: v.testo, fonte });
    const prossima = e.scadenze.find((s) => !s.scaduta && !v?.titolo?.includes(L.lungo(s.data)));
    const fonteScadenza = (t) => (/5 anni/.test(t) ? fonteDi('prescrizione_5') : /10 anni/.test(t) ? fonteDi('prescrizione_10') : /integrazioni|documenti/.test(t) ? fonteDi('cartella_7_30') : /silenzio/.test(t) ? fonteDi('accesso_silenzio_30') : /reclamo|direttore generale/i.test(t) ? fonteDi('reclamo_15') : fonte);
    if (prossima) out.push({ tono: 'info', titolo: `${prossima.titolo}: ${L.lungo(prossima.data)}.`, testo: prossima.testo, fonte: fonteScadenza(prossima.titolo) });
    const voce = e.voci.find((x) => x.esito !== 'dato' && x.titolo !== v?.titolo && /difensore|costa|prescrizione|chi risponde/i.test(x.titolo));
    if (voce) out.push({ tono: voce.esito === 'si' ? 'info' : 'forse', titolo: punto(voce.titolo), testo: voce.spiegazione, fonte: /prescrizione/i.test(voce.titolo) ? fonteDi('interruzione') : /difensore/i.test(voce.titolo) ? fonteDi('garante_salute') : /costa/i.test(voce.titolo) ? fonteDi('copia_costo', 'gdpr_copia') : /chi risponde/i.test(voce.titolo) ? fonteDi('resp_struttura') : fonte });
    for (const x of e.rimandi || []) if (out.length < 2 && x.strumento === 'liste-attesa') out.push({ tono: 'info', titolo: `Per i tempi d'attesa c'è «${x.titolo}».`, testo: x.testo, fonte: '' });
    return out.slice(0, 3);
  },

  esempi: [
    ['voglio la copia della cartella clinica del ricovero di marzo, l\'ho chiesta con la pec il 20 novembre e non me l\'hanno ancora data', { caso: 'cartella', data_richiesta: '2026-11-20', ricevuto: 'no', chi: undefined }],
    ['mia madre e morta in ospedale, come chiedo la cartella clinica?', { caso: 'cartella', chi: 'erede' }],
    ['voglio cambiare medico di famiglia, sono fuori sede per studio', { caso: 'medico', per_chi: 'io', azione: 'cambiare', dove_vivi: 'domicilio' }],
    ['il pediatra di mia figlia va in pensione', { caso: 'medico', per_chi: 'figlio' }],
    ['al pronto soccorso di Bari ho aspettato 9 ore il 2 dicembre, voglio fare reclamo', { caso: 'reclamo', motivo_reclamo: 'tempi', data_fatto: '2026-12-02', regione: 'Puglia' }],
    ['come faccio il testamento biologico dal notaio', { caso: 'dat', dat_cosa: 'redigere', modo_dat: 'notaio' }],
    ['credo sia un errore medico, mi hanno operato in ospedale il 3 marzo 2025 e non ho la cartella', { caso: 'danno', data_cure: '2025-03-03', chi_danno: 'struttura', cartella_avuta: false }],
    ['come nascondo un referto dal fascicolo sanitario', { caso: 'fse', fse_cosa: 'oscurare' }],
    ['vorrei farmi operare in germania, la asl mi rimborsa?', { caso: 'estero', estero_cosa: 'programmata', paese: 'Germania', ricovero_notte: true }],
    ['mi sono ammalato in vacanza in spagna, ho la tessera europea', { caso: 'estero', estero_cosa: 'viaggio', paese: 'Spagna' }],
  ],
};
