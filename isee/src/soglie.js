// Gli aiuti di «Mi spetta» che dipendono da una soglia ISEE, calcolati con le regole di Mi spetta
// stesse: qui non c'è nessuna soglia scritta a mano. Per ogni prestazione si prova il suo motore
// con valori di ISEE diversi e si trova dove il requisito «ISEE» passa da sì a no (o viceversa):
// così, quando Mi spetta aggiorna una soglia, questo strumento la vede subito.
//
// Quale ISEE si usa: per Assegno unico, Assegno di inclusione e Supporto formazione e lavoro
// l'«ISEE per prestazioni familiari e inclusione» (legge 199/2025, art. 1, comma 208); per bonus
// asilo nido e bonus nuovi nati lo stesso senza l'Assegno unico (legge 207/2024, art. 1, commi 206
// e 209); per tutte le altre l'ISEE ordinario.

import { PRESTAZIONI } from '../../mi-spetta/src/prestazioni/index.js';
import { arricchisci } from '../../mi-spetta/src/situazione.js';

export const VARIANTE = {
  assegno_unico: 'familiari',
  assegno_inclusione: 'familiari',
  supporto_formazione_lavoro: 'familiari',
  bonus_nido: 'senza_auu',
  bonus_nuovi_nati: 'senza_auu',
};

const MAX = 100000;
const PASSO = 500;
const fmt = (n) => `${new Intl.NumberFormat('it-IT', { minimumFractionDigits: Number.isInteger(Math.round(n * 100) / 100) ? 0 : 2, maximumFractionDigits: 2, useGrouping: 'always' }).format(Math.round(n * 100) / 100)} €`;

/** Le risposte di Mi spetta che si ricavano da questo questionario (età dei figli solo per fascia). */
export function situazioneMiSpetta(r = {}, oggi) {
  const d = new Date(oggi + 'T12:00:00Z');
  const nascita = (anni) => `${d.getUTCFullYear() - anni}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  const n = (x) => Math.max(0, Number(x) || 0);
  const figli = n(r.figli), minori = Math.min(figli, n(r.figli_minori)), sotto3 = Math.min(minori, n(r.figli_sotto3));
  const elenco = [
    ...Array(sotto3).fill(0).map(() => ({ nascita: nascita(1) })),
    ...Array(minori - sotto3).fill(0).map(() => ({ nascita: nascita(10) })),
    ...Array(figli - minori).fill(0).map(() => ({ nascita: nascita(19) })),
  ];
  const coniuge = r.genitori === 'due' ? true : r.genitori === 'uno' ? false : null;
  const comp = n(r.componenti);
  const m = {
    figli: elenco,
    disabile_nucleo: r.disabili === undefined || r.disabili === null || r.disabili === '' ? null : n(r.disabili) > 0,
    casa: r.casa === 'proprieta' ? 'proprieta' : r.casa === 'affitto' ? 'affitto' : r.casa === 'altro' ? 'altro' : undefined,
  };
  if (coniuge !== null) m.coniuge = coniuge;
  if (comp) m.altri_adulti = Math.max(0, comp - 1 - (coniuge ? 1 : 0) - figli);
  if (r.casa === 'affitto') { m.canone_annuo = r.canone; m.contratto_registrato = true; }
  return m;
}

function requisitoIsee(p, s, isee, giorno) {
  try {
    const out = p.valuta({ ...s, isee }, giorno);
    const req = (out.requisiti || []).filter(Boolean);
    const q = req.find((x) => x.dato === 'isee');
    return q ? { ok: q.ok, testo: q.testo, altriNo: req.some((x) => x !== q && x.ok === false) } : null;
  } catch {
    return null;
  }
}

/** Gli intervalli di ISEE in cui il requisito è soddisfatto: [[da, a]] con a = Infinity se non c'è tetto. */
export function intervalli(p, s, giorno) {
  const punti = [];
  for (let v = 0; v <= MAX; v += PASSO) {
    const q = requisitoIsee(p, s, v, giorno);
    if (!q) return null;
    punti.push([v, q.ok === true]);
  }
  const bordo = (a, b, okA) => { // bisezione al centesimo, in centesimi interi
    let lo = Math.round(a * 100), hi = Math.round(b * 100);
    while (hi - lo > 1) {
      const m = Math.floor((lo + hi) / 2);
      if ((requisitoIsee(p, s, m / 100, giorno)?.ok === true) === okA) lo = m; else hi = m;
    }
    return (okA ? lo : hi) / 100;
  };
  const out = [];
  let inizio = punti[0][1] ? 0 : null;
  for (let i = 1; i < punti.length; i++) {
    const [v0, o0] = punti[i - 1], [v1, o1] = punti[i];
    if (!o0 && o1) inizio = bordo(v0, v1, false);
    if (o0 && !o1) { out.push([inizio, bordo(v0, v1, true)]); inizio = null; }
  }
  if (inizio !== null) out.push([inizio, Infinity]);
  return out;
}

const descrivi = (iv) => iv.map(([a, b]) => (a === 0 ? `ISEE fino a ${fmt(b)}` : b === Infinity ? `ISEE da ${fmt(a)}` : `ISEE tra ${fmt(a)} e ${fmt(b)}`)).join(' oppure ');

/**
 * Gli aiuti nazionali di Mi spetta con una soglia ISEE, con la posizione della stima rispetto alla soglia.
 * @param {object} r risposte di questo strumento
 * @param {{ ordinario, familiari, senza_auu }} valori le tre stime
 */
export function aiutiDaSoglie(r, valori, { oggi } = {}) {
  const giorno = new Date((oggi || new Date().toISOString().slice(0, 10)) + 'T12:00:00Z');
  const s = arricchisci(situazioneMiSpetta(r, oggi || giorno.toISOString().slice(0, 10)), giorno);
  const voci = [];
  for (const p of PRESTAZIONI) {
    if (p.regione) continue; // le misure regionali dipendono dalla Regione: restano in Mi spetta
    const iv = intervalli(p, s, giorno);
    if (!iv || !iv.length || (iv.length === 1 && iv[0][0] === 0 && iv[0][1] === Infinity)) continue;
    const variante = VARIANTE[p.id] || 'ordinario';
    const valore = valori[variante];
    if (valore === null || valore === undefined) continue;
    const q = requisitoIsee(p, s, valore, giorno);
    const dentro = iv.some(([a, b]) => valore >= a && valore <= b);
    const tetto = iv.find(([a, b]) => b !== Infinity && valore <= b)?.[1] ?? null;
    voci.push({
      id: p.id, nome: p.nome, variante, valore, intervalli: iv, soglia: descrivi(iv), requisito: q?.testo || '',
      dentro, margine: tetto !== null && dentro ? Math.round((tetto - valore) * 100) / 100 : null,
      altriNo: Boolean(q?.altriNo), fonte: p.fonti?.[0] || null,
    });
  }
  voci.sort((a, b) => (a.altriNo - b.altriNo) || (b.dentro - a.dentro) || a.nome.localeCompare(b.nome, 'it'));
  return { voci, verificato: PRESTAZIONI.find((p) => p.verificato)?.verificato || null };
}
