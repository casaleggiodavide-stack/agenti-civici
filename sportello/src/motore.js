// Il motore dello sportello: sceglie lo strumento dalla frase, fa leggere allo strumento le sue risposte,
// sceglie le domande decisive che mancano. Funzioni pure: l'interfaccia (sportello/web) e i test le usano uguali.

import { LETTORI, norm, comuni as trovaComuni, iso, oggiDi } from './capisci.js';

/** Il contesto di una frase: testo normalizzato, data di oggi, Comuni nominati. */
export function contesto(testo, { indice = null, oggi } = {}) {
  const x = norm(testo);
  return { x, c: { originale: String(testo || ''), oggi: iso(oggiDi(oggi)), comuni: trovaComuni(x, indice, testo) } };
}

/** Punti di uno strumento: quante parole sue compaiono (una volta ciascuna), per il suo peso. */
export function punti(caso, x) {
  let n = 0;
  for (const p of caso.parole) if (x.includes(p)) n += 1;
  return n * (caso.peso || 1);
}

/** Gli strumenti in ordine di punti; a pari punti vince quello che viene prima nell'elenco. */
export function instrada(casi, x) {
  return casi.map((caso, i) => ({ caso, punti: punti(caso, x), i })).filter((r) => r.punti > 0)
    .sort((a, b) => b.punti - a.punti || a.i - b.i);
}

/** Legge la frase con lo strumento indicato (o con il primo per punti). */
export function capisci(casi, testo, { indice = null, oggi, strumento = null, tolti = [] } = {}) {
  const { x, c } = contesto(testo, { indice, oggi });
  const ordine = instrada(casi, x);
  const caso = strumento ? casi.find((k) => k.strumento === strumento) : ordine[0]?.caso;
  if (!caso) return { x, c, caso: null, risposte: {}, gettoni: [], altri: [] };
  let letto = { risposte: {}, gettoni: [] };
  try { letto = caso.leggi(x, LETTORI, c) || letto; } catch { /* una frase strana non deve rompere la pagina */ }
  const via = new Set(tolti);
  const gettoni = (letto.gettoni || []).filter((g) => !via.has(g.etichetta));
  const risposte = { ...letto.risposte };
  for (const g of letto.gettoni || []) if (via.has(g.etichetta)) for (const id of g.campi || []) delete risposte[id];
  return { x, c, caso, risposte, gettoni, altri: ordine.filter((r) => r.caso !== caso).slice(0, 3).map((r) => r.caso) };
}

/** Le domande dello strumento per id (dalla sua src/domande.js, se c'è). */
export async function domandeDi(caso) {
  if (!caso.domande) return {};
  try {
    const m = await caso.domande();
    return Object.fromEntries((m.DOMANDE || m.default || []).map((d) => [d.id, d]));
  } catch { return {}; }
}

/**
 * La prossima domanda decisiva senza risposta: { id, testo, tipo, opzioni, aiuto } oppure null.
 * Tipi: si_no, scelta (opzioni [[valore, etichetta]]), data, numero, euro, comune.
 */
export function prossima(caso, risposte, chieste, perId = {}) {
  for (const q of caso.decisive || []) {
    if (chieste.has(q.id) || risposte[q.id] !== undefined) continue;
    if (q.quando && !q.quando(risposte)) continue;
    const d = perId[q.id] || {};
    if (d.visibile && !q.quando) { try { if (!d.visibile(risposte)) continue; } catch { /* niente */ } }
    const tipo = q.tipo || (d.tipo === 'elenco' ? 'scelta' : d.tipo) || 'si_no';
    const opzioni = q.scelte || d.opzioni || null;
    if (tipo === 'scelta' && !opzioni?.length) continue;
    if (!['si_no', 'scelta', 'data', 'numero', 'euro', 'comune'].includes(tipo)) continue;
    return { id: q.id, testo: q.testo || d.etichetta || q.id, tipo, opzioni: tipo === 'scelta' ? opzioni.slice(0, 7) : null, aiuto: q.aiuto || '', segnaposto: q.segnaposto || d.segnaposto || '', imposta: q.imposta || null };
  }
  return null;
}

/** Quante decisive restano, per la barra. */
export const restanti = (caso, risposte, chieste) => (caso.decisive || []).filter((q) => !chieste.has(q.id) && risposte[q.id] === undefined && (!q.quando || q.quando(risposte))).length;

/** Le scoperte dello strumento, al massimo tre, mai un errore che rompe la pagina. */
export async function scoperte(caso, risposte, c) {
  if (!caso.scoperte) return [];
  try {
    const s = await caso.scoperte(risposte, LETTORI, c);
    return (s || []).filter((x) => x && (x.titolo || x.testo)).slice(0, 3);
  } catch (e) {
    if (typeof process !== 'undefined' && process.env?.SPORTELLO_DEBUG) console.error(caso.strumento, e);
    return [];
  }
}

/** Dove porta il bottone finale: { href (relativo alla home), chiave, risposte }. */
export function porta(caso, risposte) {
  const ancora = caso.ancora ? caso.ancora(risposte) : '';
  return { href: `${caso.strumento}/${ancora ? `#${ancora}` : ''}`, chiave: caso.chiave || null, risposte };
}
