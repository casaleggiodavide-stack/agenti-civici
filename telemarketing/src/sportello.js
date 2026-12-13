// «Raccontalo al Polpo» per Basta telefonate e pubblicità: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.

const CANALI = { chiamata: 'telefonate di un operatore', robot: 'chiamate con voce registrata', sms: 'SMS o messaggi', email: 'email pubblicitarie', posta: 'lettere pubblicitarie con il tuo nome', volantini: 'volantini senza nome' };
const NUMERI = { nascosto: 'nascosto', non_richiamabile: 'non si può richiamare', diversi: 'sempre diversi', prefisso_084: 'inizia con 0844 o 0843' };

// parole che indicano il canale; vince quella che compare per prima nella frase (le chiamate registrate prima di tutto)
const PAROLE_CANALE = [
  ['robot', ['voce registrata', 'voce automatica', 'messaggio registrato', 'messaggi registrati', 'chiamate registrate', 'chiamate automatiche', 'robocall', 'risponditore automatico', 'un robot']],
  ['volantini', ['volantin', 'giornalin', 'depliant nella cassetta', 'nella cassetta', 'cassetta delle lettere', 'cassetta della posta']],
  ['posta', ['lettere pubblicitarie', 'lettera pubblicitaria', 'posta pubblicitaria', 'pubblicita per posta', 'pubblicita cartacea', 'cataloghi a casa', 'buste pubblicitarie', 'lettere a casa']],
  ['sms', [' sms', 'messaggi pubblicitari', 'messaggini', 'whatsapp', 'messaggi promozionali']],
  ['email', ['email', 'e-mail', ' mail', 'posta elettronica', 'newsletter', ' spam']],
  ['chiamata', ['chiam', 'telefon', 'call center', 'callcenter', 'telemarketing', 'operatori che', 'il mio numero', 'sul cellulare', 'sul fisso']],
];

export default {
  strumento: 'telemarketing',
  nome: 'Basta telefonate e pubblicità',
  chiave: 'telemarketing-v1',
  parole: ['telemarketing', 'teleselling', 'call center', 'callcenter', 'registro delle opposizioni', 'registro opposizioni', 'registro pubblico delle opposizioni', 'registro delle opposizione',
    'telefonate commerciali', 'chiamate commerciali', 'telefonate pubblicitarie', 'chiamate pubblicitarie', 'telefonate promozionali', 'chiamate promozionali', 'chiamate indesiderate', 'telefonate indesiderate',
    'chiamate moleste', 'telefonate moleste', 'chiamate continue', 'telefonate continue', 'continuano a chiamarmi', 'continuano a telefonarmi', 'mi chiamano in continuazione', 'mi chiamano tutti i giorni', 'mi tempestano',
    'per vendermi', 'proposte commerciali', 'offerte al telefono', 'chiamate mute', 'telefonate mute', 'voce registrata', 'chiamate registrate', 'chiamate automatiche', 'robocall', 'numeri sempre diversi', 'spoofing',
    ' 0844', ' 0843', 'numero nascosto', 'numero privato', 'pubblicita indesiderata', 'sms pubblicitari', 'messaggi pubblicitari', 'messaggi promozionali', 'email pubblicitarie', 'mail pubblicitarie', ' spam',
    'newsletter', 'disiscriver', 'lettere pubblicitarie', 'posta pubblicitaria', 'pubblicita cartacea', 'volantini', 'cassetta della posta', 'cassetta delle lettere',
    'dove hanno preso il mio numero', 'dove hanno preso il mio', 'chi gli ha dato il mio numero', 'come hanno avuto il mio numero', 'hanno il mio numero', 'consenso al marketing', 'consenso alla pubblicita', 'mai dato il consenso', 'senza il mio consenso', 'revocare il consenso',
    'opposizione al trattamento', 'mi oppongo', 'cancellare il mio numero', 'cancellarmi dalle liste', 'non voglio piu essere chiamat', 'smettere di chiamarmi', 'smettano di chiamarmi', 'bloccare le chiamate', 'fermare le chiamate'],
  peso: 1,

  leggi(x, L, c) {
    const r = {}, g = [];
    // il canale: la parola che compare per prima; le chiamate registrate vincono sempre
    let canale = null;
    if (L.ce(x, ...PAROLE_CANALE[0][1])) canale = 'robot';
    else {
      let primo = Infinity;
      for (const [k, parole] of PAROLE_CANALE.slice(1)) for (const p of parole) { const i = x.indexOf(p); if (i >= 0 && i < primo) { primo = i; canale = k; } }
    }
    if (canale === 'posta' && L.ce(x, 'senza nome', 'senza il mio nome', 'non indirizzat')) canale = 'volantini';
    if (canale === 'volantini' && L.ce(x, 'con il mio nome', 'con nome e cognome', 'indirizzate a me')) canale = 'posta';
    if (canale) { r.canale = canale; g.push({ etichetta: 'Come ti contattano', valore: CANALI[canale], campi: ['canale'] }); }
    if (canale === 'volantini') return { risposte: r, gettoni: g };

    const sn = (id, si, no, etichetta, testi = ['sì', 'no']) => { const v = L.siNo(x, si, no); if (v !== null) { r[id] = v; g.push({ etichetta, valore: v ? testi[0] : testi[1], campi: [id] }); } };
    const date = L.date(x, { oggi: c.oggi });
    const usate = new Set();
    const dataVicino = (parole, prima = 40, dopo = 15) => { const d = date.find((d) => !usate.has(d.i) && L.vicino(x, d.i, parole, prima, dopo)); if (d) usate.add(d.i); return d?.iso; };

    if (L.ce(x, 'mi chiedono il codice', 'mi hanno chiesto il codice', 'chiesto il codice', 'password', ' pin', 'dati della carta', 'numero della carta', ' otp', 'codice di sicurezza', 'fare un bonifico', 'pagare subito')) {
      r.chiede_dati = true; g.push({ etichetta: 'Ti chiedono codici o soldi', valore: 'sì', campi: ['chiede_dati'] });
    }
    const tel = canale === 'chiamata' || canale === 'robot';
    if (['chiamata', 'robot', 'sms'].includes(canale) && L.ce(x, ' luce', ' gas', 'energia elettrica', 'contratto della luce', 'contratto del gas', 'gestore della luce', 'compagnia della luce', 'fornitura di energia')) {
      r.energia = true; g.push({ etichetta: 'Ti propongono', valore: 'luce o gas', campi: ['energia'] });
    }

    if (tel || canale === 'posta') {
      const isc = L.ce(x, 'non so se sono iscritt', 'non so se ho iscritto', 'non ricordo se') ? 'non_so'
        : L.ce(x, 'non sono iscritt', 'non mi sono iscritt', 'mai iscritt', 'non ho iscritto', 'non l\'ho iscritto', 'non conoscevo il registro', 'non sapevo del registro') ? 'no'
          : L.ce(x, 'sono iscritt', 'mi sono iscritt', 'ho iscritto', 'iscritto al registro', 'iscritta al registro', 'iscritti al registro', 'nonostante il registro', 'nonostante l\'iscrizione', 'nonostante sia iscritt', 'pur essendo iscritt') ? 'si' : null;
      if (isc) { r.iscritto = isc; g.push({ etichetta: 'Registro delle opposizioni', valore: { si: 'sei iscritto', no: 'non sei iscritto', non_so: 'non sai se sei iscritto' }[isc], campi: ['iscritto'] }); }
      if (isc === 'si') { const di = dataVicino(['iscritt', 'iscrizione', 'registro', 'dal ']); if (di) { r.data_iscrizione = di; g.push({ etichetta: 'Iscritto dal', valore: L.breve(di), campi: ['data_iscrizione'] }); } }
    }
    if (tel) {
      if (L.ce(x, 'intestato a mio', 'intestata a mio', 'intestato a mia', 'intestata a mia', 'sim aziendale', 'numero aziendale', 'telefono aziendale', 'intestato alla ditta', 'intestato all\'azienda')) { r.intestatario = false; g.push({ etichetta: 'Numero intestato a te', valore: 'no', campi: ['intestatario'] }); }
      const num = L.ce(x, 'numeri sempre diversi', 'numeri diversi', 'numero sempre diverso', 'ogni volta un numero', 'ogni volta da un numero', 'spoofing', 'numeri falsi', 'numero falso', 'numeri di privati', 'numeri di cellulare sempre') ? 'diversi'
        : L.ce(x, 'numero nascosto', 'numero privato', 'anonimo', 'anonime', 'numero sconosciuto') ? 'nascosto'
          : L.ce(x, 'non si puo richiamare', 'non si possono richiamare', 'se richiamo', 'quando richiamo', 'numero inesistente', 'numero non esiste', 'non risulta attivo', 'squilla a vuoto') ? 'non_richiamabile'
            : L.ce(x, ' 0844', ' 0843') ? 'prefisso_084' : null;
      if (num) { r.numero = num; g.push({ etichetta: 'Il numero', valore: NUMERI[num], campi: ['numero'] }); }
      if (L.ce(x, 'mute', 'muta', 'nessuno parla', 'non parla nessuno', 'riattaccano', 'non dicono chi', 'non so chi', 'non si presentano', 'non capisco chi')) { r.azienda_nota = false; g.push({ etichetta: 'Sai chi chiama', valore: 'no', campi: ['azienda_nota'] }); }
      if (L.ce(x, 'attivato un contratto', 'attivato il contratto', 'attivato una fornitura', 'contratto che non ho firmato', 'contratto mai firmato', 'contratto non richiesto', 'contratto che non volevo', 'passato a un altro fornitore senza')) { r.contratto = true; g.push({ etichetta: 'Contratto attivato', valore: 'sì', campi: ['contratto'] }); }
    }
    if (canale && canale !== 'posta') sn('cliente', ['sono cliente', 'ero cliente', 'sono loro cliente', 'ho comprato', 'ho acquistato', 'dove ho comprato', 'il mio gestore', 'il mio operatore telefonico'], ['non sono cliente', 'non sono mai stato cliente', 'non sono mai stata cliente', 'mai stato cliente', 'mai stata cliente', 'mai comprato'], 'Sei loro cliente');
    if (['robot', 'sms', 'email'].includes(canale)) {
      const cons = L.ce(x, 'mai dato il consenso', 'senza il mio consenso', 'senza consenso', 'mai autorizzat', 'non ho mai dato', 'non ho mai acconsentito', 'mai iscritto alla', 'mai iscritta alla') ? 'no'
        : L.ce(x, 'non so se ho dato', 'non ricordo di aver dato', 'forse ho dato') ? 'non_so'
          : L.ce(x, 'ho dato il consenso', 'avevo dato il consenso', 'ho accettato la pubblicita', 'mi sono iscritto alla newsletter', 'mi sono iscritta alla newsletter') ? 'si' : null;
      if (cons) { r.consenso = cons; g.push({ etichetta: 'Consenso dato', valore: { no: 'mai', si: 'sì', non_so: 'non sai' }[cons], campi: ['consenso'] }); }
    }
    if (canale === 'posta') sn('elenco', ['pagine bianche', 'elenco telefonico', 'elenchi telefonici', 'sono sull\'elenco', 'sono nell\'elenco'], ['non sono sull\'elenco', 'non sono nell\'elenco', 'non sono negli elenchi', 'numero riservato'], 'Negli elenchi telefonici');

    // cosa hai già fatto: la richiesta all'azienda
    const dr = dataVicino(['scritto', 'mandato', 'inviato', ' pec', 'raccomandata', 'richiesta', 'diffida', 'opposizione', 'mi sono opposto', 'mi sono opposta', 'chiesto'], 45, 35);
    if (dr && L.ce(x, 'scritto', 'mandato', 'inviato', ' pec', 'raccomandata', 'richiesta', 'diffida', 'opposizione', 'mi sono oppost', 'chiesto')) {
      r.data_richiesta = dr; g.push({ etichetta: 'Richiesta all\'azienda del', valore: L.breve(dr), campi: ['data_richiesta'] });
      const risp = L.ce(x, 'proroga', 'piu tempo', 'serve tempo') ? 'proroga'
        : L.ce(x, 'non mi hanno risposto', 'non mi ha risposto', 'nessuna risposta', 'non rispondono', 'mai risposto', 'nessun riscontro', 'senza risposta') ? 'no'
          : L.ce(x, 'risposta vaga', 'risposto male', 'non mi soddisfa', 'risposta generica', 'risposta inutile') ? 'insoddisfacente'
            : L.ce(x, 'mi hanno cancellato', 'hanno confermato', 'mi hanno risposto che') ? 'ok' : null;
      if (risp) { r.risposta = risp; g.push({ etichetta: 'Risposta', valore: { no: 'nessuna', proroga: 'chiede più tempo', insoddisfacente: 'non ti soddisfa', ok: 'accolta' }[risp], campi: ['risposta'] }); }
      if (risp === 'ok' && L.ce(x, 'continuano', 'ancora', 'di nuovo', 'lo stesso')) { r.continua = true; g.push({ etichetta: 'Ti contattano ancora', valore: 'sì', campi: ['continua'] }); }
    }
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    return r.canale ? `Pubblicità indesiderata: ${CANALI[r.canale]}.` : 'Pubblicità indesiderata.';
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'canale' },
    { id: 'chiede_dati', quando: (r) => ['chiamata', 'robot', 'sms', 'email'].includes(r.canale) },
    { id: 'iscritto', quando: (r) => ['chiamata', 'robot'].includes(r.canale) && r.chiede_dati !== true },
    { id: 'data_iscrizione', testo: 'Quando hai iscritto il numero al Registro?', quando: (r) => ['chiamata', 'robot'].includes(r.canale) && r.iscritto === 'si' },
    { id: 'consenso', quando: (r) => ['robot', 'sms', 'email'].includes(r.canale) && r.chiede_dati !== true && !(r.canale === 'email' && r.cliente === true) },
    { id: 'elenco', tipo: 'si_no', quando: (r) => r.canale === 'posta' },
    { id: 'risposta', quando: (r) => Boolean(r.data_richiesta) },
  ],

  async scoperte(r, L, c) {
    if (!r.canale) return [];
    const { valutaTelemarketing } = await import('./regole.js');
    const e = valutaTelemarketing(r, { oggi: c.oggi });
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
    ['mi chiamano tutti i giorni sul cellulare per vendermi di tutto, non sono iscritto al registro delle opposizioni', { canale: 'chiamata', iscritto: 'no' }],
    ['sono iscritta al registro delle opposizioni dal 10 settembre ma i call center continuano a chiamarmi', { canale: 'chiamata', iscritto: 'si', data_iscrizione: 'AAAA-09-10' }],
    ['continuano a telefonarmi per passare a un\'altra compagnia della luce e se richiamo il numero non esiste', { canale: 'chiamata', energia: true, numero: 'non_richiamabile' }],
    ['ricevo chiamate con voce registrata da numeri sempre diversi, non ho mai dato il consenso a nessuno', { canale: 'robot', numero: 'diversi', consenso: 'no' }],
    ['mi arrivano sms pubblicitari di un negozio senza il mio consenso, come li fermo?', { canale: 'sms', consenso: 'no' }],
    ['il 20 ottobre ho mandato una pec all\'azienda per sapere dove hanno preso il mio numero e non mi hanno risposto', { canale: 'chiamata', data_richiesta: 'AAAA-10-20', risposta: 'no' }],
    ['email pubblicitarie tutti i giorni da un sito dove ho comprato una volta, come mi disiscrivo', { canale: 'email', cliente: true }],
    ['mi arrivano lettere pubblicitarie a casa con il mio nome, sono sulle pagine bianche', { canale: 'posta', elenco: true }],
    ['volantini e giornalini nella cassetta della posta tutti i giorni, basta pubblicita', { canale: 'volantini' }],
    ['telefonate mute dal numero privato, nessuno parla e poi riattaccano, telemarketing?', { canale: 'chiamata', numero: 'nascosto', azienda_nota: false }],
    ['telemarketing selvaggio sul fisso di casa, non so se sono iscritto al registro opposizioni', { canale: 'chiamata', iscritto: 'non_so' }],
  ],
};
