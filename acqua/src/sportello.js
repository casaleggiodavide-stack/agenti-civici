// «Raccontalo al Polpo» per La bolletta dell'acqua: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.

const CASI = {
  alta: 'una bolletta alta', perdita: 'una perdita nascosta', prescrizione: 'consumi vecchi', non_pagata: 'una bolletta non pagata', bonus: 'il bonus acqua',
  depurazione: 'la depurazione', ritardo: 'un ritardo del gestore', contatore: 'il contatore', contratto: 'il contratto', qualita: 'acqua sporca, vietata o che manca',
};
const CONTRATTI = { voltura: 'voltura', subentro: 'subentro', decesso: 'intestatario morto', debiti: 'debiti di chi c\'era prima', deposito: 'deposito cauzionale', disdetta: 'chiudere il contratto' };
const QUALITA = { torbida: 'torbida o con un odore strano', ordinanza: 'vietata da un\'ordinanza', manca: 'manca o va e viene' };
const NUM = '\\d+|un|uno|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci';

export default {
  strumento: 'acqua',
  nome: 'La bolletta dell\'acqua',
  chiave: 'acqua-v1',
  ancora: (r) => (/^\d{6}$/.test(r.istat || '') ? `istat=${r.istat}` : ''),
  parole: ['il bonus acqua', 'per il bonus acqua', 'bonus per l acqua', 'bolletta dell acqua', 'bollette dell acqua', 'bolletta idrica', 'gestore dell acqua', 'contatore dell acqua', 'contratto dell acqua', 'bonus dell acqua', 'bonus per l\'acqua', 'quanta acqua', 'bolletta dell\'acqua', 'bollette dell\'acqua', 'bolletta acqua', 'bollette acqua', 'fattura dell\'acqua', 'conguaglio dell\'acqua', 'conguaglio acqua', 'gestore dell\'acqua', 'gestore idrico', 'servizio idrico', 'acquedotto', 'contatore dell\'acqua', 'contatore acqua', 'perdita occulta', 'perdite occulte', 'perdita d\'acqua interrata', 'bonus acqua', 'bonus idrico', 'bonus dell\'acqua', 'bonus sociale idrico', 'depurazione', 'depuratore', 'metri cubi d\'acqua', 'metri cubi di acqua', 'consumo d\'acqua', 'consumi d\'acqua', 'consumo di acqua', 'consumi dell\'acqua', 'utenza dell\'acqua', 'contratto dell\'acqua', 'voltura dell\'acqua', 'voltura acqua', 'subentro dell\'acqua', 'tolto l\'acqua', 'togliere l\'acqua', 'tagliato l\'acqua', 'tagliare l\'acqua', 'staccato l\'acqua', 'staccare l\'acqua', 'chiuso l\'acqua', 'senz\'acqua da', 'senza acqua da', 'manca l\'acqua da', 'manca l\'acqua in', 'interruzione dell\'acqua', 'acqua torbida', 'acqua marrone', 'acqua gialla', 'acqua sporca', 'acqua non potabile', 'acqua del rubinetto', 'non potabile', 'non potabilita', 'autobott', 'pago l\'acqua', 'pagato l\'acqua', 'pagare l\'acqua', 'litri al giorno'],
  peso: 3,

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null || v === '') return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };

    // il problema: dal caso più specifico al più generale
    const vecchi = x.match(new RegExp(` (?:di|da|degli ultimi|ultimi|piu di|oltre) (${NUM}) anni(?= )`));
    const ORDINE = [
      ['bonus', ['bonus']],
      ['depurazione', ['depurazione', 'depuratore']],
      ['perdita', ['perdita occulta', 'perdite occulte', 'perdita nascosta', 'perdita interrata', 'tubo rotto', 'tubo interrato', 'si e rotto un tubo', 'rotto il tubo', 'perdita sotto', 'perdita in giardino', 'perdita nel', 'una perdita', 'perdita d\'acqua', 'perdita di acqua']],
      ['prescrizione', ['prescri', 'consumi vecchi', 'anni fa', 'consumi del 20', 'arretrati del 20', 'conguaglio di', 'conguaglio dal']],
      ['qualita', ['torbida', 'marrone', 'gialla', 'acqua sporca', 'non potabil', 'non e potabile', 'odore', 'puzza', 'ordinanza', 'cloro', 'sapore', 'manca l\'acqua', 'senza acqua', 'senz\'acqua', 'autobott', 'va e viene']],
      ['non_pagata', ['non ho pagato', 'non riesco a pagare', 'non posso pagare', 'soldi per pagare', 'non abbiamo pagato', 'non pagat', 'morosit', 'moroso', 'sollecito', 'messa in mora', 'arretrat', 'staccare', 'staccato', 'togliere l\'acqua', 'tolto l\'acqua', 'tagliare', 'tagliato', 'chiuso l\'acqua', 'chiudere l\'acqua']],
      ['contatore', ['contatore rotto', 'contatore guasto', 'contatore bloccato', 'contatore fermo', 'contatore non funziona', 'verifica del contatore', 'contatore e rotto', 'contatore dell\'acqua e rotto', 'contatore dell\'acqua e guasto', 'contatore gira', 'contatore dell\'acqua gira', 'contatore dell\'acqua e fermo', 'segna male']],
      ['contratto', ['voltura', 'subentro', 'deposito cauzionale', 'cauzione', 'disdetta', 'disdire', 'chiudere il contratto', 'intestare', 'intesto', 'intestat', 'vecchio inquilino', 'chi c\'era prima', 'inquilino prima']],
      ['ritardo', ['non risponde', 'non mi risponde', 'non ha risposto', 'non mi hanno risposto', 'in ritardo', 'non si e presentato', 'non si sono presentati', 'ancora niente']],
      ['alta', ['alta', 'altissima', 'cara', 'salata', 'esagerat', 'troppo', 'enorme', 'consumo normale', 'raddoppiat', 'triplicat', 'mai consumato', 'quanto si consuma', 'quanto consuma', 'quanta acqua', 'metri cubi', 'litri']],
    ];
    let caso = null;
    for (const [k, parole] of ORDINE) if (!caso && L.ce(x, ...parole)) caso = k;
    if ((!caso || caso === 'alta') && vecchi && L.numero(vecchi[1]) > 2 && L.ce(x, 'conguaglio', 'consumi', 'arretrat', 'indietro')) caso = 'prescrizione';
    const anno = x.match(/ (?:dal|del) (20[12]\d)(?= )/);
    if ((!caso || caso === 'alta') && anno && Number(c.oggi.slice(0, 4)) - Number(anno[1]) > 2) caso = 'prescrizione';
    const attesa = L.ce(x, 'non risponde', 'non mi risponde', 'non ha risposto', 'non mi hanno risposto', 'ancora niente', 'ancora aspett', 'sto aspettando', 'in ritardo', 'non si e presentato', 'non si sono presentati', 'non l\'hanno ancora', 'non hanno ancora');
    if (attesa && (caso === 'contratto' || caso === 'contatore' || !caso)) caso = 'ritardo';
    metti('caso', caso, 'Problema', CASI[caso]);

    const date = L.date(x, { oggi: c.oggi });
    const prendi = (parole, prima = 45, dopo = 15) => { const i = date.findIndex((d) => L.vicino(x, d.i, parole, prima, dopo)); return i >= 0 ? date.splice(i, 1)[0].iso : undefined; };
    const quando = (id, v, etichetta) => metti(id, v, etichetta, v && L.lungo(v));

    if (caso === 'ritardo') {
      const s = L.ce(x, 'appuntamento', 'non si e presentato', 'non si sono presentati') ? 'appuntamento' : L.opzione(x, [['voltura', ['voltura']], ['subentro', ['subentro']], ['sostituzione', ['sostituire il contatore', 'cambiare il contatore', 'sostituzione del contatore']], ['verifica_contatore', ['contatore']], ['reclamo', ['reclamo']], ['disattivazione', ['disdetta', 'chiusura del contratto', 'disattivazione']], ['preventivo', ['preventivo']], ['attivazione', ['attivazione', 'nuovo allaccio', 'attivare']]]);
      const NOMI = { voltura: 'voltura', subentro: 'subentro', sostituzione: 'cambio del contatore', verifica_contatore: 'verifica del contatore', reclamo: 'risposta al reclamo', disattivazione: 'chiusura del contratto', preventivo: 'preventivo', attivazione: 'attivazione', appuntamento: 'appuntamento mancato' };
      metti('standard', s, 'In ritardo', NOMI[s]);
      if (s !== 'appuntamento') quando('data_richiesta', prendi(['chiest', 'richiest', 'mandat', 'inviat', 'fatto', 'reclamo', 'dal ', 'il ']), 'Chiesto il');
    }
    if (caso === 'contratto') {
      const k = L.opzione(x, [['decesso', ['morto', 'morta', 'defunt', 'deceduto', 'deceduta', 'e mancato', 'e mancata']], ['debiti', ['debiti', 'vecchio inquilino', 'inquilino prima', 'chi c\'era prima', 'bollette del precedente', 'non pagate da']], ['deposito', ['deposito', 'cauzione']], ['subentro', ['subentro']], ['disdetta', ['disdetta', 'disdire', 'chiudere il contratto']], ['voltura', ['voltura', 'intestare', 'intesto', 'intestat']]]);
      const p = L.ce(x, 'morto', 'morta', 'defunt', 'deceduto', 'deceduta') ? 'decesso' : L.ce(x, 'debiti', 'vecchio inquilino', 'inquilino prima', 'chi c\'era prima') ? 'debiti' : k;
      metti('contratto', p, 'Ti serve', CONTRATTI[p]);
      if (p === 'deposito' && L.ce(x, 'domiciliazione', 'rid', 'addebito sul conto', 'sul conto')) metti('domiciliazione', true, 'Pagamento', 'con domiciliazione');
    }
    if (caso === 'qualita') {
      const q = L.ce(x, 'ordinanza', 'non potabil', 'non e potabile', 'vietato berla', 'vietato bere', 'sindaco') ? 'ordinanza' : L.ce(x, 'torbida', 'marrone', 'gialla', 'sporca', 'odore', 'puzza', 'cloro', 'sapore') ? 'torbida' : 'manca';
      metti('qualita', q, 'L\'acqua', QUALITA[q]);
    }
    if (caso === 'depurazione') {
      const d = L.opzione(x, [['lavori', ['in costruzione', 'lavori in corso', 'stanno costruendo', 'in progetto']], ['fermo', ['fermo', 'rotto', 'non funziona', 'spento', 'inattivo']], ['pozzo', ['pozzo nero', 'fossa biologica', 'fossa settica', 'non sono allacciat', 'non siamo allacciat']], ['assente', ['non c\'e', 'non esiste', 'non abbiamo', 'senza depuratore', 'non ha il depuratore', 'manca', 'senza il depuratore']]]);
      metti('depuratore', d, 'Il depuratore', { lavori: 'in costruzione', fermo: 'fermo', pozzo: 'non sei allacciato alla fognatura', assente: 'non c\'è' }[d]);
    }
    if (caso === 'perdita') {
      if (L.ce(x, 'interrat', 'sotto il', 'sotto la', 'nascost', 'occult', 'nel muro', 'sottoterra', 'in giardino')) metti('perdita_visibile', false, 'La perdita', 'non si vedeva');
      else if (L.ce(x, 'rubinetto', 'sciacquone', 'gocciola')) metti('perdita_visibile', true, 'La perdita', 'si vedeva');
      if (L.ce(x, 'riparat', 'aggiustat', 'sistemat')) metti('perdita_riparata', !L.ce(x, 'non ho ancora riparat', 'non riparat', 'da riparare'), 'Riparata', L.ce(x, 'non ho ancora riparat', 'non riparat', 'da riparare') ? 'no' : 'sì');
    }
    if (caso === 'non_pagata') {
      quando('data_sollecito', prendi(['sollecito', 'raccomandata']), 'Sollecito del');
      if (L.ce(x, 'ho il bonus', 'prendo il bonus')) metti('bonus_attivo', true, 'Bonus acqua', 'sì');
      if (L.ce(x, 'senza avvis', 'senza mandarmi', 'senza preavviso', 'senza dirmi', 'senza alcun avviso') && L.ce(x, 'tolto', 'staccato', 'tagliato', 'chiuso')) metti('sospesa', 'senza_mora', 'Acqua', 'tolta senza avviso');
    }
    if (caso === 'prescrizione') {
      const da = x.match(/ (?:dal|del|partire dal) (20[12]\d)(?= )/);
      if (da) metti('consumi_dal', `${da[1]}-01-01`, 'Consumi dal', da[1]);
      quando('data_emissione', prendi(['emess', 'bolletta del', 'fattura del', 'arrivat']), 'Bolletta del');
    }
    if (['alta', 'perdita', 'prescrizione', 'non_pagata'].includes(caso)) quando('data_scadenza', prendi(['scade', 'scadenza', 'scaduta', 'entro il']), 'Scade il');

    // metri cubi e persone
    const mc = x.match(/ (\d{1,5}(?:,\d)?) ?(?:metri cubi|metro cubo|mc|m3|m³)(?= )/);
    if (mc && ['alta', 'perdita', 'prescrizione'].includes(caso)) { const n = Number(mc[1].replace(',', '.')); metti('mc', n, 'Consumo', `${String(n).replace('.', ',')} metri cubi`); }
    if (['alta', 'perdita', 'bonus'].includes(caso)) {
      const m = x.match(new RegExp(` (?:siamo in|famiglia di|siamo) (${NUM})(?= )`));
      const n = L.ce(x, 'vivo da solo', 'vivo da sola', 'abito da solo', 'abito da sola', 'sono da solo', 'sono da sola') ? 1 : m ? L.numero(m[1]) : L.conta(x, 'persone');
      if (n > 0 && n < 20) metti('componenti', n, 'In casa', n === 1 ? 'una persona' : `${n} persone`);
    }
    if (L.ce(x, 'contatore condominial', 'acqua condominial', 'contatore unico', 'contatore del condominio')) metti('contatore_tipo', 'condominio', 'Contatore', 'del condominio');

    // euro
    for (const s of L.soldi(x)) {
      if (L.ce(x.slice(Math.max(0, s.i - 25), s.i + 1), 'isee')) { if (caso === 'bonus') metti('isee', s.euro, 'ISEE', L.euro(s.euro)); } else if (caso === 'depurazione') metti('depurazione_pagata', s.euro, 'Pagati', L.euro(s.euro));
      else if (['alta', 'perdita', 'prescrizione', 'non_pagata'].includes(caso) && r.importo === undefined) metti('importo', s.euro, 'Importo', L.euro(s.euro));
    }
    if (caso === 'bonus' && r.isee === undefined) {
      const m = x.match(/ isee (?:di |da |a |e |sotto i |sotto |circa )?(\d{1,3}(?:\.\d{3})+|\d{3,6})(?= )/);
      if (m) { const n = Number(m[1].replace(/\./g, '')); metti('isee', n, 'ISEE', L.euro(n)); }
    }
    const cm = c.comuni[0];
    if (cm) { r.istat = cm.istat; r.comune = cm.nome; g.push({ etichetta: 'Comune', valore: cm.nome, campi: ['istat', 'comune'] }); }
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    const t = {
      alta: 'Una bolletta dell\'acqua alta', perdita: 'Una perdita d\'acqua nascosta', prescrizione: 'Consumi d\'acqua vecchi', non_pagata: 'Una bolletta dell\'acqua non pagata', bonus: 'Il bonus sociale per l\'acqua',
      depurazione: 'La depurazione in bolletta', ritardo: 'Il gestore dell\'acqua in ritardo', contatore: 'Il contatore dell\'acqua', contratto: `Il contratto dell'acqua${r.contratto ? `: ${CONTRATTI[r.contratto]}` : ''}`, qualita: `Acqua ${QUALITA[r.qualita] || 'con un problema'}`,
    }[r.caso] || 'La bolletta dell\'acqua';
    return `${t}${r.importo ? `, ${L.euro(r.importo)}` : ''}${r.comune ? `, a ${r.comune}` : ''}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'caso', scelte: [['alta', 'La bolletta è alta'], ['perdita', 'Ho avuto una perdita'], ['prescrizione', 'Mi chiedono consumi vecchi'], ['non_pagata', 'Non ho pagato'], ['bonus', 'Il bonus acqua'], ['ritardo', 'Il gestore è in ritardo'], ['qualita', 'L\'acqua è sporca o manca']] },
    { id: 'perdita_visibile', quando: (r) => r.caso === 'perdita' },
    { id: 'data_emissione', testo: 'Che data ha la bolletta?', quando: (r) => r.caso === 'prescrizione' },
    { id: 'consumi_dal', testo: 'Da quando partono i consumi fatturati?', quando: (r) => r.caso === 'prescrizione' },
    { id: 'data_scadenza', testo: 'Quando scadeva la bolletta?', quando: (r) => r.caso === 'non_pagata' },
    { id: 'isee', testo: 'Quanto è l\'ISEE della famiglia?', quando: (r) => r.caso === 'bonus' },
    { id: 'componenti', testo: 'Quante persone siete in casa?', quando: (r) => r.caso === 'bonus' },
    { id: 'depuratore', scelte: [['assente', 'Non c\'è'], ['fermo', 'È fermo'], ['lavori', 'È in costruzione'], ['pozzo', 'Non sono allacciato alla fognatura'], ['attivo', 'C\'è e funziona'], ['non_so', 'Non lo so']], quando: (r) => r.caso === 'depurazione' },
    { id: 'standard', scelte: [['reclamo', 'Rispondere a un reclamo'], ['voltura', 'Fare la voltura'], ['subentro', 'Riaprire l\'acqua'], ['verifica_contatore', 'Controllare il contatore'], ['sostituzione', 'Cambiare il contatore'], ['rettifica', 'Correggere la bolletta'], ['appuntamento', 'Presentarsi all\'appuntamento']], quando: (r) => r.caso === 'ritardo' },
    { id: 'data_richiesta', testo: 'In che giorno l\'hai chiesto?', quando: (r) => r.caso === 'ritardo' && r.standard && r.standard !== 'appuntamento' },
    { id: 'contratto', scelte: Object.entries(CONTRATTI).map(([k, t]) => [k, t[0].toUpperCase() + t.slice(1)]), quando: (r) => r.caso === 'contratto' },
  ],

  async scoperte(r, L, c) {
    if (!r.caso) return [];
    const R = await import('./regole.js');
    const e = R.valutaAcqua(r, { oggi: c.oggi });
    const f = (id) => R.FONTI.regole[id].norma.titolo;
    const out = [];
    if (r.caso === 'perdita' && r.perdita_visibile !== true) out.push({ tono: 'si', titolo: 'Per le perdite nascoste c\'è uno sconto minimo in tutta Italia.', testo: 'Scatta se il consumo è almeno il doppio del solito. Sull\'acqua finita nel terreno non paghi fognatura e depurazione, e l\'acquedotto al massimo a metà tariffa base.', fonte: f('perdita') });
    const tono = { si: 'si', forse: 'forse', no: 'info', info: 'info' }[e.verdetto.tono];
    const pronto = e.verdetto.titolo !== e.voci.find((v) => v.esito === 'dato')?.titolo;
    if (tono && pronto && r.caso !== 'perdita') {
      const id = { prescrizione: 'prescrizione_legge', bonus: 'bonus', depurazione: 'depurazione_corte', ritardo: 'indennizzi', contatore: 'contatore', non_pagata: 'mora', contratto: e.fonti.at(-1)?.id, qualita: e.fonti[0]?.id, alta: 'famiglia_tipo' }[r.caso];
      out.push({ tono, titolo: `${e.verdetto.titolo}.`, testo: e.verdetto.testo, fonte: r.caso === 'contratto' ? f({ decesso: 'voltura_gratis', debiti: 'voltura_debiti', deposito: 'deposito' }[r.contratto] || 'voltura') : f(id) });
    }
    if (r.caso === 'prescrizione' && !out.length) out.push({ tono: 'si', titolo: 'I consumi d\'acqua si prescrivono in due anni.', testo: 'La bolletta deve separarli e dirti che puoi non pagarli, ma devi dirlo tu per iscritto.', fonte: f('prescrizione_arera') });
    if (r.caso === 'alta') out.push({ tono: 'info', titolo: 'Fai la prova a rubinetti chiusi.', testo: 'Se il contatore gira lo stesso c\'è una perdita. Se è nascosta, hai diritto a uno sconto.', fonte: f('perdita') });
    if (r.caso === 'non_pagata' && r.bonus_attivo !== true) out.push({ tono: 'forse', titolo: 'Con il bonus sociale l\'acqua non si può sospendere.', testo: 'Il gestore può solo ridurre il flusso, garantendo 50 litri al giorno a testa.', fonte: f('non_disalimentabili') });
    if (r.caso === 'bonus') { const b = e.bonus; if (b.mc) out.push({ tono: 'info', titolo: `Lo sconto copre ${R.fmtNum(b.mc, 2)} metri cubi l'anno.`, testo: 'Sono 50 litri al giorno per ogni persona.', fonte: f('bonus_calcolo') }); }
    const s = e.scadenze.find((x) => !x.scaduta);
    if (s && r.caso !== 'non_pagata') out.push({ tono: 'forse', titolo: `${s.titolo}: ${L.lungo(s.data)}.`, testo: s.testo, fonte: f(/rate/.test(s.titolo) ? 'rate' : 'reclamo') });
    return out.slice(0, 3);
  },

  esempi: [
    ['mi è arrivata una bolletta dell\'acqua di 480 euro, ho scoperto che c\'era un tubo interrato rotto in giardino', { caso: 'perdita', importo: 480, perdita_visibile: false }],
    ['la bolletta dell\'acqua è altissima, 62 metri cubi in quattro mesi e siamo in 4, a Bologna', { caso: 'alta', mc: 62, componenti: 4, istat: '037006' }],
    ['il gestore dell\'acqua mi chiede un conguaglio dal 2021, ma non sono prescritti i consumi vecchi?', { caso: 'prescrizione', consumi_dal: '2021-01-01' }],
    ['non ho pagato la bolletta dell\'acqua scaduta il 30 ottobre, possono staccare l\'acqua?', { caso: 'non_pagata', data_scadenza: 'AAAA-10-30' }],
    ['ho un isee di 8.700 euro e siamo in 4, mi spetta il bonus acqua?', { caso: 'bonus', isee: 8700, componenti: 4 }],
    ['pago la depurazione ma nel mio paese il depuratore non c\'è, in cinque anni 310 euro', { caso: 'depurazione', depuratore: 'assente', depurazione_pagata: 310 }],
    ['ho chiesto la voltura dell\'acqua il 24 novembre e non l\'hanno ancora fatta', { caso: 'ritardo', standard: 'voltura', data_richiesta: 'AAAA-11-24' }],
    ['il contatore dell\'acqua gira anche se i rubinetti sono chiusi', { caso: 'contatore' }],
    ['dal rubinetto esce acqua marrone da tre giorni, a Napoli', { caso: 'qualita', qualita: 'torbida', istat: '063049' }],
    ['è morto mio padre, come intesto a me il contratto dell\'acqua?', { caso: 'contratto', contratto: 'decesso' }],
    ['il sindaco ha fatto un\'ordinanza, acqua non potabile da una settimana: ho uno sconto in bolletta?', { caso: 'qualita', qualita: 'ordinanza' }],
    ['mi hanno tagliato l\'acqua senza mandarmi niente, ero indietro con una bolletta', { caso: 'non_pagata', sospesa: 'senza_mora' }],
    ['l\'acquedotto vuole i soldi del vecchio inquilino per fare la voltura', { caso: 'contratto', contratto: 'debiti' }],
  ],
};
