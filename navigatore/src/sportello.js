// «Raccontalo al Polpo» per il Navigatore dei servizi: dalla frase della persona alla scheda della pratica.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico. Il Navigatore non ha un questionario
// (chiave: null): la porta apre la scheda giusta con l'ancora #<id della pratica>, che lo strumento legge
// all'apertura. leggi riconosce le pratiche più comuni dalle parole; per le altre la scoperta usa la ricerca
// dello strumento (src/cerca.js) e scrive l'id trovato in r.pratica, così la porta apre quella scheda.

// [id della scheda in src/pratiche.js, come la chiamiamo, modi di dirlo]
const PRATICHE = [
  ['carta-identita-minori-espatrio', 'la carta d\'identità di un figlio minorenne', ['carta d\'identita di mio figlio', 'carta d\'identita per mio figlio', 'carta d\'identita di mia figlia', 'carta d\'identita per mia figlia', 'carta d\'identita del bambino', 'documento per il bambino', 'assenso per l\'espatrio', 'assenso all\'espatrio']],
  ['carta-identita-elettronica', 'la carta d\'identità', ['carta d\'identita', 'carta di identita', 'carta identita', 'carta d identita', ' cie ']],
  ['passaporto', 'il passaporto', ['passaporto']],
  ['spid-e-cie-id', 'lo SPID', [' spid', 'identita digitale', 'cieid']],
  ['codice-fiscale', 'il codice fiscale', ['duplicato del codice fiscale', 'tessera del codice fiscale', 'richiedere il codice fiscale', 'chiedere il codice fiscale', 'perso il codice fiscale']],
  ['cambio-residenza-patente-libretto', 'la residenza sulla patente e sul libretto', ['indirizzo sulla patente', 'residenza sulla patente', 'indirizzo sul libretto', 'aggiornare il libretto']],
  ['cambio-residenza', 'il cambio di residenza', ['cambio di residenza', 'cambiare residenza', 'cambio residenza', 'trasferire la residenza', 'spostare la residenza', 'nuova residenza', 'prendere la residenza']],
  ['certificati-anagrafici-online', 'i certificati anagrafici', ['certificato di residenza', 'certificato anagrafico', 'certificati anagrafici', 'stato di famiglia', 'certificato di nascita', 'certificato di matrimonio']],
  ['iscrizione-aire', 'l\'iscrizione all\'AIRE', [' aire ', 'trasferirmi all\'estero', 'vado a vivere all\'estero', 'andare a vivere all\'estero', 'mi trasferisco all\'estero']],
  ['unione-civile', 'l\'unione civile', ['unione civile']],
  ['dichiarazione-nascita', 'la dichiarazione di nascita', ['dichiarare la nascita', 'dichiarazione di nascita', 'registrare la nascita', 'e nato mio figlio', 'e nata mia figlia', 'e nato il bambino', 'e nata la bambina']],
  ['separazione-divorzio-comune', 'la separazione o il divorzio in Comune', ['separazione', 'divorzio', 'divorziare', 'separarci', 'separarmi']],
  ['matrimonio-civile', 'il matrimonio in Comune', ['sposarci', 'sposarmi', 'matrimonio civile', 'pubblicazioni di matrimonio', 'sposarsi in comune']],
  ['cittadinanza-per-residenza', 'la cittadinanza italiana', ['cittadinanza']],
  ['permesso-di-soggiorno', 'il permesso di soggiorno', ['permesso di soggiorno']],
  ['contrassegno-disabili-cude', 'il contrassegno disabili', ['contrassegno disabili', 'contrassegno per disabili', ' cude', 'pass disabili']],
  ['tessera-sanitaria-e-fse', 'la tessera sanitaria', ['tessera sanitaria']],
  ['asilo-nido-e-bonus-nido', 'l\'asilo nido', ['asilo nido', 'bonus nido']],
  ['iscrizione-scuola', 'l\'iscrizione a scuola', ['iscrizione a scuola', 'iscrizioni scolastiche', 'iscrivere mio figlio a scuola', 'iscrivere mia figlia a scuola', 'iscrizione alla prima', 'iscriverlo a scuola', 'iscriverla a scuola']],
  ['did-centro-impiego', 'l\'iscrizione al Centro per l\'impiego', ['centro per l\'impiego', 'centro impiego', ' did ']],
  ['730-precompilato', 'la dichiarazione dei redditi', [' 730', 'dichiarazione dei redditi', 'precompilata']],
  ['pagare-pagopa-f24', 'il pagamento con pagoPA o F24', ['avviso pagopa', 'avviso di pagamento pagopa', 'pagare con pagopa', 'pagare un f24', 'modello f24', 'pagare l\'f24']],
  ['bollo-auto', 'il bollo auto', ['bollo auto', 'bollo della macchina', 'bollo dell\'auto', 'bollo della moto']],
  ['passaggio-proprieta-auto', 'il passaggio di proprietà', ['passaggio di proprieta', 'vendere la macchina', 'vendere l\'auto', 'vendere la moto', 'comprato una macchina usata', 'comprato un\'auto usata', 'comprato una moto usata']],
  ['rinnovo-patente', 'il rinnovo della patente', ['rinnovo patente', 'rinnovo della patente', 'rinnovare la patente', 'patente scaduta', 'patente in scadenza', 'patente scade']],
  ['comunicazione-ospitalita-cessione-fabbricato', 'la comunicazione di ospitalità', ['cessione di fabbricato', 'comunicazione di ospitalita', 'ospito uno straniero', 'ospitare uno straniero']],
  ['registrazione-contratto-affitto', 'la registrazione del contratto d\'affitto', ['registrare il contratto', 'registrazione del contratto', ' rli ']],
  ['voltura-luce-gas', 'la voltura di luce e gas', ['voltura della luce', 'voltura del gas', 'voltura luce', 'voltura gas', 'intestare la luce', 'intestare il gas', 'intestare le utenze']],
];
const NOME = Object.fromEntries(PRATICHE.map(([id, nome]) => [id, nome]));
const ONLINE = { si: ['si', 'Si fa online.'], parziale: ['forse', 'In parte si fa online.'], no: ['info', 'Si fa di persona.'] };

export default {
  strumento: 'navigatore',
  nome: 'Navigatore dei servizi',
  chiave: null,
  ancora: (r) => (r.pratica ? encodeURIComponent(r.pratica) : ''),
  parole: ['carta d\'identita', 'carta di identita', 'carta identita', 'passaporto', ' spid', 'identita digitale', 'cambio di residenza', 'cambiare residenza', 'cambio residenza', 'certificato di residenza', 'stato di famiglia', 'certificato anagrafico', 'permesso di soggiorno', 'cittadinanza', 'tessera sanitaria', 'unione civile', 'sposarci', 'sposarmi', 'matrimonio civile', 'divorzio', 'separazione consensuale', 'dichiarare la nascita', 'passaggio di proprieta', 'rinnovo patente', 'rinnovare la patente', 'patente scaduta', 'patente scade', 'patente in scadenza', 'scade la patente', 'scade il passaporto', 'scade la carta d\'identita', 'dichiarazione dei redditi', ' 730', 'registrare il contratto', 'cessione di fabbricato', 'voltura luce', 'voltura gas', 'asilo nido', 'iscrizione a scuola', 'centro per l\'impiego', 'come si fa', 'come si chiede', 'quali documenti servono', 'che documenti servono', 'cosa serve per', 'dove si fa', 'a quale ufficio', 'quanto costa fare', 'quanto ci vuole per'],

  leggi(x) {
    const r = {}, g = [];
    const pratica = PRATICHE.map(([id, , modi]) => [id, modi]).reduce((best, [id, modi]) => {
      for (const m of modi) { const i = x.indexOf(m); if (i >= 0 && (!best || i < best.i)) best = { id, i }; }
      return best;
    }, null)?.id;
    if (pratica) { r.pratica = pratica; g.push({ etichetta: 'Pratica', valore: NOME[pratica], campi: ['pratica'] }); }
    return { risposte: r, gettoni: g };
  },

  riassunto: (r) => (r.pratica && NOME[r.pratica] ? `Vuoi sapere come si fa ${NOME[r.pratica]}.` : 'Cerco la scheda della pratica che ti serve.'),

  decisive: [],

  async scoperte(r, L, c) {
    const { cerca, trova } = await import('./cerca.js');
    if (!r.pratica && c?.originale) {
      const [primo] = cerca(c.originale, 1);
      if (primo && primo.punti >= 2) r.pratica = primo.pratica.id; // la porta apre questa scheda
    }
    const p = r.pratica ? trova(r.pratica) : null;
    if (!p) return [];
    const fonte = (p.fonti?.[0] || p.norme?.[0])?.titolo || '';
    const out = [{ tono: 'info', titolo: `${p.titolo}.`, testo: p.dove ? `Dove: ${p.dove}` : '', fonte }];
    const [tono, titolo] = ONLINE[p.online?.stato] || ONLINE.no;
    out.push({ tono, titolo, testo: p.online?.note || '', fonte });
    if (p.scadenze) {
      const [prima, ...resto] = p.scadenze.split(/(?<=\.) (?=[A-Z])/);
      out.push({ tono: /entro|scad|prima|giorni/i.test(prima) ? 'forse' : 'info', titolo: prima, testo: resto.join(' '), fonte });
    }
    else if (p.costo || p.tempi) out.push({ tono: 'info', titolo: p.costo ? `Quanto costa: ${p.costo}` : `Quanto ci vuole: ${p.tempi}`, testo: p.costo && p.tempi ? `Quanto ci vuole: ${p.tempi}` : '', fonte });
    return out.slice(0, 3);
  },

  esempi: [
    ['devo rinnovare la carta d\'identita, come si fa?', { pratica: 'carta-identita-elettronica' }],
    ['carta d\'identita per mio figlio di 8 anni per andare in vacanza in francia', { pratica: 'carta-identita-minori-espatrio' }],
    ['mi scade il passaporto a gennaio, quanto ci vuole per rifarlo', { pratica: 'passaporto' }],
    ['come si fa a fare lo spid', { pratica: 'spid-e-cie-id' }],
    ['mi sono trasferito e devo fare il cambio di residenza', { pratica: 'cambio-residenza' }],
    ['ho venduto la macchina, come si fa il passaggio di proprieta', { pratica: 'passaggio-proprieta-auto' }],
    ['ci vogliamo sposare in comune, cosa serve per sposarci', { pratica: 'matrimonio-civile' }],
    ['quali documenti servono per il permesso di soggiorno', { pratica: 'permesso-di-soggiorno' }],
    ['la patente scade il mese prossimo', { pratica: 'rinnovo-patente' }],
    ['a quale ufficio devo andare per il certificato di residenza', { pratica: 'certificati-anagrafici-online' }],
    ['come si fa a dichiarare la nascita di un bambino', { pratica: 'dichiarazione-nascita' }],
    ['come si fa la domanda di disoccupazione', {}],
  ],
};
