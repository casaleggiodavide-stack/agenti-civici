// «Raccontalo al Polpo» per Per te: dal Comune (e, se la dice, dall'età o dall'ISEE) alla scheda già fatta.
// Contratto comune: sportello/LEGGIMI.md. La porta scrive il profilo di Per te (chiave polpo-profilo-v1)
// solo per le risposte che mancano.

const FASCE_ETA = [['18-29', 18, 29], ['30-59', 30, 59], ['60-64', 60, 64], ['65-69', 65, 69], ['70-79', 70, 79], ['80+', 80, 200]];
const FASCE_ISEE = [['9530', 0, 9530], ['15000', 9531, 15000], ['25000', 15001, 25000], ['40000', 25001, 40000], ['oltre', 40001, Infinity]];

async function riquadri(sigla) {
  const rel = `../dati/r/${sigla}.json`;
  if (typeof window === 'undefined') {
    const { readFileSync } = await import('node:fs');
    return JSON.parse(readFileSync(new URL(rel, import.meta.url), 'utf8'));
  }
  const r = await fetch(new URL(rel, import.meta.url));
  return r.ok ? r.json() : {};
}

export default {
  strumento: 'per-te',
  nome: 'Per te',
  chiave: 'polpo-profilo-v1',
  parole: [' abito a ', ' abito ad ', ' vivo a ', ' vivo ad ', 'mi sono trasferit', 'mi trasferisco', 'il mio comune', 'nel mio comune', 'dove abito', 'dove vivo', "cosa c'e per me", 'cosa mi serve sapere', 'cosa devo sapere', 'sono nuovo a', 'sono nuova a', 'appena arrivat', 'scheda del comune', 'per te'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const cm = c.comuni[0];
    if (cm) {
      Object.assign(r, { istat: cm.istat, nome: cm.nome, sigla: cm.sigla, regione: cm.regione });
      g.push({ etichetta: 'Comune', valore: `${cm.nome} (${cm.sigla})`, campi: ['istat', 'nome', 'sigla', 'regione'] });
    }
    const e = L.eta(x);
    if (e && e >= 18) {
      const f = FASCE_ETA.find(([, a, b]) => e >= a && e <= b);
      r.eta = f[0];
      g.push({ etichetta: 'Età', valore: `${e} anni`, campi: ['eta'] });
    }
    const i = x.match(/ isee (?:di |da |a |sotto i |sotto |intorno ai |circa )?(\d{1,3}(?:\.\d{3})+|\d+)( mila)?/);
    if (i) {
      const v = Number(i[1].replace(/\./g, '')) * (i[2] ? 1000 : 1);
      const f = FASCE_ISEE.find(([, a, b]) => v >= a && v <= b);
      if (f) { r.isee = f[0]; g.push({ etichetta: 'ISEE', valore: L.euro(v), campi: ['isee'] }); }
    }
    return { risposte: r, gettoni: g };
  },

  riassunto: (r) => (r.nome ? `Ti preparo la scheda di ${r.nome}.` : 'Ti preparo la scheda del tuo Comune.'),

  decisive: [
    { id: 'istat', tipo: 'comune', testo: 'In quale Comune abiti?', imposta: (r, cm) => Object.assign(r, { istat: cm.istat, nome: cm.nome, sigla: cm.sigla, regione: cm.regione }) },
  ],

  async scoperte(r) {
    if (!r.istat) return [];
    const lista = (await riquadri(r.sigla))[r.istat] || [];
    const scegli = ['tasse', 'rischi', 'fondi-ue', 'eletti'];
    return scegli.map((id) => lista.find((q) => q.id === id)).filter(Boolean).slice(0, 2)
      .map((q) => ({ tono: 'info', titolo: `${q.etichetta}: ${q.titolo.replace(/\.$/, '')}.`, testo: '', fonte: q.fonte || '' }))
      .concat([{ tono: 'si', titolo: `Nella scheda: rifiuti, multe, uffici, bilancio, appalti e gli aiuti per la tua famiglia.`, testo: 'Le risposte che mi hai dato sono già lì; le altre domande sono a fasce, senza dati personali.', fonte: '' }]);
  },

  esempi: [
    ['abito a Treviso, cosa c\'è per me?', { istat: '026086', sigla: 'TV' }],
    ['mi sono trasferito a Bari da poco, cosa devo sapere', { istat: '072006' }],
    ['vivo a San Giovanni in Persiceto, ho 67 anni', { istat: '037053', eta: '65-69' }],
    ['sono nuova a Lecce', { istat: '075035' }],
    ['il mio comune è Luogosanto, isee 12.000', { isee: '15000' }],
    ['dove abito? a Roma, ho 35 anni e isee di 30 mila', { eta: '30-59', isee: '40000' }],
    ['cosa c\'è per me nel mio comune', {}],
  ],
};
