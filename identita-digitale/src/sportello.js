// «Raccontalo al Polpo» per SPID, CIE e PEC: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.
// Mai nomi, codici fiscali, recapiti, PIN o password: solo che cosa serve, che cosa c'è già e le date.

const OBIETTIVI = {
  servizi: 'entrare nei servizi online', documenti: 'avere i documenti sul telefono', comunicare: 'PEC o domicilio digitale',
  firmare: 'firmare un documento', aiutare: 'aiutare un\'altra persona', figlio: 'identità digitale per un figlio', codici: 'codici persi',
  numero: 'numero di telefono cambiato', paga: 'il gestore chiede di pagare', chiude: 'il gestore chiude', clonato: 'SPID o CIE usati da altri',
  rifiuto: 'accesso non accettato',
};
const FRASE = {
  servizi: 'Vuoi entrare nei servizi online con un\'identità digitale', documenti: 'Vuoi avere i documenti sul telefono', comunicare: 'Vuoi capire se ti serve una PEC o un domicilio digitale',
  firmare: 'Devi firmare un documento al computer o al telefono', aiutare: 'Vuoi usare i servizi online per un\'altra persona', figlio: 'Vuoi un\'identità digitale per un figlio minorenne', codici: 'Hai perso un codice o una password',
  numero: 'Hai cambiato numero di telefono e devi aggiornare l\'identità digitale', paga: 'Il tuo gestore SPID chiede di pagare', chiude: 'Il tuo gestore SPID chiude', clonato: 'Qualcuno ha usato la tua identità digitale',
  rifiuto: 'Un ufficio non accetta il tuo SPID o la tua CIE',
};
const GESTORI = [
  ['poste', ['poste', 'posteid']], ['aruba', ['aruba']], ['infocert', ['infocert']], ['sielte', ['sielte']], ['namirial', ['namirial']],
  ['register', ['register', 'spiditalia']], ['tim', [' tim ', 'tim id']], ['lepida', ['lepida']], ['etna', ['etnaid', 'etna id']],
  ['infocamere', ['infocamere', 'camera di commercio']], ['intesi', ['intesi group']], ['teamsystem', ['teamsystem', 'team system']],
];
const NOMI_GESTORI = { poste: 'Poste', aruba: 'Aruba', infocert: 'InfoCert', sielte: 'Sielte', namirial: 'Namirial', register: 'Register', tim: 'TIM', lepida: 'Lepida', etna: 'EtnaID', infocamere: 'InfoCamere', intesi: 'Intesi Group', teamsystem: 'TeamSystem' };
const COSE_PERSE = { pin: 'il PIN della CIE', puk: 'il PUK', password_cie: 'la password della CIE', password_spid: 'la password di SPID' };
const TELEFONI = { nfc: 'smartphone con NFC', no_nfc: 'smartphone senza NFC', semplice: 'cellulare semplice', nessuno: 'nessuno' };
const ACCETTA = { solo_spid: 'solo SPID', solo_cie: 'solo la CIE', credenziali: 'solo le sue password' };

export default {
  strumento: 'identita-digitale',
  nome: 'SPID, CIE e PEC',
  chiave: 'identita-digitale-v1',
  parole: [
    ' spid', ' lo spid', ' uno spid', ' due spid', ' doppio spid', ' mio spid', ' suo spid', 'spid a mio nome', 'spid a nome mio', 'spid clonat', 'spid fals', 'clonato lo spid', 'spid minor', 'spid poste', 'spid aruba', 'posteid',
    'gestore spid', 'gestore dello spid', 'identita digital', 'cieid', 'entra con cie', 'entrare con la cie', 'credenziali cie', ' cie ', 'carta d\'identita elettronica per entrare',
    ' puk', ' il puk', 'perso il puk', 'codici dello spid', 'codice dello spid', 'codici spid', 'numero dello spid', 'spid per mio figlio', 'spid per mia figlia', 'spid per un minor', 'password di spid', 'password dello spid', 'spid gratis', 'gratis lo spid', 'pin della cie', 'pin della carta d\'identita', 'pin carta d\'identita', 'it-wallet', 'it wallet', 'portafoglio digitale', 'documenti su io', 'documenti sull\'app io', 'patente sul telefono', 'patente sull\'app',
    'domicilio digitale', ' inad', 'posta certificata', 'posta elettronica certificata', 'mi serve la pec', 'mi serve una pec', 'fare la pec', 'aprire una pec', 'attivare la pec',
    'firma digitale', 'firmare digitalmente', 'firmare con la cie', 'ciesign', 'delega digitale', 'delega inps', 'delega identita', 'servizi online', 'accetta solo', 'accettano solo', 'difensore civico digitale', 'difensore civico per il digitale',
  ],
  peso: 1,

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === null || v === undefined) return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };
    const eta = L.eta(x);
    const altro = L.ce(x, 'mia madre', 'mio padre', 'mia mamma', 'mio papa', 'i miei genitori', 'mia nonna', 'mio nonno', 'mia zia', 'mio zio', 'mia suocera', 'mio suocero', 'mio marito', 'mia moglie', 'un anziano', 'un\'anziana', 'un genitore');
    const figlio = L.ce(x, 'mio figlio', 'mia figlia', 'i miei figli', 'minorenne', 'minore', 'minori', 'bambin', 'ragazzin');

    const obiettivo = L.ce(x, 'a mio nome', 'a nome mio', 'spid clonat', 'clonato lo spid', 'clonato la mia identita', 'mi hanno clonato', 'spid fals', 'non ho mai chiesto', 'mai attivato', 'usato il mio spid', 'usato lo spid', 'doppio spid', 'rubato lo spid', 'rubato la cie', 'rubata la cie', 'rubato le credenziali') ? 'clonato'
      : L.ce(x, 'accetta solo', 'accettano solo', 'solo con spid', 'solo con lo spid', 'solo con la cie', 'solo spid', 'non accetta la cie', 'non accetta lo spid', 'non accettano la cie', 'non accettano lo spid', 'difensore civico digitale', 'difensore civico per il digitale') ? 'rifiuto'
        : L.ce(x, 'cambiato numero', 'cambiato il numero', 'cambiato cellulare', 'cambiato il cellulare', 'numero nuovo', 'nuovo numero', 'vecchio numero', 'cambiato telefono', 'cambiare numero') ? 'numero'
          : L.ce(x, 'chiude il servizio', 'il gestore chiude', 'spid chiude', 'ha chiuso', 'non e piu gestore', 'cessa il servizio', 'cessato', 'teamsystem', 'team system') ? 'chiude'
            : L.ce(x, 'chiede soldi', 'mi chiede di pagare', 'chiedono di pagare', 'a pagamento', 'canone', 'devo pagare', 'mi fanno pagare', 'costo dello spid', 'spid gratis', 'spid gratuit', 'rinnovare lo spid', 'rinnovo spid', 'rinnovo dello spid', 'euro all\'anno', 'euro l\'anno') ? 'paga'
              : L.ce(x, ' puk', 'perso il pin', 'dimenticato il pin', 'non trovo il pin', 'non ricordo il pin', 'pin bloccato', 'pin della cie', 'pin della carta', 'password dello spid', 'password di spid', 'password spid', 'password della cie', 'dimenticato la password', 'perso la password', 'non ricordo la password') ? 'codici'
                : figlio && !L.ce(x, 'aiuta mio padre') ? 'figlio'
                  : altro || L.ce(x, 'delega digitale', 'delega inps', 'delega identita', 'al posto suo', 'al suo posto') ? 'aiutare'
                    : L.ce(x, ' pec', 'posta certificata', 'posta elettronica certificata', 'domicilio digitale', ' inad') ? 'comunicare'
                      : L.ce(x, 'firma digitale', 'firmare digitalmente', 'firmare un pdf', 'firmare con la cie', 'ciesign', 'firma elettronica') ? 'firmare'
                        : L.ce(x, 'wallet', 'portafoglio digitale', 'documenti su io', 'documenti sull\'app io', 'patente sul telefono', 'patente sull\'app', 'tessera sanitaria sul telefono') ? 'documenti'
                          : L.ce(x, ' spid', ' cie ', 'identita digital', 'cieid', 'servizi online', 'entrare') ? 'servizi' : null;
    metti('obiettivo', obiettivo, 'Cosa ti serve', OBIETTIVI[obiettivo]);

    const gestore = L.opzione(x, GESTORI);
    if (gestore && ['clonato', 'numero', 'chiude', 'paga', 'codici', 'servizi'].includes(obiettivo)) metti('gestore', gestore, 'Gestore', NOMI_GESTORI[gestore]);

    if (obiettivo === 'clonato') {
      const cosa = L.ce(x, 'rubato la cie', 'rubata la cie', 'rubato la carta d\'identita', 'credenziali cie', 'credenziali della cie') ? 'cie'
        : L.ce(x, 'usato il mio spid', 'usato lo spid', 'entrati col mio spid', 'entrati con il mio spid', 'rubato lo spid') ? 'usato'
          : L.ce(x, 'a mio nome', 'a nome mio', 'doppio spid', 'spid fals', 'non ho mai chiesto', 'mai attivato') ? 'attivato' : null;
      metti('clonato_cosa', cosa, 'Che cosa', { attivato: 'SPID nuovo a tuo nome', usato: 'usato il tuo SPID', cie: 'CIE rubata' }[cosa]);
      const d = L.date(x, { oggi: c.oggi }).find((k) => L.vicino(x, k.i, ['sospes'], 40, 25));
      if (d) metti('data_sospensione', d.iso, 'Sospeso dal', L.breve(d.iso));
    }
    if (obiettivo === 'rifiuto') {
      const ente = L.opzione(x, [
        ['pa', ['comune', 'regione', ' asl', ' inps', 'scuola', 'universita', 'ministero', 'municipio', 'agenzia delle entrate', 'ospedale', 'prefettura', 'questura']],
        ['servizio', ['acquedotto', 'azienda dei trasporti', 'trasporti', 'gestore dell\'acqua', 'societa dell\'acqua', 'municipalizzata', 'partecipata']],
        ['privato', ['banca', 'assicurazione', 'azienda privata', 'ditta', 'sito privato']],
      ]);
      metti('ente_tipo', ente, 'Chi', { pa: 'pubblica amministrazione', servizio: 'gestore di servizi pubblici', privato: 'azienda privata' }[ente]);
      const acc = L.ce(x, 'non accetta la cie', 'non accettano la cie', 'solo spid', 'solo lo spid', 'solo con spid', 'solo con lo spid') ? 'solo_spid'
        : L.ce(x, 'non accetta lo spid', 'non accettano lo spid', 'solo cie', 'solo la cie', 'solo con la cie', 'solo con cie') ? 'solo_cie'
          : L.ce(x, 'password sua', 'password loro', 'credenziali loro', 'credenziali sue', 'nome utente e password') ? 'credenziali' : null;
      metti('accetta', acc, 'Accetta', ACCETTA[acc]);
    }
    if (obiettivo === 'codici') {
      const p = L.ce(x, 'password dello spid', 'password di spid', 'password spid') || (L.ce(x, 'password') && L.ce(x, ' spid')) ? 'password_spid'
        : L.ce(x, 'password') ? 'password_cie' : L.ce(x, ' puk') ? 'puk' : L.ce(x, ' pin') ? 'pin' : null;
      metti('perso', p, 'Hai perso', COSE_PERSE[p]);
    }
    if (obiettivo === 'numero') {
      const v = L.siNo(x, ['ancora attivo', 'funziona ancora', 'ho ancora il vecchio'], ['non ho piu il vecchio', 'non ce l\'ho piu', 'non funziona piu', 'ho perso la sim', 'disattivat', 'non ho piu il numero']);
      if (v !== null) metti('vecchio_numero', v, 'Vecchio numero', v ? 'ancora attivo' : 'non più attivo');
    }
    if (obiettivo === 'figlio' && eta !== null && eta < 25) metti('eta_figlio', eta, 'Età', `${eta} anni`);
    if (obiettivo === 'aiutare') {
      if (eta !== null) metti('eta_aiutato', eta, 'Età', `${eta} anni`);
      if (L.ce(x, 'allettat', 'non cammina', 'non si muove', 'non puo muoversi', 'ricoverat', 'non esce di casa', 'in rsa', 'casa di riposo')) metti('si_muove', false, 'Può andare allo sportello', 'no');
      const ha = L.siNo(x, ['ha lo spid', 'ha gia lo spid', 'ha la cie'], ['non ha lo spid', 'non ha spid', 'senza spid', 'non ha la cie']);
      if (ha !== null) metti('ha_identita', ha, 'Ha SPID o CIE', ha ? 'sì' : 'no');
    }
    if (obiettivo === 'paga' && eta !== null) metti('eta', eta, 'Età', `${eta} anni`);
    if (obiettivo === 'comunicare') {
      const s = L.ce(x, 'domicilio digitale', ' inad', 'ricevere tutto', 'tutte le comunicazioni') ? 'sempre' : L.ce(x, 'mi serve la pec per', 'per una domanda', 'per una pratica', 'per un concorso', 'una volta', 'per mandare') ? 'una' : null;
      metti('scopo_pec', s, 'Uso', s === 'sempre' ? 'ricevere tutto lì' : 'una pratica');
    }
    if (['servizi', 'documenti', 'firmare', 'paga', 'chiude'].includes(obiettivo)) {
      const cie = L.siNo(x, ['ho la cie', 'ho gia la cie', 'ho la carta d\'identita elettronica', 'con la cie', 'con la carta d\'identita elettronica'], ['non ho la cie', 'non ho la carta d\'identita elettronica', 'senza cie', 'senza la cie', 'carta d\'identita di carta', 'carta d\'identita cartacea']);
      if (cie !== null) metti('cie', cie, 'CIE', cie ? 'ce l\'hai' : 'non ce l\'hai');
      const tel = L.ce(x, 'senza cellulare', 'senza telefono', 'non ho il cellulare', 'non ho un cellulare', 'non ho telefono') ? 'nessuno'
        : L.ce(x, 'non ho lo smartphone', 'non ho uno smartphone', 'senza smartphone', 'telefono vecchio', 'cellulare vecchio', 'telefonino vecchio', 'cellulare semplice', 'solo sms') ? 'semplice'
          : L.ce(x, 'senza nfc', 'non ha l\'nfc', 'non ha nfc') ? 'no_nfc' : L.ce(x, ' nfc') ? 'nfc' : null;
      metti('telefono', tel, 'Telefono', TELEFONI[tel]);
    }
    if (obiettivo === 'servizi') {
      const spid = L.siNo(x, ['ho lo spid', 'ho gia lo spid', 'ho spid'], ['non ho lo spid', 'non ho spid', 'senza spid', 'senza lo spid', 'fare lo spid', 'attivare lo spid']);
      if (spid !== null) metti('spid', spid, 'SPID', spid ? 'ce l\'hai' : 'non ce l\'hai');
    }
    if (['servizi', 'paga'].includes(obiettivo)) {
      const dove = L.ce(x, 'all\'estero', 'all estero', ' aire', 'vivo in germania', 'vivo in svizzera', 'vivo in francia', 'vivo a londra', 'vivo in belgio') ? 'estero'
        : L.ce(x, 'permesso di soggiorno', 'sono straniero', 'sono straniera', 'cittadino straniero', 'cittadina straniera', 'extracomunitari') ? 'straniero' : null;
      metti('dove', dove, 'Situazione', dove === 'estero' ? 'vivi all\'estero' : 'straniero in Italia');
    }
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    const parti = [FRASE[r.obiettivo] || 'Vuoi capire quale identità digitale ti serve'];
    if (r.gestore && NOMI_GESTORI[r.gestore]) parti.push(`gestore ${NOMI_GESTORI[r.gestore]}`);
    if (r.perso) parti.push(COSE_PERSE[r.perso]);
    if (r.accetta) parti.push(`accetta ${ACCETTA[r.accetta]}`);
    return `${parti.join(', ')}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'obiettivo', tipo: 'scelta', testo: 'Che cosa ti serve?', scelte: [['servizi', 'Entrare nei servizi online'], ['comunicare', 'PEC o domicilio digitale'], ['aiutare', 'Aiutare un\'altra persona'], ['codici', 'Ho perso un codice'], ['paga', 'Il gestore chiede di pagare'], ['clonato', 'Uno SPID falso a mio nome'], ['rifiuto', 'Un ufficio non accetta il mio accesso']] },
    { id: 'cie', testo: 'Hai la carta d\'identità elettronica?', quando: (r) => ['servizi', 'documenti', 'firmare'].includes(r.obiettivo) },
    { id: 'telefono', quando: (r) => ['servizi', 'documenti'].includes(r.obiettivo) },
    { id: 'clonato_cosa', quando: (r) => r.obiettivo === 'clonato' },
    { id: 'perso', quando: (r) => r.obiettivo === 'codici' },
    { id: 'contatti', quando: (r) => r.obiettivo === 'codici' && r.perso === 'puk' },
    { id: 'scopo_pec', quando: (r) => r.obiettivo === 'comunicare' },
    { id: 'controllo_pec', quando: (r) => r.obiettivo === 'comunicare' && r.scopo_pec === 'sempre' },
    { id: 'eta_figlio', quando: (r) => r.obiettivo === 'figlio' },
    { id: 'ha_identita', quando: (r) => r.obiettivo === 'aiutare' },
    { id: 'gestore', tipo: 'scelta', testo: 'Quale gestore?', scelte: [['poste', 'Poste'], ['aruba', 'Aruba'], ['infocert', 'InfoCert'], ['namirial', 'Namirial'], ['sielte', 'Sielte'], ['tim', 'TIM'], ['non_so', 'Un altro, o non lo so']], quando: (r) => ['paga', 'chiude'].includes(r.obiettivo) },
    { id: 'ente_tipo', quando: (r) => r.obiettivo === 'rifiuto' },
    { id: 'accetta', quando: (r) => r.obiettivo === 'rifiuto' },
  ],

  async scoperte(r, L, c) {
    if (!r.obiettivo) return [];
    const { valutaIdentita } = await import('./regole.js');
    const e = valutaIdentita(r, { oggi: c.oggi });
    const tono = e.verdetto.tono === 'si' ? 'si' : e.verdetto.tono === 'dato' ? 'info' : 'forse';
    const out = [{ tono, titolo: e.verdetto.titolo, testo: e.verdetto.testo, fonte: e.fonti[0]?.titolo || '' }];
    const s = e.scadenze.find((k) => !k.scaduta);
    if (s) out.push({ tono: 'forse', titolo: `${s.titolo}: ${L.lungo(s.data)}`, testo: s.testo, fonte: e.fonti[0]?.titolo || '' });
    if (e.lettere.length) out.push({ tono: 'info', titolo: 'La lettera è pronta da completare e firmare', testo: r.obiettivo === 'rifiuto' ? 'È la segnalazione al difensore civico per il digitale.' : r.obiettivo === 'clonato' ? 'Disconosce lo SPID e ne chiede la sospensione e la revoca.' : 'È il reclamo al gestore, se non risolve.', fonte: '' });
    else if (e.passi[0]) out.push({ tono: 'info', titolo: 'Il primo passo', testo: e.passi[0], fonte: '' });
    return out;
  },

  esempi: [
    ['hanno aperto uno spid a mio nome che non ho mai chiesto, cosa devo fare subito?', { obiettivo: 'clonato', clonato_cosa: 'attivato' }],
    ['mi hanno clonato lo spid, il gestore l\'ha sospeso il 10 dicembre', { obiettivo: 'clonato', data_sospensione: 'AAAA-12-10' }],
    ['ho la cie ma non ho lo smartphone, posso entrare lo stesso nei servizi online?', { obiettivo: 'servizi', cie: true, telefono: 'semplice' }],
    ['lo spid poste adesso è a pagamento, ho 77 anni, devo pagare?', { obiettivo: 'paga', gestore: 'poste', eta: 77 }],
    ['ho perso il puk della carta d\'identità elettronica', { obiettivo: 'codici', perso: 'puk' }],
    ['ho cambiato numero di cellulare e non mi arrivano più i codici dello spid, il vecchio numero non funziona più', { obiettivo: 'numero', vecchio_numero: false }],
    ['mia madre di 82 anni non ha lo spid e non usa internet, posso avere una delega digitale per entrare al posto suo?', { obiettivo: 'aiutare', eta_aiutato: 82, ha_identita: false }],
    ['mi conviene attivare il domicilio digitale inad?', { obiettivo: 'comunicare', scopo_pec: 'sempre' }],
    ['spid per mia figlia di 15 anni come si attiva', { obiettivo: 'figlio', eta_figlio: 15 }],
    ['il sito del comune accetta solo spid e io ho solo la cie', { obiettivo: 'rifiuto', ente_tipo: 'pa', accetta: 'solo_spid' }],
    ['vivo all\'estero, sono iscritto aire, come faccio ad avere lo spid o la cie per entrare nei servizi online?', { obiettivo: 'servizi', dove: 'estero' }],
    ['teamsystem ha chiuso il mio spid, e adesso?', { obiettivo: 'chiude', gestore: 'teamsystem' }],
    ['posso mettere la patente sul telefono con it-wallet se ho la cie?', { obiettivo: 'documenti', cie: true }],
    ['mi serve la firma digitale o posso firmare con la cie?', { obiettivo: 'firmare', cie: true }],
  ],
};
