// «Raccontalo al Polpo» per Chiedo gli atti: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.
// L'ente si sceglie nello strumento con la ricerca su IndicePA: qui il Comune nominato serve solo alle scoperte.

const TONO = { si: 'si', forse: 'forse' };
const NEGATIVE = ['parziale', 'respinta', 'inammissibile', 'differita'];
const RISPOSTE = { nessuna: 'ancora niente', accolta: 'mi ha dato tutto', parziale: 'solo una parte', respinta: 'ha rifiutato', inammissibile: 'richiesta generica o troppo onerosa', differita: 'ha rinviato' };

export default {
  strumento: 'chiedo-gli-atti',
  nome: 'Chiedo gli atti',
  chiave: 'chiedo-gli-atti-v1',
  parole: ['accesso agli atti', 'accesso civico', ' foia', 'chiedo gli atti', 'chiedere gli atti', 'copia degli atti', 'copia della delibera', 'copia della determina', 'delibera della giunta', 'delibera del consiglio', 'determina dirigenziale', 'documenti che avevo chiesto', 'solo una parte dei documenti', 'chiesto i documenti', 'chiesto dei documenti', 'amministrazione trasparente', 'quanto ha speso il comune', 'quanto ha pagato il comune', 'consulenze', 'incarichi affidati', 'pratica edilizia', 'permesso di costruire', 'vedere i documenti', 'vedere le carte', 'avere i documenti', 'avere copia', 'non hanno pubblicato', 'dati aperti', 'accesso documentale', 'verbali delle ispezioni', 'richiesta di accesso'],

  leggi(x, L, c) {
    const r = {}, g = [];

    const riguarda = L.siNo(x, ['mi riguarda', 'mia pratica', 'la mia domanda', 'mio fascicolo', 'mio procedimento', 'mio concorso', 'mia graduatoria', 'del mio vicino', 'del vicino', 'confinante', 'mia casa', 'mio terreno'], ['non mi riguarda', 'non riguarda me']);
    if (riguarda !== null) { r.riguarda_te = riguarda; g.push({ etichetta: 'Ti riguardano', valore: riguarda ? 'sì' : 'no', campi: ['riguarda_te'] }); }

    if (L.ce(x, 'dati personali', 'stipendi dei', 'redditi di', 'nomi dei', 'del vicino', 'mio vicino', 'confinante', 'cartelle cliniche', 'graduatoria')) { r.dati_personali = true; g.push({ etichetta: 'Dati di altre persone', valore: 'sì', campi: ['dati_personali'] }); }

    if (L.ce(x, ' aria ', 'smog', 'inquinament', 'centralin', ' pm10', 'emissioni', 'rifiuti', 'discarica', 'amianto', 'acqua potabile', 'rumore', 'antenna', 'elettromagnetic')) { r.ambiente = true; g.push({ etichetta: 'Ambiente', valore: 'sì: c\'è una legge in più', campi: ['ambiente'] }); }

    if (L.ce(x, 'non hanno pubblicat', 'non li hanno pubblicat', 'non e pubblicat', 'non sono pubblicat', 'dovrebbero essere pubblicat', 'dovrebbe essere pubblicat', 'non c\'e sul sito', 'non ci sono sul sito', 'manca sul sito', 'mancano sul sito')) {
      r.da_pubblicare = 'si'; g.push({ etichetta: 'Da pubblicare', valore: 'dovevano essere sul sito', campi: ['da_pubblicare'] });
    }

    const formato = L.opzione(x, [['aperto', [' csv', 'excel', 'xlsx', 'formato aperto', 'dati aperti', 'foglio di calcolo']], ['pdf', [' pdf', 'fotocopi', 'copia dei document']]]);
    if (formato) { r.formato = formato; g.push({ etichetta: 'Formato', valore: formato === 'aperto' ? 'dati aperti (CSV, Excel)' : 'PDF', campi: ['formato'] }); }

    // dopo l'invio: cosa ha risposto l'ente
    const risposta = L.opzione(x, [
      ['inammissibile', ['generica', 'troppo onerosa', 'inammissibile']],
      ['parziale', ['solo una parte', 'solo in parte', 'parzialmente', 'non tutti i document', 'incomplet']],
      ['respinta', ['rifiutat', 'negat', 'respint', 'diniego', 'detto di no']],
      ['differita', ['differit', 'rinviat', 'piu avanti']],
      ['nessuna', ['non mi hanno rispost', 'non mi ha rispost', 'non rispondono', 'non risponde', 'nessuna risposta', 'nessun riscontro', 'tutto tace', 'silenzio', 'ancora niente']],
      ['accolta', ['me li hanno dati', 'mi hanno dato tutto', 'accolt']],
    ]);
    const inviata = ['inviat', 'mandat', 'spedit', 'presentat', 'fatto la richiesta', 'fatto richiesta', 'fatto domanda', 'protocollat', 'ho chiesto', 'chiesto il', 'richiesto il'];
    const date = L.date(x, { oggi: c.oggi });
    for (const d of date) {
      if (!r.data_invio && L.vicino(x, d.i, inviata, 40, 20)) r.data_invio = d.iso;
      else if (r.data_invio && !r.data_risposta && d.iso >= r.data_invio && L.vicino(x, d.i, ['rispost', 'rifiut', 'negat', 'respint', 'rinviat', 'differit', 'dato solo'], 40, 40)) r.data_risposta = d.iso;
    }
    if (!r.data_invio && risposta && date[0]) r.data_invio = date[0].iso;
    if (r.data_invio) g.push({ etichetta: 'Richiesta inviata', valore: L.breve(r.data_invio), campi: ['data_invio'] });
    if (risposta && (r.data_invio || L.ce(x, ...inviata))) {
      r.risposta = risposta; g.push({ etichetta: 'Risposta', valore: RISPOSTE[risposta], campi: ['risposta'] });
      if (r.data_risposta && risposta !== 'nessuna') g.push({ etichetta: 'Risposta del', valore: L.breve(r.data_risposta), campi: ['data_risposta'] });
      else delete r.data_risposta;
    } else delete r.data_risposta;
    if (r.data_invio && L.ce(x, 'controinteressat')) { r.controinteressati = true; g.push({ etichetta: 'Controinteressati', valore: 'avvisati', campi: ['controinteressati'] }); }

    const canale = L.opzione(x, [['pec', [' pec']], ['modulo', ['con spid', 'con lo spid', 'con la cie', 'modulo online', 'sul portale']], ['firma', ['firma digitale']]]);
    if (canale) { r.canale = canale; g.push({ etichetta: 'Invio', valore: { pec: 'PEC', modulo: 'modulo online', firma: 'firma digitale' }[canale], campi: ['canale'] }); }

    // il Comune nominato: solo per le scoperte (difensore civico, tipo di ente); l'ente si sceglie nello strumento
    const cm = c.comuni[0];
    if (cm && L.ce(x, 'comune', 'sindaco', 'giunta', 'municipio')) {
      Object.assign(r, { istat: cm.istat, comune: cm.nome, sigla: cm.sigla });
      g.push({ etichetta: 'Ente', valore: `Comune di ${cm.nome}`, campi: ['istat', 'comune', 'sigla'] });
    }
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    const a = r.comune ? ` al Comune di ${r.comune}` : '';
    if (r.risposta === 'nessuna') return `Una richiesta di documenti${a} rimasta senza risposta.`;
    if (NEGATIVE.includes(r.risposta)) return `Una richiesta di documenti${a} che non è andata come doveva.`;
    return `Vuoi chiedere documenti o dati${a}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'data_invio', testo: 'In che giorno hai mandato la richiesta?', quando: (r) => Boolean(r.risposta) },
    { id: 'data_risposta', testo: 'In che giorno ti ha risposto l\'ente?', quando: (r) => NEGATIVE.includes(r.risposta) },
    { id: 'riguarda_te', quando: (r) => r.da_pubblicare !== 'si' },
    { id: 'da_pubblicare', quando: (r) => r.riguarda_te !== true },
  ],

  async scoperte(r, L, c) {
    const { valuta, FONTI } = await import('./regole.js');
    const ente = r.comune ? { nome: `Comune di ${r.comune}`, cat: 'L6', comune: r.comune, prov: r.sigla } : null;
    const v = valuta({ ...r, ente }, { oggi: c.oggi });
    const out = [];
    if (r.data_invio && v.fase && TONO[v.fase.tono] && !(NEGATIVE.includes(r.risposta) && !r.data_risposta)) out.push({ tono: TONO[v.fase.tono], titolo: `${v.fase.titolo}.`, testo: v.fase.testo, fonte: v.tipo.id === 'documentale' ? FONTI.l241.titolo : FONTI.art5.titolo });
    out.push({ tono: 'info', titolo: `La strada giusta: ${v.tipo.nome}.`, testo: `${v.tipo.breve} ${v.tipo.perche}`, fonte: `${v.tipo.norma[0].toUpperCase()}${v.tipo.norma.slice(1)}` });
    const incerta = NEGATIVE.includes(r.risposta) && !r.data_risposta; // senza la data della risposta il motore la tratta come silenzio
    const prossima = incerta ? null : v.scadenze.find((s) => s.data && !s.scaduta);
    if (prossima) out.push({ tono: 'info', titolo: `${prossima.titolo}: ${L.entro(prossima.data)}.`, testo: prossima.testo, fonte: v.tipo.id === 'documentale' ? FONTI.l241.titolo : FONTI.art5.titolo });
    else if (!r.data_invio && !r.risposta) out.push({ tono: 'info', titolo: 'L\'ente ha 30 giorni per risponderti.', testo: 'Dalla ricezione della richiesta. Puoi mandarla dalla tua PEC, per email con un documento d\'identità o con il modulo online dell\'ente.', fonte: FONTI.cad65.titolo });
    return out.slice(0, 3);
  },

  esempi: [
    ['vorrei sapere quanto ha speso il comune di Bologna in consulenze nel 2025, in formato excel', { formato: 'aperto', istat: '037006' }],
    ['voglio fare un accesso agli atti per la pratica edilizia del mio vicino a Torino, il comune', { riguarda_te: true, dati_personali: true }],
    ['ho mandato una richiesta foia il 20 agosto e non mi hanno risposto', { data_invio: 'AAAA-08-20', risposta: 'nessuna' }],
    ['accesso civico: i dati sulla qualita dell aria delle centraline non sono pubblicati sul sito', { ambiente: true, da_pubblicare: 'si' }],
    ['ho chiesto il 3 ottobre copia della delibera e il 25 ottobre me l\'hanno rifiutata', { data_invio: 'AAAA-10-03', risposta: 'respinta', data_risposta: 'AAAA-10-25' }],
    ['come faccio a vedere le carte del mio concorso in regione', { riguarda_te: true }],
    ['chiedo gli atti: verbali delle ispezioni nelle mense scolastiche, li voglio in pdf', { formato: 'pdf' }],
    ['la amministrazione trasparente del comune non ha i compensi del sindaco, dovrebbero essere pubblicati', { da_pubblicare: 'si' }],
    ['mi hanno dato solo una parte dei documenti che avevo chiesto il 2 novembre con la pec', { data_invio: 'AAAA-11-02', risposta: 'parziale', canale: 'pec' }],
  ],
};
