// «Raccontalo al Polpo» per Chi raccoglie i rifiuti?: dal Comune nominato al gestore della raccolta.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico. Lo strumento non ha un questionario
// (chiave: null) e si apre sul Comune con l'ancora #istat=…; le scoperte caricano con import() i dati
// dello strumento (src/dati/raccolta.js, i gestori di ARERA) e le sue regole.

const TEMI = { ingombranti: 'ritiro degli ingombranti', calendario: 'giorni e calendario della raccolta', disservizio: 'raccolta saltata o bidone rotto', gestore: 'chi fa la raccolta' };

export default {
  strumento: 'raccolta',
  nome: 'Chi raccoglie i rifiuti?',
  chiave: null,
  ancora: (r) => (r.istat ? `istat=${r.istat}` : ''),
  parole: ['quando passa', 'quando passano', 'calendario della raccolta', 'calendario raccolta', 'calendario della differenziata', 'giorni della raccolta', 'giorno della raccolta', 'raccolta dei rifiuti', 'raccolta rifiuti', 'raccolta differenziata', 'chi raccoglie', 'porta a porta', 'ingombranti', 'immondizia', 'netturbin', 'spazzini', 'gestore dei rifiuti', 'gestore rifiuti', 'bidone rotto', 'rotto il bidone', ' bidone', 'mastell', 'non hanno ritirato', 'non hanno raccolto', 'non passano', 'non e passato', 'isola ecologica', 'centro di raccolta', 'ecocentro', 'dove porto', 'lavatrice vecchia', 'vecchia lavatrice', 'frigo vecchio', 'vecchio frigo', 'vecchio materasso', ' raee', 'ritiro dei rifiuti', 'ritiro rifiuti', ' tari '],

  leggi(x, L, c) {
    const r = {}, g = [];
    const tema = L.opzione(x, [
      ['ingombranti', ['ingombrant', 'materasso', 'divano', 'mobili vecchi', 'frigorifero', 'lavatrice', 'elettrodomestic', 'raee']],
      ['disservizio', ['non hanno ritirato', 'non hanno raccolto', 'non passano', 'non e passato', 'non sono passati', 'saltat', 'bidone rotto', 'rotto il bidone', 'mastello rotto', 'rotto il mastello', 'cassonetto rotto', 'dimenticat']],
      ['calendario', ['quando passa', 'quando passano', 'calendario', 'che giorno', 'quale giorno', 'giorni della raccolta', 'giorno della raccolta', 'orari', 'porta a porta']],
      ['gestore', ['chi raccoglie', 'gestore', 'numero verde', 'chi devo chiamare', 'a chi devo']],
    ]);
    if (tema) { r.tema = tema; g.push({ etichetta: 'Cosa ti serve', valore: TEMI[tema], campi: ['tema'] }); }
    const cm = c.comuni[0];
    if (cm) {
      Object.assign(r, { istat: cm.istat, comune: cm.nome, sigla: cm.sigla });
      g.push({ etichetta: 'Comune', valore: `${cm.nome} (${cm.sigla})`, campi: ['istat', 'comune', 'sigla'] });
    }
    return { risposte: r, gettoni: g };
  },

  riassunto: (r) => {
    const poi = { ingombranti: ', e come funziona il ritiro degli ingombranti', calendario: ', e quando passa', disservizio: ', e a chi segnalare la raccolta saltata o il bidone rotto' }[r.tema] || '';
    return r.comune ? `Chi raccoglie i rifiuti a ${r.comune}${poi}.` : `Chi raccoglie i rifiuti nel tuo Comune${poi}.`;
  },

  decisive: [
    { id: 'istat', tipo: 'comune', testo: 'In quale Comune abiti?', imposta: (r, cm) => Object.assign(r, { istat: cm.istat, comune: cm.nome, sigla: cm.sigla }) },
  ],

  async scoperte(r) {
    if (!r.istat) return [];
    const [{ indicizza, scheda, DIRITTI }, dati] = await Promise.all([import('./regole.js'), import('./dati/raccolta.js')]);
    const indice = indicizza(dati.default);
    const riga = indice.righe.find((x) => x.istat === r.istat);
    if (!riga) return [];
    const s = scheda(indice, riga);
    const out = [];
    const fonteArera = 'ARERA, Ricerca operatori della raccolta dei rifiuti';
    if (s.gestori.length) {
      const nomi = s.gestori.map((x) => x.nome.replace(/\.$/, ''));
      const a = /^[Aa]/.test(s.comune) ? 'Ad' : 'A';
      const primo = s.gestori[0];
      out.push({ tono: 'si', titolo: `${a} ${s.comune} ${nomi.length === 1 ? `raccoglie i rifiuti ${nomi[0]}` : `raccolgono i rifiuti ${nomi.slice(0, -1).join(', ')} e ${nomi.at(-1)}`}.`, testo: [primo.telefono && `Telefono: ${primo.telefono}.`, primo.calendario ? 'Nello strumento trovi il link alla pagina del calendario.' : primo.sito ? 'Nello strumento trovi il sito del gestore.' : ''].filter(Boolean).join(' '), fonte: fonteArera });
    } else {
      out.push({ tono: 'forse', titolo: `Per ${s.comune} l'Autorità non indica un gestore.`, testo: s.pecComune ? `Chiedi al Comune chi fa il servizio: la PEC è ${s.pecComune}.` : 'Chiedi al Comune chi fa il servizio.', fonte: fonteArera });
    }
    const quale = { ingombranti: 3, disservizio: 4, calendario: 0 }[r.tema] ?? 2;
    const d = DIRITTI[quale];
    out.push({ tono: 'info', titolo: `${d.titolo}.`, testo: d.testo, fonte: d.fonte });
    if (r.tema === 'calendario' || r.tema === 'disservizio') {
      const d2 = DIRITTI[r.tema === 'calendario' ? 1 : 2];
      out.push({ tono: 'info', titolo: `${d2.titolo}.`, testo: d2.testo, fonte: d2.fonte });
    }
    return out.slice(0, 3);
  },

  esempi: [
    ['chi raccoglie i rifiuti a Treviso?', { istat: '026086', tema: 'gestore' }],
    ['quando passa la plastica a San Giovanni in Persiceto', { istat: '037053', tema: 'calendario' }],
    ['devo buttare un vecchio materasso, come funziona il ritiro degli ingombranti a Bari', { istat: '072006', tema: 'ingombranti' }],
    ['a Lecce non hanno ritirato l\'umido da tre giorni', { istat: '075035', tema: 'disservizio' }],
    ['il calendario della raccolta differenziata di Roma', { istat: '058091', tema: 'calendario' }],
    ['mi si e rotto il bidone del porta a porta, a chi devo chiedere? abito a Firenze', { istat: '048017', tema: 'disservizio' }],
    ['numero verde per la raccolta rifiuti', { tema: 'gestore' }],
    ['dove porto la lavatrice vecchia a Torino, c\'e un centro di raccolta?', { istat: '001272', tema: 'ingombranti' }],
  ],
};
