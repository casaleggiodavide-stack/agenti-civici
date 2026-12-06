// «Raccontalo al Polpo» per Disdici un abbonamento: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.

const TIPI = { telefonia: 'telefono o internet', paytv: 'pay TV', servizi: 'palestra o altro servizio', digitale: 'abbonamento digitale', rc_auto: 'RC auto o moto', polizza: 'una polizza', energia: 'luce o gas' };
const MOTIVI = { chiudo: 'chiudere il contratto', cambio: 'cambiare operatore', modifica: 'hanno cambiato le condizioni', qualita: 'internet va peggio del promesso', non_richiesto: 'mai chiesto' };
const CANALI = { online: 'online', telefono: 'al telefono', negozio: 'in negozio', fuori: 'fuori dal negozio', visita: 'a casa, senza averlo chiesto' };
const NUMERI = { un: 1, uno: 1, una: 1, due: 2, tre: 3, quattro: 4, sei: 6, dodici: 12, diciotto: 18, ventiquattro: 24, trenta: 30, quindici: 15, sessanta: 60, novanta: 90 };
const n = (t) => (t in NUMERI ? NUMERI[t] : Number(t));
const MARCHI = [[' tim ', 'TIM'], ['vodafone', 'Vodafone'], ['windtre', 'WindTre'], [' wind ', 'WindTre'], ['iliad', 'Iliad'], ['fastweb', 'Fastweb'], [' sky ', 'Sky'], ['dazn', 'DAZN'], ['netflix', 'Netflix'], ['spotify', 'Spotify'], ['disney', 'Disney+'], ['amazon prime', 'Amazon Prime'], ['now tv', 'NOW'], ['infinity', 'Mediaset Infinity'], ['enel', 'Enel'], [' eni ', 'Eni Plenitude'], ['plenitude', 'Eni Plenitude'], ['edison', 'Edison'], ['hera', 'Hera'], [' a2a', 'A2A'], ['iren', 'Iren'], ['virgin active', 'Virgin Active'], ['mcfit', 'McFIT'], ['ho mobile', 'ho. Mobile'], ['kena', 'Kena Mobile'], ['very mobile', 'Very Mobile']];

export default {
  strumento: 'disdette',
  nome: 'Disdici un abbonamento',
  chiave: 'disdette-v1',
  parole: ['disdire', 'disdetta', 'disdico', 'disdirlo', 'disdirla', 'disattivare', 'recedere dal contratto', 'recesso dal contratto', 'chiudere il contratto', "chiudere l'abbonamento", "annullare l'abbonamento", "cancellare l'abbonamento", "uscire dall'abbonamento", 'abbonamento', 'palestra', 'tacito rinnovo', 'rinnovo automatico', 'rinnovato da solo', 'rinnovato in automatico', 'si e rinnovato', 'costi di disattivazione', 'costi di recesso', 'penale per uscire', 'vincolo di', 'pay tv', ' sky ', 'dazn', 'netflix', 'spotify', 'streaming', 'rc auto', 'polizza', 'assicurazione', 'rimodulazione', 'aumento del canone', 'hanno aumentato il prezzo', 'hanno aumentato il canone', 'cambiare operatore', 'mi ha aumentato', 'mi hanno aumentato', 'aumentato il canone', 'contratto della luce', 'contratto del gas', 'contratto di luce', 'contratto del telefono', 'firmare un contratto', 'annullare il contratto', 'annullarlo', 'voglio recedere', 'recedere da', 'piu lento di quanto promesso', 'velocita promessa'],

  leggi(x, L, c) {
    const r = {}, g = [];
    // «al telefono» è il modo in cui si è firmato, non il contratto: per scegliere il tipo si toglie
    const xt = x.replace(/ (al|per|via) telefono| telefonata| mi (hanno|ha) chiamat\w*/g, ' ');
    const tipo = L.opzione(xt, [
      ['rc_auto', ['rc auto', ' rca', 'assicurazione auto', "assicurazione dell'auto", 'assicurazione della macchina', 'assicurazione della moto', 'assicurazione moto', 'assicurazione del motorino', 'assicurazione dello scooter']],
      ['polizza', ['polizza', 'assicurazione casa', 'assicurazione sulla casa', 'assicurazione infortuni', 'assicurazione furto', 'assicurazione sanitaria', 'assicurazione']],
      ['paytv', ['pay tv', ' sky ', 'sky tv', 'mediaset infinity', 'now tv', 'decoder']],
      ['digitale', ['netflix', 'spotify', 'dazn', 'disney', 'amazon prime', 'streaming', 'abbonamento digitale', "abbonamento all'app", 'app a pagamento', ' app ', "un'app", 'applicazione', 'software', 'cloud', 'icloud', 'giornale online', 'quotidiano online', 'abbonamento online', 'youtube premium']],
      ['servizi', ['palestra', 'piscina', 'corso di', 'corsi di', 'scuola di', 'centro estetico', 'circolo', 'club', 'abbonamento in palestra', 'personal trainer', 'scuola guida']],
      ['energia', ['luce', ' gas', 'fornitura elettrica', 'energia elettrica', 'bolletta']],
      ['telefonia', ['telefon', 'cellulare', ' sim', 'internet', 'fibra', 'adsl', 'linea fissa', 'operatore', ' tim ', 'vodafone', 'windtre', ' wind ', 'iliad', 'fastweb', 'ho mobile', 'kena', 'modem']],
    ]);
    // la pay TV che arriva insieme a internet si tratta come telefonia; un abbonamento qualsiasi resta da scegliere
    if (tipo) { r.tipo = tipo; g.push({ etichetta: 'Contratto', valore: TIPI[tipo], campi: ['tipo'] }); }
    if (tipo === 'paytv') {
      const net = L.siNo(x, ['con internet', 'con la fibra', 'sky wifi', 'insieme a internet', 'internet insieme', 'e internet', 'anche internet', 'pacchetto con internet', 'con il telefono'], ['solo tv', 'senza internet']);
      if (net !== null) { r.con_internet = net; g.push({ etichetta: 'Con internet', valore: net ? 'sì' : 'no', campi: ['con_internet'] }); }
    }
    if (tipo === 'energia') {
      const m = L.ce(x, 'luce e gas', 'luce e il gas', 'gas e luce', 'entrambi') ? 'entrambi' : L.ce(x, 'luce', 'elettric') ? 'luce' : L.ce(x, ' gas') ? 'gas' : null;
      if (m) { r.materia = m; g.push({ etichetta: 'Fornitura', valore: { luce: 'luce', gas: 'gas', entrambi: 'luce e gas' }[m], campi: ['materia'] }); }
    }
    const marchio = MARCHI.find(([p]) => x.includes(p));
    if (marchio && tipo) { r.fornitore = marchio[1]; g.push({ etichetta: 'Con', valore: marchio[1], campi: ['fornitore'] }); }

    const motivo = L.opzione(x, [
      ['non_richiesto', ['mai chiesto', 'non ho mai chiesto', 'non ho chiesto', 'attivato senza', 'senza il mio consenso', 'non richiest', 'mai firmato', 'non ho mai firmato']],
      ['modifica', ['aumentat', 'aumento', 'rincar', 'rimodulazion', 'cambiato le condizioni', 'modificato il contratto', 'modifica del contratto', 'modifica unilaterale', 'nuove condizioni', 'cambiato il prezzo', 'alzato il prezzo']],
      ['qualita', ['velocita', 'piu lent', 'va lent', 'e lenta', 'e lento', 'non arriva la velocita', 'meno di quanto promesso', 'peggio di quanto promesso']],
      ['cambio', ['passare a', 'passo a', 'cambiare operatore', 'cambio operatore', 'altro operatore', 'cambiare fornitore', 'nuovo fornitore', 'altro fornitore', 'cambiare gestore', 'portabilita']],
      ['chiudo', ['disdire', 'disdetta', 'disdico', 'chiudere', 'chiudo', 'annullare', 'cancellare', 'disattivare', 'recedere', 'non lo uso piu', 'non la uso piu', 'non ci vado piu', 'rinnovato da solo', 'rinnovata da sola', 'rinnovato in automatico', 'trasloco', 'lascio la casa', 'vendo la macchina', 'venduto la macchina', 'venduto la moto']],
    ]);
    const tlc = r.tipo === 'telefonia' || r.tipo === 'paytv';
    const campo = tlc ? 'motivo_tlc' : r.tipo === 'energia' ? 'motivo_energia' : r.tipo && r.tipo !== 'rc_auto' ? 'motivo_altro' : null;
    const ammessi = { motivo_tlc: ['chiudo', 'cambio', 'modifica', 'qualita', 'non_richiesto'], motivo_energia: ['cambio', 'chiudo', 'modifica', 'non_richiesto'], motivo_altro: ['chiudo', 'modifica', 'non_richiesto'] };
    const m = motivo === 'cambio' && campo === 'motivo_altro' ? 'chiudo' : motivo === 'qualita' && campo !== 'motivo_tlc' ? null : motivo;
    if (campo && m && ammessi[campo].includes(m)) { r[campo] = m; g.push({ etichetta: 'Perché', valore: MOTIVI[m], campi: [campo] }); }

    const date = L.date(x, { oggi: c.oggi });
    const usate = new Set();
    const dataVicino = (parole, lista = date, primaCar = 40, dopo = 12) => { const d = lista.find((d) => !usate.has(d.i) && L.vicino(x, d.i, parole, primaCar, dopo)); if (d) usate.add(d.i); return d?.iso; };
    const scad = dataVicino(['scade', 'scadenza', 'rinnova', 'fino al', 'termina'], L.date(x, { oggi: c.oggi, futuro: true }).map((d) => (d.iso < c.oggi && !/ \d{4} /.test(x.slice(d.i, d.i + 25)) ? { ...d, iso: `${+d.iso.slice(0, 4) + 1}${d.iso.slice(4)}` } : d)), 30, 6);
    if (scad && ['servizi', 'digitale', 'rc_auto', 'polizza'].includes(r.tipo)) { r.data_scadenza = scad; g.push({ etichetta: 'Scade', valore: L.breve(scad), campi: ['data_scadenza'] }); }
    if (m === 'modifica') {
      const d = dataVicino(['aument', 'modific', 'comunicat', 'sms', 'lettera', 'email', 'mail', 'avvisat', 'fattura', 'rimodul', 'scritto']) || date.find((d) => !usate.has(d.i))?.iso;
      if (d) { usate.add(date.find((x) => x.iso === d)?.i); r.data_modifica = d; g.push({ etichetta: 'Comunicata il', valore: L.breve(d), campi: ['data_modifica'] }); }
    }
    if (r.tipo && !['rc_auto', 'energia'].includes(r.tipo)) {
      const d = dataVicino(['firmat', 'sottoscritt', 'iscritt', 'attivat', 'abbonat', 'contratto', 'fatto il', 'preso', 'comprat', 'dal', 'decorrenza']) || date.find((d) => !usate.has(d.i))?.iso;
      if (d) { r.data_firma = d; g.push({ etichetta: 'Firmato il', valore: L.breve(d), campi: ['data_firma'] }); }
      const dur = x.match(/ (\d{1,2}|un|uno|due|tre|sei|dodici|diciotto|ventiquattro) (mes[ei]|ann[oi])(?= )/);
      let mesi = dur ? n(dur[1]) * (dur[2][0] === 'a' ? 12 : 1) : null;
      if (mesi === null && / (annual|annuo|di un anno|per un anno)/.test(x)) mesi = 12;
      if (mesi === null && / (senza vincol|nessun vincolo|mensile senza)/.test(x)) mesi = 0;
      if (mesi !== null && mesi <= 60 && L.ce(x, 'vincolo', 'durata', 'contratto', 'abbonamento', 'annual', 'annuo', 'per un anno', 'impegno', 'mesi', 'anni', 'anno')) { r.durata_mesi = mesi; g.push({ etichetta: 'Durata', valore: mesi === 0 ? 'nessun vincolo' : `${mesi} mesi`, campi: ['durata_mesi'] }); }
      const rin = L.siNo(x, ['tacito rinnovo', 'rinnovo automatico', 'si rinnova da solo', 'si rinnova in automatico', 'rinnovato da solo', 'rinnovato in automatico', 'si e rinnovato', 'si e rinnovata', 'rinnovo tacito', 'si rinnova ogni'], ['non si rinnova', 'senza rinnovo', 'nessun rinnovo']);
      if (rin !== null) { r.rinnovo = rin; g.push({ etichetta: 'Rinnovo automatico', valore: rin ? 'sì' : 'no', campi: ['rinnovo'] }); }
      const pre = x.match(/ (\d{1,3}|trenta|sessanta|novanta|quindici) giorni (?:prima|di preavviso|di anticipo)/);
      if (pre && r.rinnovo !== false) { r.preavviso_giorni = n(pre[1]); g.push({ etichetta: 'Preavviso', valore: `${r.preavviso_giorni} giorni`, campi: ['preavviso_giorni'] }); }
      if (r.rinnovo === true && ['servizi', 'digitale'].includes(r.tipo)) {
        const avv = L.siNo(x, ["mi hanno avvisato del rinnovo", 'avviso del rinnovo', 'mi avevano avvisato'], ['non mi hanno avvisato', 'senza avvisarmi', 'senza avviso', 'nessun avviso', 'non mi hanno detto niente', 'nessuno mi ha avvisato', 'senza dirmi niente']);
        if (avv !== null) { r.avviso_rinnovo = avv; g.push({ etichetta: 'Avviso del rinnovo', valore: avv ? 'arrivato' : 'non arrivato', campi: ['avviso_rinnovo'] }); }
      }
    }
    if (r.tipo && !['rc_auto', 'polizza'].includes(r.tipo)) {
      const canale = L.opzione(x, [
        ['visita', ['venuti a casa', 'venuto a casa', 'venuta a casa', 'porta a porta', 'presentati a casa', 'bussato', 'a casa mia senza', 'gita promozionale', 'venditore a domicilio']],
        ['fuori', ['per strada', 'stand', 'banchetto', 'centro commerciale', 'in fiera', 'al lavoro', 'gazebo']],
        ['telefono', ['al telefono', 'per telefono', 'telefonata', 'mi hanno chiamato', 'call center', 'mi ha chiamato']],
        ['online', ['online', 'on line', 'sul sito', "sull'app", 'con un click', 'via internet']],
        ['negozio', ['in negozio', 'nel negozio', 'al negozio', 'in agenzia', 'allo sportello', 'in sede', 'in palestra']],
      ]);
      if (canale) { r.canale = canale; g.push({ etichetta: 'Firmato', valore: CANALI[canale], campi: ['canale'] }); }
    }
    if (tlc) {
      const promo = L.siNo(x, ['promozion', 'in promo', 'offerta promozionale', 'sconto per i primi', 'prezzo scontato per'], []);
      if (promo !== null) { r.promo = promo; g.push({ etichetta: 'Promozione', valore: 'sì', campi: ['promo'] }); }
      const rate = L.siNo(x, ['a rate', 'rate del', 'rateizzat', 'pagando il telefono', 'rate per il modem', 'rate del modem'], ['nessuna rata', 'niente rate', 'senza rate']);
      if (rate !== null) { r.rate = rate; g.push({ etichetta: 'Rate in corso', valore: rate ? 'sì' : 'no', campi: ['rate'] }); }
    }
    if (r.tipo === 'energia' && (r.materia === 'luce' || r.materia === 'entrambi')) {
      const fisso = L.siNo(x, ['prezzo fisso', 'prezzo bloccato', 'tariffa fissa'], ['prezzo variabile', 'tariffa variabile', 'indicizzat']);
      if (fisso !== null) { r.prezzo_fisso = fisso; g.push({ etichetta: 'Prezzo della luce', valore: fisso ? 'fisso' : 'variabile', campi: ['prezzo_fisso'] }); }
    }
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    const motivo = r.motivo_tlc || r.motivo_energia || r.motivo_altro;
    const cosa = r.tipo ? { telefonia: 'Il contratto di telefono o internet', paytv: 'La pay TV', servizi: 'Un abbonamento a un servizio', digitale: 'Un abbonamento digitale', rc_auto: 'L\'RC auto', polizza: 'Una polizza', energia: 'Il contratto di luce o gas' }[r.tipo] : 'Un contratto da disdire';
    return `${cosa}${r.fornitore ? ` con ${r.fornitore}` : ''}${motivo ? `: ${MOTIVI[motivo]}` : ''}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'tipo' },
    { id: 'motivo_tlc', quando: (r) => r.tipo === 'telefonia' || r.tipo === 'paytv' },
    { id: 'motivo_energia', quando: (r) => r.tipo === 'energia' },
    { id: 'motivo_altro', quando: (r) => ['servizi', 'digitale', 'polizza'].includes(r.tipo) },
    { id: 'data_modifica', testo: 'In che giorno ti hanno comunicato la modifica?', quando: (r) => (r.motivo_tlc || r.motivo_energia || r.motivo_altro) === 'modifica' },
    { id: 'data_firma', testo: 'In che giorno hai firmato il contratto?', quando: (r) => r.tipo && !['rc_auto', 'energia'].includes(r.tipo) && (r.motivo_tlc || r.motivo_altro) !== 'modifica' },
    { id: 'rinnovo', quando: (r) => ['servizi', 'digitale', 'polizza'].includes(r.tipo) && (r.motivo_altro !== 'modifica') },
  ],

  async scoperte(r, L, c) {
    // «entro l'11 marzo», «entro il 1° aprile»
    const entro = (d) => { const t = L.lungo(d); return /^(8|11) /.test(t) ? `entro l'${t}` : /^1 /.test(t) ? `entro il 1°${t.slice(1)}` : `entro il ${t}`; };
    if (!r.tipo) return [];
    const { valutaDisdetta, FONTI } = await import('./regole.js');
    const { contratto } = await import('./domande.js');
    const e = valutaDisdetta(contratto(r), { oggi: c.oggi });
    const out = [];
    const frase = (t) => (String(t || '').match(/^[^.]*\./) || [''])[0];
    if (e.ripensamento?.attivo && e.ripensamento.fine) out.push({ tono: 'si', titolo: `Sei ancora nei giorni di ripensamento: puoi recedere senza motivo fino al ${L.lungo(e.ripensamento.fine)}.`, testo: e.ripensamento.prolungato ? 'Non ti hanno informato del diritto di ripensarci: il termine si allunga di 12 mesi.' : 'Basta una dichiarazione scritta, senza penali.', fonte: FONTI.cdc_52?.titolo || '' });
    // il verdetto del motore, se dice qualcosa (non quando chiede solo un dato)
    if (e.verdetto?.titolo && !/^(Ci serv|Serv|Indica|Scegli)/.test(e.verdetto.titolo) && !out.length) {
      const tono = { si: 'si', forse: 'forse', dato: 'forse', no: 'info' }[e.verdetto.tono] || 'info';
      out.push({ tono, titolo: `${e.verdetto.titolo}.`, testo: frase(e.verdetto.testo), fonte: e.fonti[0]?.titolo || '' });
    }
    const vietato = e.costi.find((k) => k.puo === false);
    if (vietato) out.push({ tono: 'si', titolo: `Non ti possono chiedere: ${vietato.titolo.charAt(0).toLowerCase()}${vietato.titolo.slice(1)}.`, testo: vietato.spiegazione, fonte: FONTI[vietato.fonte]?.titolo || '' });
    const prossima = e.scadenze.find((s) => !s.scaduta);
    // la norma di ogni scadenza, dall'articolo della regola che la fissa
    const fonteScadenza = (t) => FONTI[/ripensarci/.test(t) ? 'cdc_52' : /vincolo/.test(t) ? 'cce_c1' : /dopo la modifica/.test(t) ? 'cce_c5' : /avviso del rinnovo|recedere senza spese/.test(t) ? 'cdc_65bis' : /pluriennale|annualit/.test(t) ? 'cc_1899' : /assicurazion|polizza|RC auto|copertura/.test(t) ? 'cap_170bis' : 'cdc_33'];
    if (prossima) out.push({ tono: 'info', titolo: `${prossima.titolo.replace(/^Entro oggi d/, 'D')}: ${prossima.giorniMancanti === 0 ? 'oggi' : `${entro(prossima.data)}`}.`, testo: frase(prossima.testo), fonte: (fonteScadenza(prossima.titolo) || e.fonti[0])?.titolo || '' });
    return out.slice(0, 3);
  },

  esempi: [
    ['voglio disdire l\'abbonamento in palestra, firmato il 10 gennaio per 12 mesi con tacito rinnovo, preavviso di 30 giorni prima', { tipo: 'servizi', motivo_altro: 'chiudo', data_firma: 'AAAA-01-10', durata_mesi: 12, rinnovo: true, preavviso_giorni: 30 }],
    ['vodafone mi ha aumentato il canone della fibra, l\'sms è arrivato il 20 novembre', { tipo: 'telefonia', motivo_tlc: 'modifica', data_modifica: 'AAAA-11-20', fornitore: 'Vodafone' }],
    ['come disdico sky? ho il decoder e internet insieme', { tipo: 'paytv', con_internet: true, motivo_tlc: 'chiudo', fornitore: 'Sky' }],
    ['netflix si è rinnovato da solo senza avvisarmi', { tipo: 'digitale', rinnovo: true, avviso_rinnovo: false, fornitore: 'Netflix' }],
    ['vendo la macchina e voglio disdire l\'rc auto', { tipo: 'rc_auto' }],
    ['voglio passare a un altro operatore ma tim mi chiede i costi di disattivazione, sto pagando il modem a rate', { tipo: 'telefonia', motivo_tlc: 'cambio', rate: true, fornitore: 'TIM' }],
    ['mi hanno attivato al telefono un contratto della luce che non ho mai chiesto', { tipo: 'energia', motivo_energia: 'non_richiesto', canale: 'telefono', materia: 'luce' }],
    ['sono venuti a casa a farmi firmare un contratto del gas tre giorni fa, posso annullarlo?', { tipo: 'energia', canale: 'visita', materia: 'gas' }],
    ['disdetta della polizza casa che scade il 31 dicembre', { tipo: 'polizza', motivo_altro: 'chiudo', data_scadenza: 'AAAA-12-31' }],
    ['internet va molto più lento di quanto promesso, voglio recedere da fastweb', { tipo: 'telefonia', motivo_tlc: 'qualita', fornitore: 'Fastweb' }],
  ],
};
