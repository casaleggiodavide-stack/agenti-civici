// «Raccontalo al Polpo» per I miei dati personali: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.

const CASI = {
  vedere: 'sapere quali dati hanno su di te', cancellare: 'cancellare i tuoi dati', correggere: 'correggere dati sbagliati', opporsi: 'opporti all\'uso dei tuoi dati',
  limitare: 'bloccare i tuoi dati', portare: 'portare i tuoi dati altrove', motore: 'risultati sui motori di ricerca', telecamere: 'telecamere', sanitari: 'dati sulla salute',
  diffusi: 'dati diffusi senza permesso', violazione: 'furto o perdita di dati', minori: 'foto o dati di un figlio minorenne', pubblicita: 'telefonate e pubblicità',
};
const CHI = { azienda: 'un\'azienda o un servizio', ente: 'un ente pubblico', lavoro: 'il datore di lavoro', scuola: 'una scuola o un\'università', sanita: 'medico o struttura sanitaria', web: 'un sito, social o app', privato: 'una persona privata' };
const TELE = { vicino: 'di un vicino', condominio: 'del condominio', lavoro: 'del datore di lavoro', negozio: 'di un negozio', comune: 'del Comune' };
const RIPRENDE = { mia: 'casa tua', comuni: 'le parti comuni', strada: 'la strada' };
const DATI_VIOLATI = { password: 'password', pagamento: 'dati di pagamento', documenti: 'documenti', salute: 'dati sanitari', contatti: 'contatti' };

const FIGLIO = ['mio figlio', 'mia figlia', 'miei figli', 'nostro figlio', 'nostra figlia', 'minorenne', 'mio nipote', 'mia nipote'];
const INTIME = ['revenge porn', 'foto intime', 'video intimi', 'video intimo', 'foto intima', 'foto ose', 'foto nud', 'nuda', 'nudo', 'sessual', 'video hard', 'foto hard'];

// in ordine di priorità: i casi specifici prima dei verbi generici
const PAROLE_CASO = [
  ['pubblicita', ['telefonate pubblicitarie', 'chiamate pubblicitarie', 'call center', 'telemarketing', 'sms pubblicitari', 'email pubblicitarie', 'newsletter']],
  ['telecamere', ['telecamer', 'videosorveglianza', 'videocamer', 'mi riprende', 'mi filma', 'ci riprende']],
  ['motore', ['google', 'motore di ricerca', 'motori di ricerca', 'oblio', 'deindicizz', 'cercando il mio nome', 'cerco il mio nome', 'cerca il mio nome', 'cerchi il mio nome']],
  ['violazione', ['data breach', 'violazione dei dati', 'violazione di dati', 'violazione dei miei dati', 'furto di dati', 'dati rubati', 'rubato i dati', 'fuga di dati', 'attacco informatico', 'attacco hacker', 'subito un attacco']],
  ['minori', ['cyberbullismo']],
  ['sanitari', ['dati sanitari', 'dati sulla salute', 'dati sulla mia salute', 'mia diagnosi', 'la diagnosi', 'mia malattia', 'cartella clinica', 'fascicolo sanitario', 'referti', 'certificato medico', 'stato di salute']],
  ['portare', ['portabilita', 'trasferire i miei dati', 'portare i miei dati', 'scaricare i miei dati', 'scaricare tutti i miei dati', 'esportare i miei dati']],
  ['correggere', ['rettific', 'sbagliat', 'errat', 'corregg', 'non sono corretti', 'non e corretto', 'aggiornare i miei dati']],
  ['limitare', ['limitazione', 'bloccare i miei dati', 'congelare i miei dati']],
  ['opporsi', ['oppormi', 'opposizione', 'non voglio che usino', 'smettano di usare', 'smettere di usare', 'profilazione']],
  ['diffusi', ['diffus', 'pubblicato', 'pubblicata', 'pubblicate', 'messo online', 'messo in rete', 'condiviso', 'fatto girare', 'stanno girando', 'girano', 'in bacheca', 'all\'albo']],
  ['cancellare', ['cancell', 'elimin', 'rimuov', 'togliere i miei dati', 'dimenticare i miei dati']],
  ['vedere', ['quali dati', 'che dati', 'cosa sa di me', 'cosa sanno di me', 'su di me', 'accesso ai miei dati', 'copia dei miei dati', 'vedere i miei dati', 'sapere cosa hanno']],
];

export default {
  strumento: 'privacy',
  nome: 'I miei dati personali',
  chiave: 'privacy-v1',
  parole: ['i miei dati', 'su di me', 'quali dati', 'cosa sa di me', 'cosa sanno di me', 'gdpr', ' privacy', 'garante della privacy', 'garante per la protezione', 'protezione dei dati', 'trattamento dei dati',
    'accesso ai miei dati', 'copia dei miei dati', 'cancellare i miei dati', 'cancellazione dei miei', 'cancellazione dei dati', 'cancellarmi', 'eliminare i miei dati', 'eliminare il mio account', 'cancellare il mio account',
    'rettifica', 'dati sbagliati', 'dati errati', 'correggere i miei dati', 'portabilita', 'trasferire i miei dati', 'scaricare i miei dati', 'scaricare tutti i miei dati',
    'diritto all\'oblio', 'oblio', 'deindicizz', 'motore di ricerca', 'motori di ricerca', 'su google', 'cercando il mio nome', 'cerco il mio nome', 'vecchio articolo', 'vecchia notizia',
    'telecamera', 'telecamere', 'messo le telecamere', 'messo una telecamera', 'installato le telecamere', 'installato una telecamera', 'telecamere senza', 'videosorveglianza', 'videocamera', 'mi riprende', 'riprende il mio', 'riprende casa',
    'data breach', 'violazione dei dati', 'violazione di dati', 'furto di dati', 'furto dei miei dati', 'dati rubati', 'rubato i dati', 'rubato i miei dati', 'fuga di dati', 'attacco informatico', 'dati dei clienti',
    'diffuso i miei', 'diffuso la mia', 'diffusa la mia', 'foto di mio figlio', 'foto di mia figlia', 'foto dei miei figli', 'cyberbullismo', 'revenge porn', 'foto intime', 'video intimi', 'bloccare la diffusione', 'impedire la diffusione', 'temo che vengano diffuse', 'prima che le diffondano', 'prima che li diffondano', 'possano essere diffuse',
    'responsabile della protezione', ' dpo ', ' rpd ', 'informativa privacy', 'dati sanitari', 'dati sulla salute', 'dati sulla mia salute', 'mia diagnosi', 'la mia malattia'],
  peso: 1,

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, valore, etichetta, testo) => { r[id] = valore; g.push({ etichetta, valore: testo, campi: [id] }); };
    const intime = L.ce(x, ...INTIME);
    const figlio = L.ce(x, ...FIGLIO);

    // il caso: prima le foto intime e i figli, poi la lista in ordine di priorità
    let caso = PAROLE_CASO.find(([, p]) => L.ce(x, ...p))?.[0] || null;
    if (intime && caso !== 'telecamere') caso = figlio ? 'minori' : 'diffusi';
    else if (figlio && (caso === 'diffusi' || caso === 'cancellare' || L.ce(x, 'foto di mio', 'foto di mia', 'video di mio', 'video di mia', 'instagram', 'tiktok', 'social'))) caso = 'minori';
    if (caso) metti('caso', caso, 'Il problema', CASI[caso]);
    if (!caso || caso === 'pubblicita') return { risposte: r, gettoni: g };

    // chi ha i dati
    if (['vedere', 'cancellare', 'correggere', 'opporsi', 'limitare', 'portare', 'sanitari', 'diffusi', 'violazione'].includes(caso)) {
      const chi = L.opzione(x, [
        ['lavoro', ['datore di lavoro', 'ex datore', 'azienda dove lavoro', 'azienda dove lavoravo', 'dove lavoro', 'dove lavoravo', 'il mio capo', 'ufficio del personale', 'un collega', 'i colleghi', 'ai colleghi']],
        ['ente', [' comune ', ' inps', ' asl', 'ministero', 'agenzia delle entrate', 'ente pubblico', 'prefettura', 'questura', 'regione ']],
        ['scuola', ['scuola', 'universita', 'liceo', 'ateneo']],
        ['sanita', ['ospedale', 'medico', 'clinica', 'dentista', 'farmacia']],
        ['web', [' sito', 'social', 'facebook', 'instagram', 'tiktok', ' app ', ' app,', 'piattaforma', 'negozio online', 'account']],
        ['azienda', ['palestra', 'negozio', 'supermercato', 'compagnia telefonica', 'operatore telefonico', 'assicurazione', 'banca', 'azienda', 'societa', 'agenzia', 'albergo', 'hotel']],
        ['privato', ['vicino di casa', 'mio vicino', 'il vicino', 'ex marito', 'ex moglie', 'ex fidanzat', 'ex compagn', 'ex ragazz', 'conoscente', 'un amico', 'un\'amica', 'mio cognato', 'mia cognata']],
      ]);
      if (chi) metti('chi', chi, 'Chi ha i dati', CHI[chi]);
    }
    if (['vedere', 'cancellare', 'correggere', 'opporsi', 'limitare', 'portare', 'sanitari'].includes(caso)) {
      if (L.ce(x, 'defunto', 'defunta', 'deceduto', 'deceduta', 'e morto', 'e morta', 'scomparso', 'scomparsa', 'buonanima')) metti('per_conto', 'defunto', 'I dati sono di', 'un familiare morto');
      else if (figlio) metti('per_conto', 'figlio', 'I dati sono di', 'tuo figlio o tua figlia');
    }

    // dettagli per caso
    if (caso === 'cancellare') {
      const m = L.opzione(x, [
        ['non_servono', ['non sono piu cliente', 'ex cliente', 'non sono piu iscritt', 'ho disdetto', 'disdetta', 'chiuso il contratto', 'chiuso il conto', 'non ci vado piu', 'non lo uso piu', 'non la uso piu', 'non servono piu']],
        ['consenso', ['ritiro il consenso', 'revoco il consenso', 'ritirare il consenso', 'revocare il consenso']],
        ['illeciti', ['senza il mio consenso', 'senza permesso', 'senza autorizzazione', 'senza averne il diritto', 'mai autorizzato']],
        ['minore', ['da minorenne', 'quando ero minorenne', 'quando avevo 1', 'da ragazzino', 'da ragazzina']],
      ]);
      if (m) metti('motivo_canc', m, 'Perché cancellarli', { non_servono: 'non servono più', consenso: 'ritiri il consenso', illeciti: 'usati senza diritto', minore: 'dati da minorenne' }[m]);
    }
    if (caso === 'opporsi') {
      const mk = L.siNo(x, ['pubblicita', 'marketing', 'offerte commerciali', 'promozion', 'profilazione'], ['non per pubblicita', 'non e pubblicita']);
      if (mk !== null) metti('marketing', mk, 'Per pubblicità', mk ? 'sì' : 'no');
    }
    if (caso === 'motore') {
      if (L.ce(x, 'archiviat', 'assolt', 'prosciolt', 'non luogo a procedere', 'archiviazione')) metti('penale', true, 'Procedimento chiuso', 'archiviazione o proscioglimento');
      if (L.ce(x, 'notizia falsa', 'notizie false', 'non e vero', 'non e vera', 'informazioni false', 'superat', 'non aggiornat')) metti('inesatta', true, 'Notizia falsa o superata', 'sì');
      const rp = L.siNo(x, ['ero assessore', 'ero sindaco', 'ero consigliere', 'sono un politico', 'personaggio pubblico'], ['non sono un personaggio pubblico', 'sono una persona comune', 'non ho ruoli pubblici', 'privato cittadino']);
      if (rp !== null) metti('ruolo_pubblico', rp, 'Ruolo pubblico', rp ? 'sì' : 'no');
    }
    if (caso === 'telecamere') {
      const tc = L.opzione(x, [
        ['condominio', ['condomin', 'amministratore']],
        ['lavoro', ['datore di lavoro', 'sul lavoro', 'in ufficio', 'il mio capo', 'in azienda', 'al lavoro']],
        ['negozio', ['negozio', 'supermercato', ' bar ', 'ristorante', 'albergo']],
        ['comune', ['del comune', 'il comune', 'vigili', 'polizia locale']],
        ['vicino', ['vicin', 'dirimpettai', 'casa accanto', 'villetta accanto']],
      ]);
      if (tc) metti('tele_chi', tc, 'La telecamera è', TELE[tc]);
      if (tc === 'vicino') {
        const rip = L.opzione(x, [
          ['comuni', ['pianerottolo', 'le scale', 'cortile comune', 'parti comuni', 'garage comune', 'androne', 'ingresso comune']],
          ['mia', ['casa mia', 'mio balcone', 'il balcone', 'mio giardino', 'il giardino', 'mia finestra', 'le finestre', 'mio terrazzo', 'casa nostra', 'dentro casa', 'mia proprieta', 'mio cortile', 'mia porta', 'riprende casa']],
          ['strada', ['la strada', 'il marciapiede', 'via pubblica', 'la piazza', 'chi passa']],
          ['sua', ['solo casa sua', 'solo il suo', 'solo la sua']],
        ]);
        if (rip) metti('riprende', rip, 'Riprende', RIPRENDE[rip] || 'solo casa sua');
      }
      if (tc === 'condominio') {
        const del = L.siNo(x, ['approvate dall\'assemblea', 'deliberato', 'votato in assemblea'], ['senza delibera', 'senza assemblea', 'nessuna assemblea', 'senza votare', 'mai approvat', 'senza approvazione']);
        if (del !== null) metti('delibera', del, 'Approvate dall\'assemblea', del ? 'sì' : 'no');
      }
      if (tc && tc !== 'vicino') {
        const car = L.siNo(x, ['c\'e il cartello', 'ci sono i cartelli'], ['senza cartell', 'nessun cartello', 'non c\'e il cartello', 'non c\'e nessun cartello', 'non ci sono cartelli', 'senza avvisi']);
        if (car !== null) metti('cartello', car, 'Cartello', car ? 'c\'è' : 'manca');
      }
    }
    if (caso === 'sanitari') {
      const sc = L.opzione(x, [
        ['fse', ['fascicolo sanitario']],
        ['copia', ['cartella clinica', 'referti', 'copia degli esami', 'copia della cartella']],
        ['diffusi', ['diffus', 'detto a', 'raccontato', 'sanno tutti', 'ai colleghi', 'a tutto l', 'pubblicat', 'fatto sapere', 'ha detto']],
        ['accesso', ['quali dati', 'che dati', 'a chi li hanno dati', 'sapere cosa']],
      ]);
      if (sc) metti('sanitari_cosa', sc, 'Ti serve', { fse: 'Fascicolo sanitario', copia: 'copia della cartella o dei referti', diffusi: 'dati sulla salute diffusi', accesso: 'sapere quali dati hanno' }[sc]);
    }
    if (caso === 'diffusi' || caso === 'minori') {
      const dove = L.opzione(x, [
        ['chat', ['chat', 'gruppo whatsapp', 'whatsapp', 'telegram', 'nel gruppo']],
        ['web', ['social', 'facebook', 'instagram', 'tiktok', ' sito', 'online', 'internet', 'in rete', 'youtube']],
        ['bacheca', ['bacheca', 'albo', 'affisso', 'affissa', 'in portineria']],
      ]);
      if (dove) metti('dove', dove, 'Dove', { chat: 'in una chat', web: 'online', bacheca: 'in bacheca o all\'albo' }[dove]);
      if (intime) metti('intime', true, 'Foto o video intimi', 'sì');
    }
    if (caso === 'minori') {
      const m = x.match(/ (?:di|ha|ne ha|compie) (\d{1,2}) anni/);
      const eta = m ? Number(m[1]) : null;
      if (eta !== null && eta < 18) metti('eta_minore', eta, 'Età', `${eta} anni`);
      if (!intime && L.ce(x, 'cyberbullismo', 'bullismo', 'prendere in giro', 'prenderla in giro', 'prenderlo in giro', 'prendono in giro', 'derider', 'deriso', 'derisa', 'insult', 'offes', 'offend', 'umili')) metti('bullismo', true, 'Per offenderlo o deriderlo', 'sì');
    }
    if (caso === 'violazione') {
      const dv = L.opzione(x, [
        ['password', ['password', 'credenziali', 'le chiavi di accesso']],
        ['documenti', ['carta d\'identita', 'documento', 'codice fiscale', 'passaporto', 'patente']],
        ['pagamento', ['carta di credito', 'dati della carta', 'carte di credito', ' iban', 'conto corrente', 'dati bancari', 'dati di pagamento']],
        ['salute', ['dati sanitari', 'salute', 'referti']],
        ['contatti', ['solo email', 'indirizzi email', 'numeri di telefono', 'nome e cognome']],
      ]);
      if (dv) metti('dati_violati', dv, 'Dati coinvolti', DATI_VIOLATI[dv]);
      if (L.ce(x, 'addebit', 'prelievi', 'accessi strani', 'qualcuno ha usato', 'hanno usato i miei dati', 'a mio nome')) metti('danno', true, 'Hai già notato problemi', 'sì');
    }

    // cosa hai già fatto
    const date = L.date(x, { oggi: c.oggi });
    const usate = new Set();
    const dataVicino = (parole, prima = 45, dopo = 35) => { const d = date.find((d) => !usate.has(d.i) && L.vicino(x, d.i, parole, prima, dopo)); if (d) usate.add(d.i); return d?.iso; };
    const drec = L.ce(x, 'reclamo al garante') ? dataVicino(['reclamo al garante', 'reclamo'], 45, 30) : null;
    if (drec) metti('data_reclamo', drec, 'Reclamo al Garante del', L.breve(drec));
    if (L.ce(x, 'scritto', 'mandato', 'inviato', ' pec', 'raccomandata', 'richiesta', 'chiesto', 'istanza')) {
      const dr = dataVicino(['scritto', 'mandato', 'inviato', ' pec', 'raccomandata', 'richiesta', 'chiesto', 'istanza']);
      if (dr) {
        metti('data_richiesta', dr, 'Richiesta mandata il', L.breve(dr));
        const risp = L.opzione(x, [
          ['proroga', ['proroga', 'piu tempo', 'altri due mesi']],
          ['rifiuto', ['hanno rifiutato', 'ha rifiutato', 'detto di no', 'risposto di no', 'hanno negato', 'ha negato', 'non possono cancellar']],
          ['parziale', ['solo in parte', 'risposta incompleta', 'non mi soddisfa', 'risposta vaga', 'risposta generica']],
          ['no', ['non mi hanno risposto', 'non mi ha risposto', 'nessuna risposta', 'non rispondono', 'non risponde', 'mai risposto', 'senza risposta', 'tutto tace', 'nessun riscontro']],
          ['ok', ['hanno cancellato', 'hanno corretto', 'mi hanno mandato i dati', 'hanno accolto']],
        ]);
        if (risp) metti('risposta', risp, 'Risposta', { no: 'nessuna', proroga: 'chiede più tempo', rifiuto: 'ha detto di no', parziale: 'non ti soddisfa', ok: 'accolta' }[risp]);
      }
    }
    if (L.ce(x, 'ho fatto causa', 'abbiamo fatto causa', 'causa in tribunale', 'ricorso al tribunale', 'gia in tribunale')) metti('giudice', true, 'Causa già avviata', 'sì');
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    if (!r.caso) return 'I tuoi dati personali.';
    return `I tuoi dati personali: ${CASI[r.caso]}${r.chi ? `, con ${CHI[r.chi]}` : ''}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'caso' },
    { id: 'chi', quando: (r) => ['vedere', 'cancellare', 'correggere', 'opporsi', 'limitare', 'portare', 'sanitari', 'diffusi', 'violazione'].includes(r.caso) && r.intime !== true },
    { id: 'tele_chi', quando: (r) => r.caso === 'telecamere' },
    { id: 'riprende', quando: (r) => r.caso === 'telecamere' && r.tele_chi === 'vicino' },
    { id: 'intime', tipo: 'si_no', quando: (r) => r.caso === 'diffusi' || r.caso === 'minori' },
  ],

  async scoperte(r, L, c) {
    if (!r.caso) return [];
    const { valutaPrivacy } = await import('./regole.js');
    const e = valutaPrivacy(r, { oggi: c.oggi });
    const out = [];
    const frasi = (t, n = 2) => (String(t || '').match(/[^.]+\./g) || []).slice(0, n).join('').trim();
    const punto = (t) => (/[.?!]$/.test(t) ? t : `${t}.`);
    const fonte = e.fonti[0]?.titolo || '';
    const v = e.verdetto;
    if (v && v.tono !== 'dato') out.push({ tono: v.tono === 'si' ? 'si' : 'forse', titolo: punto(v.titolo), testo: frasi(v.testo), fonte });
    const att = e.voci.find((x) => (x.esito === 'no' || x.esito === 'forse') && !out.some((o) => o.titolo.includes(x.titolo)));
    if (att) out.push({ tono: 'forse', titolo: punto(att.titolo), testo: frasi(att.spiegazione), fonte });
    const prossima = e.scadenze.find((s) => !s.scaduta);
    if (prossima) out.push({ tono: 'info', titolo: `${prossima.titolo}: ${L.lungo(prossima.data)}.`, testo: frasi(prossima.testo, 1), fonte });
    else if (!att) {
      const si = e.voci.find((x) => x.esito === 'si' && !out.some((o) => o.titolo.includes(x.titolo)));
      if (si) out.push({ tono: 'si', titolo: punto(si.titolo), testo: frasi(si.spiegazione), fonte });
    }
    return out.slice(0, 3);
  },

  esempi: [
    ['voglio sapere quali dati ha su di me il mio ex datore di lavoro', { caso: 'vedere', chi: 'lavoro' }],
    ['come faccio a cancellare i miei dati dalla palestra, non sono piu cliente da un anno', { caso: 'cancellare', chi: 'azienda', motivo_canc: 'non_servono' }],
    ['se cerco il mio nome su google esce ancora un vecchio articolo su un processo in cui sono stato assolto', { caso: 'motore', penale: true }],
    ['il mio vicino ha messo una telecamera che riprende il mio balcone', { caso: 'telecamere', tele_chi: 'vicino', riprende: 'mia' }],
    ['nel condominio hanno messo le telecamere senza delibera e senza cartelli', { caso: 'telecamere', tele_chi: 'condominio', delibera: false, cartello: false }],
    ['un sito dove compravo mi ha scritto che c e stata una violazione dei dati e hanno preso le password', { caso: 'violazione', chi: 'web', dati_violati: 'password' }],
    ['stanno girando su instagram foto di mia figlia di 13 anni per prenderla in giro, e cyberbullismo', { caso: 'minori', dove: 'web', eta_minore: 13, bullismo: true }],
    ['il 15 ottobre ho mandato una pec per la cancellazione dei miei dati e non mi hanno risposto', { caso: 'cancellare', data_richiesta: 'AAAA-10-15', risposta: 'no' }],
    ['un collega ha raccontato la mia diagnosi a tutto l ufficio, sono dati sulla mia salute', { caso: 'sanitari', sanitari_cosa: 'diffusi' }],
    ['temo che vengano diffuse online foto intime che avevo mandato, come posso bloccare la diffusione prima che succeda', { caso: 'diffusi', intime: true, dove: 'web' }],
    ['voglio scaricare tutti i miei dati da un social per portarli su un altro', { caso: 'portare', chi: 'web' }],
    ['un sito ha i miei dati sbagliati, il mio cognome e scritto male, voglio la rettifica', { caso: 'correggere', chi: 'web' }],
  ],
};
