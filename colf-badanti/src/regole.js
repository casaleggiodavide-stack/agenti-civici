// Regole di «Colf, badanti e baby sitter». Funzioni pure, senza DOM: le usano la pagina,
// i test, lo sportello e il server MCP. Ogni numero viene da colf-badanti/dati/fonti.json
// (minimi 2026 del Ministero del Lavoro, contratto collettivo del 28/10/2025, circolare INPS 9/2026,
// TUIR, d.lgs. 29/2024 e d.l. 19/2024 letti su Normattiva il 13/12/2026: vedi scripts/colf-badanti-dati.py).
//
//   calcolaCosto(s, { oggi })   il costo reale di un lavoratore domestico: paga, contributi, tredicesima,
//                               ferie, TFR, preavviso, scadenze, agevolazioni, lettera e prospetto
//   testo(esito)                l'esito in testo semplice
//   minimo, scatti, indennita, fasciaContributi, preavviso, scadenzeContributi   i calcoli

import FONTI from './dati/fonti.js';
import { data, iso, oggi as oggiDi, aggiungiGiorni, festivo, giorniTra } from './comune/date.js';

export const VERIFICATO = FONTI.verificato_il;
export const ANNO = FONTI.anno;
export { FONTI };
const R = FONTI.regole;
const M = FONTI.minimi;
const INPS = FONTI.inps;
const CC = FONTI.ccnl;
const VA = FONTI.vitto_alloggio;
const FI = FONTI.fisco;
const AN = FONTI.anziani;

export const LIVELLI = Object.keys(M.livelli);
export const CONVIVENZE = [
  ['convivente', 'Vive in casa con te (convivente), a tempo pieno'],
  ['convivente_ridotto', 'Vive in casa, ma lavora fino a 30 ore a settimana'],
  ['non_convivente', 'Non vive in casa: lavora a ore'],
];
/** Settimane in un mese, come le conta il contratto (52 settimane diviso 12 mesi). */
export const SETTIMANE_MESE = 52 / 12;
/** Valore mensile di vitto e alloggio (giornaliero × 30). */
export const VITTO_MESE = r2(VA.totale * VA.giorni_mese);

// ---------- utilità ----------

function r2(n) { return Math.round((n + Number.EPSILON) * 100) / 100; }
const EURO = new Intl.NumberFormat('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' });
const NUMERO = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2, useGrouping: 'always' });
/** Euro con due decimali e il punto delle migliaia: 1.393,64 €. */
export const fmtEur = (n) => `${EURO.format(Number(n))} €`;
export const fmtNum = (n) => NUMERO.format(Number(n));
const lungo = (d) => (d ? data(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
const si = (x) => x === true || x === 'si';
const no = (x) => x === false || x === 'no';
const fonte = (id) => (R[id] ? { id, titolo: R[id].norma.titolo, url: R[id].norma.url } : null);
const unici = (lista) => [...new Map(lista.filter((f) => f?.url).map((f) => [f.titolo + f.url, f])).values()];
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

/** Numero da stringa o numero; accetta la virgola decimale e i punti delle migliaia. null se manca. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  const n = Number(String(x).replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

function piuAnni(d, n) {
  const x = data(d);
  const a = x.getUTCFullYear() + n, m = x.getUTCMonth();
  const ultimo = new Date(Date.UTC(a, m + 1, 0, 12)).getUTCDate();
  return new Date(Date.UTC(a, m, Math.min(x.getUTCDate(), ultimo), 12));
}

/** Anni interi compiuti tra due date (0 se la fine è prima dell'inizio). */
export function anniInteri(inizio, fine) {
  const a = data(inizio), b = data(fine);
  if (!a || !b || b < a) return 0;
  let n = b.getUTCFullYear() - a.getUTCFullYear();
  if (piuAnni(a, n) > b) n -= 1;
  return Math.max(0, n);
}

// ---------- i calcoli ----------

/**
 * Il minimo del contratto collettivo 2026 per livello e convivenza.
 * @returns {{tipo:'mensile'|'orario', importo:number, tabella:'A'|'B'|'C'}|null}
 *   null se il livello non esiste o la convivenza ridotta non è prevista per quel livello (art. 14, c. 2).
 */
export function minimo(livello, convivenza) {
  const L = M.livelli[livello];
  if (!L) return null;
  if (convivenza === 'convivente') return { tipo: 'mensile', importo: L.conviventi, tabella: 'A' };
  if (convivenza === 'convivente_ridotto') return L.tabella_b ? { tipo: 'mensile', importo: L.tabella_b, tabella: 'B' } : null;
  if (convivenza === 'non_convivente') return { tipo: 'orario', importo: L.orario, tabella: 'C' };
  return null;
}

/**
 * Gli scatti di anzianità maturati a una data (art. 37): uno ogni due anni, dal mese dopo il biennio, massimo 7.
 * @returns {{n:number, prossimo:string|null}} prossimo = 1° giorno del mese in cui matura lo scatto successivo
 */
export function scatti(inizio, alla) {
  const d0 = data(inizio), d1 = data(alla);
  if (!d0 || !d1) return { n: 0, prossimo: null };
  let n = 0, prossimo = null;
  for (let k = 1; k <= CC.scatti_max; k += 1) {
    const compie = piuAnni(d0, 2 * k);
    const dal = new Date(Date.UTC(compie.getUTCFullYear(), compie.getUTCMonth() + 1, 1, 12));
    if (dal <= d1) n = k;
    else { prossimo = iso(dal); break; }
  }
  return { n, prossimo };
}

/**
 * Le indennità in più del minimo (art. 34, tabelle H, I, L).
 * @returns {{voci: Array<{id, titolo, mensile?:number, orario?:number}>, senzaOrario: boolean}}
 *   senzaOrario: la certificazione UNI per chi lavora a ore (la tabella L ha solo il valore mensile).
 */
export function indennita(s, livello, convivenza) {
  const voci = [];
  let senzaOrario = false;
  const ore = convivenza === 'non_convivente';
  if (livello === 'BS' && si(s.bambini_6)) {
    if (ore) voci.push({ id: 'baby_sitter', titolo: 'Indennità baby sitter (bambini sotto i 6 anni)', orario: M.baby_sitter.orario });
    else voci.push({ id: 'baby_sitter', titolo: 'Indennità baby sitter (bambini sotto i 6 anni)', mensile: convivenza === 'convivente_ridotto' ? M.baby_sitter.tabella_b : M.baby_sitter.conviventi });
  }
  if ((livello === 'CS' || livello === 'DS') && si(s.piu_persone)) {
    if (ore) voci.push({ id: 'piu_persone', titolo: 'Indennità per più persone non autosufficienti', orario: M.piu_non_autosufficienti.orario });
    else voci.push({ id: 'piu_persone', titolo: 'Indennità per più persone non autosufficienti', mensile: M.piu_non_autosufficienti.mensile });
  }
  if (M.uni.livelli.includes(livello) && si(s.uni)) {
    if (ore) senzaOrario = true;
    else voci.push({ id: 'uni', titolo: 'Indennità per la certificazione UNI 11766', mensile: M.uni.mensile });
  }
  return { voci, senzaOrario };
}

/**
 * Il contributo INPS orario 2026 (circolare 9/2026).
 * @param {{ore:number, effettiva?:number, td?:boolean, sostituzione?:boolean, cuaf?:boolean}} p
 *   ore: ore settimanali; effettiva: paga oraria effettiva (serve solo fino a 24 ore);
 *   td: contratto a termine (contributo addizionale, salvo sostituzione); cuaf: false tra parenti conviventi
 * @returns {{fascia:string, orario:number, lavoratore:number, datore:number, convenzionale:number}|null}
 */
export function fasciaContributi(p = {}) {
  const ore = num(p.ore);
  if (ore === null || ore <= 0) return null;
  const col = `${p.td && !p.sostituzione ? 'td_' : ''}${p.cuaf === false ? 'senza_cuaf' : 'con_cuaf'}`;
  let f, fascia;
  if (ore > INPS.soglia_ore) { f = INPS.oltre24; fascia = 'oltre 24 ore a settimana'; }
  else {
    const eff = num(p.effettiva);
    if (eff === null) return null;
    const i = INPS.fasce.findIndex((x) => x.fino === null || eff <= x.fino + 1e-9);
    f = INPS.fasce[i];
    fascia = i === 0 ? `paga oraria effettiva fino a ${fmtEur(f.fino)}` : f.fino === null ? `paga oraria effettiva oltre ${fmtEur(INPS.fasce[i - 1].fino)}` : `paga oraria effettiva oltre ${fmtEur(INPS.fasce[i - 1].fino)} e fino a ${fmtEur(f.fino)}`;
  }
  return { fascia, orario: f[col], lavoratore: f.lavoratore, datore: r2(f[col] - f.lavoratore), convenzionale: f.convenzionale };
}

/**
 * La paga oraria effettiva per le fasce INPS: paga oraria + vitto e alloggio per ora (6 giorni a settimana) + 1/12 di tredicesima.
 * @param {{pagaOraria:number, ore:number, vitto:boolean}} p
 */
export function pagaOrariaEffettiva({ pagaOraria, ore, vitto = false }) {
  if (!pagaOraria || !ore) return null;
  const v = vitto ? VA.totale * INPS.giorni_vitto_settimana / ore : 0;
  return r2((pagaOraria + v) * 13 / 12);
}

/**
 * Il preavviso (art. 40), in giorni di calendario. Per le dimissioni la metà, ma solo per chi lavora almeno 25 ore.
 * @param {number} ore  ore settimanali
 * @param {string|null} inizio  data di inizio del rapporto; alla: data a cui contare l'anzianità
 * @returns {{licenziamento:number, dimissioni:number, oltre:boolean, pieno:boolean, soglia:number}|null}
 */
export function preavviso(ore, inizio, alla) {
  const h = num(ore);
  if (h === null || h <= 0) return null;
  const pieno = h >= CC.preavviso.soglia_ore;
  const t = pieno ? CC.preavviso.lungo : CC.preavviso.corto;
  const oltre = Boolean(data(inizio) && data(alla) && piuAnni(inizio, t.fino_anni) < data(alla));
  const giorni = oltre ? t.lungo : t.breve;
  return { licenziamento: giorni, dimissioni: pieno ? giorni * CC.preavviso.dimissioni : giorni, oltre, pieno, soglia: t.fino_anni };
}

/** Il 10 del mese, spostato al primo giorno non festivo se cade di domenica o in un festivo (non di sabato). */
function dieci(anno, mese) {
  let d = new Date(Date.UTC(anno, mese, 10, 12));
  while (festivo(d)) d = aggiungiGiorni(d, 1);
  return d;
}

/**
 * Le prossime scadenze trimestrali dei contributi: [{data, trimestre, anno, periodo}].
 * @param {string} dal  data da cui contare (oggi); inizio: data di inizio del rapporto (i trimestri prima non contano)
 */
export function scadenzeContributi(dal, { inizio = null, quante = 4 } = {}) {
  const d = data(dal);
  if (!d) return [];
  const i0 = inizio ? data(inizio) : null;
  const out = [];
  for (let a = d.getUTCFullYear() - 1; a <= d.getUTCFullYear() + 2 && out.length < quante; a += 1) {
    for (let q = 0; q < 4 && out.length < quante; q += 1) {
      const fineTrim = new Date(Date.UTC(a, 3 * q + 3, 0, 12));
      const paga = q === 3 ? dieci(a + 1, 0) : dieci(a, 3 * q + 3);
      if (paga < d) continue;
      if (i0 && fineTrim < i0) continue;
      out.push({ data: iso(paga), trimestre: q + 1, anno: a, periodo: `${MESI[3 * q]}-${MESI[3 * q + 2]} ${a}` });
    }
  }
  return out;
}

/** La tabella dei minimi 2026, livello per livello, per la pagina. */
export function tabellaMinimi() {
  return LIVELLI.map((k) => ({ livello: k, nome: M.livelli[k].nome, profilo: M.livelli[k].profilo, conviventi: M.livelli[k].conviventi, orario: M.livelli[k].orario, ridotto: M.livelli[k].tabella_b ?? null }));
}

// ---------- il calcolo completo ----------

function nuovoEsito() {
  return { verdetto: null, voci: [], conto: null, contributi: null, preavviso: null, agevolazioni: [], scadenze: [], passi: [], fonti: [], avvertenze: [], documento: false, prospetto: null };
}
const serve = (e, dato, titolo, spiegazione) => e.voci.push({ esito: 'dato', titolo, spiegazione, dato });

/**
 * Il costo reale di un lavoratore domestico nel 2026.
 * @param {object} s  risposte (vedi src/domande.js): convivenza, livello, ore_settimana, paga, data_inizio,
 *   tempo_determinato, sostituzione, parente, vitto_alloggio ('natura'|'denaro'), bambini_6, piu_persone, uni,
 *   non_autosufficiente, eta_assistito, accompagnamento, isee_sociosanitario, reddito
 * @param {{oggi?: string}} opz
 * @returns {{verdetto, voci, conto, contributi, preavviso, agevolazioni, scadenze, passi, fonti, avvertenze, documento, prospetto}}
 */
export function calcolaCosto(s = {}, opz = {}) {
  const oggi = oggiDi(opz.oggi);
  const oggiIso = iso(oggi);
  const e = nuovoEsito();
  const usate = new Set(['minimi', 'ccnl']);
  const usa = (...id) => id.forEach((x) => usate.add(x));
  const chiudi = () => {
    e.fonti = unici([...usate].map(fonte));
    e.avvertenze = [...new Set([
      ...(oggiIso > `${ANNO}-12-31` ? [`Siamo nel ${oggi.getUTCFullYear()}: qui trovi ancora i valori del ${ANNO}. Controlla i minimi nuovi del contratto collettivo e la circolare INPS dell'anno.`] : []),
      ...FONTI.avvertenze,
      ...[...usate].map((id) => R[id]?.avvertenza).filter(Boolean),
    ])];
    e.scadenze.sort((a, b) => a.data.localeCompare(b.data));
    return e;
  };

  const liv = s.livello, conv = s.convivenza;
  if (!M.livelli[liv] || !CONVIVENZE.some(([k]) => k === conv)) {
    e.verdetto = { tono: 'dato', titolo: 'Dimmi il livello e se vive in casa', testo: 'Con il livello del contratto collettivo e la convivenza calcoliamo paga minima, contributi, tredicesima, TFR e il costo totale. Il livello dipende dalla mansione che prevale.' };
    if (!conv) serve(e, 'convivenza', 'Vive in casa con te?', 'Chi vive in casa ha una paga mensile, chi lavora a ore una paga oraria.');
    if (!M.livelli[liv]) serve(e, 'livello', 'Quale livello?', R.livelli.testo);
    usa('livelli');
    return chiudi();
  }
  const min = minimo(liv, conv);
  const nomeLiv = M.livelli[liv].nome;
  if (!min) {
    usa('convivenza_ridotta');
    e.verdetto = { tono: 'no', titolo: `Con il livello ${nomeLiv} la convivenza a orario ridotto non è prevista`, testo: `${R.convivenza_ridotta.testo} Scegli la convivenza a tempo pieno o il lavoro a ore.` };
    return chiudi();
  }

  const ore = num(s.ore_settimana);
  const mensile = min.tipo === 'mensile';
  const convive = conv !== 'non_convivente';
  usa('orario');
  if (ore === null || ore <= 0) serve(e, 'ore_settimana', 'Quante ore a settimana?', mensile ? 'Servono per i contributi INPS, che si pagano a ore, e per il preavviso.' : 'Chi lavora a ore è pagato per le ore: senza le ore non possiamo fare il conto del mese.');
  else if (conv === 'convivente' && ore > CC.ore_max_conviventi) e.voci.push({ esito: 'no', titolo: `${fmtNum(ore)} ore a settimana: il massimo è ${CC.ore_max_conviventi}`, spiegazione: `Le ore oltre le ${CC.ore_max_conviventi} sono straordinario, da pagare in più. ${R.straordinario.testo}` });
  else if (conv === 'convivente_ridotto' && ore > CC.ore_max_conviventi_ridotto) e.voci.push({ esito: 'no', titolo: `${fmtNum(ore)} ore: la convivenza ridotta arriva a ${CC.ore_max_conviventi_ridotto}`, spiegazione: `Oltre le ${CC.ore_max_conviventi_ridotto} ore vale la convivenza a tempo pieno, con la paga della tabella A. ${R.convivenza_ridotta.testo}` });
  else if (conv === 'non_convivente' && ore > CC.ore_max_non_conviventi) e.voci.push({ esito: 'forse', titolo: `${fmtNum(ore)} ore a settimana: oltre le ${CC.ore_max_non_conviventi} ci sono maggiorazioni`, spiegazione: R.straordinario.testo });
  if (conv === 'convivente_ridotto') usa('convivenza_ridotta');

  // anzianità e scatti
  const inizio = data(s.data_inizio) ? s.data_inizio : null;
  const giaIniziato = inizio && inizio <= oggiIso;
  const sc = inizio ? scatti(inizio, oggiIso) : { n: 0, prossimo: null };
  if (sc.n || (inizio && sc.prossimo)) usa('scatti');

  // indennità
  const ind = indennita(s, liv, conv);
  if (ind.voci.length || ind.senzaOrario) usa('indennita');
  if (ind.senzaOrario) e.voci.push({ esito: 'forse', titolo: 'Certificazione UNI e lavoro a ore', spiegazione: `Il contratto prevede ${fmtEur(M.uni.mensile)} al mese in più per chi ha la certificazione UNI 11766 (livelli B, B super, C super), ma la tabella non ha un valore orario: chiedi a un sindacato o a un'associazione dei datori come applicarla al tuo orario. Nel conto non c'è.` });
  if (M.livelli[liv].funzione) e.voci.push({ esito: 'si', titolo: `Livello ${nomeLiv}: indennità di funzione compresa`, spiegazione: `Il minimo comprende già l'indennità di funzione di ${fmtEur(M.livelli[liv].funzione)} (art. 34, comma 2).` });

  // la paga
  const scattoUnit = r2(min.importo * CC.scatto);
  const scattiImp = r2(scattoUnit * sc.n);
  const indImp = r2(ind.voci.reduce((t, v) => t + (mensile ? v.mensile || 0 : v.orario || 0), 0));
  const minimoTot = r2(min.importo + scattiImp + indImp);
  const scelta = num(s.paga);
  let paga = minimoTot;
  if (scelta !== null && scelta > 0) {
    if (scelta + 0.005 < minimoTot) {
      e.voci.push({ esito: 'no', titolo: `La paga che hai indicato è sotto il minimo di ${fmtEur(minimoTot)}${mensile ? ' al mese' : ' l\'ora'}`, spiegazione: `${R.minimi.testo} Nel conto usiamo il minimo.` });
    } else {
      paga = r2(scelta);
      e.voci.push({ esito: 'si', titolo: `La paga che hai indicato rispetta il minimo di ${fmtEur(minimoTot)}${mensile ? ' al mese' : ' l\'ora'}`, spiegazione: 'La parte sopra il minimo è un superminimo: scrivi nella lettera se è assorbibile dai futuri aumenti o no.' });
    }
  }
  const vittoDenaro = convive && s.vitto_alloggio === 'denaro';
  if (convive) usa('vitto_alloggio');

  let mese = null; // paga mensile in denaro, senza vitto e alloggio
  let pagaOraria = null;
  if (mensile) {
    mese = paga;
    if (ore) pagaOraria = r2(mese * 12 / 52 / ore);
  } else {
    pagaOraria = paga;
    if (ore) mese = r2(paga * ore * SETTIMANE_MESE);
  }

  const righe = [];
  righe.push({ voce: `Minimo ${nomeLiv}${min.tabella === 'B' ? ' (convivenza fino a 30 ore, tabella B)' : ''}`, importo: min.importo, unita: mensile ? 'mese' : 'ora' });
  if (sc.n) righe.push({ voce: `${sc.n} ${sc.n === 1 ? 'scatto' : 'scatti'} di anzianità (4% ciascuno)`, importo: scattiImp, unita: mensile ? 'mese' : 'ora' });
  for (const v of ind.voci) righe.push({ voce: v.titolo, importo: mensile ? v.mensile : v.orario, unita: mensile ? 'mese' : 'ora' });
  if (paga > minimoTot) righe.push({ voce: 'Superminimo (sopra il minimo)', importo: r2(paga - minimoTot), unita: mensile ? 'mese' : 'ora' });

  if (mese === null) {
    e.conto = { righe, mensile, paga, pagaOraria, completo: false };
    e.verdetto = { tono: 'dato', titolo: `Il minimo è ${fmtEur(minimoTot)} l'ora`, testo: 'Dimmi quante ore a settimana per calcolare paga del mese, contributi, tredicesima e costo totale.' };
    e.documento = true;
    usa('lettera');
    return chiudi();
  }

  const vittoMese = convive ? VITTO_MESE : 0;
  const denaroMese = r2(mese + (vittoDenaro ? vittoMese : 0));
  const globaleMese = r2(mese + vittoMese); // retribuzione globale di fatto
  const tredicesima = globaleMese;
  const tfrAnno = r2(globaleMese * 13 / CC.tfr_divisore);
  usa('tredicesima', 'tfr', 'ferie');

  // contributi INPS e Cassa Colf
  let contr = null;
  if (ore) {
    const eff = pagaOrariaEffettiva({ pagaOraria, ore, vitto: convive });
    const f = fasciaContributi({ ore, effettiva: eff, td: si(s.tempo_determinato), sostituzione: si(s.sostituzione), cuaf: !si(s.parente) });
    const oreAnno = ore * 52;
    const oreTrim = ore * 13;
    contr = {
      ...f, effettiva: eff, ore, oreAnno,
      anno: r2(f.orario * oreAnno), lavoratoreAnno: r2(f.lavoratore * oreAnno), datoreAnno: r2(f.datore * oreAnno),
      trimestre: r2(f.orario * oreTrim + FONTI.cassacolf.orario * oreTrim),
      cassaAnno: r2(FONTI.cassacolf.orario * oreAnno), cassaLavoratoreAnno: r2(FONTI.cassacolf.lavoratore * oreAnno), cassaDatoreAnno: r2((FONTI.cassacolf.orario - FONTI.cassacolf.lavoratore) * oreAnno),
      td: si(s.tempo_determinato) && !si(s.sostituzione), cuaf: !si(s.parente),
    };
    e.contributi = contr;
    usa('contributi', 'cassacolf', 'scadenze_contributi');
    if (ore <= INPS.soglia_ore) usa('paga_oraria_effettiva');
    if (si(s.parente)) { usa('cuaf'); e.voci.push({ esito: 'forse', titolo: 'Rapporto con un parente che vive con te', spiegazione: `${R.cuaf.testo} Tra coniugi il rapporto è ammesso solo se il coniuge datore ha l'indennità di accompagnamento.` }); }
    if (si(s.tempo_determinato)) e.voci.push({ esito: 'si', titolo: si(s.sostituzione) ? 'Contratto a termine per sostituzione: niente contributo in più' : 'Contratto a termine: c\'è il contributo addizionale', spiegazione: R.contributi.testo });
  }

  const costoAnno = r2(denaroMese * 12 + tredicesima + tfrAnno + (contr ? contr.datoreAnno + contr.cassaDatoreAnno : 0));
  const costoMese = r2(costoAnno / 12);
  const nettoMese = contr ? r2(denaroMese - (contr.lavoratoreAnno + contr.cassaLavoratoreAnno) / 12) : null;
  const annoDenaro = r2(denaroMese * 12 + tredicesima);

  e.conto = {
    righe, mensile, paga, pagaOraria, completo: Boolean(contr),
    mese, denaroMese, vittoMese, vittoDenaro, globaleMese, tredicesima, tfrAnno, annoDenaro, costoAnno, costoMese, nettoMese,
    ferieGiorno: mensile ? r2(globaleMese / CC.ferie_giorni) : (ore ? r2(pagaOraria * ore / 6) : null),
    ferieMese: r2(CC.ferie_giorni / 12),
  };

  // preavviso e prova
  const pr = preavviso(ore, giaIniziato ? inizio : null, oggiIso);
  if (pr) e.preavviso = { ...pr, indennitaLicenziamento: r2(globaleMese / 30 * pr.licenziamento), indennitaDimissioni: r2(globaleMese / 30 * pr.dimissioni) };
  usa('preavviso', 'prova');
  const provaGiorni = convive || liv === 'D' || liv === 'DS' ? CC.prova_lunga : CC.prova_breve;
  e.prova = provaGiorni;

  // voci di controllo
  e.voci.push({ esito: 'si', titolo: `Ferie: ${CC.ferie_giorni} giorni lavorativi l'anno`, spiegazione: `Maturano ${fmtNum(CC.ferie_giorni / 12)} giorni al mese. Un giorno di ferie vale ${fmtEur(e.conto.ferieGiorno)}: è già nella paga, non costa in più.${convive ? ` Se in ferie non usa vitto e alloggio, le spettano ${fmtEur(VA.totale)} al giorno in più.` : ''}` });
  e.voci.push({ esito: 'si', titolo: `Tredicesima a dicembre: ${fmtEur(tredicesima)}`, spiegazione: R.tredicesima.testo });
  e.voci.push({ esito: 'si', titolo: `TFR da mettere da parte: ${fmtEur(tfrAnno)} l'anno`, spiegazione: R.tfr.testo });
  if (convive) e.voci.push({ esito: 'si', titolo: vittoDenaro ? `Vitto e alloggio pagati in denaro: ${fmtEur(vittoMese)} al mese` : `Vitto e alloggio in natura: valgono ${fmtEur(vittoMese)} al mese`, spiegazione: R.vitto_alloggio.testo });
  e.voci.push({ esito: 'si', titolo: `Periodo di prova: ${provaGiorni} giorni di lavoro effettivo`, spiegazione: R.prova.testo });
  if (sc.prossimo) e.voci.push({ esito: 'si', titolo: `Prossimo scatto di anzianità dal ${lungo(sc.prossimo)}`, spiegazione: R.scatti.testo });
  usa('irpef', 'prospetto', 'festivita');

  // agevolazioni
  agevolazioni(s, e, { contr, annoDenaro, inizio, oggiIso, usa });

  // scadenze
  const scad = (giorno, titolo, testo) => {
    if (!giorno) return;
    const g = giorniTra(oggi, data(giorno));
    e.scadenze.push({ data: giorno, titolo, testo, giorniMancanti: g, scaduta: g < 0 });
  };
  usa('comunicazione');
  if (inizio && !giaIniziato) {
    scad(iso(aggiungiGiorni(data(inizio), -1)), 'Comunicare l\'assunzione all\'INPS', `Entro le ore 24 del giorno prima dell'inizio (${lungo(inizio)}), anche se è festivo.`);
  } else if (inizio && giaIniziato) {
    e.voci.push({ esito: 'forse', titolo: 'L\'assunzione andava comunicata all\'INPS il giorno prima', spiegazione: `${R.comunicazione.testo} Se non l'hai fatto, fallo subito: per i ritardi l'INPS applica sanzioni.` });
  } else serve(e, 'data_inizio', 'Da quando lavora?', 'Per la comunicazione all\'INPS, gli scatti di anzianità, il preavviso e le scadenze dei contributi.');
  if (contr) {
    for (const t of scadenzeContributi(oggiIso, { inizio })) scad(t.data, `Contributi INPS di ${t.periodo}`, `Circa ${fmtEur(contr.trimestre)} con la Cassa Colf (13 settimane da ${fmtNum(ore)} ore). L'importo esatto lo calcola il Portale dei pagamenti INPS sulle ore pagate.`);
  }
  const fineAnno = `${oggi.getUTCFullYear()}-12-31`;
  if (!inizio || inizio <= fineAnno) scad(fineAnno, 'Pagare la tredicesima', `Entro dicembre: ${fmtEur(tredicesima)} per un anno intero, in proporzione ai mesi se il rapporto è iniziato durante l'anno.`);

  // passi
  e.passi.push(
    { titolo: 'Scegli il livello giusto', testo: R.livelli.testo },
    { titolo: 'Comunica l\'assunzione all\'INPS', testo: R.comunicazione.testo },
    { titolo: 'Firmate la lettera di assunzione', testo: `${R.lettera.testo} La bozza è qui sotto.` },
    { titolo: 'Paga e consegna il prospetto paga', testo: R.prospetto.testo },
    { titolo: 'Paga i contributi ogni tre mesi', testo: R.scadenze_contributi.testo },
    { titolo: 'A fine anno', testo: `Tredicesima entro dicembre, TFR accantonato, attestazione delle somme pagate. ${R.irpef.testo}` },
  );
  e.documento = true;
  usa('lettera');
  e.prospetto = { righe, denaroMese, vittoMese, vittoDenaro, contr, nettoMese, ore, mensile, pagaOraria, ferieMese: e.conto.ferieMese, tfrMese: r2(tfrAnno / 12), tredicesimaMese: r2(tredicesima / 12) };

  // verdetto
  const fuori = e.voci.some((v) => v.esito === 'no');
  if (contr) {
    e.verdetto = {
      tono: fuori ? 'forse' : 'si',
      titolo: `Ti costa circa ${fmtEur(costoMese)} al mese, ${fmtEur(costoAnno)} l'anno`,
      testo: `Paga ${fmtEur(denaroMese)} al mese più tredicesima di ${fmtEur(tredicesima)}, contributi INPS e Cassa Colf circa ${fmtEur(contr.trimestre)} a trimestre (di cui a carico del lavoratore ${fmtEur(r2((contr.lavoratore + FONTI.cassacolf.lavoratore) * ore * 13))}), TFR ${fmtEur(tfrAnno)} l'anno da accantonare.${convive && !vittoDenaro ? ` Vitto e alloggio li dai in natura (valgono ${fmtEur(vittoMese)} al mese).` : ''}`,
    };
  } else {
    e.verdetto = { tono: 'dato', titolo: `Paga minima ${fmtEur(denaroMese)} al mese`, testo: 'Dimmi le ore a settimana per i contributi e il costo totale.' };
  }
  return chiudi();
}

function agevolazioni(s, e, { contr, annoDenaro, inizio, oggiIso, usa }) {
  const ag = e.agevolazioni;
  // deduzione dei contributi
  usa('deduzione');
  if (contr) {
    const ded = r2(Math.min(FI.deduzione_max, contr.datoreAnno));
    ag.push({ id: 'deduzione', esito: 'si', titolo: `Deduci dal reddito ${fmtEur(ded)} di contributi l'anno`, testo: `${R.deduzione.testo} Calcolata sulla parte dei contributi INPS a tuo carico (${fmtEur(contr.datoreAnno)} l'anno), fino al limite di ${fmtEur(FI.deduzione_max)}. Il risparmio dipende dalla tua aliquota IRPEF.`, importo: ded, fonte: fonte('deduzione') });
  } else ag.push({ id: 'deduzione', esito: 'si', titolo: `Deduci i contributi fino a ${fmtEur(FI.deduzione_max)} l'anno`, testo: R.deduzione.testo, fonte: fonte('deduzione') });

  // detrazione per non autosufficienza
  const curaLiv = ['CS', 'DS'].includes(s.livello);
  if (si(s.non_autosufficiente) || curaLiv || no(s.non_autosufficiente)) {
    usa('detrazione', 'tracciabile');
    const reddito = num(s.reddito);
    let x;
    if (no(s.non_autosufficiente)) x = { esito: 'no', titolo: 'Detrazione per l\'assistenza: serve la non autosufficienza', testo: R.detrazione.testo };
    else if (s.non_autosufficiente === undefined) x = { esito: 'dato', titolo: 'Detrazione del 19% per l\'assistenza', testo: `${R.detrazione.testo} Dimmi se la persona assistita è non autosufficiente.`, dato: 'non_autosufficiente' };
    else if (reddito === null) x = { esito: 'dato', titolo: 'Detrazione del 19% per l\'assistenza', testo: `${R.detrazione.testo} Dimmi il reddito di chi paga.`, dato: 'reddito' };
    else if (reddito > FI.detrazione_reddito_max) x = { esito: 'no', titolo: `Detrazione per l'assistenza: reddito oltre ${fmtEur(FI.detrazione_reddito_max)}`, testo: R.detrazione.testo };
    else {
      const det = r2(FI.detrazione_aliquota * Math.min(FI.detrazione_spesa_max, annoDenaro ?? FI.detrazione_spesa_max));
      x = { esito: 'si', titolo: `Detrai dall'imposta ${fmtEur(det)} l'anno`, testo: `${R.detrazione.testo} ${R.tracciabile.testo}`, importo: det };
    }
    ag.push({ id: 'detrazione', ...x, fonte: fonte('detrazione') });
  }

  // anziani da 80 anni
  const eta = num(s.eta_assistito);
  if (eta !== null && eta >= AN.pu_eta) {
    usa('prestazione_universale', 'esonero_over80');
    const isee = num(s.isee_sociosanitario);
    let x;
    if (oggiIso > AN.pu_fino) x = { esito: 'forse', titolo: 'Prestazione universale: la sperimentazione finiva il 31 dicembre 2026', testo: `${R.prestazione_universale.testo} Controlla sul sito INPS se è stata prorogata.` };
    else if (no(s.accompagnamento)) x = { esito: 'no', titolo: 'Prestazione universale: serve l\'indennità di accompagnamento', testo: R.prestazione_universale.testo };
    else if (s.accompagnamento === undefined) x = { esito: 'dato', titolo: `Prestazione universale: ${fmtEur(AN.pu_assegno)} al mese in più per la badante`, testo: `${R.prestazione_universale.testo} Dimmi se ha l'indennità di accompagnamento.`, dato: 'accompagnamento' };
    else if (isee === null) x = { esito: 'dato', titolo: `Prestazione universale: ${fmtEur(AN.pu_assegno)} al mese in più per la badante`, testo: `${R.prestazione_universale.testo} Dimmi l'ISEE sociosanitario.`, dato: 'isee_sociosanitario' };
    else if (isee > AN.pu_isee) x = { esito: 'no', titolo: `Prestazione universale: ISEE oltre ${fmtEur(AN.pu_isee)}`, testo: R.prestazione_universale.testo };
    else x = { esito: 'forse', titolo: `Prestazione universale: puoi chiedere ${fmtEur(AN.pu_assegno)} al mese per la badante`, testo: `${R.prestazione_universale.testo} Il bisogno «gravissimo» lo accerta l'INPS: chiedi entro il 31 dicembre 2026, anche tramite patronato.`, importo: AN.pu_assegno };
    ag.push({ id: 'prestazione_universale', ...x, fonte: fonte('prestazione_universale') });
    if (inizio && inizio > AN.esonero_fino) ag.push({ id: 'esonero_over80', esito: 'no', titolo: 'Esonero dei contributi per chi assiste un over 80: non per le assunzioni dal 2026', testo: `${R.esonero_over80.testo} Per un'assunzione dal 1° gennaio 2026 la norma non lo prevede.`, fonte: fonte('esonero_over80') });
    else if (inizio) ag.push({ id: 'esonero_over80', esito: 'forse', titolo: 'Esonero dei contributi per chi assiste un over 80: da chiedere all\'INPS', testo: `${R.esonero_over80.testo} Non abbiamo trovato la comunicazione dell'INPS che rende operativo l'esonero: chiedi alla sede INPS o a un patronato se puoi averlo per la tua assunzione.`, fonte: fonte('esonero_over80') });
    else ag.push({ id: 'esonero_over80', esito: 'no', titolo: 'Esonero dei contributi per chi assiste un over 80: scaduto per le nuove assunzioni', testo: `${R.esonero_over80.testo} Per chi assume oggi non c'è.`, fonte: fonte('esonero_over80') });
  }
  ag.push({ id: 'regione', esito: 'info', titolo: 'Aiuti della tua Regione', testo: 'Alcune Regioni danno contributi per chi assume una badante o una baby sitter con contratto regolare: li trovi in Mi spetta.', fonte: FONTI.rimandi.mi_spetta });
}

// ---------- testo semplice ----------

/** L'esito di calcolaCosto in testo semplice, per il server MCP. */
export function testo(esito) {
  if (!esito) return '';
  const righe = [];
  const v = esito.verdetto;
  if (v) righe.push(`${v.titolo}.`, v.testo);
  const c = esito.conto;
  if (c) {
    righe.push('Il conto:');
    for (const x of c.righe) righe.push(`- ${x.voce}: ${fmtEur(x.importo)} ${x.unita === 'mese' ? 'al mese' : 'l\'ora'}`);
    if (c.denaroMese) righe.push(`- Paga lorda in denaro: ${fmtEur(c.denaroMese)} al mese`);
    if (c.vittoMese && !c.vittoDenaro) righe.push(`- Vitto e alloggio in natura: valgono ${fmtEur(c.vittoMese)} al mese (non si pagano in busta)`);
    if (c.tredicesima) righe.push(`- Tredicesima: ${fmtEur(c.tredicesima)}`);
    if (c.tfrAnno) righe.push(`- TFR: ${fmtEur(c.tfrAnno)} l'anno`);
    if (c.nettoMese) righe.push(`- Al lavoratore restano circa ${fmtEur(c.nettoMese)} al mese, prima dell'IRPEF che paga lui con la dichiarazione`);
  }
  const k = esito.contributi;
  if (k) righe.push(`Contributi INPS 2026: ${fmtEur(k.orario)} l'ora (${k.fascia}), di cui ${fmtEur(k.lavoratore)} a carico del lavoratore; Cassa Colf ${fmtEur(FONTI.cassacolf.orario)} l'ora (${fmtEur(FONTI.cassacolf.lavoratore)} del lavoratore). Circa ${fmtEur(k.trimestre)} a trimestre.`);
  const p = esito.preavviso;
  if (p) righe.push(`Preavviso: ${fmtNum(p.licenziamento)} giorni se licenzi (indennità ${fmtEur(p.indennitaLicenziamento)} se non lo dai), ${fmtNum(p.dimissioni)} giorni se si dimette.`);
  for (const x of esito.voci || []) righe.push(`- ${x.titolo}: ${x.spiegazione}`);
  if (esito.agevolazioni?.length) {
    righe.push('Agevolazioni:');
    for (const a of esito.agevolazioni) righe.push(`- ${a.titolo}. ${a.testo}`);
  }
  if (esito.scadenze?.length) {
    righe.push('Scadenze:');
    for (const s of esito.scadenze) righe.push(`- ${lungo(s.data)}: ${s.titolo}${s.scaduta ? ' (passata)' : ''}. ${s.testo}`);
  }
  if (esito.passi?.length) {
    righe.push('Passi:');
    esito.passi.forEach((x, i) => righe.push(`${i + 1}. ${x.titolo}. ${x.testo}`));
  }
  for (const a of esito.avvertenze || []) righe.push(`Attenzione: ${a}`);
  if (esito.fonti?.length) {
    righe.push(`Fonti (verificate il ${lungo(VERIFICATO)}):`);
    for (const f of esito.fonti) righe.push(`- ${f.titolo}: ${f.url}`);
  }
  righe.push('Calcolo informativo sui minimi del contratto collettivo: non sostituisce un consulente del lavoro, un sindacato o un\'associazione dei datori di lavoro domestico.');
  return righe.join('\n');
}
