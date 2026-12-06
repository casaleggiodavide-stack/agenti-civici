// «Raccontalo al Polpo» per Chi ti rappresenta: dalla frase al Comune (lo strumento si apre con #istat=).
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.
// Mai liste, partiti o gruppi: né nelle risposte né nelle scoperte.

/** I riquadri di «Per te» già calcolati dallo strumento (per-te/dati/r/<sigla>.json), nel browser e in Node. */
async function riquadri(sigla) {
  if (!/^[A-Z]{2}$/.test(String(sigla || ''))) return {};
  const url = new URL(`../../per-te/dati/r/${sigla}.json`, import.meta.url);
  if (typeof window === 'undefined') {
    const { readFileSync } = await import('node:fs');
    return JSON.parse(readFileSync(url, 'utf8'));
  }
  const r = await fetch(url);
  return r.ok ? r.json() : {};
}

const LIVELLI = { comune: 'il Comune', regione: 'la Regione', parlamento: 'il Parlamento', europa: 'il Parlamento europeo' };

export default {
  strumento: 'eletti',
  nome: 'Chi ti rappresenta',
  chiave: null,
  ancora: (r) => (r.istat ? `istat=${r.istat}` : ''),
  parole: ['chi mi rappresenta', 'chi ci rappresenta', 'chi ti rappresenta', ' sindaco', ' sindaca', 'consiglio comunale', 'consiglier', 'consigliere comunale', 'consiglieri comunali', 'consiglio regionale', 'consigliere regionale', 'consiglieri regionali', ' giunta', 'assessor', 'deputat', 'senator', 'europarlamentar', 'eurodeputat', 'parlamento europeo', 'presidente della regione', 'quando si vota', 'scade il mandato', 'scadenza del mandato', 'elezioni comunali', 'elezioni regionali', 'comune commissariato', 'e commissariato', 'torna a votare', 'tornare a votare', 'commissariamento', 'commissario prefettizio', 'collegio elettorale', 'chi governa'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const livello = L.opzione(x, [
      ['comune', [' sindac', 'consiglio comunale', 'consiglier comunal', 'consigliere comunale', 'consiglieri comunali', ' giunta', 'assessor', 'commissari', 'elezioni comunali', ' comune']],
      ['regione', ['presidente della regione', 'consiglio regionale', 'consigliere regionale', 'consiglieri regionali', 'governatore', 'elezioni regionali', ' regione']],
      ['parlamento', ['deputat', 'senator', ' camera', ' senato', 'parlamentari', 'collegio', 'elezioni politiche']],
      ['europa', ['europarlamentar', 'eurodeputat', 'parlamento europeo', 'europee', 'bruxelles', 'strasburgo']],
    ]);
    // «i parlamentari europei»: l'Europa vince se è nominata
    const lv = L.ce(x, 'europarlamentar', 'eurodeputat', 'parlamento europeo', 'parlamentari europei', 'europee') ? 'europa' : livello;
    if (lv) { r.livello = lv; g.push({ etichetta: 'Cerchi', valore: LIVELLI[lv], campi: ['livello'] }); }

    const domanda = L.opzione(x, [
      ['voto', ['quando si vota', 'quando si torna a votare', 'prossime elezioni', 'elezioni', 'scade il mandato', 'scadenza del mandato', 'mandato', 'fine del mandato']],
      ['contatto', ['scrivere', 'scrivergli', 'scriverle', 'contattar', 'contatto', 'parlare con', ' pec', 'indirizzo email', 'come li raggiungo']],
    ]);
    if (domanda) { r.domanda = domanda; g.push({ etichetta: 'Vuoi sapere', valore: domanda === 'voto' ? 'quando si vota' : 'come contattarli', campi: ['domanda'] }); }

    const cm = c.comuni[0];
    if (cm) {
      Object.assign(r, { istat: cm.istat, comune: cm.nome, sigla: cm.sigla });
      g.push({ etichetta: 'Comune', valore: `${cm.nome} (${cm.sigla})`, campi: ['istat', 'comune', 'sigla'] });
    }
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    const chi = r.livello ? `Chi ti rappresenta per ${LIVELLI[r.livello]}` : 'Chi ti rappresenta';
    return `${chi}${r.comune ? ` se vivi a ${r.comune}` : ''}.`;
  },

  decisive: [
    { id: 'istat', tipo: 'comune', testo: 'In quale Comune voti?', imposta: (r, cm) => Object.assign(r, { istat: cm.istat, comune: cm.nome, sigla: cm.sigla }) },
  ],

  async scoperte(r) {
    const out = [];
    if (r.istat) {
      const q = ((await riquadri(r.sigla))[r.istat] || []).find((x) => x.id === 'eletti');
      if (q) out.push({ tono: 'info', titolo: `${r.comune ? `${r.comune}. ` : ''}${q.titolo.replace(/\.$/, '')}.`, testo: q.testo || '', fonte: q.fonte || '' });
    }
    const { votoParlamento, votoEuropa, COME_FARE } = await import('./regole.js');
    if (r.livello === 'parlamento' || r.livello === 'europa') {
      const v = r.livello === 'europa' ? votoEuropa() : votoParlamento();
      out.push({ tono: 'info', titolo: r.livello === 'europa' ? 'Parlamento europeo: quando si vota.' : 'Camera e Senato: quando si vota.', testo: v.testo, fonte: v.fonti.map((f) => f.titolo).join('; ') });
    }
    // come farsi sentire: la procedura generale per il livello di cui parli
    const passo = r.domanda === 'contatto' ? COME_FARE[0]
      : { regione: COME_FARE[3], parlamento: COME_FARE[4], europa: COME_FARE[5] }[r.livello] || COME_FARE[2];
    if (passo) out.push({ tono: 'info', titolo: `${passo.titolo}.`, testo: passo.testo, fonte: passo.fonti.map((f) => f.titolo).join('; ') });
    return out.slice(0, 3);
  },

  esempi: [
    ['chi è il sindaco di Treviso?', { istat: '026086', comune: 'Treviso', sigla: 'TV', livello: 'comune' }],
    ['quando si vota a Bari per il comune', { istat: '072006', livello: 'comune', domanda: 'voto' }],
    ['vorrei scrivere al mio consigliere regionale, abito a Lecce', { istat: '075035', livello: 'regione', domanda: 'contatto' }],
    ['chi sono i deputati e i senatori del mio collegio? vivo a San Giovanni in Persiceto', { istat: '037053', livello: 'parlamento' }],
    ['quando scade il mandato del sindaco di Firenze', { istat: '048017', livello: 'comune', domanda: 'voto' }],
    ['chi mi rappresenta al parlamento europeo', { livello: 'europa' }],
    ['il mio comune e commissariato, quando si torna a votare?', { livello: 'comune', domanda: 'voto' }],
    ['come contatto la giunta di Milano', { istat: '015146', livello: 'comune', domanda: 'contatto' }],
    ['chi e il presidente della regione', { livello: 'regione' }],
  ],
};
