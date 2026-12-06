// «Raccontalo al Polpo» per Red flag sugli appalti: dalla frase della persona al Comune da guardare.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico.
// Lo strumento si apre dal codice fiscale dell'ente (#cf=), che qui non c'è senza caricare l'elenco grande
// degli enti: il Comune passa con il passaggio (chiave appalti-v1) e web/app.js lo apre o lo scrive nella ricerca.
// I dati degli appalti sono per provincia e pesano qualche megabyte: le scoperte non li caricano e dicono
// solo le regole che lo strumento usa per i suoi segnali.

const breveFonte = (f) => String(f?.titolo || '').split(':')[0];

export default {
  strumento: 'appalti',
  nome: 'Red flag sugli appalti',
  chiave: 'appalti-v1',
  parole: [' appalt', 'affidamento diretto', 'affidamenti diretti', 'senza gara', 'gara pubblica', 'gare pubbliche', 'bando di gara', 'stazione appaltante', 'lavori pubblici', 'ha vinto la gara', 'vince sempre', 'sempre la stessa ditta', 'stessa impresa', ' anac', 'red flag', 'subappalt', 'contratti pubblici', 'una sola offerta', 'gare del comune', "ha vinto l'appalto"],

  leggi(x, L, c) {
    const r = {}, g = [];
    const cm = c.comuni[0];
    if (cm) { r.istat = cm.istat; r.comune = cm.nome; r.sigla = cm.sigla; g.push({ etichetta: 'Ente', valore: `Comune di ${cm.nome}`, campi: ['istat', 'comune', 'sigla'] }); }
    const tema = L.ce(x, 'sotto soglia', 'sotto la soglia') ? 'sotto_soglia' : L.opzione(x, [
      ['senza_gara', ['senza gara', 'affidamento diretto', 'affidamenti diretti', 'affidato direttamente', 'affidati direttamente']],
      ['un_offerente', ['una sola offerta', 'un solo concorrente', 'unica offerta', 'solo una ditta ha partecipato']],
      ['primo_fornitore', ['sempre la stessa ditta', 'sempre la stessa impresa', 'stessa impresa', 'stesso fornitore', 'vince sempre', 'sempre gli stessi']],
      ['sotto_soglia', ['sotto soglia', 'sotto la soglia', 'appena sotto', '139.', '149.']],
    ]);
    if (tema) { r.tema = tema; g.push({ etichetta: 'Ti interessa', valore: { senza_gara: 'gli affidamenti senza gara', un_offerente: 'le gare con una sola offerta', primo_fornitore: 'il peso del primo fornitore', sotto_soglia: 'gli importi appena sotto la soglia' }[tema], campi: ['tema'] }); }
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    return r.comune ? `Gli appalti del Comune di ${r.comune}: i segnali da guardare meglio.` : 'Gli appalti di un ente pubblico: i segnali da guardare meglio.';
  },

  decisive: [
    { id: 'istat', tipo: 'comune', testo: 'Di quale Comune vuoi guardare gli appalti? Per un\'ASL o una Regione lo cerchi nello strumento.', imposta: (r, cm) => { r.istat = cm.istat; r.comune = cm.nome; r.sigla = cm.sigla; } },
  ],

  async scoperte(r) {
    const { INDICATORI, FONTI } = await import('./indicatori.js');
    const ind = INDICATORI.find((i) => i.id === (r.tema || 'senza_gara')) || INDICATORI[0];
    const out = [];
    if (['senza_gara', 'sotto_soglia'].includes(ind.id)) out.push({ tono: 'info', titolo: 'Senza gara si può affidare fino a 140.000 euro per servizi e forniture e 150.000 euro per i lavori.', testo: ind.perche, fonte: breveFonte(FONTI.art50) });
    else out.push({ tono: 'info', titolo: `${ind.nome}: cosa misura lo strumento.`, testo: ind.perche, fonte: breveFonte(FONTI[ind.fonti[0]]) });
    out.push({ tono: 'info', titolo: 'Un segnale non è un illecito: indica una procedura da guardare meglio, chiedendo gli atti.', testo: `Lo strumento confronta ${r.comune ? `il Comune di ${r.comune}` : 'l\'ente'} con quelli simili, sulle procedure pubblicate nella banca dati dell'ANAC.`, fonte: breveFonte(FONTI.anac) });
    return out;
  },

  esempi: [
    ['il comune di Lecce affida tutto senza gara?', { comune: 'Lecce', tema: 'senza_gara' }],
    ['voglio controllare gli appalti del mio comune, abito a Treviso', { istat: '026086' }],
    ['a Bari vince sempre la stessa ditta negli appalti dei lavori pubblici', { comune: 'Bari', tema: 'primo_fornitore' }],
    ['affidamenti diretti appena sotto la soglia a Palermo', { comune: 'Palermo', tema: 'sotto_soglia' }],
    ['gare con una sola offerta nel comune di Pescara', { comune: 'Pescara', tema: 'un_offerente' }],
    ['come faccio a vedere a chi ha dato gli appalti il comune', {}],
    ['red flag appalti Roma', { comune: 'Roma' }],
    ['il sindaco di Monza ha affidato i lavori della piazza senza gara', { comune: 'Monza', tema: 'senza_gara' }],
  ],
};
