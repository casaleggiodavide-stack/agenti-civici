// Regole di «Il mio mutuo». Funzioni pure, senza DOM: le usano la pagina, i test,
// lo sportello e il server MCP. Ogni termine, soglia e testo viene da mutuo/dati/fonti.json
// (norme lette il 13/12/2026 su Normattiva, Banca d'Italia, Arbitro Bancario Finanziario e
// Consap) e i tassi soglia dell'usura da mutuo/src/dati/soglie.js (serie storica e comunicati
// trimestrali della Banca d'Italia): vedi scripts/mutuo-dati.py.
//
//   valutaMutuo(r, { oggi })       l'esito completo: conti, confronto, controlli, scadenze, lettera, fonti
//   rata(C, tasso, n, periodi)     la rata costante (ammortamento alla francese)
//   piano(C, tasso, n, periodi)    il piano rata per rata, con i totali e il riepilogo per anno
//   confronto(p)                   mutuo attuale e surroga (o rinegoziazione) a confronto
//   versamento(p)                  estinzione anticipata totale o parziale: cosa cambia
//   sogliaUsura(giorno, tipo)      il tasso soglia per i mutui valido in quel giorno
//   controlloUsura(p)              TAEG confrontato con la soglia del trimestre della firma
//   penaleSurroga(p)               l'1% per mese o frazione di ritardo della surroga
//   rimborsoPolizza(p)             il tetto del rimborso del premio unico di una polizza
//   giorniLavorativiDopo(d, n)     n giorni lavorativi dopo una data
//   testo(esito)                   l'esito in testo semplice

import FONTI from './dati/fonti.js';
import SOGLIE from './dati/soglie.js';
import { data, iso, festivo, aggiungiGiorni, oggi as oggiDi, giorniTra } from './comune/date.js';

export const VERIFICATO = FONTI.verificato;
export { FONTI, SOGLIE };
const R = FONTI.regole;

export const OBIETTIVI = [
  ['conti', 'Fare i conti della rata e del piano'],
  ['surroga', 'Portare il mutuo in un\'altra banca (surroga)'],
  ['estinzione', 'Chiuderlo in anticipo, in tutto o in parte'],
  ['sospensione', 'Sospendere le rate (Fondo di solidarietà prima casa)'],
  ['rinegoziazione', 'Cambiare le condizioni con la mia banca, anche da variabile a fisso'],
  ['usura', 'Controllare il tasso con la soglia dell\'usura'],
  ['reclamo', 'La banca non rispetta i miei diritti: reclamo e Arbitro'],
];
export const PERIODI = { mensile: 12, trimestrale: 4, semestrale: 2 };
const NOME_PERIODO = { 12: 'mensile', 4: 'trimestrale', 2: 'semestrale' };

// ---------- numeri ----------

/** Numero da stringa o numero; accetta la virgola decimale e i punti delle migliaia. null se manca. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  const n = Number(String(x).replace(/\s|€|%/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
const pos = (x) => { const n = num(x); return n !== null && n >= 0 ? n : null; };
const vero = (x) => x === true || x === 'si';
const falso = (x) => x === false || x === 'no';
const cent = (n) => Math.round(n * 100) / 100;
const euroInteri = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: 'always' });
const euroCent = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' });
/** Euro all'italiana: 1.200 €, 721,35 €. */
export const fmtEur = (n) => (Math.abs(n - Math.round(n)) < 0.005 ? euroInteri : euroCent).format(n);
/** Percentuale all'italiana: 3,25%. */
export const fmtPct = (n, c = 3) => `${new Intl.NumberFormat('it-IT', { maximumFractionDigits: c }).format(n)}%`;
const lungo = (d) => d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const anniMesi = (n, periodi) => {
  const mesi = Math.round(n * 12 / periodi), a = Math.floor(mesi / 12), m = mesi % 12;
  return [a ? `${a} ann${a === 1 ? 'o' : 'i'}` : '', m ? `${m} mes${m === 1 ? 'e' : 'i'}` : ''].filter(Boolean).join(' e ') || '0 mesi';
};

// ---------- ammortamento alla francese ----------

/**
 * Rata costante: C · i / (1 − (1 + i)^−n), con i = tasso annuo nominale / numero di rate l'anno.
 * @param {number} C capitale residuo; @param {number} tasso TAN in percento; @param {number} n rate; @param {number} periodi rate l'anno (12, 4, 2)
 */
export function rata(C, tasso, n, periodi = 12) {
  if (!(C > 0) || !(n > 0)) return null;
  const i = tasso / 100 / periodi;
  if (Math.abs(i) < 1e-12) return C / n;
  return C * i / (1 - (1 + i) ** -n);
}

/** Piano di ammortamento: righe rata per rata, totali, riepilogo per anno. La rata può essere data (per i versamenti con durata più corta). */
export function piano(C, tasso, n, periodi = 12, rataData = null) {
  const R0 = rataData ?? rata(C, tasso, n, periodi);
  if (R0 === null) return null;
  const i = tasso / 100 / periodi;
  const righe = [];
  let residuo = C, interessi = 0, pagato = 0;
  for (let k = 1; residuo > 0.005 && k <= 2400; k += 1) {
    const q = residuo * i;
    let r = R0;
    if (rataData !== null ? r > residuo + q : k === n) r = residuo + q; // l'ultima rata chiude il debito
    const capitale = r - q;
    residuo = Math.max(0, residuo - capitale);
    interessi += q; pagato += r;
    righe.push({ k, rata: cent(r), interessi: cent(q), capitale: cent(capitale), residuo: cent(residuo) });
    if (rataData === null && k >= n) break;
  }
  const perAnno = [];
  for (const x of righe) {
    const a = Math.ceil(x.k / periodi);
    const y = perAnno[a - 1] || (perAnno[a - 1] = { anno: a, rate: 0, pagato: 0, capitale: 0, interessi: 0, residuo: 0 });
    y.rate += 1; y.pagato = cent(y.pagato + x.rata); y.capitale = cent(y.capitale + x.capitale); y.interessi = cent(y.interessi + x.interessi); y.residuo = x.residuo;
  }
  return { rata: cent(R0), n: righe.length, periodi, tasso, capitale: cent(C), interessi: cent(interessi), totale: cent(pagato), righe, perAnno };
}

/** Il tasso annuo che paghi oggi: fisso, oppure indice + spread per il variabile. */
export function tassoAttuale(r) {
  if (r.tipo_tasso === 'fisso') {
    const t = num(r.tasso_fisso);
    return t === null ? { tasso: null, manca: 'tasso_fisso' } : { tasso: t, righe: [`tasso fisso ${fmtPct(t)}`] };
  }
  if (r.tipo_tasso === 'variabile') {
    const ind = num(r.valore_indice), sp = num(r.spread);
    if (ind === null) return { tasso: null, manca: 'valore_indice' };
    if (sp === null) return { tasso: null, manca: 'spread' };
    return { tasso: Math.round((ind + sp) * 10000) / 10000, indice: ind, spread: sp, righe: [`indice ${fmtPct(ind)} + spread ${fmtPct(sp)} = ${fmtPct(ind + sp)}`] };
  }
  return { tasso: null, manca: 'tipo_tasso' };
}

/**
 * Mutuo attuale e nuovo tasso a confronto (surroga o rinegoziazione).
 * @param {{ capitale, tasso, n, periodi, tassoNuovo, nNuovo?, costi? }} p
 */
export function confronto({ capitale, tasso, n, periodi = 12, tassoNuovo, nNuovo = null, costi = 0 }) {
  const a = piano(capitale, tasso, n, periodi);
  const b = piano(capitale, tassoNuovo, nNuovo || n, periodi);
  if (!a || !b) return null;
  const risparmio = cent(a.totale - b.totale - (costi || 0));
  return {
    attuale: { rata: a.rata, interessi: a.interessi, totale: a.totale, n: a.n, tasso },
    nuovo: { rata: b.rata, interessi: b.interessi, totale: b.totale, n: b.n, tasso: tassoNuovo },
    differenzaRata: cent(a.rata - b.rata), risparmioInteressi: cent(a.interessi - b.interessi), costi: cent(costi || 0), risparmio,
    stessaDurata: b.n === a.n,
  };
}

/**
 * Versamento anticipato: con «durata» la rata resta uguale e il mutuo finisce prima, con «rata» la durata resta e la rata scende.
 * @param {{ capitale, tasso, n, periodi, importo, modo }} p
 */
export function versamento({ capitale, tasso, n, periodi = 12, importo, modo = 'durata' }) {
  const prima = piano(capitale, tasso, n, periodi);
  if (!prima || !(importo > 0)) return null;
  if (importo >= capitale - 0.005) {
    return { totale: true, versato: cent(capitale), interessiRisparmiati: prima.interessi, prima: { rata: prima.rata, n: prima.n, interessi: prima.interessi } };
  }
  const resto = capitale - importo;
  const dopo = modo === 'rata' ? piano(resto, tasso, n, periodi) : piano(resto, tasso, n, periodi, rata(capitale, tasso, n, periodi));
  return {
    totale: false, versato: cent(importo), modo,
    prima: { rata: prima.rata, n: prima.n, interessi: prima.interessi },
    dopo: { rata: modo === 'rata' ? dopo.rata : prima.rata, n: dopo.n, interessi: dopo.interessi, ultima: dopo.righe.at(-1)?.rata },
    interessiRisparmiati: cent(prima.interessi - dopo.interessi), rateInMeno: prima.n - dopo.n,
  };
}

// ---------- usura ----------

/** Il tasso soglia per i mutui ipotecari valido nel giorno indicato. Fino al 30/6/2004 una sola categoria. */
export function sogliaUsura(giorno, tipo) {
  const g = iso(data(giorno));
  const cat = g < '2004-07-01' ? 'unica' : tipo === 'variabile' ? 'variabile' : tipo === 'fisso' ? 'fisso' : null;
  if (!cat) return null;
  return SOGLIE.trimestri.find((t) => t.categoria === cat && t.dal <= g && g <= t.al) || null;
}

/**
 * Confronta un TAEG con la soglia del trimestre in cui il tasso è stato concordato.
 * esito: 'segnale' (sopra la soglia), 'sotto', 'dato' (manca qualcosa), 'fuori' (trimestre non nella tabella).
 */
export function controlloUsura({ taeg, giorno, tipo }) {
  const t = num(taeg);
  if (t === null || !giorno || !tipo) return { esito: 'dato', manca: t === null ? 'taeg' : !giorno ? 'giorno' : 'tipo' };
  const g = iso(data(giorno));
  if (g < '1997-04-02') return { esito: 'fuori', motivo: 'prima', giorno: g };
  const s = sogliaUsura(g, tipo);
  if (!s) return { esito: 'fuori', motivo: 'dopo', giorno: g, ultimo: SOGLIE.ultimo };
  const scarto = Math.round((t - s.soglia) * 10000) / 10000;
  return { esito: scarto > 0 ? 'segnale' : 'sotto', taeg: t, soglia: s.soglia, tegm: s.tegm, dal: s.dal, al: s.al, categoria: s.categoria, scarto, url: s.url || SOGLIE.fonte.url };
}

// ---------- date e termini ----------

/** Giorno lavorativo: non sabato, non domenica, non festivo nazionale (le feste patronali non sono contate). */
export const lavorativo = (d) => d.getUTCDay() !== 6 && !festivo(d);

/** La data che cade n giorni lavorativi dopo `inizio` (il giorno di inizio non si conta). */
export function giorniLavorativiDopo(inizio, n) {
  let d = data(inizio);
  if (!d) return null;
  for (let contati = 0; contati < n;) { d = aggiungiGiorni(d, 1); if (lavorativo(d)) contati += 1; }
  return d;
}

/** Aggiunge mesi di calendario: 31 gennaio + 1 mese = 28 (o 29) febbraio. */
export function aggiungiMesi(d, n) {
  const x = data(d);
  if (!x) return null;
  const a = x.getUTCFullYear(), m = x.getUTCMonth() + n, g = x.getUTCDate();
  const ultimo = new Date(Date.UTC(a, m + 1, 0, 12)).getUTCDate();
  return new Date(Date.UTC(a, m, Math.min(g, ultimo), 12));
}

/** Mesi o frazioni di mese tra il termine e la fine: un giorno di ritardo conta già un mese. */
export function mesiOFrazione(termine, fine) {
  const t = data(termine), f = data(fine);
  if (!t || !f || f <= t) return 0;
  let m = 0;
  while (aggiungiMesi(t, m) < f) m += 1;
  return m;
}

/**
 * Ritardo della surroga (TUB art. 120-quater, comma 7): 30 giorni lavorativi dalla richiesta,
 * poi l'1% del valore del finanziamento per ogni mese o frazione di ritardo, se il ritardo è della vecchia banca.
 * @param {{ richiesta: string, fine: string, valore?: number }} p
 */
export function penaleSurroga({ richiesta, fine, valore }) {
  const termine = giorniLavorativiDopo(richiesta, R.surroga_termine.giorni_lavorativi);
  if (!termine) return null;
  const f = data(fine);
  const mesi = f && f > termine ? mesiOFrazione(termine, f) : 0;
  const V = pos(valore);
  const importo = V !== null ? cent(V * R.surroga_termine.percento_mese / 100 * mesi) : null;
  return { termine: iso(termine), mesi, importo };
}

/**
 * Tetto del rimborso di una polizza a premio unico (d.l. 179/2012, art. 22, comma 15-quater):
 * il premio per la parte di durata che manca. Il rimborso vero si calcola sul premio puro e sul capitale
 * assicurato residuo, con i criteri scritti nelle condizioni di polizza: è sempre uguale o più basso.
 */
export function rimborsoPolizza({ premio, anni, inizio, fine }) {
  const P = pos(premio), A = pos(anni), i = data(inizio), f = data(fine);
  if (P === null || !A || !i || !f) return null;
  const totali = Math.round(A * 12);
  let pieni = 0;
  while (aggiungiMesi(i, pieni + 1) <= f) pieni += 1;
  const passati = Math.min(totali, pieni);
  const residui = totali - passati;
  return { mesiTotali: totali, mesiPassati: passati, mesiResidui: residui, massimo: cent(P * residui / totali) };
}

// ---------- il Fondo di solidarietà ----------

const EVENTI_LAVORO = ['sospensione_lavoro', 'riduzione_orario'];
export const EVENTI = [
  ['fine_lavoro', 'Ho perso il lavoro dipendente (licenziamento, fine del contratto a termine)'],
  ['fine_parasubordinato', 'È finito un rapporto parasubordinato, di agenzia o di rappresentanza'],
  ['sospensione_lavoro', 'Sono sospeso dal lavoro (cassa integrazione o simili)'],
  ['riduzione_orario', 'Mi hanno ridotto l\'orario di almeno il 20%'],
  ['morte', 'È morto un intestatario del mutuo'],
  ['invalidita', 'Handicap grave o invalidità civile almeno all\'80%'],
  ['dimissioni', 'Mi sono dimesso, senza giusta causa, o è stata una risoluzione consensuale'],
  ['altro', 'Altro (calo del lavoro autonomo, spese impreviste…)'],
];

function fondo(r, oggi, voce, scad) {
  const F = R.fondo_requisiti, E = R.fondo_eventi;
  const req = (cond, si, no, dato, id) => (cond === null ? voce('dato', dato[0], dato[1], id) : cond ? voce('si', si[0], si[1]) : voce('no', no[0], no[1]));
  const bool = (x) => (vero(x) ? true : falso(x) ? false : null);

  const scopo = r.scopo;
  req(!scopo ? null : scopo === 'prima_casa' || scopo === 'misto' ? true : false,
    ['Mutuo per comprare la casa dove abiti', scopo === 'misto' ? 'Se il mutuo è anche per ristrutturare o per liquidità, si sospende solo la parte per l\'acquisto.' : 'È il caso coperto dal Fondo.'],
    ['Il mutuo non è per comprare la casa dove abiti', 'Il Fondo copre solo i mutui per l\'acquisto dell\'abitazione principale: non quelli solo per ristrutturazione, liquidità o costruzione.'],
    ['A cosa è servito il mutuo?', 'Il Fondo copre solo l\'acquisto della casa dove abiti.'], 'scopo');
  const imp = pos(r.importo_originario);
  req(imp === null ? null : imp <= F.euro_mutuo,
    [`Mutuo di ${imp !== null ? fmtEur(imp) : ''}: entro ${fmtEur(F.euro_mutuo)}`, 'Conta l\'importo del mutuo, non il debito che resta.'],
    [`Mutuo di ${imp !== null ? fmtEur(imp) : ''}: oltre ${fmtEur(F.euro_mutuo)}`, `Il Fondo copre mutui fino a ${fmtEur(F.euro_mutuo)}.`],
    ['Di quanto era il mutuo, alla firma?', `Conta l'importo del mutuo: fino a ${fmtEur(F.euro_mutuo)}.`], 'importo_originario');
  const isee = pos(r.isee);
  req(isee === null ? null : isee <= F.euro_isee,
    [`ISEE di ${isee !== null ? fmtEur(isee) : ''}: entro ${fmtEur(F.euro_isee)}`, 'Requisito rispettato.'],
    [`ISEE di ${isee !== null ? fmtEur(isee) : ''}: oltre ${fmtEur(F.euro_isee)}`, `Dal 2024 serve un ISEE non superiore a ${fmtEur(F.euro_isee)}.`],
    ['Qual è il tuo ISEE?', `Serve un ISEE in corso di validità non superiore a ${fmtEur(F.euro_isee)}.`], 'isee');

  // un anno di ammortamento: dalla data di firma, se c'è, altrimenti dalla risposta
  const ds = data(r.data_stipula);
  const anno = ds ? aggiungiMesi(ds, 12) <= oggi : bool(r.ammortamento_anno);
  req(anno, ['Mutuo in ammortamento da almeno un anno', 'Requisito rispettato.'], ['Il mutuo è in ammortamento da meno di un anno', 'Dal 10 aprile 2022 il Fondo vuole almeno un anno di ammortamento.'], ['Paghi le rate da almeno un anno?', 'Il mutuo deve essere in ammortamento da almeno un anno.'], 'ammortamento_anno');

  const rit = bool(r.ritardo_90);
  req(rit === null ? null : !rit, ['Nessun ritardo oltre 90 giorni', 'Puoi chiedere la sospensione anche con rate scadute da meno di 90 giorni.'], ['Hai rate non pagate da più di 90 giorni consecutivi', 'In questo caso la domanda non è ammessa.'], ['Hai rate non pagate da più di 90 giorni?', 'Con un ritardo oltre 90 giorni consecutivi la domanda è esclusa.'], 'ritardo_90');
  if (vero(r.agevolazioni)) voce('no', 'Il mutuo gode di agevolazioni pubbliche', R.fondo_esclusi.testo);
  if (vero(r.assicurazione_eventi)) voce('no', 'Hai un\'assicurazione che paga le rate per questo evento', 'Finché la polizza copre le rate, il Fondo no; quando smette di coprire puoi chiedere i mesi che mancano ai 18.');
  if (vero(r.procedura_esecutiva)) voce('no', 'C\'è un pignoramento sulla casa o la banca ha chiesto tutto il debito', R.fondo_esclusi.testo);

  let max = R.fondo.mesi_max;
  if (!r.evento) voce('dato', 'Cosa ti è successo?', 'Perdita del lavoro, sospensione o riduzione dell\'orario, morte, handicap grave o invalidità almeno all\'80%.', 'evento');
  else if (r.evento === 'altro' || r.evento === 'dimissioni') voce('no', r.evento === 'dimissioni' ? 'Dimissioni senza giusta causa o risoluzione consensuale' : 'L\'evento non è tra quelli previsti', E.testo);
  else if (EVENTI_LAVORO.includes(r.evento)) {
    const g = pos(r.giorni_evento);
    if (g === null) voce('dato', 'Per quanti giorni lavorativi?', 'Da 30 giorni lavorativi consecutivi in su: la durata decide quanti mesi puoi sospendere.', 'giorni_evento');
    else if (g < E.giorni_min) voce('no', `${g} giorni lavorativi: meno di ${E.giorni_min}`, `Servono almeno ${E.giorni_min} giorni lavorativi consecutivi.`);
    else {
      max = g <= 150 ? 6 : g <= 302 ? 12 : 18;
      voce(g === 303 ? 'forse' : 'si', `${g} giorni lavorativi: fino a ${max} mesi di sospensione`, g === 303 ? 'Consap indica 151-302 giorni per 12 mesi e «oltre 303» per 18: il caso di 303 giorni esatti chiedilo alla banca.' : 'Da 30 a 150 giorni: 6 mesi; da 151 a 302: 12 mesi; oltre: 18 mesi.');
      if (r.evento === 'riduzione_orario') voce('forse', 'La riduzione deve essere di almeno il 20%', 'Serve la dichiarazione del datore di lavoro o la domanda di cassa integrazione.');
    }
  } else voce('si', 'L\'evento è tra quelli previsti', 'Deve essere successo dopo la firma del mutuo.');

  const de = data(r.data_evento);
  if (de && r.evento && !['altro', 'dimissioni'].includes(r.evento)) {
    const limite = aggiungiMesi(de, 12 * E.anni_evento);
    if (ds && de < ds) voce('no', 'L\'evento è prima della firma del mutuo', 'Conta solo un evento successivo alla firma.');
    else if (limite < oggi) voce('no', 'L\'evento è di più di tre anni fa', 'La domanda va fatta entro tre anni dall\'evento.');
    else { voce('si', 'L\'evento è degli ultimi tre anni', `Puoi presentare la domanda fino al ${lungo(limite)}.`); scad(limite, 'Ultimo giorno per chiedere la sospensione', 'Tre anni dall\'evento (legge 244/2007, art. 2, comma 479).'); }
  }

  const gia = pos(r.mesi_gia_sospesi) || 0;
  const restano = Math.max(0, max - gia);
  if (gia) voce(restano > 0 ? 'si' : 'no', `Hai già sospeso ${gia} mesi`, restano > 0 ? `Restano al massimo ${restano} mesi: anche le sospensioni concesse dalla banca contano nei 18.` : 'Hai raggiunto il massimo di 18 mesi.');
  return { max, gia, restano };
}

// ---------- l'esito ----------

const fonte = (id) => (R[id] ? { id, titolo: R[id].norma.titolo, url: R[id].norma.url } : null);
const unici = (lista) => [...new Map(lista.filter((f) => f?.url).map((f) => [f.titolo + f.url, f])).values()];
export const PERSONA = ['persona', 'microimpresa'];
const SCOPI_CASA = ['prima_casa', 'acquisto_casa', 'ristrutturazione', 'locali'];

/**
 * Valuta il mutuo.
 * @param {object} r risposte: obiettivo, capitale_residuo, anni_residui, periodicita, tipo_tasso, tasso_fisso, valore_indice, spread,
 *   rata_attuale, tasso_offerto, anni_offerti, taeg_offerto, tipo_offerto, costi_offerta, data_stipula, importo_originario, taeg_contratto,
 *   tipo_tasso_firma, intestatario, scopo, data_richiesta_surroga, surroga_fatta, data_surroga, colpa, costi_surroga, importo_versamento, modo_versamento,
 *   penale_chiesta, polizza, premio_polizza, anni_polizza, evento, giorni_evento, data_evento, isee, ammortamento_anno, ritardo_90,
 *   mesi_gia_sospesi, agevolazioni, assicurazione_eventi, procedura_esecutiva, motivo_reclamo, data_reclamo, risposta, data_richiesta_documenti
 * @param {{ oggi?: string }} opzioni
 */
export function valutaMutuo(r = {}, { oggi: o } = {}) {
  const oggi = o ? data(o) : oggiDi();
  const e = { obiettivo: r.obiettivo || null, verdetto: null, numeri: [], calcolo: null, confronto: null, versamento: null, usura: [], polizza: null, voci: [], scadenze: [], passi: [], fonti: [], documento: null, rimandi: [], avvertenze: [] };
  const voce = (esito, titolo, spiegazione, dato) => e.voci.push(dato ? { esito, titolo, spiegazione, dato } : { esito, titolo, spiegazione });
  const scad = (d, titolo, testo) => d && e.scadenze.push({ data: iso(d), titolo, testo, scaduta: d < oggi, giorniMancanti: Math.max(0, giorniTra(oggi, d)) });
  const usa = (...ids) => e.fonti.push(...ids.map(fonte));

  // 1. i conti del mutuo che hai
  const periodi = PERIODI[r.periodicita] || 12;
  const C = pos(r.capitale_residuo), anni = pos(r.anni_residui);
  const n = anni ? Math.max(1, Math.round(anni * periodi)) : null;
  const t = tassoAttuale(r);
  const manca = [!C && 'capitale_residuo', !anni && 'anni_residui', t.tasso === null && t.manca].filter(Boolean);
  let p = null;
  if (!manca.length) {
    p = piano(C, t.tasso, n, periodi);
    e.calcolo = { rata: p.rata, n: p.n, periodi, tasso: t.tasso, capitale: p.capitale, interessi: p.interessi, totale: p.totale, perAnno: p.perAnno, righe: p.righe, tassoRighe: t.righe, variabile: r.tipo_tasso === 'variabile' };
    e.numeri.push(['Rata', fmtEur(p.rata), `${NOME_PERIODO[periodi]}, per ${anniMesi(n, periodi)}`]);
    e.numeri.push(['Interessi che restano da pagare', fmtEur(p.interessi), `su ${fmtEur(C)} di capitale`]);
    e.numeri.push(['Totale ancora da pagare', fmtEur(p.totale), `${p.n} rate`]);
    if (r.tipo_tasso === 'variabile') {
      voce('forse', 'Con il variabile la rata cambia', `Il conto usa il tasso di oggi (${fmtPct(t.tasso)}) per tutti gli anni che restano: se l'indice sale o scende, cambiano rata e interessi.`);
      if (t.indice < 0) voce('forse', 'L\'indice è sotto zero', 'Molti contratti prevedono che sotto zero l\'indice valga zero: controlla la clausola del tuo.');
    }
    const ra = pos(r.rata_attuale);
    if (ra) {
      const d = Math.abs(ra - p.rata) / ra;
      if (d > 0.02) voce('forse', `La rata calcolata (${fmtEur(p.rata)}) è diversa dalla tua (${fmtEur(ra)})`, 'Controlla capitale residuo, tasso e anni che mancano (li trovi nel piano di ammortamento o nell\'ultimo avviso di scadenza). Possono incidere anche spese di incasso o polizze addebitate con la rata.');
      else voce('si', 'La rata calcolata torna con la tua', `${fmtEur(p.rata)} calcolata, ${fmtEur(ra)} la tua.`);
    }
  } else if (r.obiettivo && r.obiettivo !== 'sospensione' && r.obiettivo !== 'reclamo') {
    const nomi = { capitale_residuo: 'Quanto ti resta da pagare?', anni_residui: 'Quanti anni mancano?', tipo_tasso: 'Il tasso è fisso o variabile?', tasso_fisso: 'Qual è il tasso fisso (TAN)?', valore_indice: 'Quanto vale oggi l\'indice (per esempio l\'Euribor)?', spread: 'Qual è lo spread?' };
    voce('dato', nomi[manca[0]], 'Servono capitale residuo, anni che mancano e tasso per calcolare rata e piano.', manca[0]);
  }

  // 2. diritti di base: chi e per cosa
  const persona = r.intestatario ? PERSONA.includes(r.intestatario) : null;
  const scopoCasa = r.scopo ? SCOPI_CASA.includes(r.scopo) : null;

  const ob = r.obiettivo;
  const offerto = num(r.tasso_offerto);
  const confrontaOfferta = () => {
    if (!p || offerto === null) return;
    const nN = pos(r.anni_offerti) ? Math.max(1, Math.round(pos(r.anni_offerti) * periodi)) : null;
    const c = confronto({ capitale: C, tasso: t.tasso, n, periodi, tassoNuovo: offerto, nNuovo: nN, costi: pos(r.costi_offerta) || 0 });
    e.confronto = c;
    e.numeri.push(['Rata con il nuovo tasso', fmtEur(c.nuovo.rata), `${c.differenzaRata >= 0 ? fmtEur(c.differenzaRata) + ' in meno' : fmtEur(-c.differenzaRata) + ' in più'} ogni rata`]);
    e.numeri.push([c.risparmio >= 0 ? 'Risparmio totale' : 'Costo in più', fmtEur(Math.abs(c.risparmio)), `${c.stessaDurata ? 'stessa durata' : `durata ${anniMesi(c.nuovo.n, periodi)} invece di ${anniMesi(c.attuale.n, periodi)}`}${c.costi ? `, compresi ${fmtEur(c.costi)} di costi` : ''}`]);
    if (!c.stessaDurata) voce('forse', 'Hai cambiato anche la durata', 'Con una durata più lunga la rata scende ma gli interessi totali possono salire: guarda il totale, non solo la rata.');
    if (r.tipo_offerto === 'variabile' || (r.tipo_tasso === 'variabile')) voce('forse', 'Il confronto vale se i tassi variabili restano quelli di oggi', 'Con un tasso variabile la rata futura non si conosce: il confronto è una fotografia di oggi.');
  };
  const usuraOfferta = () => {
    const tg = num(r.taeg_offerto);
    if (tg === null) return;
    const u = controlloUsura({ taeg: tg, giorno: iso(oggi), tipo: r.tipo_offerto || r.tipo_tasso });
    e.usura.push({ cosa: 'L\'offerta', ...u });
    if (u.esito === 'segnale') voce('no', `TAEG dell'offerta sopra la soglia dell'usura (${fmtPct(u.soglia, 4)})`, 'È un segnale da approfondire prima di firmare: chiedi alla banca il calcolo del TEG.');
    else if (u.esito === 'sotto') voce('si', `TAEG dell'offerta sotto la soglia dell'usura (${fmtPct(u.soglia, 4)})`, `Soglia dei mutui ${u.categoria === 'fisso' ? 'a tasso fisso' : 'a tasso variabile'} valida dal ${lungo(data(u.dal))} al ${lungo(data(u.al))}.`);
  };

  if (!ob) {
    e.verdetto = p
      ? { tono: 'si', titolo: `La tua rata è di ${fmtEur(p.rata)}`, testo: `Restano ${fmtEur(p.interessi)} di interessi su ${fmtEur(C)} di capitale. Scegli cosa ti serve per vedere diritti, confronti e lettere.` }
      : { tono: 'dato', titolo: 'Dimmi cosa ti serve', testo: 'Rata e piano, surroga, estinzione anticipata, sospensione delle rate, rinegoziazione, controllo dell\'usura o reclamo.' };
    return chiudi(e);
  }

  // ---- surroga ----
  if (ob === 'surroga') {
    usa('surroga', 'surroga_termine', 'surroga_rinegozia', 'surroga_fisco', 'polizza_rimborso');
    if (persona === false) {
      voce('no', 'Le regole sulla surroga gratuita sono per persone fisiche e microimprese', R.surroga.testo);
      e.verdetto = { tono: 'no', titolo: 'Per le altre imprese queste regole non valgono', testo: 'La surroga resta possibile (codice civile, art. 1202) ma alle condizioni del contratto.' };
      return chiudi(e);
    }
    if (persona === null) voce('dato', 'Il mutuo è intestato a una persona?', 'La surroga senza costi vale per persone fisiche e microimprese.', 'intestatario');
    voce('si', 'Niente penali né spese', R.surroga.testo);
    confrontaOfferta();
    usuraOfferta();
    if (vero(r.costi_surroga)) voce('no', 'Ti chiedono penali o spese per la surroga', 'Non sono dovute: i patti che rendono costosa la surroga sono nulli. Contestali per iscritto.');
    if (vero(r.polizza)) voce('forse', 'Hai una polizza pagata con premio unico', R.polizza_rimborso.testo);

    const dr = data(r.data_richiesta_surroga);
    if (dr) {
      const fatta = vero(r.surroga_fatta), ds = fatta ? data(r.data_surroga) : null;
      const ps = penaleSurroga({ richiesta: r.data_richiesta_surroga, fine: iso(fatta && ds ? ds : oggi), valore: r.capitale_residuo });
      const termine = data(ps.termine);
      scad(termine, 'La surroga deve essere conclusa', '30 giorni lavorativi dalla richiesta alla nuova banca (sabati, domeniche e festivi nazionali esclusi).');
      if (fatta && !ds) voce('dato', 'Quando è stata firmata la surroga?', 'Serve per contare i mesi di ritardo.', 'data_surroga');
      if (ps.mesi > 0) {
        e.numeri.push(['Risarcimento per il ritardo', ps.importo !== null ? fmtEur(ps.importo) : 'serve il valore', `${ps.mesi} ${ps.mesi === 1 ? 'mese' : 'mesi'} o frazione × 1% del finanziamento`]);
        const colpaVecchia = r.colpa === 'vecchia';
        voce(colpaVecchia ? 'si' : 'forse', `${ps.mesi} ${ps.mesi === 1 ? 'mese' : 'mesi'} di ritardo dopo il ${lungo(termine)}`, colpaVecchia ? 'Se il ritardo dipende dalla vecchia banca, è lei a doverti l\'1% del valore del finanziamento per ogni mese o frazione.' : 'Il risarcimento lo deve la vecchia banca se il ritardo è dovuto a lei: chiedi alla nuova banca le date in cui ha chiesto e ricevuto il conteggio del debito residuo.');
        if (!pos(r.capitale_residuo)) voce('dato', 'Qual è il valore del finanziamento?', 'Il risarcimento è l\'1% per ogni mese o frazione di ritardo: lo strumento usa il capitale residuo.', 'capitale_residuo');
        e.verdetto = { tono: colpaVecchia ? 'si' : 'forse', titolo: ps.importo !== null ? `Risarcimento per il ritardo: ${fmtEur(ps.importo)}` : 'Ti spetta un risarcimento per il ritardo', testo: R.surroga_termine.testo };
        e.documento = { tipo: 'reclamo', motivo: 'ritardo_surroga', ritardo: ps };
        usa('abf_reclamo', 'abf_ricorso');
      } else if (fatta && ds) {
        e.verdetto = { tono: vero(r.costi_surroga) ? 'si' : 'no', titolo: vero(r.costi_surroga) ? 'Surroga nei tempi, ma i costi non erano dovuti' : 'La surroga è avvenuta nei tempi', testo: vero(r.costi_surroga) ? 'Chiedi la restituzione di penali e spese con un reclamo.' : 'Nessun risarcimento per ritardo. Se avevi una polizza a premio unico, chiedi la parte di premio non goduta.' };
        if (vero(r.costi_surroga)) e.documento = { tipo: 'reclamo', motivo: 'costi_surroga' };
      } else {
        e.verdetto = { tono: 'forse', titolo: `La surroga deve concludersi entro il ${lungo(termine)}`, testo: 'Se la vecchia banca ritarda, ti deve l\'1% del valore del finanziamento per ogni mese o frazione di ritardo.' };
        if (vero(r.costi_surroga)) e.documento = { tipo: 'reclamo', motivo: 'costi_surroga' };
      }
    } else {
      const c = e.confronto;
      e.verdetto = c
        ? c.risparmio > 0
          ? { tono: 'si', titolo: `Con la surroga al ${fmtPct(offerto)} risparmi circa ${fmtEur(c.risparmio)}`, testo: `La rata passa da ${fmtEur(c.attuale.rata)} a ${fmtEur(c.nuovo.rata)}. Penali, istruttoria, perizia e notaio non li paghi tu.` }
          : { tono: 'no', titolo: `Con il ${fmtPct(offerto)} non risparmi`, testo: `Pagheresti ${fmtEur(-c.risparmio)} in più in tutto. Chiedi altre offerte, o proponi alla tua banca di rinegoziare.` }
        : { tono: 'si', titolo: 'Puoi portare il mutuo in un\'altra banca, gratis', testo: `${R.surroga.testo} Indica il tasso che ti offrono per vedere quanto risparmi.` };
      if (!e.confronto && p) voce('dato', 'Che tasso ti offre la nuova banca?', 'Scrivi il TAN dell\'offerta: lo strumento non inventa offerte.', 'tasso_offerto');
      e.documento = vero(r.costi_surroga) ? { tipo: 'reclamo', motivo: 'costi_surroga' } : { tipo: 'surroga' };
      voce('dato', 'Quando hai chiesto alla nuova banca di avviare la surroga?', 'Da quel giorno partono i 30 giorni lavorativi.', 'data_richiesta_surroga');
    }
    e.passi.push(
      { titolo: 'Chiedi più offerte', testo: 'Alla nuova banca chiedi il prospetto europeo (PIES) con TAN, TAEG, durata e rata. Puoi mostrarlo alla tua banca: può cambiarti le condizioni senza spese.' },
      { titolo: 'Avvia la surroga dalla nuova banca', testo: 'È lei a chiedere alla vecchia l\'importo esatto del debito residuo: conserva la data della richiesta, da lì partono i 30 giorni lavorativi.' },
      { titolo: 'La polizza', testo: 'Se hai una polizza a premio unico, chiedi il rimborso della parte non goduta o che la copertura passi alla nuova banca.' },
    );
    if (!e.documento) e.documento = { tipo: 'surroga' };
    return chiudi(e);
  }

  // ---- estinzione ----
  if (ob === 'estinzione') {
    usa('estinzione', 'credito_immobiliare', 'polizza_rimborso');
    if (r.scopo === 'altro') voce('no', 'Il mutuo non è per comprare o ristrutturare una casa o i locali dell\'attività', 'L\'art. 120-ter non si applica: valgono le regole scritte nel contratto. Chiedi il conteggio scritto.');
    else if (r.scopo === 'misto') voce('forse', 'Mutuo anche per liquidità', 'Il divieto di penale vale per la parte per comprare o ristrutturare la casa: chiedi il conteggio scritto.');
    else if (scopoCasa) voce('si', 'Mutuo per comprare o ristrutturare casa o i locali dell\'attività', R.estinzione.testo);
    else voce('dato', 'A cosa è servito il mutuo?', 'Il divieto di penale vale per comprare o ristrutturare una casa o i locali della tua attività.', 'scopo');
    if (r.intestatario === 'microimpresa' || r.intestatario === 'impresa') voce('no', 'Il mutuo non è intestato a una persona fisica', 'Il divieto di penale dell\'art. 120-ter vale per le persone fisiche: per le società conta il contratto.');
    else if (persona === null) voce('dato', 'Il mutuo è intestato a una persona?', 'Il divieto di penale vale per le persone fisiche.', 'intestatario');
    const ok = (scopoCasa || r.scopo === 'misto') && r.intestatario === 'persona';

    const imp = pos(r.importo_versamento);
    if (p) {
      const v = versamento({ capitale: C, tasso: t.tasso, n, periodi, importo: imp ?? C, modo: r.modo_versamento === 'rata' ? 'rata' : 'durata' });
      e.versamento = v;
      if (v.totale) {
        e.numeri.push(['Per chiudere il mutuo', `circa ${fmtEur(C)}`, 'capitale residuo, più gli interessi maturati dall\'ultima rata al giorno dell\'estinzione']);
        e.numeri.push(['Interessi che non paghi più', fmtEur(v.interessiRisparmiati), 'rispetto a tutte le rate che restano']);
      } else {
        e.numeri.push(['Interessi risparmiati', fmtEur(v.interessiRisparmiati), `versando ${fmtEur(v.versato)}`]);
        e.numeri.push(v.modo === 'rata' ? ['Nuova rata', fmtEur(v.dopo.rata), `invece di ${fmtEur(v.prima.rata)}, stessa durata`] : ['Il mutuo finisce prima', `${v.rateInMeno} rate in meno`, `stessa rata di ${fmtEur(v.prima.rata)}`]);
      }
    }
    if (vero(r.polizza)) {
      const fine = r.data_estinzione || iso(oggi);
      const pz = rimborsoPolizza({ premio: r.premio_polizza, anni: r.anni_polizza, inizio: r.data_stipula, fine });
      e.polizza = pz;
      if (pz) {
        e.numeri.push(['Rimborso della polizza, al massimo', fmtEur(pz.massimo), `${pz.mesiResidui} mesi su ${pz.mesiTotali}: il conto vero si fa sul premio puro e sul capitale residuo`]);
        voce('si', 'Ti spetta la parte di premio non goduta', R.polizza_rimborso.testo);
      } else voce('dato', 'Quanto hai pagato la polizza, e per quanti anni copre?', 'Con premio, durata della copertura e data della firma calcolo il tetto del rimborso.', !pos(r.premio_polizza) ? 'premio_polizza' : !pos(r.anni_polizza) ? 'anni_polizza' : 'data_stipula');
    }
    if (ok) {
      e.verdetto = { tono: 'si', titolo: imp && C && imp < C ? 'Puoi versare una parte in anticipo, senza penale' : 'Puoi chiudere il mutuo in anticipo senza penale', testo: `${R.estinzione.testo}${e.versamento ? ` Risparmi ${fmtEur(e.versamento.interessiRisparmiati)} di interessi.` : ''}` };
      if (vero(r.penale_chiesta)) {
        voce('no', 'La banca ti chiede una penale', 'Il patto è nullo: contestalo per iscritto e chiedi un nuovo conteggio senza penale.');
        e.documento = { tipo: 'reclamo', motivo: 'penale_estinzione' };
        usa('abf_reclamo', 'abf_ricorso');
      } else e.documento = { tipo: 'conteggio', parziale: Boolean(imp && C && imp < C) };
    } else if (r.scopo && r.intestatario) {
      e.verdetto = { tono: 'forse', titolo: 'Il divieto di penale qui non vale per legge', testo: 'Puoi comunque estinguere in anticipo alle condizioni del contratto: chiedi il conteggio scritto.' };
      e.documento = { tipo: 'conteggio', parziale: Boolean(imp && C && imp < C) };
    } else {
      e.verdetto = { tono: 'dato', titolo: 'Puoi estinguere in anticipo: mancano due risposte', testo: 'A cosa è servito il mutuo e a chi è intestato decidono se la penale è vietata.' };
      e.documento = { tipo: 'conteggio', parziale: Boolean(imp && C && imp < C) };
    }
    e.passi.push(
      { titolo: 'Chiedi il conteggio estintivo', testo: 'Per iscritto, con la data in cui vuoi pagare: capitale residuo e interessi fino a quel giorno, senza penale.' },
      { titolo: 'Paga e chiedi la quietanza', testo: 'Dopo l\'estinzione totale l\'ipoteca si cancella in automatico: la banca rilascia la quietanza e lo comunica alla conservatoria.' },
      { titolo: 'La polizza', testo: 'Se hai pagato una polizza con premio unico, chiedi la parte di premio non goduta: la lettera la chiede già.' },
    );
    return chiudi(e);
  }

  // ---- sospensione ----
  if (ob === 'sospensione') {
    usa('fondo', 'fondo_requisiti', 'fondo_eventi', 'fondo_esclusi', 'fondo_faq', 'fondo_domanda');
    const f = fondo(r, oggi, voce, scad);
    e.numeri.push(['Mesi di sospensione, al massimo', String(f.restano), f.gia ? `${f.max} meno ${f.gia} già sospesi` : 'per questo evento']);
    if (p && f.restano) {
      const interessi = cent(C * t.tasso / 100 / 12 * f.restano);
      e.numeri.push(['Interessi durante la sospensione (stima)', fmtEur(interessi), `il Fondo ne paga metà, circa ${fmtEur(cent(interessi / 2))}`]);
    }
    const no = e.voci.some((v) => v.esito === 'no'), mancano = e.voci.some((v) => v.esito === 'dato');
    e.verdetto = no
      ? { tono: 'no', titolo: 'Il Fondo di solidarietà non copre il tuo caso', testo: 'Puoi chiedere alla banca una sospensione o un allungamento: non è un diritto, ma molte banche lo concedono. Valuta anche la surroga.' }
      : mancano
        ? { tono: 'dato', titolo: 'Vediamo se puoi sospendere le rate', testo: R.fondo.testo }
        : { tono: 'si', titolo: `Puoi chiedere di sospendere le rate fino a ${f.restano} mesi`, testo: `${R.fondo_domanda.testo} Il Fondo paga il 50% degli interessi della sospensione.` };
    e.documento = no ? null : { tipo: 'sospensione', mesi: f.restano, evento: r.evento };
    e.avvertenze.push('La legge di bilancio 2027 è in approvazione: dal 1° gennaio 2027 le regole o i fondi del Fondo di solidarietà possono cambiare. Controlla la pagina di Consap prima di presentare la domanda.');
    e.passi.push(
      { titolo: 'Scarica il modulo di domanda', testo: 'Dalla pagina «Procedura e modulistica» del Fondo, sul sito di Consap. Lo firmano anche gli altri intestatari del mutuo.' },
      { titolo: 'Prepara i documenti', testo: 'Documento d\'identità (per chi non è cittadino UE passaporto e permesso di soggiorno), attestazione ISEE e i documenti dell\'evento: la lista è nella lettera qui sotto.' },
      { titolo: 'Consegna tutto alla banca del mutuo', testo: 'La banca controlla, manda la domanda a Consap e ti comunica l\'esito: Consap risponde alla banca entro 15 giorni.' },
      { titolo: 'Continua a pagare finché non arriva l\'esito', testo: 'La sospensione parte solo quando è concessa: non lasciare rate non pagate oltre 90 giorni.' },
    );
    return chiudi(e);
  }

  // ---- rinegoziazione ----
  if (ob === 'rinegoziazione') {
    usa('rinegozia_scaduta', 'surroga_rinegozia', 'surroga', 'surroga_fisco');
    voce('no', 'Da variabile a fisso non c\'è più un diritto per legge', R.rinegozia_scaduta.testo);
    voce('si', 'La surroga è la tua leva', `${R.surroga_rinegozia.testo} Se la tua banca non accetta, puoi portare il mutuo in un'altra banca a tasso fisso, senza costi.`);
    confrontaOfferta();
    usuraOfferta();
    const c = e.confronto;
    e.verdetto = c
      ? { tono: c.risparmio > 0 ? 'si' : 'no', titolo: c.risparmio > 0 ? `Con il ${fmtPct(offerto)} risparmi circa ${fmtEur(c.risparmio)}` : `Con il ${fmtPct(offerto)} pagheresti ${fmtEur(-c.risparmio)} in più`, testo: 'La rinegoziazione non è un diritto: la banca può accettare o no. Con un\'offerta scritta di un\'altra banca hai un argomento in più.' }
      : { tono: 'forse', titolo: 'Puoi chiederlo, ma la banca può dire di no', testo: `${R.rinegozia_scaduta.testo}` };
    if (!c && p) voce('dato', 'Che tasso ti propongono?', 'Scrivi il TAN proposto dalla tua banca o da un\'altra: calcolo la differenza.', 'tasso_offerto');
    e.documento = { tipo: 'rinegoziazione' };
    e.passi.push(
      { titolo: 'Chiedi un\'offerta a un\'altra banca', testo: 'Il prospetto europeo (PIES) con tasso fisso, TAEG e rata.' },
      { titolo: 'Scrivi alla tua banca', testo: 'Con la lettera qui sotto: chiedi di cambiare tasso o durata senza spese, citando l\'offerta.' },
      { titolo: 'Se non accetta, surroga', testo: 'La nuova banca avvia la procedura: 30 giorni lavorativi, nessun costo per te.' },
    );
    return chiudi(e);
  }

  // ---- usura ----
  if (ob === 'usura') {
    usa('usura_soglia', 'usura_momento', 'usura_costi', 'usura_effetto', 'documenti_119');
    const u = controlloUsura({ taeg: r.taeg_contratto, giorno: r.data_stipula, tipo: r.tipo_tasso_firma || r.tipo_tasso });
    e.usura.push({ cosa: 'Il tuo contratto', ...u });
    if (u.esito === 'dato') {
      const id = { taeg: 'taeg_contratto', giorno: 'data_stipula', tipo: 'tipo_tasso_firma' }[u.manca];
      voce('dato', { taeg: 'Qual è il TAEG del contratto?', giorno: 'Quando hai firmato il mutuo?', tipo: 'Il tasso del contratto è fisso o variabile?' }[u.manca], 'La soglia da usare è quella del trimestre in cui hai firmato, per la categoria del tuo mutuo.', id);
      e.verdetto = { tono: 'dato', titolo: 'Servono TAEG, data della firma e tipo di tasso', testo: R.usura_momento.testo };
    } else if (u.esito === 'fuori') {
      e.verdetto = { tono: 'dato', titolo: u.motivo === 'prima' ? 'Le soglie dell\'usura esistono dal 2 aprile 1997' : 'Il trimestre non è ancora nella tabella', testo: u.motivo === 'prima' ? 'Per i contratti precedenti non c\'è una soglia da confrontare.' : `La tabella letta arriva al ${lungo(data(SOGLIE.ultimo))}: la soglia del trimestre successivo esce con il decreto del MEF a fine trimestre.` };
    } else {
      e.numeri.push(['Soglia dell\'usura alla firma', fmtPct(u.soglia, 4), `mutui ${u.categoria === 'unica' ? 'ipotecari' : u.categoria === 'fisso' ? 'a tasso fisso' : 'a tasso variabile'}, dal ${lungo(data(u.dal))} al ${lungo(data(u.al))}`]);
      e.numeri.push(['Il tuo TAEG', fmtPct(u.taeg, 3), u.scarto > 0 ? `${fmtPct(u.scarto, 3)} sopra la soglia` : `${fmtPct(-u.scarto, 3)} sotto la soglia`]);
      if (u.esito === 'segnale') {
        voce('no', 'Il TAEG supera la soglia del trimestre della firma', 'È un segnale, non una prova: il confronto giusto usa il TEG calcolato con le istruzioni della Banca d\'Italia, che può differire dal TAEG del contratto.');
        e.verdetto = { tono: 'forse', titolo: 'Un segnale da approfondire', testo: `Il TAEG del ${fmtPct(u.taeg)} supera la soglia del ${fmtPct(u.soglia, 4)} valida quando hai firmato. ${R.usura_effetto.testo} Chiedi i documenti alla banca e fai verificare il calcolo.` };
        e.documento = { tipo: 'documenti', usura: u };
        e.rimandi.push({ titolo: 'Problemi con la banca', url: '../banca/', testo: 'Reclamo, Arbitro Bancario Finanziario ed esposto alla Banca d\'Italia, con le lettere pronte.' });
      } else {
        voce('si', 'Il TAEG è sotto la soglia del trimestre della firma', 'Per i mutui conta la soglia in vigore alla firma, non quella di oggi.');
        e.verdetto = { tono: 'no', titolo: 'Nessun segnale di usura', testo: `Il TAEG del ${fmtPct(u.taeg)} è sotto la soglia del ${fmtPct(u.soglia, 4)} valida quando hai firmato.` };
      }
    }
    if (oggi <= data(SOGLIE.ultimo)) e.avvertenze.push(`Le soglie dal 1° gennaio 2027 escono con il decreto del MEF di fine dicembre 2026: la tabella dello strumento arriva al ${lungo(data(SOGLIE.ultimo))}.`);
    const dd = data(r.data_richiesta_documenti);
    if (dd) scad(aggiungiGiorni(dd, R.documenti_119.giorni), 'La banca deve darti i documenti', '90 giorni dalla richiesta (TUB, art. 119, comma 4).');
    e.passi.push(
      { titolo: 'Trova TAEG e data della firma', testo: 'Sono nel contratto o nel documento di sintesi (il TAEG a volte si chiama ISC). Se hai fatto una surroga o una rinegoziazione, conta la data di quell\'accordo.' },
      { titolo: 'Chiedi i documenti', testo: 'Contratto, piano di ammortamento e documento di sintesi: la banca deve darteli entro 90 giorni.' },
      { titolo: 'Fai verificare il calcolo', testo: 'Il TEG si calcola con le istruzioni della Banca d\'Italia: rivolgiti a un\'associazione dei consumatori o a un avvocato prima di contestare.' },
    );
    return chiudi(e);
  }

  // ---- reclamo ----
  if (ob === 'reclamo') {
    usa('abf_reclamo', 'abf_ricorso');
    const motivo = r.motivo_reclamo;
    if (motivo === 'ritardo_surroga' || motivo === 'costi_surroga') usa('surroga', 'surroga_termine');
    if (motivo === 'penale_estinzione') usa('estinzione');
    if (motivo === 'polizza') usa('polizza_rimborso');
    if (motivo === 'documenti') usa('documenti_119');
    if (!motivo) voce('dato', 'Per cosa reclami?', 'Il motivo serve a scrivere il reclamo giusto.', 'motivo_reclamo');
    if (motivo === 'ritardo_surroga' && r.data_richiesta_surroga) {
      const ps = penaleSurroga({ richiesta: r.data_richiesta_surroga, fine: iso(vero(r.surroga_fatta) && data(r.data_surroga) ? data(r.data_surroga) : oggi), valore: r.capitale_residuo });
      if (ps.mesi) e.numeri.push(['Risarcimento per il ritardo', ps.importo !== null ? fmtEur(ps.importo) : 'serve il valore', `${ps.mesi} mesi o frazione dopo il ${lungo(data(ps.termine))}`]);
      e.documento = { tipo: 'reclamo', motivo, ritardo: ps };
    } else e.documento = { tipo: 'reclamo', motivo: motivo || 'altro' };
    const dr = data(r.data_reclamo);
    if (dr) {
      const risposta = aggiungiGiorni(dr, R.abf_reclamo.giorni), limite = aggiungiMesi(dr, R.abf_reclamo.mesi);
      if (r.risposta !== 'soddisfacente') { scad(risposta, 'La banca deve averti risposto', '60 giorni dal reclamo.'); scad(limite, 'Ultimo giorno per il ricorso all\'ABF', '12 mesi dal reclamo; dopo serve un nuovo reclamo.'); }
      const puoi = r.risposta === 'insoddisfacente' || oggi > risposta;
      e.verdetto = r.risposta === 'soddisfacente'
        ? { tono: 'no', titolo: 'La banca ti ha dato ragione', testo: 'Controlla che faccia quello che ha promesso. Se non lo fa, puoi mandare un nuovo reclamo.' }
        : oggi > limite ? { tono: 'forse', titolo: 'Per l\'ABF serve un nuovo reclamo', testo: 'Sono passati più di 12 mesi dal reclamo.' }
          : puoi ? { tono: 'si', titolo: 'Puoi ricorrere all\'Arbitro Bancario Finanziario', testo: `${R.abf_ricorso.testo} Hai tempo fino al ${lungo(limite)}.` }
            : { tono: 'forse', titolo: `Aspetta la risposta fino al ${lungo(risposta)}`, testo: 'Poi, se non arriva o non ti soddisfa, puoi ricorrere all\'Arbitro Bancario Finanziario.' };
      e.documento = null; // il reclamo c'è già: il passo dopo è l'ABF (../banca/)
    } else e.verdetto = { tono: 'si', titolo: 'Il primo passo è il reclamo scritto alla banca', testo: R.abf_reclamo.testo };
    e.rimandi.push({ titolo: 'Problemi con la banca', url: '../banca/', testo: 'Il ricorso all\'Arbitro Bancario Finanziario passo per passo, l\'esposto alla Banca d\'Italia e le altre lettere.' });
    e.passi.push(
      { titolo: 'Manda il reclamo all\'ufficio reclami', testo: 'Per PEC o raccomandata: conserva la ricevuta, da lì partono i 60 giorni.' },
      { titolo: 'Se non basta, Arbitro Bancario Finanziario', testo: R.abf_ricorso.testo },
    );
    return chiudi(e);
  }

  // ---- solo i conti ----
  confrontaOfferta();
  e.verdetto = p
    ? { tono: 'si', titolo: `La tua rata è di ${fmtEur(p.rata)}`, testo: `In ${anniMesi(n, periodi)} paghi ancora ${fmtEur(p.totale)}: ${fmtEur(C)} di capitale e ${fmtEur(p.interessi)} di interessi.` }
    : { tono: 'dato', titolo: 'Servono capitale residuo, anni e tasso', testo: 'Li trovi nel piano di ammortamento o nell\'ultimo avviso di scadenza della rata.' };
  e.rimandi.push({ titolo: 'Comprare casa', url: '../comprare-casa/', testo: 'Se il mutuo lo devi ancora chiedere: tasse del rogito, agevolazioni prima casa, garanzia Consap.' });
  return chiudi(e);
}

function chiudi(e) {
  if (e.obiettivo === 'surroga' || e.obiettivo === 'rinegoziazione') e.avvertenze.push('Dal 1° gennaio 2027 entra in vigore il nuovo testo unico delle imposte sui redditi: la detrazione degli interessi del mutuo può cambiare collocazione. Surroga e rinegoziazione non fanno perdere i benefici fiscali (TUB, art. 120-quater, comma 8); lo strumento non calcola le detrazioni.');
  e.fonti = unici(e.fonti);
  if (e.usura.some((u) => u.url)) e.fonti.push({ id: 'soglie', titolo: SOGLIE.fonte.titolo, url: SOGLIE.fonte.url });
  e.scadenze.sort((a, b) => a.data.localeCompare(b.data));
  return e;
}

// ---------- testo semplice ----------

/** L'esito in testo semplice (per il server MCP e per chi copia). */
export function testo(esito) {
  const e = esito;
  const righe = [];
  if (e.verdetto) righe.push(`${e.verdetto.titolo}. ${e.verdetto.testo}`.replace(/\.\./g, '.'));
  for (const [a, b, c] of e.numeri || []) righe.push(`- ${a}: ${b}${c ? ` (${c})` : ''}`);
  if (e.voci?.length) {
    righe.push('', 'Controlli:');
    const segno = { si: '[sì]', no: '[no]', forse: '[da controllare]', dato: '[serve un dato]' };
    for (const v of e.voci) righe.push(`${segno[v.esito] || ''} ${v.titolo}: ${v.spiegazione}`);
  }
  if (e.scadenze?.length) {
    righe.push('', 'Scadenze:');
    for (const s of e.scadenze) righe.push(`- ${s.data}: ${s.titolo}${s.scaduta ? ' (passata)' : ''}. ${s.testo}`);
  }
  if (e.passi?.length) { righe.push('', 'Passi:'); e.passi.forEach((p, i) => righe.push(`${i + 1}. ${p.titolo}. ${p.testo}`)); }
  for (const a of e.avvertenze || []) righe.push('', `Attenzione: ${a}`);
  if (e.fonti?.length) { righe.push('', 'Fonti:'); for (const f of e.fonti) righe.push(`- ${f.titolo}: ${f.url}`); }
  righe.push('', 'Lo strumento informa e prepara lettere: non è un parere legale. Decide la banca, l\'Arbitro Bancario Finanziario o il giudice.');
  return righe.join('\n');
}
