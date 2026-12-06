// «Raccontalo al Polpo» per Faccio ricorso?: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.

export default {
  strumento: 'faccio-ricorso',
  nome: 'Faccio ricorso?',
  chiave: 'faccio-ricorso-v1',
  parole: [' multa', ' multe', 'verbale', 'autovelox', 'contravvenzion', ' ztl ', 'zona a traffico', 'divieto di sosta', 'strisce blu', 'semaforo rosso', ' tutor', 'eccesso di velocita', 'ricorso al prefetto', 'giudice di pace', 'telelaser', 'photored', 'col rosso', 'con il rosso'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const tipo = L.opzione(x, [
      ['velocita', ['autovelox', 'tutor', 'velocita', 'km/h', "all'ora", 'telelaser']],
      ['semaforo', ['semaforo', 'col rosso', 'con il rosso', 'photored', 't-red']],
      ['ztl', [' ztl', 'zona a traffico', 'area pedonale', 'corsia preferenziale', 'corsia riservata']],
      ['strisce_blu', ['strisce blu', 'grattino', 'parchimetro', 'ticket scaduto', 'sosta a pagamento']],
      ['sosta', ['divieto di sosta', 'parcheggiat', 'sosta vietata', 'passo carrabile', 'posto disabili']],
      ['altro', ['cellulare', 'cintura', 'revisione', 'assicurazione']],
    ]);
    if (tipo) { r.tipo = tipo; g.push({ etichetta: 'Tipo', valore: { velocita: 'Eccesso di velocità', semaforo: 'Semaforo rosso', ztl: 'ZTL', strisce_blu: 'Strisce blu', sosta: 'Divieto di sosta', altro: 'Altra violazione' }[tipo], campi: ['tipo'] }); }

    const notifica = ['arrivat', 'notificat', 'ricevut', 'consegnat', 'raccomandat', 'postino', 'a casa', 'pec', 'app io'];
    for (const d of L.date(x, { oggi: c.oggi })) {
      if (L.vicino(x, d.i, notifica, 30, 4) && !r.data_notifica) r.data_notifica = d.iso;
      else if (!r.data_violazione) r.data_violazione = d.iso;
      else if (!r.data_notifica) r.data_notifica = d.iso;
    }
    // «arrivata ieri una multa del 2 agosto»: se la notifica viene prima della violazione, sono scambiate
    if (r.data_notifica && r.data_violazione && r.data_notifica < r.data_violazione) [r.data_notifica, r.data_violazione] = [r.data_violazione, r.data_notifica];
    if (r.data_violazione) g.push({ etichetta: 'Violazione', valore: L.breve(r.data_violazione), campi: ['data_violazione'] });
    if (r.data_notifica) g.push({ etichetta: 'Arrivata', valore: L.breve(r.data_notifica), campi: ['data_notifica'] });

    const modo = L.opzione(x, [['immediata', ['mi hanno fermato', 'mi ha fermato', 'consegnato sul posto', 'contestata subito', 'sul parabrezza']], ['pec', [' pec']], ['send', [' send', 'app io']], ['posta', ['raccomandata', 'per posta', 'postino', 'messo comunale']]]);
    if (modo) { r.modo = modo; g.push({ etichetta: 'Arrivata con', valore: { immediata: 'contestazione sul posto', pec: 'PEC', send: 'SEND o app IO', posta: 'posta' }[modo], campi: ['modo'] }); }

    const e = L.soldi(x)[0];
    if (e) { r.importo = e.euro; g.push({ etichetta: 'Importo', valore: L.euro(e.euro), campi: ['importo'] }); }
    const v = L.velocita(x);
    if (v && r.tipo === 'velocita') { r.vel_contestata = v; g.push({ etichetta: 'Velocità', valore: `${v} km/h`, campi: ['vel_contestata'] }); }

    const pagato = L.siNo(x, ['ho pagato', "l'ho pagata", 'gia pagat', 'pagata subito'], ['non ho pagato', "non l'ho pagata", "non l'ho ancora pagat", 'non ancora pagat', 'ancora da pagare', 'non ho ancora pagat']);
    if (pagato !== null) { r.gia_pagato = pagato; g.push({ etichetta: 'Già pagata', valore: pagato ? 'sì' : 'no', campi: ['gia_pagato'] }); }
    if (L.ce(x, 'noleggio', 'leasing', 'auto aziendale')) { r.noleggio = true; g.push({ etichetta: 'Auto', valore: 'a noleggio o in leasing', campi: ['noleggio'] }); }

    const cm = c.comuni[0];
    if (cm) { r.comune = cm.nome; g.push({ etichetta: 'Dove', valore: cm.nome, campi: ['comune'] }); }
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    const tipo = { velocita: 'per eccesso di velocità', semaforo: 'per il semaforo rosso', ztl: 'per la ZTL', strisce_blu: 'sulle strisce blu', sosta: 'per divieto di sosta', altro: '' }[r.tipo] || '';
    return `Una multa${tipo ? ` ${tipo}` : ''}${r.comune ? ` a ${r.comune}` : ''}${r.importo ? `, da ${L.euro(r.importo)}` : ''}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'gia_pagato' },
    { id: 'data_violazione', testo: 'Quando è successo? È la data scritta sul verbale.' },
    { id: 'modo', quando: (r) => !r.modo },
    { id: 'data_notifica', testo: 'In che giorno ti è arrivato?', quando: (r) => r.modo !== 'immediata' },
  ],

  async scoperte(r, L, c) {
    const { valuta } = await import('./regole.js');
    const v = valuta(r, { oggi: c.oggi });
    const out = [];
    if (r.gia_pagato === true) out.push({ tono: 'forse', titolo: 'Se l\'hai già pagata, di solito il ricorso non si può più fare.', testo: 'Pagare chiude la questione: lo strumento ti dice le eccezioni.', fonte: 'Codice della strada, art. 203' });
    for (const m of v.motivi) {
      if (out.length >= 2) break;
      if (m.esito === 'si') out.push({ tono: 'si', titolo: `${m.titolo}: c'è un motivo.`, testo: m.spiegazione, fonte: m.norma?.titolo || m.fonte?.titolo || '' });
      else if (m.esito === 'dato' && m.id === 'notifica_tardiva' && r.data_notifica && r.data_violazione) out.push({ tono: 'forse', titolo: 'Notifica entro 90 giorni: da controllare.', testo: m.spiegazione, fonte: 'Codice della strada, art. 201' });
    }
    const prossime = (v.scadenze || []).filter((s) => !s.scaduta).slice(0, 2);
    if (prossime.length) out.push({ tono: 'info', titolo: prossime.map((s) => `${s.titolo}: ${L.entro(s.data)}`).join('. ') + '.', testo: '', fonte: 'Codice della strada, artt. 202, 203 e 204-bis' });
    return out.slice(0, 3);
  },

  esempi: [
    ['Mi è arrivata ieri una multa per autovelox a Bari del 2 agosto, 175 euro', { tipo: 'velocita', comune: 'Bari', importo: 175, data_violazione: 'AAAA-08-02' }],
    ['multa per divieto di sosta a Milano, non l\'ho ancora pagata', { tipo: 'sosta', comune: 'Milano', gia_pagato: false }],
    ['ho preso una multa in ztl a Firenze tre mesi fa', { tipo: 'ztl', comune: 'Firenze' }],
    ['verbale per il semaforo rosso arrivato con raccomandata', { tipo: 'semaforo', modo: 'posta' }],
    ['tutor in autostrada, contestati 142 km/h', { tipo: 'velocita', vel_contestata: 142 }],
    ['mi hanno fatto una multa sulle strisce blu col grattino scaduto da 10 minuti', { tipo: 'strisce_blu' }],
    ['Mi è arrivata una multa dopo quattro mesi', {}],
  ],
};
