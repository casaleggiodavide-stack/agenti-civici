// «Raccontalo al Polpo» per I rischi del mio territorio: dalla frase al Comune (lo strumento si apre con #istat=)
// e al rischio di cui parli. Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole e i
// riquadri si caricano solo per le scoperte.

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

const RISCHI = { terremoto: 'terremoto', frana: 'frane', alluvione: 'alluvioni', vulcano: 'vulcani' };
const FRASE = { terremoto: 'Il rischio sismico', frana: 'Il rischio di frane', alluvione: 'Il rischio di alluvioni', vulcano: 'Il rischio vulcanico' };

export default {
  strumento: 'rischi',
  nome: 'I rischi del mio territorio',
  chiave: null,
  ancora: (r) => (r.istat ? `istat=${r.istat}` : ''),
  parole: ['terremot', 'sismic', 'rischio sismico', 'rischio di terremot', 'zona sismica', 'rischio di frana', 'rischio di frane', 'rischio di alluvion', 'rischi naturali', ' frana', ' frane', 'franos', 'smottament', 'alluvion', 'esondaz', 'esondat', 'allagabil', 'idrogeologic', 'protezione civile', 'piano di emergenza', 'it alert', 'it-alert', 'zona rossa', 'vesuvio', 'campi flegrei', 'bradisism', 'vulcan', 'io non rischio', 'allerta meteo', 'allerta rossa', 'allerta arancione', 'maremoto', 'tsunami', 'aree di attesa', 'area di attesa'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const rischio = L.opzione(x, [
      ['terremoto', ['terremot', 'sismic', 'scossa', 'scosse']],
      ['frana', [' frana', ' frane', 'franos', 'smottament']],
      ['alluvione', ['alluvion', 'esondaz', 'esondat', 'esonda', 'allagabil', 'idrogeologic', 'piena del', 'allerta meteo', 'allerta rossa', 'allerta arancione']],
      ['vulcano', ['vulcan', 'vesuvio', 'campi flegrei', 'bradisism', 'stromboli', 'etna', 'eruzion']],
    ]);
    if (rischio) { r.rischio = rischio; g.push({ etichetta: 'Rischio', valore: RISCHI[rischio], campi: ['rischio'] }); }
    const cm = c.comuni[0];
    if (cm) {
      Object.assign(r, { istat: cm.istat, comune: cm.nome, sigla: cm.sigla });
      g.push({ etichetta: 'Comune', valore: `${cm.nome} (${cm.sigla})`, campi: ['istat', 'comune', 'sigla'] });
    }
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    const cosa = FRASE[r.rischio] || 'I rischi naturali';
    return `${cosa}${r.comune ? ` a ${r.comune}` : ' dove vivi'}, e cosa fare.`;
  },

  decisive: [
    { id: 'istat', tipo: 'comune', testo: 'Di quale Comune vuoi sapere i rischi?', imposta: (r, cm) => Object.assign(r, { istat: cm.istat, comune: cm.nome, sigla: cm.sigla }) },
  ],

  async scoperte(r) {
    const out = [];
    const { vulcani, cosaFare, FONTI } = await import('./regole.js');
    if (r.istat) {
      const q = ((await riquadri(r.sigla))[r.istat] || []).find((x) => x.id === 'rischi');
      if (q) out.push({ tono: 'info', titolo: `${q.titolo.replace(/\.$/, '')}${r.comune ? ` a ${r.comune}` : ''}.`, testo: q.testo || '', fonte: q.fonte || '' });
      for (const v of vulcani(r.istat)) {
        out.push({ tono: 'forse', titolo: `${r.comune || 'Il Comune'} è ${v.intero ? 'nella' : 'in parte nella'} ${v.titolo.charAt(0).toLowerCase()}${v.titolo.slice(1)}.`, testo: `${v.parte ? `${v.parte}. ` : ''}${v.testo}`, fonte: v.atto || '' });
      }
    }
    // cosa fare: i comportamenti della campagna «Io non rischio» per il rischio di cui parli, altrimenti il piano comunale
    const passi = cosaFare({ comune: { nome: r.comune || 'tuo Comune' }, vulcani: r.istat ? vulcani(r.istat) : [] });
    const elenco = passi.find((p) => p.id === 'comportamenti')?.elenchi?.find((e) => e.titolo.toLowerCase() === { terremoto: 'terremoto', alluvione: 'alluvione', vulcano: 'vulcani' }[r.rischio]);
    if (elenco) {
      const durante = elenco.voci.find((v) => v.startsWith('Durante')) || elenco.voci[0];
      out.push({ tono: 'info', titolo: `Cosa fare: ${elenco.titolo.toLowerCase()}.`, testo: durante, fonte: elenco.fonte?.titolo || '' });
    } else {
      const piano = passi.find((p) => p.id === 'piano');
      out.push({ tono: 'info', titolo: `${piano.titolo}.`, testo: piano.testo.split('. ').slice(0, 2).join('. ') + '.', fonte: FONTI.pcArt12.titolo });
    }
    return out.slice(0, 3);
  },

  esempi: [
    ['abito a Treviso, che rischio di terremoto c\'è?', { istat: '026086', comune: 'Treviso', sigla: 'TV', rischio: 'terremoto' }],
    ['la mia casa a Bari e in zona sismica?', { istat: '072006', rischio: 'terremoto' }],
    ['a Genova ci sono rischi di alluvione?', { istat: '010025', rischio: 'alluvione' }],
    ['vivo a pozzuoli, siamo nella zona rossa dei campi flegrei?', { istat: '063060', rischio: 'vulcano' }],
    ['c\'è pericolo di frane a Sarno', { istat: '065135', rischio: 'frana' }],
    ['dove trovo il piano di protezione civile del mio comune', {}],
    ['ieri c\'è stata una scossa di terremoto, cosa devo fare', { rischio: 'terremoto' }],
    ['il fiume vicino casa esonda sempre, rischio idrogeologico a Firenze', { istat: '048017', rischio: 'alluvione' }],
    ['allerta rossa per pioggia domani, cosa faccio', { rischio: 'alluvione' }],
  ],
};
