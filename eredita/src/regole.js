// Regole di «Un'eredità: cosa fare e entro quando». Funzioni pure, senza DOM: le usano
// la pagina, i test e il server MCP. Ogni soglia, termine e testo viene da
// eredita/dati/fonti.json (norme lette sul testo vigente di Normattiva il 5/12/2026,
// vedi scripts/eredita-dati.py). Dal 1/1/2027 le regole fiscali passano nel
// d.lgs. 123/2025 con gli stessi importi: l'esito lo dice.
//
//   valutaEredita(situazione, { oggi })  scadenze, accettare o rinunciare, quote, imposte, passi, fonti
//   quoteSenzaTestamento(famiglia)       chi eredita e quanto senza testamento (artt. 565-586 c.c.)
//   legittima(famiglia)                  le quote riservate se c'è un testamento (artt. 536-548 c.c.)
//   valoreCatastale(immobili)            valore degli immobili dalle rendite (art. 34 d.lgs. 346/1990)
//   calcolaImposta(dati)                 imposta di successione, ipotecaria e catastale, indicative
//   testo(esito)                         l'esito in testo semplice

import DATI from './dati/fonti.js';
import { data, iso, oggi as oggiDi, giorniTra, aggiungiGiorni } from './comune/date.js';

export const VERIFICATO = DATI.verificato;
const R = DATI.regole;

/** Le fonti: id → { titolo, url, testo }. */
export const FONTI = Object.fromEntries(Object.entries(R).map(([id, r]) => [id, { titolo: r.norma.titolo, url: r.norma.url, testo: r.testo }]));

export const LEGAMI = {
  coniuge: 'Coniuge o parte dell\'unione civile',
  figlio: 'Figlio o figlia',
  nipote_retta: 'Nipote: figlio o figlia di un figlio',
  genitore: 'Genitore o nonno',
  fratello: 'Fratello o sorella',
  parente: 'Altro parente fino al quarto grado (zio, cugino, nipote figlio di un fratello) o affine (suocero, genero, nuora, cognato)',
  altro: 'Nessuna parentela',
};

/** Categoria fiscale del legame (art. 7 d.lgs. 346/1990). */
const CATEGORIA = { coniuge: 'coniuge_retta', figlio: 'coniuge_retta', nipote_retta: 'coniuge_retta', genitore: 'coniuge_retta', fratello: 'fratelli', parente: 'parenti', altro: 'altri' };

// ---------- utilità ----------

const lungo = (d) => (d ? d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
const eur = (n) => Number(n).toLocaleString('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const tondo = (n) => Math.round(n * 100) / 100;

/** Numero da stringa o numero; accetta la virgola decimale. null se manca o non è valido. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  const n = Number(String(x).replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
const pos = (x) => { const n = num(x); return n !== null && n >= 0 ? n : null; };
const intero = (x) => { const n = pos(x); return n === null ? null : Math.floor(n); };

/** Aggiunge mesi «secondo il calendario comune»: 30 novembre + 3 mesi = 28 (o 29) febbraio. */
export function aggiungiMesi(d, n) {
  const x = data(d);
  if (!x) return null;
  const anno = x.getUTCFullYear(), mese = x.getUTCMonth() + n, giorno = x.getUTCDate();
  const ultimo = new Date(Date.UTC(anno, mese + 1, 0, 12)).getUTCDate();
  return new Date(Date.UTC(anno, mese, Math.min(giorno, ultimo), 12));
}

// ---------- frazioni (le quote si scrivono come le scrive il codice) ----------

const mcd = (a, b) => (b ? mcd(b, a % b) : Math.abs(a));
const fr = (n, d = 1) => { const g = mcd(n, d) || 1; return { n: n / g, d: d / g }; };
const piu = (a, b) => fr(a.n * b.d + b.n * a.d, a.d * b.d);
const meno = (a, b) => fr(a.n * b.d - b.n * a.d, a.d * b.d);
const per = (a, k) => fr(a.n * k, a.d);
const diviso = (a, k) => fr(a.n, a.d * k);
const scrivi = (f) => (f.n === 0 ? '0' : f.d === 1 ? String(f.n) : `${f.n}/${f.d}`);
const valore = (f) => f.n / f.d;
const maggiore = (a, b) => (valore(a) >= valore(b) ? a : b);
const UNO = fr(1);

const NOMI = { coniuge: ['il coniuge', 'il coniuge'], figli: ['il figlio', 'i figli'], genitori: ['il genitore', 'i genitori'], fratelli: ['il fratello o la sorella', 'i fratelli e le sorelle'] };
const riga = (chi, persone, totale) => ({ chi, nome: NOMI[chi][persone > 1 ? 1 : 0], persone, totale: scrivi(totale), ciascuno: scrivi(diviso(totale, persone)), quota: valore(diviso(totale, persone)), quota_totale: valore(totale) });

/** Legge la famiglia di chi è morto dalle risposte. */
function famiglia(f = {}) {
  return {
    coniuge: f.coniuge === true,
    figli: intero(f.figli),
    genitori: intero(f.genitori),
    fratelli: intero(f.fratelli),
    figli_premorti: f.figli_premorti === true,
    fratelli_unilaterali: f.fratelli_unilaterali === true,
    nonni: f.nonni === true,
    rinunce: f.rinunce === true,
  };
}

/**
 * Chi eredita e quanto senza testamento, per i casi comuni.
 * @param {object} f { coniuge: bool, figli: n, genitori: 0-2, fratelli: n (germani),
 *   figli_premorti, fratelli_unilaterali, nonni, rinunce: bool }
 * @returns {{ righe, complesso: boolean, motivi: string[], fonti: string[], mancano: string[] }}
 */
export function quoteSenzaTestamento(fIn = {}) {
  const f = famiglia(fIn);
  const motivi = [];
  const mancano = [];
  const fonti = ['legittima_ordine'];
  if (f.figli === null) mancano.push('figli');
  if (f.figli === 0 && f.genitori === null) mancano.push('genitori');
  if (f.figli === 0 && f.fratelli === null) mancano.push('fratelli');
  if (f.figli_premorti) motivi.push('Un figlio è morto prima lasciando dei figli: i nipoti subentrano al suo posto (rappresentazione) e la quota si divide per rami.');
  if (f.fratelli_unilaterali) motivi.push('Ci sono fratelli o sorelle con un solo genitore in comune: hanno la metà della quota degli altri.');
  if (f.rinunce) motivi.push('Qualcuno ha già rinunciato: la sua parte va ai suoi discendenti o agli altri eredi, e le quote cambiano.');
  if (mancano.length) return { righe: [], complesso: false, motivi, fonti, mancano };
  const righe = [];
  if (f.figli > 0) {
    if (f.coniuge) {
      const c = f.figli === 1 ? fr(1, 2) : fr(1, 3);
      righe.push(riga('coniuge', 1, c), riga('figli', f.figli, meno(UNO, c)));
      fonti.push('coniuge_figli');
    } else {
      righe.push(riga('figli', f.figli, UNO));
      fonti.push('solo_figli');
    }
  } else if (f.coniuge) {
    if (!f.genitori && !f.fratelli) {
      if (f.nonni) motivi.push('Senza genitori ma con nonni vivi: con il coniuge concorrono gli altri ascendenti.');
      righe.push(riga('coniuge', 1, UNO));
      fonti.push('solo_coniuge');
    } else {
      const resto = fr(1, 3);
      righe.push(riga('coniuge', 1, fr(2, 3)));
      if (f.genitori && f.fratelli) {
        righe.push(riga('genitori', f.genitori, fr(1, 4)), riga('fratelli', f.fratelli, meno(resto, fr(1, 4))));
      } else if (f.genitori) righe.push(riga('genitori', f.genitori, resto));
      else righe.push(riga('fratelli', f.fratelli, resto));
      fonti.push('coniuge_ascendenti_fratelli');
    }
  } else if (f.genitori || f.fratelli) {
    if (f.genitori && f.fratelli) {
      const g = maggiore(fr(f.genitori, f.genitori + f.fratelli), fr(1, 2));
      righe.push(riga('genitori', f.genitori, g), riga('fratelli', f.fratelli, meno(UNO, g)));
      fonti.push('genitori_fratelli');
    } else if (f.genitori) {
      righe.push(riga('genitori', f.genitori, UNO));
      fonti.push('solo_genitori');
    } else {
      righe.push(riga('fratelli', f.fratelli, UNO));
      fonti.push('solo_fratelli');
    }
  } else {
    motivi.push(f.nonni ? 'Senza coniuge, figli, genitori, fratelli: l\'eredità va ai nonni, divisa tra la linea del padre e quella della madre.' : 'Senza coniuge, figli, genitori, fratelli né nonni: l\'eredità va ai parenti più vicini fino al sesto grado e, se non ce ne sono, allo Stato.');
    fonti.push(f.nonni ? 'altri_ascendenti' : 'legittima_ordine');
  }
  if (motivi.length) fonti.push('rappresentazione');
  return { righe, complesso: motivi.length > 0, motivi, fonti, mancano };
}

/**
 * Le quote riservate dalla legge (legittima) quando c'è un testamento.
 * @returns {{ righe, disponibile: string, disponibile_valore: number, complesso, motivi, fonti, mancano }}
 */
export function legittima(fIn = {}) {
  const f = famiglia(fIn);
  const motivi = [];
  const mancano = [];
  const fonti = ['legittimari'];
  if (f.figli === null) mancano.push('figli');
  if (f.figli === 0 && f.genitori === null) mancano.push('genitori');
  if (f.figli_premorti) motivi.push('Un figlio è morto prima lasciando dei figli: i nipoti hanno gli stessi diritti del figlio, divisi per rami.');
  if (mancano.length) return { righe: [], disponibile: null, disponibile_valore: null, complesso: false, motivi, fonti, mancano };
  const righe = [];
  if (f.figli > 0) {
    if (f.coniuge) {
      if (f.figli === 1) righe.push(riga('coniuge', 1, fr(1, 3)), riga('figli', 1, fr(1, 3)));
      else righe.push(riga('coniuge', 1, fr(1, 4)), riga('figli', f.figli, fr(1, 2)));
      fonti.push('legittima_coniuge_figli');
    } else {
      righe.push(riga('figli', f.figli, f.figli === 1 ? fr(1, 2) : fr(2, 3)));
      fonti.push('legittima_figli');
    }
  } else if (f.coniuge && f.genitori) {
    righe.push(riga('coniuge', 1, fr(1, 2)), riga('genitori', f.genitori, fr(1, 4)));
    fonti.push('legittima_coniuge_ascendenti');
  } else if (f.coniuge) {
    righe.push(riga('coniuge', 1, fr(1, 2)));
    fonti.push('legittima_coniuge');
  } else if (f.genitori) {
    righe.push(riga('genitori', f.genitori, fr(1, 3)));
    fonti.push('legittima_ascendenti');
  } else if (f.nonni) {
    motivi.push('Senza figli e genitori ma con nonni vivi: agli ascendenti è riservato un terzo, diviso secondo le linee.');
    fonti.push('legittima_ascendenti');
  }
  if (f.coniuge) fonti.push('legittima_coniuge');
  const riservato = righe.reduce((s, r) => piu(s, fr(Math.round(r.quota_totale * 12), 12)), fr(0));
  const disp = meno(UNO, riservato);
  return { righe, disponibile: scrivi(disp), disponibile_valore: valore(disp), complesso: motivi.length > 0, motivi, fonti: [...new Set(fonti)], mancano };
}

// ---------- valori e imposte ----------

const VC = R.valore_catastale;
const VOCI_IMMOBILI = [
  ['rendita_prima_casa', 'Prima casa (requisiti di almeno un erede)', 'prima_casa'],
  ['rendita_abitazioni', 'Abitazioni, box, cantine (gruppi A e C, tranne A/10 e C/1)', 'abitazioni'],
  ['rendita_b', 'Gruppo B (collegi, uffici pubblici…)', 'gruppo_b'],
  ['rendita_uffici', 'Uffici A/10 e gruppo D', 'uffici'],
  ['rendita_negozi', 'Negozi C/1 e gruppo E', 'negozi'],
];

/**
 * Valore catastale degli immobili (art. 34, comma 5, d.lgs. 346/1990): non rettificabile se dichiarato.
 * @param {object} r rendite in euro: rendita_prima_casa, rendita_abitazioni, rendita_b, rendita_uffici,
 *   rendita_negozi; reddito_dominicale dei terreni non edificabili
 */
export function valoreCatastale(r = {}) {
  const voci = [];
  for (const [campo, etichetta, chiave] of VOCI_IMMOBILI) {
    const rendita = pos(r[campo]);
    if (!rendita) continue;
    const m = VC.moltiplicatori[chiave];
    voci.push({ campo, etichetta, rendita, moltiplicatore: m, valore: tondo(rendita * (1 + VC.rivalutazione_rendita) * m), prima_casa: chiave === 'prima_casa' });
  }
  const rd = pos(r.reddito_dominicale);
  if (rd) voci.push({ campo: 'reddito_dominicale', etichetta: 'Terreni non edificabili (reddito dominicale)', rendita: rd, moltiplicatore: VC.moltiplicatori.terreni, valore: tondo(rd * (1 + VC.rivalutazione_dominicale) * VC.moltiplicatori.terreni), prima_casa: false });
  const totale = tondo(voci.reduce((s, v) => s + v.valore, 0));
  const prima = tondo(voci.filter((v) => v.prima_casa).reduce((s, v) => s + v.valore, 0));
  return { voci, totale, prima_casa: prima, altri: tondo(totale - prima) };
}

/** Imposta di successione di un erede sul valore della sua quota (art. 7). */
export function impostaErede(valoreQuota, legame, { disabile = false } = {}) {
  const a = R.aliquote;
  const cat = CATEGORIA[legame] || 'altri';
  const aliquota = a.aliquote[cat];
  let franchigia = cat === 'coniuge_retta' ? a.franchigie.coniuge_retta : cat === 'fratelli' ? a.franchigie.fratelli : 0;
  if (disabile) franchigia = a.franchigie.disabile;
  const imponibile = Math.max(0, valoreQuota - franchigia);
  const imposta = Math.round(imponibile * aliquota);
  return { categoria: cat, aliquota, franchigia, imponibile: tondo(imponibile), imposta: imposta <= 10 ? 0 : imposta };
}

/** Imposte ipotecaria e catastale sugli immobili (2% e 1%, minimo 200; prima casa 200 + 200). */
export function impostePerImmobili(valoreAltri, valorePrimaCasa) {
  const ip = R.ipotecaria, pc = R.prima_casa;
  const prop = (aliq) => (valoreAltri > 0 ? Math.max(ip.minimo, Math.round(valoreAltri * aliq)) : 0);
  const fissa = valorePrimaCasa > 0 ? pc.fissa : 0;
  const ipotecaria = prop(ip.ipotecaria) + fissa;
  const catastale = prop(ip.catastale) + fissa;
  return { ipotecaria, catastale, totale: ipotecaria + catastale };
}

const LEGAME_DI = { coniuge: 'coniuge', figli: 'figlio', genitori: 'genitore', fratelli: 'fratello' };

/**
 * Calcolo indicativo: valore dell'eredità, imposta per erede, ipotecaria e catastale.
 * @param {object} d rendite (vedi valoreCatastale), altri_beni, debiti_importo, spese_funerarie,
 *   spese_mediche (euro); quote: righe di quoteSenzaTestamento (facoltative); legame, quota_percento,
 *   disabile_grave (di chi usa lo strumento)
 */
export function calcolaImposta(d = {}) {
  const imm = valoreCatastale(d);
  const altri = pos(d.altri_beni) || 0;
  const attivo = tondo(imm.totale + altri);
  const funerale = Math.min(pos(d.spese_funerarie) || 0, R.spese_deducibili.massimo_funerale);
  const passivo = tondo((pos(d.debiti_importo) || 0) + funerale + (pos(d.spese_mediche) || 0));
  const netto = tondo(Math.max(0, attivo - passivo));
  const eredi = (d.quote || []).map((q) => {
    const valoreQuota = tondo(netto * q.quota);
    const tu = Boolean(d.legame) && LEGAME_DI[q.chi] === d.legame;
    const i = impostaErede(valoreQuota, LEGAME_DI[q.chi], { disabile: tu && d.disabile_grave === true });
    return { chi: q.chi, nome: q.nome, persone: q.persone, ciascuno: q.ciascuno, valore: valoreQuota, ...i, tu };
  });
  let tua = eredi.find((e) => e.tu) || null;
  const qp = pos(d.quota_percento);
  if (qp !== null && qp <= 100 && d.legame) {
    const valoreQuota = tondo((netto * qp) / 100);
    tua = { chi: 'tu', nome: 'la tua quota', persone: 1, ciascuno: `${qp}%`, valore: valoreQuota, ...impostaErede(valoreQuota, d.legame, { disabile: d.disabile_grave === true }), tu: true };
  }
  const ipocat = imm.totale > 0 ? impostePerImmobili(imm.altri, imm.prima_casa) : { ipotecaria: 0, catastale: 0, totale: 0 };
  const rateabile = tua && tua.imposta >= R.rate.minimo_rate ? (tua.imposta > R.rate.soglia_12_rate ? 12 : 8) : 0;
  return { immobili: imm, altri_beni: altri, attivo, passivo, funerale_dedotto: funerale, netto, eredi, tua, ipocatastali: ipocat, rate: rateabile };
}

// ---------- la valutazione ----------

function nuovoEsito(oggi) {
  return { verificato: VERIFICATO, oggi: iso(oggi), verdetto: null, scadenze: [], voci: [], scelte: [], quote: null, dichiarazione: null, calcolo: null, passi: [], documenti: [], professionista: [], collegamenti: [], lettere: [], avvisi: [], fonti: [] };
}

/**
 * Valuta un'eredità: scadenze, scelte, quote, imposte e passi.
 * @param {object} s la situazione:
 *   data_decesso 'AAAA-MM-GG'; legame (vedi LEGAMI); disabile_grave bool
 *   testamento 'si' | 'no' | 'non_so'; testamento_tipo 'olografo' | 'notaio' | 'non_so'
 *   coniuge bool; figli n; figli_premorti bool; genitori 0-2; nonni bool; fratelli n; fratelli_unilaterali bool; rinunce bool
 *   immobili, conti, veicoli, impresa, estero: bool; debiti: true | false | 'non_so'
 *   possesso bool (hai in mano beni dell'eredità); minori bool (minori o incapaci tra gli eredi)
 *   intenzione 'accettare' | 'rinunciare' | 'non_so'
 *   per il calcolo: prima_casa bool, rendita_prima_casa, rendita_abitazioni, rendita_b, rendita_uffici,
 *   rendita_negozi, reddito_dominicale, altri_beni, debiti_importo, spese_funerarie, spese_mediche, quota_percento
 * @param {{oggi?: string}} opz
 */
export function valutaEredita(s = {}, opz = {}) {
  const oggi = oggiDi(opz.oggi);
  const e = nuovoEsito(oggi);
  const usate = new Set(['apertura', 'acquisto']);
  const usa = (...ids) => ids.forEach((id) => R[id] && usate.add(id));
  const voce = (esito, titolo, spiegazione, dato, fonte) => { e.voci.push({ esito, titolo, spiegazione, ...(dato ? { dato } : {}) }); if (fonte) usa(fonte); };
  const scad = (id, d, titolo, testo, fonte, extra = {}) => {
    if (!d) return;
    const g = giorniTra(oggi, d);
    e.scadenze.push({ id, data: iso(d), titolo, testo, fonte, scaduta: g < 0, giorniMancanti: g, ...extra });
    usa(fonte);
  };
  const passo = (quando, titolo, testo, fonte, extra = {}) => { e.passi.push({ quando, titolo, testo, ...extra }); if (fonte) usa(fonte); };

  const morte = data(s.data_decesso);
  const legame = LEGAMI[s.legame] ? s.legame : null;
  const debiti = s.debiti === true ? true : s.debiti === false ? false : s.debiti === 'non_so' ? 'non_so' : null;
  const possesso = s.possesso === true ? true : s.possesso === false ? false : null;
  const intenzione = ['accettare', 'rinunciare', 'non_so'].includes(s.intenzione) ? s.intenzione : null;
  const testamento = ['si', 'no', 'non_so'].includes(s.testamento) ? s.testamento : null;

  if (morte && morte > oggi) { e.verdetto = { tono: 'dato', titolo: 'La data del decesso è nel futuro', testo: 'Controlla la data: i termini partono dal giorno della morte.' }; return chiudi(e, usate); }
  if (!morte) voce('dato', 'Quando è morta la persona?', 'Da quel giorno partono tutti i termini: tre mesi per chi ha in mano beni, dodici mesi per la dichiarazione di successione, dieci anni per accettare.', 'data_decesso');
  if (!legame) voce('dato', 'Che legame avevi con chi è morto?', 'Cambiano le quote e l\'imposta di successione.', 'legame');
  if (possesso === null) voce('dato', 'Hai in mano beni dell\'eredità?', 'Per esempio vivi nella sua casa, hai le chiavi, l\'auto, i soldi o i documenti dei conti. Se sì, i termini per decidere sono molto più brevi: tre mesi.', 'possesso');
  if (!intenzione) voce('dato', 'Vuoi accettare o rinunciare?', 'Se non lo sai ancora va bene: ti mostriamo cosa comporta ogni scelta e fino a quando puoi decidere.', 'intenzione');

  const tre = morte ? aggiungiMesi(morte, R.possesso_3_mesi.mesi) : null;
  const dodici = morte ? aggiungiMesi(morte, R.termine_12_mesi.mesi) : null;
  const pagamento = dodici ? aggiungiGiorni(dodici, R.pagamento_90.giorni) : null;
  const dieci = morte ? aggiungiMesi(morte, R.prescrizione_10.anni * 12) : null;
  const trePassati = tre ? oggi > tre : false;
  const minori = s.minori === true;

  // ---------- accettare o rinunciare ----------
  usa('poteri_chiamato');
  const sc = (titolo, testo, fonte, tono = 'info') => { e.scelte.push({ titolo, testo, fonte: FONTI[fonte] ? { titolo: FONTI[fonte].titolo, url: FONTI[fonte].url } : null, tono }); usa(fonte); };
  sc('Accettare in modo espresso', R.accettazione_espressa.testo, 'accettazione_espressa');
  sc('Accettare in modo tacito', R.accettazione_tacita.testo, 'accettazione_tacita');
  sc('Accettare con beneficio d\'inventario', `${R.beneficio_forma.testo} ${R.beneficio_effetti.testo}`, 'beneficio_forma', debiti !== false ? 'consigliata' : 'info');
  usa('beneficio_effetti');
  sc('Rinunciare', `${R.rinuncia_forma.testo} ${R.rinuncia_effetti.testo} ${R.rinuncia_revoca.testo}`, 'rinuncia_forma', intenzione === 'rinunciare' ? 'scelta' : 'info');
  usa('rinuncia_effetti', 'rinuncia_revoca');

  if (possesso === true) {
    usa('possesso_3_mesi');
    if (tre) {
      const testoTre = intenzione === 'accettare' && debiti === false
        ? 'Se non fai l\'inventario entro questa data, la legge ti considera erede puro e semplice: rispondi anche dei debiti con i tuoi beni.'
        : 'Entro questa data: dichiarazione di rinuncia oppure inventario (con beneficio d\'inventario) davanti a un notaio o al cancelliere del tribunale. Se l\'inventario è cominciato ma non finito, chiedi una proroga al tribunale prima della scadenza.';
      scad('tre_mesi', tre, 'Ultimo giorno per l\'inventario (o per rinunciare) di chi ha in mano beni', testoTre, 'possesso_3_mesi', { importante: intenzione !== 'accettare' || debiti !== false });
    }
    if (trePassati) {
      voce('no', 'Sono passati più di tre mesi dalla morte', `${R.possesso_3_mesi.testo} Se hai saputo dell'eredità dopo, i tre mesi partono da quando l'hai saputo. Se l'inventario è cominciato in tempo, conta la proroga.`, null, 'possesso_3_mesi');
    } else if (tre) {
      voce('forse', 'Hai in mano beni: hai tre mesi, non dieci anni', R.possesso_3_mesi.testo, null, 'possesso_3_mesi');
    }
    if (intenzione === 'rinunciare') voce('forse', 'Per rinunciare non usare i beni dell\'eredità', `${R.sottrazione.testo} Puoi solo custodire i beni: ${R.poteri_chiamato.testo}`, null, 'sottrazione');
  } else if (possesso === false) {
    usa('non_possesso', 'prescrizione_10', 'actio_interrogatoria');
    voce('si', 'Non hai in mano beni: per decidere hai fino a dieci anni', `${R.non_possesso.testo} ${R.actio_interrogatoria.testo}`, null, 'non_possesso');
  }
  if (dieci) scad('dieci_anni', dieci, 'Si prescrive il diritto di accettare l\'eredità', `${R.prescrizione_10.testo} Prima di allora un giudice può fissarti un termine più breve se qualcuno lo chiede.`, 'prescrizione_10');

  if (debiti === true) voce('forse', 'Ci sono debiti', `${R.beneficio_effetti.testo} Chi accetta senza beneficio risponde dei debiti dell'eredità anche con i propri beni, per la sua quota. Chi rinuncia non risponde di nulla.`, null, 'beneficio_effetti');
  else if (debiti === 'non_so') voce('forse', 'Non sai se ci sono debiti', `Finché non lo sai, il beneficio d'inventario è il modo che la legge prevede per non rischiare i tuoi beni. ${R.beneficio_effetti.testo} Puoi chiedere alla banca i movimenti degli ultimi dieci anni.`, null, 'beneficio_effetti');
  else if (debiti === null) voce('dato', 'Ci sono debiti conosciuti?', 'Mutui, prestiti, carte di credito, tasse non pagate, bollette arretrate, fideiussioni.', 'debiti');

  if (intenzione === 'rinunciare') {
    usa('rinuncia_forma', 'rinuncia_creditori', 'esonero_rinuncia', 'rappresentazione');
    voce('forse', 'Se rinunci, al tuo posto possono subentrare i tuoi figli', `${R.rappresentazione.testo} Anche loro dovranno decidere: se sono minori serve l'autorizzazione del giudice tutelare (o del notaio).`, null, 'rappresentazione');
    voce('si', 'Con la rinuncia non presenti la dichiarazione di successione', R.esonero_rinuncia.testo, null, 'esonero_rinuncia');
    passo(possesso ? 'tre_mesi' : 'subito', 'Firma la rinuncia', `${R.rinuncia_forma.testo} Serve un documento d'identità e il certificato di morte. ${R.rinuncia_creditori.testo}`, 'rinuncia_forma', { dove: 'Notaio, oppure cancelleria della volontaria giurisdizione del tribunale dell\'ultimo domicilio di chi è morto' });
  }

  // minori e incapaci
  if (minori) {
    usa('minori_beneficio', 'minori_autorizzazione', 'notaio_autorizza', 'incapaci_decadenza', 'amministrazione_sostegno');
    voce('forse', 'Tra gli eredi ci sono minori o persone incapaci', `${R.minori_beneficio.testo} ${R.minori_autorizzazione.testo} ${R.notaio_autorizza.testo} ${R.incapaci_decadenza.testo} ${R.amministrazione_sostegno.testo}`, null, 'minori_beneficio');
    passo('subito', 'Chiedi l\'autorizzazione per il minore o l\'incapace', 'Per accettare con beneficio d\'inventario o per rinunciare al posto del minore o dell\'interdetto serve l\'autorizzazione del giudice tutelare, oppure del notaio che riceve l\'atto. Per chi ha un amministratore di sostegno leggi il decreto di nomina.', 'minori_autorizzazione', { dove: 'Giudice tutelare del tribunale, oppure notaio' });
    e.professionista.push('Ci sono minori o incapaci tra gli eredi: serve un\'autorizzazione e l\'inventario si fa nelle forme di legge.');
  } else if (s.minori === undefined || s.minori === null) {
    voce('dato', 'Tra gli eredi ci sono minori o persone incapaci?', 'Per loro l\'eredità si accetta solo con beneficio d\'inventario e serve un\'autorizzazione.', 'minori');
  }

  // ---------- testamento ----------
  if (testamento === 'si') {
    if (s.testamento_tipo === 'olografo' || s.testamento_tipo === 'non_so' || !s.testamento_tipo) {
      usa('olografo');
      passo('subito', 'Porta il testamento a un notaio', R.olografo.testo, 'olografo', { dove: 'Un notaio a tua scelta' });
    } else passo('subito', 'Chiedi al notaio copia del testamento', 'Il testamento fatto dal notaio lo custodisce e lo pubblica il notaio stesso dopo la morte: chiedigliene copia.', 'olografo', { dove: 'Il notaio che ha ricevuto il testamento' });
  } else if (testamento === 'non_so') {
    voce('forse', 'Non sai se c\'è un testamento', 'Cerca tra le carte e chiedi a un notaio: se salta fuori un testamento, chi eredita e le quote possono cambiare.', null, 'olografo');
  } else if (!testamento) voce('dato', 'C\'è un testamento?', 'Senza testamento le quote le fissa la legge; con un testamento contano le sue disposizioni, nei limiti della legittima.', 'testamento');

  // ---------- quote ----------
  const fam = { coniuge: s.coniuge, figli: s.figli, genitori: s.genitori, fratelli: s.fratelli, figli_premorti: s.figli_premorti, fratelli_unilaterali: s.fratelli_unilaterali, nonni: s.nonni, rinunce: s.rinunce };
  let righeQuote = null;
  if (testamento === 'si') {
    const l = legittima(fam);
    e.quote = { tipo: 'legittima', ...l };
    l.fonti.forEach((id) => usa(id));
    if (l.complesso) e.professionista.push(...l.motivi);
    if (l.righe.length) voce('forse', 'Se il testamento lascia meno della legittima', 'Chi ha diritto alla legittima e riceve meno può chiedere la riduzione delle disposizioni: è una causa, serve un avvocato.', null, 'legittimari');
  } else if (testamento) {
    const q = quoteSenzaTestamento(fam);
    e.quote = { tipo: 'senza_testamento', ...q };
    q.fonti.forEach((id) => usa(id));
    if (q.complesso) e.professionista.push(...q.motivi);
    else righeQuote = q.righe;
    if (testamento === 'non_so' && q.righe.length) e.quote.avviso = 'Sono le quote senza testamento: valgono se non salta fuori un testamento.';
  }
  if (e.quote?.mancano?.length) e.quote.mancano.forEach((id) => voce('dato', { figli: 'Quanti figli aveva chi è morto?', genitori: 'Sono vivi i genitori di chi è morto?', fratelli: 'Quanti fratelli e sorelle aveva?' }[id], 'Servono per calcolare le quote.', id));
  // coerenza tra legame e famiglia
  if (legame === 'figlio' && intero(s.figli) === 0) voce('no', 'I numeri non tornano', 'Hai detto di essere figlio o figlia, ma hai indicato zero figli: conta anche te.', 'figli');
  if (legame === 'coniuge' && s.coniuge === false) voce('no', 'I numeri non tornano', 'Hai detto di essere il coniuge, ma hai indicato che non c\'è un coniuge.', 'coniuge');

  // ---------- dichiarazione di successione ----------
  usa('termine_12_mesi', 'obbligati');
  const calc = calcolaImposta({ ...s, legame, quote: righeQuote || [] });
  const haValori = calc.attivo > 0;
  if (haValori) e.calcolo = calc;
  const immobili = s.immobili === true || calc.immobili.totale > 0 ? true : s.immobili === false ? false : null;
  let eredi_ok = null; // eredi solo coniuge e linea retta?
  if (righeQuote) eredi_ok = righeQuote.every((r) => ['coniuge', 'figli', 'genitori'].includes(r.chi));
  else if (legame && !['coniuge', 'figlio', 'nipote_retta', 'genitore'].includes(legame)) eredi_ok = false;
  let dovuta = null, motivo = '';
  if (intenzione === 'rinunciare') { dovuta = false; motivo = R.esonero_rinuncia.testo; usa('esonero_rinuncia'); }
  else if (immobili === true) { dovuta = true; motivo = 'Nell\'eredità ci sono immobili: la dichiarazione va sempre presentata.'; }
  else if (eredi_ok === false) { dovuta = true; motivo = 'Tra gli eredi ci sono persone che non sono coniuge o parenti in linea retta: l\'esonero non vale.'; }
  else if (immobili === false && eredi_ok === true && haValori) {
    dovuta = calc.attivo > R.esonero.soglia;
    motivo = dovuta ? `L'eredità vale più di ${eur(R.esonero.soglia)} (${eur(calc.attivo)}): la dichiarazione va presentata.` : `${R.esonero.testo} Con i dati inseriti l'attivo è ${eur(calc.attivo)}: la dichiarazione non è obbligatoria. Alla banca serve una tua dichiarazione scritta che non c'era obbligo.`;
  } else if (immobili === false && eredi_ok !== false) {
    motivo = `${R.esonero.testo} Per dirti se vale per te servono il valore di conti e altri beni${eredi_ok === null ? ' e chi sono gli eredi' : ''}.`;
    if (!haValori) voce('dato', 'Quanto valgono conti, titoli e altri beni?', 'Sotto i 100.000 euro, senza immobili e con soli coniuge e figli o genitori come eredi, la dichiarazione non è obbligatoria.', 'altri_beni');
  } else if (immobili === null) voce('dato', 'Ci sono case, terreni o altri immobili?', 'Con un immobile la dichiarazione di successione va sempre presentata.', 'immobili');
  usa('esonero');
  e.dichiarazione = { dovuta, motivo, scadenza: dodici ? iso(dodici) : null };
  if (dovuta !== false && dodici) {
    scad('dichiarazione', dodici, 'Ultimo giorno per la dichiarazione di successione', `${R.termine_12_mesi.testo}${immobili ? ' Prima di presentarla vanno pagate le imposte ipotecaria e catastale, il bollo e le tasse ipotecarie.' : ''}`, 'termine_12_mesi', { importante: true, condizionale: dovuta === null });
    if (immobili) usa('autoliquidazione', 'ipotecaria', 'prima_casa', 'valore_catastale');
    const imp = calc.tua?.imposta;
    if (imp === undefined || imp > 0 || calc.eredi.some((x) => x.imposta > 0)) {
      scad('imposta', pagamento, 'Ultimo giorno per pagare l\'imposta di successione', `${R.pagamento_90.testo} ${imp > 0 ? `Per la tua quota, con i dati inseriti: circa ${eur(imp)}.` : 'Si paga solo se una quota supera la franchigia.'} ${R.rate.testo}`, 'pagamento_90', { condizionale: !(imp > 0) });
      usa('rate', 'autoliquidazione');
    }
  }
  if (dovuta !== false) {
    passo('dodici_mesi', 'Presenta la dichiarazione di successione', `${R.termine_12_mesi.testo} ${R.obbligati.testo} La dichiarazione si fa online sul sito dell'Agenzia delle Entrate con SPID, CIE o CNS, oppure tramite un CAF, un professionista o un notaio.${immobili ? ' Per gli immobili servono le visure catastali; l\'aggiornamento del catasto (voltura) si paga con l\'imposta catastale.' : ''}`, 'termine_12_mesi', { dove: 'Agenzia delle Entrate (online), CAF, professionista o notaio' });
  }
  if (immobili) {
    usa('trascrizione_accettazione');
    passo('poi', 'Per vendere o ipotecare la casa: la trascrizione dell\'accettazione', R.trascrizione_accettazione.testo, 'trascrizione_accettazione', { dove: 'Notaio' });
  }

  // calcolo indicativo
  if (haValori) {
    usa('aliquote', 'spese_deducibili', 'beni_esclusi');
    if (calc.immobili.totale > 0) usa('valore_catastale', 'ipotecaria');
    if (calc.immobili.prima_casa > 0) usa('prima_casa');
    if (!calc.tua && legame && !righeQuote) voce('dato', 'Qual è la tua quota?', testamento === 'si' ? 'Con il testamento la quota la dice il testamento: indicala in percentuale per calcolare la tua imposta.' : 'Con questa famiglia la quota non si calcola in automatico: indicala in percentuale.', 'quota_percento');
  } else if (s.immobili === true || s.conti === true) {
    voce('dato', 'Vuoi una stima delle imposte?', 'Inserisci le rendite catastali (sono nella visura) e il valore di conti e titoli alla data della morte.', 'rendita_abitazioni');
  }
  if (s.disabile_grave === true) usa('aliquote');

  // ---------- banca, conti, cassette ----------
  if (s.conti === true) {
    usa('banche', 'documenti_banca');
    passo('subito', 'Avvisa la banca o le Poste', `${R.banche.testo} ${R.documenti_banca.testo} Chiedi l'elenco dei rapporti e i saldi alla data della morte: servono per la dichiarazione.`, 'banche', { dove: 'Filiale della banca o ufficio postale, con PEC o raccomandata', lettera: 'banca' });
    e.lettere.push('banca');
    if (dovuta === false && intenzione !== 'rinunciare') e.lettere.push('esonero');
  }
  if (s.conti === true || s.polizze === true) usa('polizza_vita');

  // ---------- pensione, auto, utenze, fisco ----------
  if (['coniuge', 'figlio', 'genitore', 'fratello'].includes(legame)) {
    usa('reversibilita');
    passo('subito', 'Pensione ai superstiti', R.reversibilita.testo, 'reversibilita', { dove: 'INPS online, contact center o patronato', link: 'mi-spetta' });
    e.collegamenti.push({ strumento: 'mi-spetta', titolo: 'Mi spetta', testo: 'Controlla la pensione ai superstiti e gli altri aiuti per la famiglia.' });
  }
  if (s.veicoli === true) {
    usa('veicoli', 'beni_esclusi');
    passo('poi', 'Auto e moto al PRA', R.veicoli.testo, 'veicoli', { dove: 'Sportello telematico dell\'automobilista (PRA, Motorizzazione, agenzie)' });
  }
  usa('utenze_morosita', 'eredi_fisco');
  passo('subito', 'Utenze e abbonamenti', `Luce, gas, acqua, telefono e abbonamenti si chiudono o si volturano a nome di chi resta nella casa. ${R.utenze_morosita.testo}`, 'utenze_morosita', { dove: 'Gestori dei servizi', link: 'disdette' });
  e.collegamenti.push({ strumento: 'disdette', titolo: 'Disdici un abbonamento', testo: 'Lettere pronte per chiudere contratti e utenze.' });
  passo('poi', 'Tasse e dichiarazione dei redditi di chi è morto', R.eredi_fisco.testo, 'eredi_fisco', { dove: 'Agenzia delle Entrate, CAF o professionista' });

  // professionista
  if (s.impresa === true) e.professionista.push('Nell\'eredità c\'è un\'impresa o ci sono quote di società: regole e agevolazioni particolari.');
  if (s.estero === true) e.professionista.push('Ci sono beni all\'estero o chi è morto viveva all\'estero: possono valere leggi e imposte di un altro Paese.');
  if (possesso && trePassati && intenzione !== 'accettare') e.professionista.push('Sono passati i tre mesi con beni in mano: verifica subito con un notaio o un avvocato cosa puoi ancora fare.');
  if (testamento === 'si') e.professionista.push('Con un testamento, il notaio ti dice chi eredita e se la legittima è rispettata.');

  // documenti
  e.documenti.push('Certificato di morte (dal Comune)', 'Documento d\'identità e codice fiscale di ogni erede');
  if (testamento === 'si') e.documenti.push('Copia del testamento pubblicato');
  if (immobili) e.documenti.push('Visure catastali degli immobili (con le rendite)');
  if (s.conti === true) e.documenti.push('Saldi dei conti, dei libretti e dei titoli alla data della morte, chiesti alla banca');
  if (debiti === true || debiti === 'non_so') e.documenti.push('Documenti dei debiti alla data della morte (mutui, prestiti, carte)');
  e.documenti.push('Ricevute delle spese del funerale e delle spese mediche degli ultimi sei mesi');
  if (s.veicoli === true) e.documenti.push('Documento unico o certificato di proprietà dei veicoli');
  if (minori) e.documenti.push('Autorizzazione del giudice tutelare o del notaio per i minori o gli incapaci');

  // 2027
  if (dodici && dovuta !== false && iso(dodici) >= R.testo_unico_2027.data) {
    usa('testo_unico_2027');
    e.avvisi.push(`La dichiarazione scade nel 2027: dal 1° gennaio 2027 le regole sono nel nuovo testo unico (d.lgs. 123/2025), con le stesse aliquote, franchigie e scadenze. La legge di bilancio 2027 è ancora in approvazione: ricontrolla gli importi a gennaio.`);
  }
  if (morte && iso(morte) < R.riforma_2025.data) {
    usa('riforma_2025');
    e.avvisi.push('La morte è avvenuta prima del 1° gennaio 2025: per l\'imposta valgono le regole precedenti la riforma (liquidazione da parte dell\'ufficio e rate diverse). Il calcolo resta indicativo.');
  }

  // ---------- verdetto ----------
  e.verdetto = verdetto(e, { morte, tre, dodici, possesso, intenzione, debiti, trePassati, dovuta, minori, oggi });
  e.scadenze.sort((a, b) => a.data.localeCompare(b.data));
  const ordine = { subito: 0, tre_mesi: 1, dodici_mesi: 2, poi: 3 };
  e.passi.sort((a, b) => ordine[a.quando] - ordine[b.quando]);
  return chiudi(e, usate);
}

function verdetto(e, x) {
  const { morte, tre, dodici, possesso, intenzione, debiti, trePassati, dovuta, minori, oggi } = x;
  if (!morte) return { tono: 'dato', titolo: 'Inizia dalla data del decesso', testo: 'Da quel giorno partono i termini. Poi rispondi alle altre domande: ti diciamo cosa fare, dove e entro quando.' };
  if (possesso && !trePassati && intenzione !== 'accettare') {
    return { tono: 'forse', titolo: `Prima decisione entro il ${lungo(tre)}`, testo: `Hai in mano beni dell'eredità: entro tre mesi dalla morte devi ${intenzione === 'rinunciare' ? 'firmare la rinuncia' : 'rinunciare oppure fare l\'inventario e accettare con beneficio d\'inventario'}, davanti a un notaio o al cancelliere del tribunale. Dopo, la legge ti considera erede a tutti gli effetti, debiti compresi.` };
  }
  if (possesso && trePassati && intenzione !== 'accettare') {
    return { tono: 'no', titolo: 'Sono passati i tre mesi', testo: 'Chi ha in mano beni dell\'eredità e non fa l\'inventario entro tre mesi è considerato erede puro e semplice: una rinuncia fatta ora rischia di non valere. Parla subito con un notaio o un avvocato: conta da quando hai saputo dell\'eredità e se l\'inventario era già cominciato.' };
  }
  if (minori && intenzione !== 'rinunciare') return { tono: 'forse', titolo: 'Per i minori serve il beneficio d\'inventario', testo: `Le eredità dei minori e degli incapaci si accettano solo con beneficio d'inventario e con un'autorizzazione.${dodici ? ` La dichiarazione di successione scade il ${lungo(dodici)}.` : ''}` };
  if (intenzione === 'rinunciare') return { tono: 'si', titolo: 'Puoi rinunciare con una dichiarazione davanti al notaio o al cancelliere', testo: `Finché non accetti e non usi i beni dell'eredità, puoi rinunciare fino a dieci anni dalla morte (o entro il termine che fissa un giudice, se qualcuno lo chiede). Con la rinuncia non presenti la dichiarazione di successione e non rispondi dei debiti.` };
  if (debiti === true || debiti === 'non_so') {
    return { tono: 'forse', titolo: debiti === true ? 'Ci sono debiti: decidi come accettare' : 'Prima di accettare, controlla i debiti', testo: `Con il beneficio d'inventario i debiti si pagano solo fino al valore dei beni ricevuti; accettando senza beneficio, anche con i tuoi beni. ${dodici && dovuta !== false ? `La dichiarazione di successione scade il ${lungo(dodici)}.` : ''}`.trim() };
  }
  if (dovuta === false) return { tono: 'si', titolo: 'La dichiarazione di successione non è obbligatoria', testo: `${e.dichiarazione.motivo}` };
  if (dodici) {
    const g = giorniTra(oggi, dodici);
    if (g < 0) return { tono: 'no', titolo: `La dichiarazione di successione era da presentare entro il ${lungo(dodici)}`, testo: 'Presentala il prima possibile: più passa il tempo, più crescono sanzioni e interessi. Un professionista o un CAF possono dirti quanto pagare per metterti in regola.' };
    return { tono: dovuta ? 'si' : 'forse', titolo: `Dichiarazione di successione entro il ${lungo(dodici)}`, testo: `${dovuta ? 'Hai' : 'Se è dovuta, hai'} dodici mesi dalla morte. ${dovuta === null ? e.dichiarazione.motivo : 'Prima raccogli i documenti; se ci sono immobili, le imposte ipotecaria e catastale si pagano prima di presentarla.'}` };
  }
  return { tono: 'dato', titolo: 'Servono altri dati', testo: 'Rispondi alle domande a sinistra.' };
}

function chiudi(e, usate) {
  const fonti = [];
  for (const id of usate) {
    const r = R[id];
    if (!r) continue;
    fonti.push({ id, titolo: r.norma.titolo, url: r.norma.url });
    if (r.dal_2027) fonti.push({ id: id + '_2027', titolo: `Dal 1/1/2027: ${r.dal_2027.titolo}`, url: r.dal_2027.url });
    for (const x of r.fonti_extra || []) fonti.push({ id: id + '_extra', titolo: x.titolo, url: x.url });
  }
  e.fonti = [...new Map(fonti.map((f) => [f.titolo + f.url, f])).values()];
  e.professionista = [...new Set(e.professionista)];
  e.lettere = [...new Set(e.lettere)];
  e.collegamenti = [...new Map(e.collegamenti.map((c) => [c.strumento, c])).values()];
  return e;
}

// ---------- testo semplice ----------

const segno = { si: 'Sì', forse: 'Attenzione', no: 'No', dato: 'Serve un dato' };
const giorno = (s) => (s ? lungo(data(s)) : '');
const QUANDO = { subito: 'Subito', tre_mesi: 'Entro tre mesi', dodici_mesi: 'Entro dodici mesi', poi: 'Quando serve' };

/** L'esito in testo semplice (per il server MCP e per chi copia). */
export function testo(e) {
  if (!e?.verdetto) return '';
  const righe = [e.verdetto.titolo, e.verdetto.testo];
  if (e.scadenze.length) righe.push('', 'Scadenze:', ...e.scadenze.map((s) => `- ${giorno(s.data)}${s.scaduta ? ' (passata)' : ''}${s.condizionale ? ' (se dovuta)' : ''}: ${s.titolo}. ${s.testo}`));
  if (e.voci.length) righe.push('', 'Da sapere:', ...e.voci.map((v) => `- [${segno[v.esito] || v.esito}] ${v.titolo}. ${v.spiegazione}`));
  if (e.scelte.length) righe.push('', 'Accettare o rinunciare:', ...e.scelte.map((x) => `- ${x.titolo}: ${x.testo}`));
  if (e.quote) {
    const tit = e.quote.tipo === 'legittima' ? 'Quote riservate dalla legge (legittima):' : 'Quote senza testamento:';
    if (e.quote.righe.length) righe.push('', tit, ...e.quote.righe.map((r) => `- ${r.nome}: ${r.totale}${r.persone > 1 ? ` in tutto, ${r.ciascuno} ciascuno` : ''}`));
    if (e.quote.tipo === 'legittima' && e.quote.disponibile) righe.push(`- quota di cui il testamento può disporre liberamente: ${e.quote.disponibile}`);
    if (e.quote.avviso) righe.push(e.quote.avviso);
    if (e.quote.motivi?.length) righe.push(...e.quote.motivi.map((m) => `- Caso da notaio o avvocato: ${m}`));
  }
  if (e.dichiarazione?.motivo) righe.push('', `Dichiarazione di successione: ${e.dichiarazione.motivo}`);
  if (e.calcolo) {
    const c = e.calcolo;
    righe.push('', 'Calcolo indicativo:', `- valore degli immobili (catastale): ${eur(c.immobili.totale)}`, `- altri beni: ${eur(c.altri_beni)}`, `- debiti e spese deducibili: ${eur(c.passivo)}`, `- valore netto: ${eur(c.netto)}`);
    for (const x of c.eredi) righe.push(`- ${x.nome}${x.persone > 1 ? ' (ciascuno)' : ''}: quota ${eur(x.valore)}, franchigia ${eur(x.franchigia)}, imposta ${eur(x.imposta)}`);
    if (c.tua && c.tua.chi === 'tu') righe.push(`- la tua quota: ${eur(c.tua.valore)}, imposta ${eur(c.tua.imposta)}`);
    if (c.ipocatastali.totale) righe.push(`- imposte ipotecaria e catastale: ${eur(c.ipocatastali.ipotecaria)} + ${eur(c.ipocatastali.catastale)}, più bollo e tasse ipotecarie`);
  }
  if (e.passi.length) righe.push('', 'Cosa fare e dove:', ...e.passi.map((p) => `- ${QUANDO[p.quando] || ''}: ${p.titolo}. ${p.testo}${p.dove ? ` Dove: ${p.dove}.` : ''}`));
  if (e.documenti.length) righe.push('', 'Documenti da preparare:', ...e.documenti.map((d) => `- ${d}`));
  if (e.professionista.length) righe.push('', 'Qui serve un notaio o un avvocato:', ...e.professionista.map((p) => `- ${p}`));
  if (e.avvisi.length) righe.push('', ...e.avvisi);
  if (e.fonti.length) righe.push('', `Fonti verificate il ${giorno(e.verificato)}:`, ...e.fonti.map((f) => `- ${f.titolo}: ${f.url}`));
  righe.push('', 'Informazioni sulle regole, non un parere legale: le scelte e le firme sono tue. Il calcolo delle imposte è indicativo.');
  return righe.join('\n');
}
