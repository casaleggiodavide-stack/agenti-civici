// Regole di «Fare testamento». Funzioni pure, senza DOM: le usano la pagina, i test,
// lo sportello e il server MCP. Ogni quota e ogni regola viene da testamento/dati/fonti.json
// (codice civile e leggi lette sul testo vigente di Normattiva il 13/12/2026, vedi
// scripts/testamento-dati.py). Nessun importo inventato: le quote sono frazioni del codice
// civile; gli euro sono solo l'esempio sul patrimonio che indichi tu.
//
//   famiglia(r)                    la famiglia di chi fa testamento, normalizzata
//   legittima(f)                   le quote riservate e la quota disponibile (artt. 536-552 c.c.)
//   senzaTestamento(f)             chi eredita senza testamento (artt. 565-586 c.c.)
//   esempioInEuro(f, patrimonio, donazioni)   le stesse quote in euro
//   valutaTestamento(s)            tutto l'esito: verdetto, confronto, controlli, forme, passi, fonti
//   testo(esito)                   l'esito in testo semplice (server MCP, copia)

import DATI from './dati/fonti.js';

export const VERIFICATO = DATI.verificato;
const R = DATI.regole;

/** Le fonti: id → { titolo, url, testo }. */
export const FONTI = Object.fromEntries(Object.entries(R).map(([id, r]) => [id, { titolo: r.norma.titolo, url: r.norma.url, testo: r.testo }]));

/** Le situazioni di coppia di chi fa testamento. */
export const COPPIA = {
  coniuge: 'Sono sposato o sposata',
  unione_civile: 'Sono in un\'unione civile',
  separato: 'Sono separato o separata, senza addebito al mio coniuge',
  addebito: 'Sono separato o separata e la separazione è stata addebitata al mio coniuge',
  divorziato: 'Sono divorziato o divorziata',
  convivente: 'Convivo senza essere sposato o in unione civile',
  nessuno: 'Nessuna di queste',
};

/** Cosa vuoi fare con il testamento. */
export const SCOPI = {
  capire: 'Capire cosa succede, con e senza testamento',
  coniuge: 'Lasciare il più possibile al coniuge o alla parte dell\'unione civile',
  figlio: 'Lasciare di più a un figlio o a una figlia',
  convivente: 'Lasciare qualcosa al mio convivente',
  terzi: 'Lasciare qualcosa a un amico, a un parente lontano o a un ente',
  dividere: 'Decidere io chi prende cosa (la casa, i conti, l\'auto)',
};

// ---------- numeri ----------

/** Numero da stringa o numero; accetta la virgola decimale e i punti delle migliaia. null se manca. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  const n = Number(String(x).replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
const pos = (x) => { const n = num(x); return n !== null && n >= 0 ? n : null; };
const intero = (x) => { const n = pos(x); return n === null ? null : Math.floor(n); };
const tondo = (n) => Math.round(n * 100) / 100;
const eur = (n) => Number(n).toLocaleString('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

// ---------- frazioni: le quote si scrivono come le scrive il codice ----------

const mcd = (a, b) => (b ? mcd(b, a % b) : Math.abs(a));
export const fr = (n, d = 1) => { const g = mcd(n, d) || 1; return { n: n / g, d: d / g }; };
const daDati = ([n, d]) => fr(n, d);
const piu = (a, b) => fr(a.n * b.d + b.n * a.d, a.d * b.d);
const meno = (a, b) => fr(a.n * b.d - b.n * a.d, a.d * b.d);
const per = (a, b) => fr(a.n * b.n, a.d * b.d);
const diviso = (a, k) => fr(a.n, a.d * k);
const valore = (f) => f.n / f.d;
const minore = (a, b) => valore(a) < valore(b);
const UNO = fr(1);
const ZERO = fr(0);
/** «1/3», «2/3», «tutto», «niente». */
export const scrivi = (f) => (f.n === 0 ? '0' : f.d === 1 ? (f.n === 1 ? 'tutto' : String(f.n)) : `${f.n}/${f.d}`);
const PAROLE = { '1/2': 'la metà', '1/3': 'un terzo', '2/3': 'due terzi', '1/4': 'un quarto', '3/4': 'tre quarti', '1/6': 'un sesto', '1/12': 'un dodicesimo', tutto: 'tutto', 0: 'niente' };
/** La quota a parole, quando è una di quelle comuni. */
export const aParole = (f) => PAROLE[scrivi(f)] || scrivi(f);

// ---------- la famiglia ----------

const CONIUGE_EREDE = new Set(['coniuge', 'unione_civile', 'separato']);

/**
 * La famiglia di chi fa testamento, dalle risposte.
 * @param {object} r { coppia, figli, genitori, nonni, fratelli, unilaterali }
 */
export function famiglia(r = {}) {
  const coppia = COPPIA[r.coppia] ? r.coppia : null;
  const figli = intero(r.figli);
  const genitori = r.genitori === undefined || r.genitori === null || r.genitori === '' ? null : Math.min(2, intero(r.genitori) ?? 0);
  return {
    normalizzata: true,
    coppia,
    coniuge: coppia ? CONIUGE_EREDE.has(coppia) : null,
    figli,
    genitori,
    nonni: r.nonni === true,
    fratelli: intero(r.fratelli),
    unilaterali: intero(r.unilaterali) || 0,
  };
}

const NOMI = {
  coniuge: (f) => (f.coppia === 'unione_civile' ? ['la parte dell\'unione civile', 'la parte dell\'unione civile'] : ['il coniuge', 'il coniuge']),
  figli: () => ['il figlio', 'i figli'],
  genitori: () => ['il genitore', 'i genitori'],
  nonni: () => ['i nonni', 'i nonni'],
  fratelli: () => ['il fratello o la sorella', 'i fratelli e le sorelle'],
  unilaterali: () => ['il fratello o la sorella con un solo genitore in comune', 'i fratelli e le sorelle con un solo genitore in comune'],
};

/** Una riga di quota: chi, quante persone, quota in tutto e di ciascuno. persone null = si divide per linee (nonni). */
function riga(chi, persone, totale, f) {
  const nome = NOMI[chi](f)[persone > 1 ? 1 : 0];
  const ciascuno = persone ? diviso(totale, persone) : null;
  return { chi, nome, persone, totale: scrivi(totale), totale_parole: aParole(totale), quota_totale: valore(totale), ciascuno: ciascuno ? scrivi(ciascuno) : null, quota: ciascuno ? valore(ciascuno) : null, f: totale };
}

const ascendenti = (f) => (f.genitori > 0 ? 'genitori' : f.nonni ? 'nonni' : null);

/** Quello che manca per calcolare. */
function mancanti(f, { fratelli = false } = {}) {
  const m = [];
  if (!f.coppia) m.push('coppia');
  if (f.figli === null) m.push('figli');
  if (f.figli === 0 && f.genitori === null) m.push('genitori');
  if (fratelli && f.figli === 0 && f.fratelli === null) m.push('fratelli');
  return m;
}

/**
 * La legittima: quanto la legge riserva ai familiari anche contro il testamento, e la quota
 * disponibile. Un figlio morto prima che ha lasciato figli conta come un figlio (art. 536).
 * @returns {{ righe, riservato, disponibile, disponibile_valore, disponibile_parole, fonti, mancano }}
 */
export function legittima(fIn = {}) {
  const f = fIn.normalizzata ? fIn : famiglia(fIn);
  const mancano = mancanti(f);
  const fonti = ['legittimari'];
  if (mancano.length) return { righe: [], riservato: null, disponibile: null, disponibile_valore: null, disponibile_parole: null, fonti, mancano };
  const righe = [];
  const asc = ascendenti(f);
  if (f.figli > 0) {
    if (f.coniuge) {
      const q = R.legittima_coniuge_figli.quote[f.figli === 1 ? 'uno' : 'piu'];
      righe.push(riga('coniuge', 1, daDati(q.coniuge), f), riga('figli', f.figli, daDati(q.figli), f));
      fonti.push('legittima_coniuge_figli');
    } else {
      righe.push(riga('figli', f.figli, daDati(R.legittima_figli.quote[f.figli === 1 ? 'uno' : 'piu']), f));
      fonti.push('legittima_figli');
    }
  } else if (f.coniuge && asc) {
    const q = R.legittima_coniuge_ascendenti.quote;
    righe.push(riga('coniuge', 1, daDati(q.coniuge), f), riga(asc, asc === 'nonni' ? null : f.genitori, daDati(q.ascendenti), f));
    fonti.push('legittima_coniuge_ascendenti');
  } else if (f.coniuge) {
    righe.push(riga('coniuge', 1, daDati(R.legittima_coniuge.quote.solo), f));
    fonti.push('legittima_coniuge');
  } else if (asc) {
    righe.push(riga(asc, asc === 'nonni' ? null : f.genitori, daDati(R.legittima_ascendenti.quote.soli), f));
    fonti.push('legittima_ascendenti');
  }
  if (f.coniuge) fonti.push('abitazione_coniuge');
  const riservato = righe.reduce((s, r) => piu(s, r.f), ZERO);
  const disp = meno(UNO, riservato);
  return { righe, riservato: scrivi(riservato), riservato_parole: aParole(riservato), disponibile: scrivi(disp), disponibile_valore: valore(disp), disponibile_parole: aParole(disp), fonti, mancano };
}

/**
 * Divide una parte tra ascendenti (g «teste»: i genitori, oppure 1 per i nonni), fratelli germani
 * e unilaterali, per teste, con gli unilaterali a metà, salvo il minimo agli ascendenti (art. 571).
 */
function dividiTraAscendentiEFratelli(parte, g, F, U, minimo) {
  const pesi = 2 * g + 2 * F + U;
  if (!pesi) return { asc: ZERO, germani: ZERO, unilaterali: ZERO };
  let asc = fr(parte.n * 2 * g, parte.d * pesi);
  let resto = meno(parte, asc);
  if (g && (F || U) && minore(asc, minimo)) { asc = minimo; resto = meno(parte, minimo); }
  const pesiFratelli = 2 * F + U;
  const germani = pesiFratelli ? fr(resto.n * 2 * F, resto.d * pesiFratelli) : ZERO;
  const unil = pesiFratelli ? fr(resto.n * U, resto.d * pesiFratelli) : ZERO;
  return { asc, germani, unilaterali: unil };
}

/**
 * Chi eredita senza testamento (successione legittima).
 * @returns {{ righe, residuo: null | 'parenti', fonti, mancano }}
 */
export function senzaTestamento(fIn = {}) {
  const f = fIn.normalizzata ? fIn : famiglia(fIn);
  const mancano = mancanti(f, { fratelli: true });
  const fonti = ['ordine'];
  if (mancano.length) return { righe: [], residuo: null, fonti, mancano };
  const righe = [];
  let residuo = null;
  if (f.figli > 0) {
    if (f.coniuge) {
      const c = daDati(R.coniuge_figli.quote[f.figli === 1 ? 'uno' : 'piu']);
      righe.push(riga('coniuge', 1, c, f), riga('figli', f.figli, meno(UNO, c), f));
      fonti.push('coniuge_figli');
    } else {
      righe.push(riga('figli', f.figli, UNO, f));
      fonti.push('solo_figli');
    }
  } else {
    const asc = ascendenti(f);
    const g = f.genitori > 0 ? f.genitori : f.nonni ? 1 : 0;
    const F = f.fratelli || 0, U = f.unilaterali || 0;
    const aggiungi = (d) => {
      if (valore(d.asc) > 0) righe.push(riga(asc, asc === 'nonni' ? null : f.genitori, d.asc, f));
      if (valore(d.germani) > 0) righe.push(riga('fratelli', F, d.germani, f));
      if (valore(d.unilaterali) > 0) righe.push(riga('unilaterali', U, d.unilaterali, f));
    };
    if (f.coniuge) {
      if (!g && !F && !U) {
        righe.push(riga('coniuge', 1, UNO, f));
        fonti.push('solo_coniuge');
      } else {
        const c = daDati(R.coniuge_ascendenti_fratelli.quote.coniuge);
        righe.push(riga('coniuge', 1, c, f));
        aggiungi(dividiTraAscendentiEFratelli(meno(UNO, c), g, F, U, daDati(R.coniuge_ascendenti_fratelli.quote.minimo_ascendenti)));
        fonti.push('coniuge_ascendenti_fratelli');
        if (g && (F || U)) fonti.push('genitori_fratelli');
      }
    } else if (g || F || U) {
      aggiungi(dividiTraAscendentiEFratelli(UNO, g, F, U, daDati(R.genitori_fratelli.quote.minimo_genitori)));
      if (g && (F || U)) fonti.push('genitori_fratelli');
      else if (g) fonti.push(asc === 'nonni' ? 'ascendenti' : 'solo_genitori');
      else fonti.push('solo_fratelli');
    } else {
      residuo = 'parenti';
      fonti.push('stato');
    }
    if (asc === 'nonni') fonti.push('ascendenti');
  }
  if (f.coppia === 'separato') fonti.push('separato_legittima');
  return { righe, residuo, fonti: [...new Set(fonti)], mancano };
}

/**
 * Le quote in euro su un patrimonio. Per la legittima e la disponibile conta la massa: patrimonio
 * (già senza debiti) più le donazioni fatte in vita (art. 556). Senza testamento si divide quello
 * che resta alla morte; le donazioni a figli e coniuge si mettono in conto (collazione, art. 737).
 */
export function esempioInEuro(fIn, patrimonioIn, donazioniIn = 0) {
  const patrimonio = pos(patrimonioIn);
  if (patrimonio === null) return null;
  const donazioni = pos(donazioniIn) || 0;
  const massa = tondo(patrimonio + donazioni);
  const l = legittima(fIn);
  const s = senzaTestamento(fIn);
  const conEuro = (righe, base) => righe.map((r) => ({ ...r, euro_totale: Math.round(base * r.quota_totale), euro_ciascuno: r.quota === null ? null : Math.round(base * r.quota) }));
  return {
    patrimonio, donazioni, massa,
    legittima: conEuro(l.righe, massa),
    disponibile: l.disponibile_valore === null ? null : Math.round(massa * l.disponibile_valore),
    senza: conEuro(s.righe, patrimonio),
  };
}

/** Quanto al massimo puoi lasciare, per scopo: la tua quota di legittima (se c'è) più la disponibile. */
export function massimo(fIn, scopo) {
  const l = legittima(fIn);
  if (l.disponibile === null) return null;
  const disp = meno(UNO, l.righe.reduce((s, r) => piu(s, r.f), ZERO));
  const di = (chi) => l.righe.find((r) => r.chi === chi);
  if (scopo === 'coniuge') {
    const c = di('coniuge');
    if (!c) return null;
    const q = piu(c.f, disp);
    return { quota: scrivi(q), valore: valore(q), parole: aParole(q), legittima: c.totale, legittima_parole: c.totale_parole };
  }
  if (scopo === 'figlio') {
    const x = di('figli');
    if (!x) return null;
    const q = piu(diviso(x.f, x.persone), disp);
    return { quota: scrivi(q), valore: valore(q), parole: aParole(q), legittima: x.ciascuno };
  }
  if (scopo === 'convivente' || scopo === 'terzi') return { quota: scrivi(disp), valore: valore(disp), parole: aParole(disp), legittima: null };
  return null;
}

// ---------- la valutazione ----------

const minuscola = (t) => t.charAt(0).toLowerCase() + t.slice(1);
/** «il coniuge» → «al coniuge», «i figli» → «ai figli», «la parte…» → «alla parte…». */
export const aChi = (nome) => nome.replace(/^il /, 'al ').replace(/^i /, 'ai ').replace(/^la /, 'alla ').replace(/^l'/, "all'");
/** «di» davanti alla quota: «di un quarto», «della metà». */
export const diQuota = (parole) => (parole.startsWith('la ') ? `della ${parole.slice(3)}` : `di ${parole}`);
const elenco = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} e ${xs[xs.length - 1]}`);

/**
 * Valuta la situazione di chi vuole fare testamento.
 * @param {object} s coppia (vedi COPPIA), figli, genitori (0-2), nonni, fratelli, unilaterali,
 *   patrimonio e donazioni (euro), casa (bool: casa della famiglia tua o in comune), scopo (vedi SCOPI),
 *   lascito (euro che vuoi lasciare per quello scopo), gia_testamento, figli_minori, polizze,
 *   cointestati, impresa, estero, esecutore (bool), forma 'olografo' | 'pubblico' | 'non_so'
 */
export function valutaTestamento(s = {}) {
  const f = famiglia(s);
  const usate = new Set(['testamento']);
  const usa = (...ids) => ids.forEach((id) => R[id] && usate.add(id));
  const e = { verificato: VERIFICATO, verdetto: null, famiglia: f, legittima: null, senza: null, confronto: [], esempio: null, scelta: null, voci: [], forme: [], nullita: [], conservare: [], avvisi: [], collegamenti: [], documento: null, fonti: [] };
  const voce = (esito, titolo, spiegazione, dato, fonte) => { e.voci.push({ esito, titolo, spiegazione, ...(dato ? { dato } : {}), ...(fonte ? { fonte: { titolo: R[fonte].norma.titolo, url: R[fonte].norma.url } } : {}) }); if (fonte) usa(fonte); };

  // ---------- quote ----------
  const l = legittima(f);
  const st = senzaTestamento(f);
  e.legittima = l;
  e.senza = st;
  l.fonti.forEach((id) => usa(id));
  st.fonti.forEach((id) => usa(id));
  const DOMANDA = { coppia: 'Sei sposato, in unione civile, convivente o solo?', figli: 'Quanti figli hai?', genitori: 'Sono vivi i tuoi genitori?', fratelli: 'Quanti fratelli e sorelle hai?' };
  const SPIEGA = { coppia: 'Il coniuge e la parte dell\'unione civile hanno la legittima; il convivente no.', figli: 'Conta anche un figlio morto che ha lasciato figli: i suoi figli prendono il suo posto. Scrivi 0 se non ne hai.', genitori: 'Senza figli, i genitori hanno la legittima.', fratelli: 'Non hanno la legittima, ma senza testamento ereditano se non ci sono figli.' };
  for (const id of new Set([...l.mancano, ...st.mancano])) voce('dato', DOMANDA[id], SPIEGA[id], id);

  // il confronto persona per persona
  if (!l.mancano.length && !st.mancano.length) {
    const chiavi = [...new Set([...l.righe.map((r) => r.chi), ...st.righe.map((r) => r.chi)])];
    for (const chi of chiavi) {
      const a = l.righe.find((r) => r.chi === chi), b = st.righe.find((r) => r.chi === chi);
      const x = a || b;
      e.confronto.push({ chi, nome: x.nome, persone: x.persone, legittima: a ? a.totale : '0', legittima_ciascuno: a ? a.ciascuno : null, legittima_valore: a ? a.quota_totale : 0, senza: b ? b.totale : '0', senza_ciascuno: b ? b.ciascuno : null, senza_valore: b ? b.quota_totale : 0 });
    }
    if (['convivente', 'addebito', 'divorziato'].includes(f.coppia)) {
      const nome = { convivente: 'il convivente', addebito: 'il coniuge con separazione addebitata', divorziato: 'l\'ex coniuge' }[f.coppia];
      e.confronto.push({ chi: 'partner', nome, persone: 1, legittima: '0', legittima_ciascuno: null, legittima_valore: 0, senza: '0', senza_ciascuno: null, senza_valore: 0 });
    }
  }

  // l'esempio in euro
  const patrimonio = pos(s.patrimonio);
  if (patrimonio !== null && !l.mancano.length && !st.mancano.length) {
    e.esempio = esempioInEuro(f, patrimonio, s.donazioni);
    usa('massa');
    const byChi = (xs, chi) => xs.find((r) => r.chi === chi);
    for (const c of e.confronto) {
      const a = byChi(e.esempio.legittima, c.chi), b = byChi(e.esempio.senza, c.chi);
      c.euro_legittima = a ? a.euro_totale : 0;
      c.euro_legittima_ciascuno = a ? a.euro_ciascuno : null;
      c.euro_senza = b ? b.euro_totale : 0;
      c.euro_senza_ciascuno = b ? b.euro_ciascuno : null;
    }
  } else if (patrimonio === null && !l.mancano.length) {
    voce('dato', 'Quanto vale, più o meno, il tuo patrimonio?', 'Case, conti, titoli, meno i debiti. Basta una cifra tonda: serve per l\'esempio in euro.', 'patrimonio');
  }

  // ---------- la coppia ----------
  if (f.coppia === 'convivente') {
    usa('conviventi');
    voce('forse', 'Il tuo convivente non eredita senza testamento', `${R.conviventi.testo}${l.disponibile ? ` Con la tua famiglia puoi lasciargli al massimo ${l.disponibile_parole} del patrimonio.` : ''}`, null, 'conviventi');
  } else if (f.coppia === 'unione_civile') {
    voce('si', 'L\'unione civile vale come il matrimonio', R.unione_civile.testo, null, 'unione_civile');
  } else if (f.coppia === 'separato') {
    voce('si', 'Il coniuge separato senza addebito resta erede', R.separato.testo, null, 'separato');
  } else if (f.coppia === 'addebito') {
    voce('forse', 'Il coniuge con separazione addebitata non è erede', R.separato.testo, null, 'separato');
  } else if (f.coppia === 'divorziato') {
    voce('info', 'L\'ex coniuge divorziato non è erede né legittimario', 'Il codice civile riserva la legittima al coniuge: dopo il divorzio l\'ex coniuge non lo è più. Se vuoi lasciargli qualcosa, scrivilo nel testamento, nei limiti della quota disponibile.', null, 'legittimari');
  }
  if (f.coniuge && s.casa === true) voce('info', 'La casa della famiglia: al coniuge il diritto di abitarci', R.abitazione_coniuge.testo, null, 'abitazione_coniuge');
  if (!l.mancano.length && !l.righe.length) {
    voce('si', 'Nessuno ha diritto alla legittima', `${f.fratelli || f.unilaterali ? 'I fratelli e le sorelle non sono legittimari: ' : ''}puoi lasciare tutto a chi vuoi.${st.residuo ? ' Senza testamento andrebbe ai parenti fino al sesto grado e, se non ce ne sono, allo Stato.' : ''}`, null, 'legittimari');
  }

  // ---------- lo scopo ----------
  const scopo = SCOPI[s.scopo] ? s.scopo : null;
  if (scopo && !l.mancano.length) {
    const m = massimo(f, scopo);
    const lascito = pos(s.lascito);
    const massa = e.esempio ? e.esempio.massa : null;
    const sc = { scopo, titolo: SCOPI[scopo], massimo: m, massimo_euro: m && massa !== null ? Math.round(massa * m.valore) : null, lascito, esito: null, testo: '' };
    if (scopo === 'coniuge') {
      if (!f.coniuge) sc.testo = 'Non hai indicato un coniuge o una parte dell\'unione civile: rispondi alla domanda sulla coppia.';
      else sc.testo = `Al coniuge puoi lasciare la sua legittima (${m.legittima_parole}) più tutta la quota disponibile: in tutto ${m.parole} del patrimonio.${f.figli > 0 ? ' Ai figli resta la loro legittima.' : ''} In più ha il diritto di abitare nella casa della famiglia.`;
      usa('abitazione_coniuge');
    } else if (scopo === 'figlio') {
      if (!(f.figli > 0)) sc.testo = 'Non hai indicato figli: rispondi alla domanda sui figli.';
      else sc.testo = f.figli === 1 ? `Con un figlio solo puoi lasciargli la sua legittima più la disponibile: ${m.parole} del patrimonio.` : `A un figlio puoi lasciare la sua parte di legittima (${m.legittima}) più tutta la disponibile: in tutto ${m.parole} del patrimonio. Agli altri figli resta la loro legittima.`;
    } else if (scopo === 'convivente') {
      usa('conviventi');
      sc.testo = m.valore >= 1 ? 'Nessuno ha diritto alla legittima: puoi lasciare tutto al tuo convivente, ma solo con il testamento.' : `Al convivente puoi lasciare al massimo la quota disponibile: ${m.parole} del patrimonio. Senza testamento non riceve niente.`;
    } else if (scopo === 'terzi') {
      sc.testo = m.valore >= 1 ? 'Nessuno ha diritto alla legittima: puoi lasciare tutto a chi vuoi, anche a un ente.' : `A chi non è legittimario (un amico, un nipote, un ente) puoi lasciare al massimo la quota disponibile: ${m.parole} del patrimonio. Puoi farlo con un legato, cioè lasciando un bene preciso o una somma.`;
      usa('erede_legato', 'legato');
    } else if (scopo === 'dividere') {
      usa('divisione');
      sc.testo = `${R.divisione.testo} Le quote di ciascuno devono comunque rispettare la legittima.`;
    } else sc.testo = 'Qui sotto trovi, persona per persona, cosa succede senza testamento e quanto resta garantito a ciascuno se lo fai.';
    if (m && lascito !== null && massa !== null && m.valore < 1) {
      const max = Math.round(massa * m.valore);
      if (lascito <= max) {
        sc.esito = 'si';
        sc.testo += ` I ${eur(lascito)} che vuoi lasciare stanno dentro il limite di ${eur(max)}.`;
      } else {
        sc.esito = 'no';
        sc.testo += ` I ${eur(lascito)} che vuoi lasciare superano di ${eur(lascito - max)} il limite di ${eur(max)}: dopo la tua morte i legittimari potrebbero chiedere la riduzione. Il testamento resta valido, ma quella parte si può ridurre.`;
        usa('riduzione');
      }
    } else if (m && lascito !== null && massa === null) {
      sc.testo += ' Per controllare la cifra che vuoi lasciare indica il valore del patrimonio.';
    }
    e.scelta = sc;
  }
  if (l.righe.length) usa('riduzione', 'pesi', 'legato_sostituzione');

  // ---------- donazioni e altro ----------
  const donazioni = pos(s.donazioni) || 0;
  if (donazioni > 0) {
    voce('info', 'Le donazioni contano', `${R.massa.testo} ${R.collazione.testo}`, null, 'massa');
    usa('collazione', 'donazioni_terzi', 'riduzione', 'donazione');
    voce('info', 'Dal 18 dicembre 2025 chi compra un bene donato è più tutelato', R.donazioni_terzi.testo, null, 'donazioni_terzi');
  }
  if (s.gia_testamento === true) {
    usa('revocabile', 'revoca_espressa', 'posteriore', 'distruzione', 'sopravvenienza');
    voce('info', 'Hai già un testamento: puoi cambiarlo quando vuoi', `${R.revoca_espressa.testo} ${R.posteriore.testo} ${R.distruzione.testo}`, null, 'revoca_espressa');
    if (f.figli > 0) voce('forse', 'Se il testamento è di prima che nascessero i figli', R.sopravvenienza.testo, null, 'sopravvenienza');
  }
  if (s.figli_minori === true) voce('info', 'Puoi indicare un tutore per i figli minorenni', R.tutore.testo, null, 'tutore');
  if (s.polizze === true) { usa('polizza_premi'); voce('forse', 'La polizza vita segue il beneficiario, non il testamento', `${R.polizza.testo} ${R.polizza_premi.testo}`, null, 'polizza'); }
  if (s.cointestati === true) voce('forse', 'Il conto cointestato non passa in automatico all\'altro intestatario', R.cointestati.testo, null, 'cointestati');
  if (s.impresa === true) voce('info', 'Per l\'impresa c\'è il patto di famiglia', `${R.patto_famiglia.testo} ${R.patti_successori.testo}`, null, 'patto_famiglia');
  if (s.estero === true) voce('forse', 'Vivi all\'estero o hai beni all\'estero', `${R.estero.testo} In questi casi parla con un notaio.`, null, 'estero');
  if (s.esecutore === true) { usa('esecutore_accetta', 'esecutore_compiti'); voce('info', 'Puoi nominare un esecutore testamentario', `${R.esecutore.testo} ${R.esecutore_compiti.testo}`, null, 'esecutore'); }

  // ---------- le forme e cosa rende nullo un olografo ----------
  usa('forme', 'olografo', 'pubblico', 'segreto', 'nullita_forma', 'segreto_olografo', 'rischi_olografo', 'capacita', 'congiuntivo');
  const fonte = (id) => ({ titolo: R[id].norma.titolo, url: R[id].norma.url });
  e.forme = [
    { id: 'olografo', titolo: 'Olografo: lo scrivi tu, a mano', testo: R.olografo.testo, pro: 'Lo scrivi da solo, quando vuoi, e lo rifai se cambi idea.', contro: R.rischi_olografo.testo.split('. ')[0] + '.', fonte: fonte('olografo'), scelta: s.forma === 'olografo' },
    { id: 'pubblico', titolo: 'Pubblico: dal notaio, con due testimoni', testo: R.pubblico.testo, pro: 'Lo custodisce il notaio e viene iscritto nel Registro generale dei testamenti.', contro: 'Serve un notaio e due testimoni; il compenso lo chiedi al notaio prima.', fonte: fonte('pubblico'), scelta: s.forma === 'pubblico' },
    { id: 'segreto', titolo: 'Segreto: lo consegni chiuso al notaio', testo: R.segreto.testo, pro: 'Il contenuto resta riservato anche al notaio.', contro: 'Ha formalità complicate ed è poco usato.', fonte: fonte('segreto'), scelta: false },
  ];
  e.nullita = [
    { esito: 'no', testo: 'Scritto al computer, stampato, dettato o scritto da un altro, anche solo in parte: è nullo.', fonte: fonte('nullita_forma') },
    { esito: 'no', testo: 'Senza la tua firma: è nullo. La firma va alla fine di quello che hai scritto.', fonte: fonte('nullita_forma') },
    { esito: 'forse', testo: 'Senza la data completa (giorno, mese e anno): si può annullare su richiesta di chi ha interesse.', fonte: fonte('nullita_forma') },
    { esito: 'no', testo: 'Scritto in due nello stesso foglio (per esempio marito e moglie insieme): non è permesso. Ognuno fa il suo.', fonte: fonte('congiuntivo') },
    { esito: 'no', testo: 'Una fotocopia o una foto non bastano: serve l\'originale scritto a mano.', fonte: fonte('olografo') },
    { esito: 'forse', testo: 'Se lo scrivi quando non sei capace di intendere e di volere, anche solo per poco, si può impugnare.', fonte: fonte('capacita') },
    { esito: 'no', testo: 'Un accordo con un futuro erede su chi avrà i tuoi beni, o la sua rinuncia in anticipo, è nullo.', fonte: fonte('patti_successori') },
  ];
  usa('patti_successori');

  // ---------- conservarlo ----------
  usa('ritiro', 'pubblicazione', 'registro', 'deposito_fiduciario', 'revoca_espressa', 'distruzione');
  e.conservare = [
    { titolo: 'A casa, in un posto sicuro', testo: 'Dillo a una persona di fiducia: se nessuno lo trova, è come non averlo fatto. Un olografo distrutto o strappato da te si considera revocato.', fonte: fonte('distruzione') },
    { titolo: 'In deposito da un notaio', testo: `Con un verbale di deposito formale il notaio lo iscrive nel Registro generale dei testamenti; puoi ritirarlo quando vuoi. ${R.deposito_fiduciario.testo}`, fonte: fonte('registro') },
    { titolo: 'Il Registro generale dei testamenti', testo: R.registro.testo, fonte: fonte('registro') },
    { titolo: 'Dopo la morte', testo: R.pubblicazione.testo, fonte: fonte('pubblicazione') },
  ];

  // ---------- il documento ----------
  e.documento = s.forma === 'pubblico' ? 'notaio' : 'olografo';
  e.collegamenti.push({ strumento: 'eredita', titolo: 'Un\'eredità: cosa fare e entro quando', testo: 'Se devi gestire l\'eredità di un familiare: scadenze, accettare o rinunciare, dichiarazione di successione e imposte.' });

  // ---------- 2027 ----------
  e.avvisi.push('Dal 1° gennaio 2027 le imposte di successione passano nel nuovo testo unico (d.lgs. 123/2025): cambiano le norme fiscali, non le regole del codice civile su testamento, legittima e quote che trovi qui.');

  e.verdetto = verdetto(e, f, l, st);
  return chiudi(e, usate);
}

function verdetto(e, f, l, st) {
  if (l.mancano.length || st.mancano.length) return { tono: 'dato', titolo: 'Inizia dalla tua famiglia', testo: 'Dimmi se sei sposato, in unione civile o convivente, quanti figli hai e, se non ne hai, se ci sono genitori e fratelli: calcolo cosa puoi decidere tu e cosa riserva la legge.' };
  const senza = st.righe.length ? `Senza testamento: ${elenco(st.righe.map((r) => (r.totale === 'tutto' ? `tutto ${aChi(r.nome)}` : `${r.nome} ${r.totale_parole}`)))}.` : 'Senza testamento andrebbe ai parenti fino al sesto grado e, se non ce ne sono, allo Stato.';
  if (e.scelta?.esito === 'no') return { tono: 'forse', titolo: 'Quello che vuoi lasciare supera la quota disponibile', testo: e.scelta.testo };
  if (!l.righe.length) return { tono: 'si', titolo: 'Puoi decidere di tutto il tuo patrimonio', testo: `Nessuno ha diritto alla legittima. ${senza}` };
  const euro = e.esempio ? ` Sul patrimonio che hai indicato sono circa ${eur(e.esempio.disponibile)}.` : '';
  return {
    tono: 'si',
    titolo: `Puoi decidere liberamente ${diQuota(l.disponibile_parole)} del patrimonio`,
    testo: `Il resto (${l.riservato_parole}) la legge lo riserva ${elenco(l.righe.map((r) => aChi(r.nome)))}, anche contro il testamento.${euro} ${senza}`,
  };
}

function chiudi(e, usate) {
  const fonti = [];
  for (const id of usate) {
    const r = R[id];
    if (!r) continue;
    fonti.push({ id, titolo: r.norma.titolo, url: r.norma.url });
    for (const x of r.fonti_extra || []) fonti.push({ id: id + '_extra', titolo: x.titolo, url: x.url });
  }
  e.fonti = [...new Map(fonti.map((f) => [f.titolo + f.url, f])).values()];
  e.collegamenti = [...new Map(e.collegamenti.map((c) => [c.strumento, c])).values()];
  return e;
}

// ---------- testo semplice ----------

const SEGNO = { si: 'Sì', forse: 'Attenzione', no: 'No', dato: 'Serve un dato', info: 'Da sapere' };

/** L'esito in testo semplice (per il server MCP e per chi copia). */
export function testo(e) {
  if (!e?.verdetto) return '';
  const righe = [e.verdetto.titolo, e.verdetto.testo];
  if (e.confronto.length) {
    righe.push('', 'Persona per persona (con testamento: il minimo garantito dalla legittima; senza testamento: la quota di legge):');
    for (const c of e.confronto) {
      const eu = (x, y) => (x === undefined ? '' : ` (${eur(x)}${y !== null && y !== undefined && c.persone > 1 ? `, ${eur(y)} ciascuno` : ''})`);
      righe.push(`- ${c.nome}${c.persone > 1 ? ` (${c.persone})` : ''}: con testamento almeno ${c.legittima}${eu(c.euro_legittima, c.euro_legittima_ciascuno)}; senza testamento ${c.senza}${eu(c.euro_senza, c.euro_senza_ciascuno)}`);
    }
    if (e.legittima?.disponibile) righe.push(`- quota disponibile, di cui decidi tu: ${e.legittima.disponibile}${e.esempio ? ` (${eur(e.esempio.disponibile)})` : ''}`);
    if (e.esempio?.donazioni) righe.push(`- calcolo su ${eur(e.esempio.massa)}: patrimonio ${eur(e.esempio.patrimonio)} più donazioni ${eur(e.esempio.donazioni)}`);
  }
  if (e.scelta) righe.push('', `${e.scelta.titolo}: ${e.scelta.testo}`);
  if (e.voci.length) righe.push('', 'Da sapere:', ...e.voci.map((v) => `- [${SEGNO[v.esito] || v.esito}] ${v.titolo}. ${v.spiegazione}`));
  righe.push('', 'Le forme del testamento:', ...e.forme.map((x) => `- ${x.titolo}. ${x.testo}`));
  righe.push('', 'Cosa rende nullo o attaccabile un testamento olografo:', ...e.nullita.map((x) => `- ${x.testo}`));
  righe.push('', 'Dove conservarlo:', ...e.conservare.map((x) => `- ${x.titolo}: ${x.testo}`));
  if (e.avvisi.length) righe.push('', ...e.avvisi);
  righe.push('', 'Per gestire l\'eredità di un familiare: strumento «Un\'eredità: cosa fare e entro quando».');
  if (e.fonti.length) righe.push('', `Fonti verificate il ${new Date(e.verificato + 'T12:00:00Z').toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}:`, ...e.fonti.map((f) => `- ${f.titolo}: ${f.url}`));
  righe.push('', 'Informazioni sulle regole, non un parere legale: il testamento lo scrivi e lo firmi tu. Per casi complessi (imprese, beni all\'estero, donazioni importanti) parla con un notaio.');
  return righe.join('\n');
}
