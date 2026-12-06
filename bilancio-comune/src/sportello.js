// «Raccontalo al Polpo» per Il bilancio del mio Comune: lo strumento si apre dal Comune (#istat=).
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: i controlli e i dati si caricano solo per le scoperte.
// Non c'è un questionario: chiave null, il Comune passa nell'indirizzo come codice ISTAT, che è pubblico.

const SARDEGNA = ['OR', 'OT', 'SS', 'VS', 'NU', 'CA', 'OG', 'SU'];
const TONO = { si: 'si', forse: 'forse', no: 'forse', neutro: 'info', dato: 'info' };
const GRAVITA = { no: 0, forse: 1, si: 2, neutro: 3, dato: 4 };
const breveFonte = (f) => String(f?.titolo || '').split(':')[0];

/** I dati dello strumento: nel browser con fetch, nei test (Node) dal disco. */
async function datiJSON(percorso) {
  const url = new URL(percorso, import.meta.url);
  if (typeof process !== 'undefined' && process.versions?.node && typeof window === 'undefined') {
    const { readFileSync } = await import('node:fs');
    return JSON.parse(readFileSync(url, 'utf8'));
  }
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

export default {
  strumento: 'bilancio-comune',
  nome: 'Il bilancio del mio Comune',
  chiave: null,
  ancora: (r) => (/^\d{6}$/.test(r.istat || '') ? `istat=${r.istat}` : ''),
  parole: ['bilancio del comune', 'bilancio comunale', 'bilancio del mio comune', 'spende il comune', 'spende il mio comune', 'come spende', 'spesa del comune', 'conti del comune', 'soldi del comune', 'debito del comune', 'rendiconto del comune', 'dissesto', 'deficitari', 'disavanzo', 'avanzo di amministrazione', 'paga i fornitori', 'tasse comunali', 'debito ha il comune', 'debiti del comune', 'debiti ha il comune', 'conti del mio comune'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const cm = c.comuni[0];
    if (cm) { r.istat = cm.istat; r.comune = cm.nome; r.sigla = cm.sigla; g.push({ etichetta: 'Comune', valore: cm.nome, campi: ['istat', 'comune', 'sigla'] }); }
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    return r.comune ? `Il bilancio del Comune di ${r.comune}: quanto spende, per cosa, come stanno i conti.` : 'Il bilancio di un Comune: quanto spende, per cosa, come stanno i conti.';
  },

  decisive: [
    { id: 'istat', tipo: 'comune', testo: 'Di quale Comune vuoi vedere il bilancio?', imposta: (r, cm) => { r.istat = cm.istat; r.comune = cm.nome; r.sigla = cm.sigla; } },
  ],

  async scoperte(r, L) {
    if (!/^\d{6}$/.test(r.istat || '') || !r.sigla) return [];
    const { controlli, ripartizione, FONTI } = await import('./spiegazioni.js');
    // i file sono per provincia; in Sardegna per codice ISTAT della provincia (P115…)
    const file = SARDEGNA.includes(r.sigla) ? `P${r.istat.slice(0, 3)}` : r.sigla;
    const [schede, conf] = await Promise.all([datiJSON(`../dati/p/${file}.json`).catch(() => ({})), datiJSON('../dati/confronto.json').catch(() => null)]);
    const s = schede[r.istat];
    if (!s) return [{ tono: 'info', titolo: `Per ${r.comune || 'questo Comune'} non c'è un rendiconto utilizzabile nella banca dati.`, testo: 'Lo strumento ti mostra dove cercarlo sul sito del Comune.', fonte: breveFonte(FONTI.bdap) }];
    const simili = s.fascia && conf ? conf.fasce[s.fascia] : null;
    const out = [];
    const top = ripartizione(s, simili).righe[0];
    if (top) out.push({ tono: 'info', titolo: `Su 100 euro spesi nel ${s.anno}, ${String(top.su100).replace('.', ',')} sono andati a ${top.nome.toLowerCase()}.`, testo: `${top.dentro}.${top.pc ? ` Sono ${L.euro(Math.round(top.pc))} per abitante${top.pcSimili ? `; nei Comuni della stessa fascia la mediana è ${L.euro(Math.round(top.pcSimili))}` : ''}.` : ''}`, fonte: breveFonte(FONTI.missioni) });
    const lista = controlli(s, simili).filter((k) => k.tono !== 'dato').sort((a, b) => GRAVITA[a.tono] - GRAVITA[b.tono]);
    for (const k of lista.slice(0, 2)) out.push({ tono: TONO[k.tono] || 'info', titolo: k.titolo + (/[.?!]$/.test(k.titolo) ? '' : '.'), testo: k.testo, fonte: breveFonte(k.fonte) });
    return out.slice(0, 3);
  },

  esempi: [
    ['come spende i soldi il comune di Bari?', { istat: '072006', comune: 'Bari' }],
    ['voglio vedere il bilancio del mio comune, abito a Treviso', { istat: '026086' }],
    ['il comune di Napoli e in dissesto?', { istat: '063049' }],
    ['quanto debito ha il comune di Torino', { istat: '001272' }],
    ['il mio comune paga i fornitori in ritardo? sono di Cagliari', { comune: 'Cagliari' }],
    ['dove finiscono le tasse comunali a Matera', { comune: 'Matera' }],
    ['bilancio comunale di San Giovanni in Persiceto', { comune: 'San Giovanni in Persiceto' }],
    ['il comune ha un disavanzo? come stanno i conti del comune', {}],
  ],
};
