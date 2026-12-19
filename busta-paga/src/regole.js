// Regole di «Leggo la mia busta paga». Funzioni pure, senza DOM: le usano la pagina, i test e il server MCP.
// Scaglioni IRPEF, detrazione da lavoro, taglio del cuneo e addizionali sono importati da tasse/src/regole.js:
// così i due strumenti danno sempre lo stesso conto. Qui ci sono contributi, familiari a carico, mensilità,
// il calcolo del singolo mese, il controllo della busta e il caso dell'aumento.
//
//   valutaBusta(r, { comune })   dal questionario all'esito; comune = preparaComune(...) di tasse/
//   testo(esito)                 l'esito in testo semplice

import {
  IRPEF, perScaglioni, detrazioneLavoro, ulterioreDetrazione, sommaEsente, addizionaleRegionale, addizionaleComunale,
  preparaComune, FONTI as FONTI_TASSE,
} from '../../tasse/src/regole.js';
import NORME, { VERIFICATO } from './dati/fonti.js';

export { VERIFICATO, preparaComune };
export const FONTI = {
  ...NORME,
  aliquote_regionali: FONTI_TASSE.aliquote_regionali,
  aliquote_comunali: FONTI_TASSE.aliquote_comunali,
  testo_unico: FONTI_TASSE.testo_unico,
};

/**
 * Le cifre che cambiano ogni anno: si aggiornano SOLO qui (e in tasse/src/regole.js per IRPEF, detrazioni e cuneo).
 * Tra parentesi la chiave della fonte in dati/fonti.js.
 */
export const P = {
  anno: 2026,
  contributi: { // percentuali a carico del lavoratore
    dipendente: 9.19, // (ivs, ivs2023)
    apprendista: 5.84, // (apprendisti)
    fis5: 0.17, fis: 0.27, // fondo di integrazione salariale (fis, ivs2023)
    cigs: 0.30, // (cigs)
    stato: 8.80, enti: 8.85, credito: 0.35, tfs: 2.5, tfsBase: 80, // (pubblici)
    aggiuntivo: 1, fascia: 56224, fasciaMese: 4685, massimale: 122295, // (uno, massimale, valori2026)
  },
  mamme: { tetto: 3000 }, // (mamme) fino al 31/12/2026
  fondoPensione: 5300, // (fondo)
  tfr: { divisore: 13.5, contributo: 0.5 }, // (tfr, tfr_contributo)
  integrativo: { importo: 1200, sconto: 75, pieno: 15000, limite: 28000 }, // (integrativo)
  detrazioneMinima: { indeterminato: 690, termine: 1380 }, // (tuir13)
  familiari: { // (tuir12)
    coniuge: { base: 800, meno: 110, primo: 15000, pieno: 690, secondo: 40000, fine: 80000 },
    ritocchi: [[29000, 29200, 10], [29200, 34700, 20], [34700, 35000, 30], [35000, 35100, 20], [35100, 35200, 10]],
    figlio: 950, figliFine: 95000, figliPasso: 15000, ascendente: 750, ascendenteFine: 80000,
  },
  rinnovi: { aliquota: 5, reddito: 33000 }, // (rinnovi)
  premi: { aliquota: 1, tetto: 5000 }, // (premi)
  notturno: { aliquota: 15, tetto: 1500, reddito: 40000 }, // (notturno)
  accessorio: { aliquota: 15, tetto: 800, reddito: 50000 }, // (accessorio)
  fringe: { senzaFigli: 1000, conFigli: 2000 }, // (fringe)
  buoniPasto: { carta: 4, elettronici: 10 }, // (tuir51)
  rateAddizionali: 11, // (regionale, comunale)
  prescrizioneAnni: 5, // (prescrizione)
};

export const CASI = [
  ['netto', 'Dal lordo al netto'],
  ['controllo', 'Controllo la mia busta paga'],
  ['aumento', 'Quanto mi resta di un aumento'],
];
export const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

export const AZIENDE = [
  ['industria', 'Industria o edilizia, fino a 15 dipendenti'],
  ['industria15', 'Industria o edilizia, oltre 15 dipendenti'],
  ['servizi5', 'Negozi, uffici, servizi: fino a 5 dipendenti'],
  ['servizi', 'Negozi, uffici, servizi: da 6 a 15 dipendenti'],
  ['servizi15', 'Negozi, uffici, servizi: oltre 15 dipendenti'],
  ['vista', 'Leggo la percentuale in busta: la scrivo io'],
  ['non_so', 'Non lo so'],
];

// ---------- utilità ----------

const cent = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
/** TUIR artt. 12 e 13: i rapporti si prendono con le prime quattro cifre decimali. */
const quattro = (x) => (x > 0 ? Math.floor(x * 10000 + 1e-9) / 10000 : 0);
const num = (x) => (x === undefined || x === null || x === '' || !Number.isFinite(Number(x)) ? null : Number(x));
const it = (n, cifre = 0) => new Intl.NumberFormat('it-IT', { minimumFractionDigits: cifre, maximumFractionDigits: cifre, useGrouping: 'always' }).format(n);
export const euro = (n) => `${n < 0 ? '−' : ''}${it(Math.abs(n), Math.abs(n - Math.round(n)) < 0.005 ? 0 : 2)} €`;
export const tondi = (n) => `${n < 0 && Math.round(n) !== 0 ? '−' : ''}${it(Math.abs(Math.round(n)))} €`;
const perc = (n) => `${new Intl.NumberFormat('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)}%`;

// ---------- contributi ----------

/** Le percentuali trattenute al lavoratore, voce per voce. */
export function aliquoteContributi(r) {
  const c = P.contributi;
  const voci = [];
  const note = [];
  if (r.rapporto === 'pubblico') {
    voci.push({ id: 'ivs', nome: 'Contributo pensionistico', perc: r.ente === 'stato' ? c.stato : c.enti, fonte: 'pubblici' });
    voci.push({ id: 'credito', nome: 'Gestione credito', perc: c.credito, fonte: 'pubblici' });
    if (r.tfs === true) voci.push({ id: 'tfs', nome: `Trattamento di fine servizio (${perc(c.tfs)} sull'${c.tfsBase}% della retribuzione)`, perc: (c.tfs * c.tfsBase) / 100, fonte: 'pubblici' });
    if (!r.ente) note.push('Uso l\'aliquota di Comuni, Regioni e sanità (8,85%): se lavori per lo Stato o la scuola è 8,80%.');
  } else {
    const apprendista = r.apprendista === true;
    if (r.azienda === 'vista' && num(r.aliquota_vista) !== null) {
      voci.push({ id: 'ivs', nome: 'Contributi, con la percentuale che leggi in busta', perc: num(r.aliquota_vista), fonte: apprendista ? 'apprendisti' : 'ivs' });
    } else {
      voci.push({ id: 'ivs', nome: apprendista ? 'Contributo pensionistico da apprendista' : 'Contributo pensionistico (IVS)', perc: apprendista ? c.apprendista : c.dipendente, fonte: apprendista ? 'apprendisti' : 'ivs' });
      if (r.azienda === 'servizi5') voci.push({ id: 'fis', nome: 'Fondo di integrazione salariale', perc: c.fis5, fonte: 'fis' });
      if (r.azienda === 'servizi' || r.azienda === 'servizi15') voci.push({ id: 'fis', nome: 'Fondo di integrazione salariale', perc: c.fis, fonte: 'fis' });
      if (r.azienda === 'servizi15' || r.azienda === 'industria15') voci.push({ id: 'cigs', nome: 'Cassa integrazione straordinaria', perc: c.cigs, fonte: 'cigs' });
      if (!r.azienda || r.azienda === 'non_so' || r.azienda === 'vista') note.push(`Conto solo il contributo pensionistico (${perc(voci[0].perc)}). Secondo il settore e i dipendenti dell'azienda si aggiunge da 0,17% a 0,57%: leggi la percentuale in busta e scrivila.`);
    }
  }
  return { voci, totale: voci.reduce((a, v) => a + v.perc, 0), note };
}

/** Contributi dell'anno su un lordo annuo. mesi serve per il tetto dell'esonero delle madri. */
export function contributiAnno(lordo, r, mesi = 12) {
  const c = P.contributi;
  const { voci, totale, note } = aliquoteContributi(r);
  const tetto = r.nuovo_iscritto === true ? c.massimale : Infinity;
  const base = Math.min(lordo, tetto);
  const righe = voci.map((v) => ({ ...v, euro: cent(((v.id === 'fis' || v.id === 'cigs' ? lordo : base) * v.perc) / 100) }));
  const oltre = Math.max(0, base - (c.fascia * mesi) / 12);
  if (oltre > 0) righe.push({ id: 'uno', nome: `Contributo aggiuntivo dell'1% oltre ${it(c.fascia)} euro`, perc: c.aggiuntivo, euro: cent((oltre * c.aggiuntivo) / 100), fonte: 'uno' });
  if (r.mamma3 === true) {
    const sconto = cent(Math.min(righe.find((x) => x.id === 'ivs').euro, (P.mamme.tetto * mesi) / 12));
    righe.push({ id: 'mamme', nome: 'Esonero per le madri di tre o più figli', perc: null, euro: -sconto, fonte: 'mamme' });
  }
  if (lordo > c.massimale && r.nuovo_iscritto === undefined) note.push(`Sopra ${it(c.massimale)} euro l'anno, chi ha cominciato a versare dal 1996 non paga contributi pensionistici sulla parte in più: dimmi se è il tuo caso.`);
  return { righe, aliquota: totale, totale: cent(righe.reduce((a, x) => a + x.euro, 0)), note };
}

// ---------- detrazioni e bonus ----------

/** Detrazione per il coniuge a carico, per tutto l'anno (TUIR art. 12, c. 1, lett. a e b). */
export function detrazioneConiuge(reddito) {
  const c = P.familiari.coniuge;
  if (reddito <= 0) return 0;
  if (reddito <= c.primo) {
    const q = quattro(reddito / c.primo);
    return q === 1 ? c.pieno : cent(c.base - c.meno * q);
  }
  if (reddito > c.fine) return 0;
  const su = P.familiari.ritocchi.find(([da, a]) => reddito > da && reddito <= a)?.[2] || 0;
  return cent((reddito <= c.secondo ? c.pieno : c.pieno * quattro((c.fine - reddito) / (c.fine - c.secondo))) + su);
}

/** Detrazione per i figli da 21 a 30 anni (o con disabilità), per la quota che spetta. */
export function detrazioneFigli(reddito, figli, quota = 100) {
  if (!(figli > 0)) return 0;
  const base = P.familiari.figliFine + P.familiari.figliPasso * (figli - 1);
  const q = quattro((base - reddito) / base);
  return q > 0 && q < 1 ? cent((P.familiari.figlio * figli * q * quota) / 100) : 0;
}

/** Detrazione per genitori e nonni conviventi a carico (uno solo che li mantiene). */
export function detrazioneAscendenti(reddito, quanti) {
  if (!(quanti > 0)) return 0;
  const q = quattro((P.familiari.ascendenteFine - reddito) / P.familiari.ascendenteFine);
  return q > 0 && q < 1 ? cent(P.familiari.ascendente * quanti * q) : 0;
}

/**
 * L'IRPEF e i bonus dell'anno su un reddito imponibile.
 * quota = mesi lavorati / 12: la detrazione da lavoro, quella del cuneo e il trattamento integrativo si rapportano al periodo.
 */
export function fiscoAnno(reddito, r, quota = 1) {
  const lorda = perScaglioni(reddito, IRPEF);
  const detrazioni = [];
  const note = [];
  const piu65 = reddito > 25000 && reddito <= 35000 ? 65 : 0; // art. 13, c. 1.1: si aggiunge alla detrazione già rapportata
  const pienaC1 = cent(detrazioneLavoro('dipendente', reddito) - piu65);
  let c1 = cent(pienaC1 * quota);
  if (quota < 1 && reddito > 0 && reddito <= 15000) c1 = Math.max(c1, r.a_termine === true ? P.detrazioneMinima.termine : P.detrazioneMinima.indeterminato);
  const lavoro = cent(c1 + piu65);
  if (lavoro) detrazioni.push({ id: 'lavoro', nome: 'Detrazione per lavoro dipendente', euro: lavoro, fonte: 'tuir13' });
  const coniuge = r.coniuge_carico === true ? detrazioneConiuge(reddito) : 0;
  const figli = detrazioneFigli(reddito, num(r.figli21) || 0, r.quota_figli === '50' ? 50 : 100);
  const asc = detrazioneAscendenti(reddito, num(r.ascendenti) || 0);
  if (coniuge) detrazioni.push({ id: 'coniuge', nome: 'Detrazione per il coniuge a carico', euro: coniuge, fonte: 'tuir12' });
  if (figli) detrazioni.push({ id: 'figli', nome: 'Detrazione per i figli a carico da 21 a 30 anni', euro: figli, fonte: 'tuir12' });
  if (asc) detrazioni.push({ id: 'ascendenti', nome: 'Detrazione per genitori o nonni conviventi a carico', euro: asc, fonte: 'tuir12' });
  const cuneoD = cent(ulterioreDetrazione(reddito) * quota);
  if (cuneoD) detrazioni.push({ id: 'cuneo', nome: 'Ulteriore detrazione (taglio del cuneo)', euro: cuneoD, fonte: 'cuneo' });
  const netta = cent(Math.max(0, lorda - detrazioni.reduce((a, d) => a + d.euro, 0)));

  const bonus = [];
  // Somma esente: la percentuale si sceglie sul reddito riportato all'anno intero (L. 207/2024, c. 5).
  let somma = 0;
  if (reddito > 0 && reddito <= 20000) {
    const annuo = reddito / quota;
    somma = quota === 1 ? sommaEsente(reddito) : cent((reddito * (annuo <= 8500 ? 7.1 : annuo <= 15000 ? 5.3 : 4.8)) / 100);
  }
  if (somma) bonus.push({ id: 'somma', nome: 'Somma esente (taglio del cuneo)', euro: somma, fonte: 'cuneo' });
  const I = P.integrativo;
  let ti = 0;
  if (reddito > 0 && reddito <= I.pieno) {
    if (lorda > c1 - I.sconto * quota) ti = cent(I.importo * quota);
  } else if (reddito > I.pieno && reddito <= I.limite) {
    const eccedenza = cent(c1 + coniuge + figli + asc - lorda);
    if (eccedenza > 0) ti = Math.min(cent(I.importo * quota), eccedenza);
    else note.push('Tra 15.000 e 28.000 euro di reddito il trattamento integrativo spetta se le detrazioni superano l\'imposta: qui conto lavoro e familiari, non mutui e spese fino al 2021.');
  }
  if (ti) bonus.push({ id: 'integrativo', nome: 'Trattamento integrativo', euro: ti, fonte: 'integrativo' });
  return { reddito, lorda, detrazioni, netta, bonus, note };
}

// ---------- il contratto ----------

/** Dal questionario al lordo annuo: lordo mensile o annuo, mensilità, part-time, mesi lavorati. */
export function lordoAnnuo(r) {
  const servono = [];
  const scritto = num(r.lordo);
  const mensilita = num(r.mensilita) || null;
  const mesi = r.tutto_anno === false ? num(r.mesi) : 12;
  if (!(scritto > 0)) servono.push({ id: 'lordo', testo: 'la retribuzione lorda' });
  if (!mensilita) servono.push({ id: 'mensilita', testo: 'il numero di mensilità' });
  if (!(mesi > 0 && mesi <= 12)) servono.push({ id: 'mesi', testo: 'i mesi lavorati nell\'anno (da 1 a 12)' });
  let quotaPt = 1;
  if (r.part_time === true && r.lordo_pieno === true) {
    const p = num(r.percentuale);
    if (!(p > 0 && p <= 100)) servono.push({ id: 'percentuale', testo: 'la percentuale di part-time' });
    else quotaPt = p / 100;
  }
  if (servono.length) return { servono };
  const intero = cent((r.periodo === 'anno' ? scritto : scritto * mensilita) * quotaPt); // su dodici mesi
  return { servono, intero, annuo: cent((intero * mesi) / 12), mensile: cent(intero / mensilita), mensilita, mesi, quota: mesi / 12 };
}

/** Dal lordo annuo al netto, voce per voce. */
export function conto(lordo, r, comune, { mesi = 12 } = {}) {
  const quota = mesi / 12;
  const contributi = contributiAnno(lordo, r, mesi);
  const fondo = cent(Math.max(0, num(r.fondo_annuo) || 0));
  const deducibile = Math.min(fondo, P.fondoPensione);
  const imponibile = cent(Math.max(0, lordo - contributi.totale - deducibile));
  const fisco = fiscoAnno(imponibile, r, quota);
  const senzaComune = () => (fisco.netta > 0 ? { stato: 'serve', euro: null, note: [] } : { stato: 'zero', euro: 0, perche: 'Non si paga perché l\'IRPEF netta è zero.', note: [] });
  const regionale = comune ? addizionaleRegionale(comune.regionale, imponibile, fisco.netta) : senzaComune();
  let comunale;
  if (num(r.aliquota_comunale) !== null) comunale = addizionaleComunale({ scaglioni: [[null, num(r.aliquota_comunale)]] }, imponibile, fisco.netta);
  else comunale = comune ? addizionaleComunale(comune.add, imponibile, fisco.netta) : senzaComune();
  const addizionali = cent((regionale.euro || 0) + (comunale.euro || 0));
  const bonus = cent(fisco.bonus.reduce((a, b) => a + b.euro, 0));
  const netto = cent(lordo - contributi.totale - fondo - fisco.netta - addizionali + bonus);
  return { lordo, contributi, fondo, imponibile, fisco, regionale, comunale, addizionali, bonus, netto, completo: regionale.euro !== null && comunale.euro !== null };
}

/** Una mensilità: gli scaglioni si dividono per dodici (DPR 600/1973, art. 23, c. 2, lett. a e b). */
const scaglioniMese = IRPEF.map(([fino, al]) => [fino === null ? null : fino / 12, al]);
export const irpefMese = (imponibile) => perScaglioni(imponibile, scaglioniMese);

/** Contributi su una mensilità. */
export function contributiMese(lordo, r, { aggiuntiva = false } = {}) {
  const c = P.contributi;
  const { totale, voci } = aliquoteContributi(r);
  let x = (lordo * totale) / 100 + (Math.max(0, lordo - c.fasciaMese) * c.aggiuntivo) / 100;
  if (r.mamma3 === true) x -= Math.min((lordo * voci[0].perc) / 100, aggiuntiva ? 0 : P.mamme.tetto / 12);
  return cent(x);
}

/** Il mese normale, la mensilità in più e il conguaglio di fine anno. */
export function meseTipo(l, c, r) {
  const detrazioniMese = cent(c.fisco.detrazioni.reduce((a, d) => a + d.euro, 0) / l.mesi);
  const perc = (c.fisco.bonus.find((b) => b.id === 'somma')?.euro || 0) / (c.imponibile || 1);
  const ti = cent((c.fisco.bonus.find((b) => b.id === 'integrativo')?.euro || 0) / l.mesi);
  const fondoMese = cent(c.fondo / ((l.mensilita * l.mesi) / 12));
  const una = (aggiuntiva) => {
    const contributi = contributiMese(l.mensile, r, { aggiuntiva });
    const imponibile = cent(l.mensile - contributi - fondoMese);
    const lorda = irpefMese(imponibile);
    const detrazioni = aggiuntiva ? 0 : Math.min(lorda, detrazioniMese);
    const irpef = cent(lorda - detrazioni);
    const somma = cent(imponibile * perc);
    const integrativo = aggiuntiva ? 0 : ti;
    return { lordo: l.mensile, contributi, fondo: fondoMese, imponibile, lorda, detrazioni, irpef, somma, integrativo, netto: cent(imponibile - irpef + somma + integrativo) };
  };
  const ordinario = una(false);
  const rata = cent(c.addizionali / P.rateAddizionali);
  const quante = l.mensilita - 12;
  const aggiuntiva = quante > 0 ? una(true) : null;
  const trattenuta = cent(ordinario.irpef * l.mesi + (aggiuntiva ? (aggiuntiva.irpef * quante * l.mesi) / 12 : 0));
  return { ordinario, rataAddizionali: rata, nettoConRate: cent(ordinario.netto - rata), aggiuntiva, quante, conguaglio: cent(c.fisco.netta - trattenuta) };
}

/** La quota di TFR dell'anno, per i dipendenti privati. */
export function quotaTfr(lordo, mesi = 12) {
  const quota = cent(lordo / P.tfr.divisore);
  const contributo = cent((lordo * P.tfr.contributo) / 100);
  return { quota, contributo, anno: cent(quota - contributo), mese: cent((quota - contributo) / mesi) };
}

// ---------- l'aumento ----------

/** Quanto resta di un aumento lordo: due volte lo stesso conto, prima e dopo. */
export function calcolaAumento(l, r, comune, prima) {
  const a = num(r.aumento);
  if (!(a > 0)) return null;
  const lordoInPiu = cent(((r.aumento_periodo === 'anno' ? a : a * l.mensilita) * l.mesi) / 12);
  const dopo = conto(cent(l.annuo + lordoInPiu), r, comune, { mesi: l.mesi });
  const netto = cent(dopo.netto - prima.netto);
  const det = (c) => c.fisco.detrazioni.filter((d) => d.id !== 'cuneo').reduce((x, d) => x + d.euro, 0);
  const cuneo = (c) => (c.fisco.detrazioni.find((d) => d.id === 'cuneo')?.euro || 0) + (c.fisco.bonus.find((b) => b.id === 'somma')?.euro || 0);
  const ti = (c) => c.fisco.bonus.find((b) => b.id === 'integrativo')?.euro || 0;
  const righe = [
    { nome: 'Contributi in più', euro: cent(prima.contributi.totale - dopo.contributi.totale) },
    { nome: 'IRPEF lorda in più', euro: cent(prima.fisco.lorda - dopo.fisco.lorda) },
    { nome: 'Detrazioni da lavoro e familiari', euro: cent(det(dopo) - det(prima)) },
    { nome: 'Taglio del cuneo (somma esente o ulteriore detrazione)', euro: cent(cuneo(dopo) - cuneo(prima)) },
    { nome: 'Trattamento integrativo', euro: cent(ti(dopo) - ti(prima)) },
    { nome: 'Addizionali regionale e comunale', euro: cent(prima.addizionali - dopo.addizionali) },
  ].filter((x) => Math.abs(x.euro) >= 0.01);
  // Le detrazioni non usate (IRPEF già a zero) non contano: la differenza chiude il conto.
  const resto = cent(netto - lordoInPiu - righe.reduce((x, y) => x + y.euro, 0));
  if (Math.abs(resto) >= 0.02) righe.push({ nome: 'Detrazioni che prima non riuscivi a usare tutte', euro: resto });

  let rinnovo = null;
  if (r.rapporto !== 'pubblico' && r.rinnovo === true) {
    if (r.reddito_2025_ok === true) {
      const contributi = cent(dopo.contributi.totale - prima.contributi.totale);
      const imposta = cent(((lordoInPiu - contributi) * P.rinnovi.aliquota) / 100);
      rinnovo = { esito: 'si', contributi, imposta, netto: cent(lordoInPiu - contributi - imposta) };
    } else if (r.reddito_2025_ok === false) rinnovo = { esito: 'no' };
    else rinnovo = { esito: 'dato' };
  }
  return {
    lordo: lordoInPiu, netto, quota: lordoInPiu ? netto / lordoInPiu : 0, righe, dopo, rinnovo,
    perMensilita: { lordo: cent(lordoInPiu / ((l.mensilita * l.mesi) / 12)), netto: cent(netto / ((l.mensilita * l.mesi) / 12)) },
  };
}

// ---------- il controllo della busta ----------

/** Le percentuali di contributi più comuni, per riconoscere quella che si vede in busta. */
export function riconosciAliquota(p) {
  const c = P.contributi;
  const note = [
    [c.dipendente, 'solo contributo pensionistico, dipendente privato'],
    [c.dipendente + c.cigs, 'con la cassa integrazione straordinaria (industria oltre 15 dipendenti)'],
    [c.dipendente + c.fis5, 'con il fondo di integrazione salariale, fino a 5 dipendenti'],
    [c.dipendente + c.fis, 'con il fondo di integrazione salariale, oltre 5 dipendenti'],
    [c.dipendente + c.fis + c.cigs, 'con fondo di integrazione salariale e cassa straordinaria, oltre 15 dipendenti'],
    [c.apprendista, 'apprendista'],
    [c.apprendista + c.fis5, 'apprendista, con il fondo di integrazione salariale'],
    [c.apprendista + c.fis, 'apprendista, con il fondo di integrazione salariale'],
    [c.apprendista + c.cigs, 'apprendista, con la cassa integrazione straordinaria'],
    [c.apprendista + c.fis + c.cigs, 'apprendista, con fondo e cassa straordinaria'],
    [c.stato + c.credito, 'dipendente dello Stato'],
    [c.enti + c.credito, 'dipendente di enti locali o sanità'],
    [c.stato + c.credito + (c.tfs * c.tfsBase) / 100, 'dipendente dello Stato con TFS'],
    [c.enti + c.credito + (c.tfs * c.tfsBase) / 100, 'dipendente di enti locali o sanità con TFS'],
  ];
  const [val, nome] = note.sort((a, b) => Math.abs(a[0] - p) - Math.abs(b[0] - p))[0];
  return Math.abs(val - p) <= 0.035 ? { perc: cent(val), nome } : null;
}

const GIORNI = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/**
 * Confronta la busta di un mese con le regole. Ogni voce si controlla partendo da quella che la persona legge,
 * così un errore non si trascina sulle voci dopo.
 */
export function controllaBusta(l, c, m, r) {
  const servono = [];
  const lordo = num(r.b_lordo) ?? null;
  const netto = num(r.b_netto);
  const mese = num(r.b_mese);
  if (!(lordo > 0)) servono.push({ id: 'b_lordo', testo: 'il totale lordo del mese' });
  if (netto === null) servono.push({ id: 'b_netto', testo: 'il netto della busta' });
  if (!mese) servono.push({ id: 'b_mese', testo: 'il mese della busta' });
  if (servono.length) return { servono };

  const extra = r.b_con_aggiuntiva === true ? Math.min(num(r.b_aggiuntiva) ?? l.mensile, lordo) : 0;
  const voci = [];
  const dif = (a, b) => cent(a - b);
  const voce = (id, nome, visto, atteso, tolleranza, testi, fonte) => {
    const v = num(visto);
    const d = v === null ? null : dif(v, atteso);
    const esito = v === null ? 'dato' : Math.abs(d) <= tolleranza ? 'torna' : 'diverso';
    voci.push({ id, nome, visto: v, atteso: cent(atteso), differenza: d, esito, testo: esito === 'dato' ? testi.dato || 'Non l\'hai scritta: uso la mia stima.' : esito === 'torna' ? testi.torna || 'In linea con le regole.' : testi.diverso(d, v), fonte });
    return v === null ? cent(atteso) : v;
  };

  // 1. contributi
  const attContr = cent(contributiMese(lordo - extra, r) + (extra ? contributiMese(extra, r, { aggiuntiva: true }) : 0));
  const vistoContr = num(r.b_contributi);
  const percVista = vistoContr !== null ? (vistoContr / lordo) * 100 : null;
  const nota = percVista !== null ? riconosciAliquota(percVista) : null;
  const contr = voce('contributi', 'Contributi', r.b_contributi, attContr, Math.max(2, lordo * 0.0006), {
    diverso: () => (nota
      ? `Trattengono il ${perc(percVista)} del lordo: è l'aliquota «${nota.nome}». Controlla di aver scelto l'azienda giusta qui a sinistra.`
      : percVista < P.contributi.apprendista - 0.2
        ? `Trattengono solo il ${perc(percVista)} del lordo. Può dipendere da un esonero, da somme senza contributi o da un mese con malattia pagata dall'INPS: chiedi.`
        : `Trattengono il ${perc(percVista)} del lordo, una percentuale che non riconosco. Può esserci un conguaglio, un fondo bilaterale o un lordo diverso dall'imponibile contributivo: chiedi.`),
  }, 'ivs');

  // 2. imponibile fiscale
  const imp = voce('imponibile', 'Imponibile fiscale (IRPEF)', r.b_imponibile, lordo - contr - m.ordinario.fondo, 3, {
    diverso: (d) => (d > 0
      ? 'È più alto del lordo meno i contributi: di solito c\'è un valore tassato che non ti arriva in denaro (auto aziendale, altri benefici) o il fondo pensione non è stato tolto.'
      : 'È più basso del lordo meno i contributi: di solito ci sono somme esenti, fondo pensione o fondo sanitario, oppure somme tassate a parte (premi, notturno, rinnovi).'),
  }, 'tuir51');

  // 3. IRPEF lorda: il mese e la mensilità in più si calcolano separati
  const impExtra = extra ? imp * (extra / lordo) : 0;
  const attLorda = cent(irpefMese(imp - impExtra) + (extra ? irpefMese(impExtra) : 0));
  const lorda = voce('irpef_lorda', 'IRPEF lorda', r.b_irpef_lorda, attLorda, Math.max(3, attLorda * 0.01), {
    diverso: () => 'Non è lo scaglione mensile applicato all\'imponibile: succede con i conguagli, con gli arretrati o con somme tassate a parte.',
  }, 'ritenute');

  // 4. detrazioni, in proporzione ai giorni del mese
  const annue = c.fisco.detrazioni.reduce((a, d) => a + d.euro, 0);
  const giorni = GIORNI[mese - 1];
  const attDet = Math.min(lorda, cent(l.mesi === 12 ? (annue * giorni) / 365 : annue / l.mesi));
  const det = voce('detrazioni', 'Detrazioni', r.b_detrazioni, attDet, Math.max(6, attDet * 0.1), {
    diverso: (d) => (d < 0
      ? `Sono più basse del previsto. Controlla i giorni di detrazione del mese, se mancano i familiari a carico che hai dichiarato e se c'è l'ulteriore detrazione del taglio del cuneo${c.fisco.detrazioni.some((x) => x.id === 'cuneo') ? ', che con il tuo reddito spetta' : ''}.`
      : 'Sono più alte del previsto. Controlla che non ci siano familiari non più a carico: a fine anno quelle non spettanti si restituiscono.'),
  }, 'tuir13');

  // 5. bonus in busta
  const attBonus = cent(imp * ((c.fisco.bonus.find((b) => b.id === 'somma')?.euro || 0) / (c.imponibile || 1)) + m.ordinario.integrativo);
  const bonus = voce('bonus', 'Trattamento integrativo e somma del cuneo', r.b_bonus, attBonus, Math.max(6, attBonus * 0.1), {
    torna: attBonus ? 'In linea con le regole.' : 'Con il tuo reddito non spettano, e infatti non ci sono.',
    diverso: (d) => (d < 0
      ? 'Ricevi meno del previsto. Il datore li dà in automatico, salvo che tu abbia chiesto di non averli: se spettano, li recuperi al conguaglio o con il 730.'
      : 'Ricevi più del previsto. Se a fine anno risulta che non spettano, il datore li riprende a rate.'),
  }, attBonus && !c.fisco.bonus.some((b) => b.id === 'somma') ? 'integrativo' : 'cuneo');

  // 6. IRPEF netta
  const irpef = voce('irpef', 'IRPEF trattenuta', r.b_irpef, Math.max(0, lorda - det), 3, {
    diverso: () => 'Non è l\'IRPEF lorda meno le detrazioni. Guarda se c\'è una riga di conguaglio, un rimborso o un debito del 730.',
  }, 'ritenute');

  // 7. addizionali: si riferiscono all'anno prima, quindi è solo un ordine di grandezza
  const attAdd = mese === 12 ? 0 : m.rataAddizionali;
  const vistoAdd = num(r.b_addizionali);
  const addizionali = vistoAdd ?? attAdd;
  const addStima = c.completo || mese === 12;
  voci.push({
    id: 'addizionali', nome: 'Addizionali regionale e comunale', visto: vistoAdd, atteso: addStima ? attAdd : null,
    differenza: vistoAdd === null || !addStima ? null : dif(vistoAdd, attAdd), fonte: 'regionale',
    esito: vistoAdd === null || !addStima ? 'dato' : Math.abs(vistoAdd - attAdd) <= Math.max(10, attAdd * 0.5) ? 'torna' : 'diverso',
    testo: !addStima ? 'Scegli il Comune per avere un ordine di grandezza.'
      : vistoAdd === null ? 'Non le hai scritte: uso una rata stimata.'
        : mese === 12 && vistoAdd > 10 ? 'Le rate delle addizionali dell\'anno prima finiscono con la busta di novembre: a dicembre chiedi che cosa sono.'
          : 'Sono le rate dell\'addizionale dell\'anno prima, più l\'acconto di quella comunale: dipendono dal reddito e dalla residenza di allora.',
  });

  // 8. la busta si chiude?
  const altre = num(r.b_altre) || 0;
  const esenti = num(r.b_esenti) || 0;
  const fondo = m.ordinario.fondo;
  const calcolato = cent(lordo - contr - fondo - irpef - addizionali + bonus - altre + esenti);
  const differenza = dif(netto, calcolato);
  const lette = voci.filter((v) => v.visto !== null).length;
  const soglia = lette >= 5 ? 2 : Math.max(15, lordo * 0.01);
  const chiude = Math.abs(differenza) <= soglia;
  return {
    servono, mese, lordo, netto, voci, lette, altre, esenti, fondo, calcolato, differenza, chiude,
    diverse: voci.filter((v) => v.esito === 'diverso'),
    cause: chiude ? [] : cause(differenza, mese, m, r),
  };
}

/** Che cosa può spiegare la differenza tra il netto visto e quello calcolato. */
export function cause(differenza, mese, m, r = {}) {
  const out = [];
  const fine = mese === 12 || mese <= 2;
  const metti = (titolo, testo, fonte = null, link = null) => out.push({ titolo, testo, fonte, link });
  if (differenza < 0) {
    if (fine) metti('Conguaglio di fine anno', `Tra dicembre e febbraio il datore rifà il conto dell'IRPEF di tutto l'anno.${m.conguaglio > 15 ? ` Con i tuoi dati stimo circa ${tondi(m.conguaglio)} in più da trattenere, perché la tredicesima è tassata senza guardare al reddito dell'anno.` : ''} Cerca una riga «conguaglio IRPEF».`, 'ritenute');
    if (mese !== 12) metti('Rate delle addizionali', 'L\'addizionale regionale e il saldo di quella comunale dell\'anno prima si trattengono in massimo 11 rate, fino a novembre; da marzo c\'è anche l\'acconto comunale.', 'comunale');
    metti('Trattenute che hai firmato tu', 'Quota sindacale, cessione del quinto, anticipi, mensa, fondo sanitario: non sono tasse e stanno in righe separate. La cessione arriva al massimo a un quinto del netto.', 'cessione');
    metti('Pignoramento dello stipendio', 'È una trattenuta ordinata da un giudice o dall\'agente della riscossione, con limiti precisi.', null, 'pignoramento');
    metti('Assenze non pagate', 'Ore o giorni di sciopero, permessi non retribuiti, aspettativa, o i primi giorni di malattia se il contratto collettivo non li paga: abbassano il lordo del mese.', null, 'malattia');
    metti('Bonus da restituire', 'Se il trattamento integrativo o il taglio del cuneo non spettavano, il datore li riprende: in otto rate il primo, in dieci il secondo, quando superano 60 euro.', 'integrativo');
    if (mese >= 7 && mese <= 12) metti('Debito del 730', 'Se hai fatto il 730 con il datore come sostituto, le imposte che devi vengono trattenute dallo stipendio dopo l\'estate.', null, 'dichiarazione');
    metti('Benefici tassati ma non pagati in denaro', 'Auto aziendale, alloggio, buoni oltre la soglia esente: entrano nel lordo e nelle tasse, ma il loro valore si toglie dal netto perché li hai già avuti.', 'tuir51');
  } else {
    metti('Straordinari, notti, festivi e indennità', `Alzano il lordo del mese: controlla che ci siano nel totale che hai scritto.${r.rapporto === 'pubblico' ? ` Nel 2026 una parte dei compensi accessori può essere tassata al ${P.accessorio.aliquota}%.` : ` Nel 2026 le maggiorazioni per notte, festivi e turni possono essere tassate al ${P.notturno.aliquota}% invece che a scaglioni.`}`, r.rapporto === 'pubblico' ? 'accessorio' : 'notturno');
    if (r.rapporto !== 'pubblico') metti('Premio di risultato o aumento da rinnovo', `I premi di produttività possono essere tassati all'${P.premi.aliquota}%, gli aumenti dei rinnovi contrattuali al ${P.rinnovi.aliquota}%: il netto è più alto del conto a scaglioni.`, 'premi');
    metti('Rimborsi e welfare', `Trasferte, buoni pasto (esenti fino a ${P.buoniPasto.elettronici} euro al giorno se elettronici, ${P.buoniPasto.carta} se di carta), bollette e affitto rimborsati entro le soglie: si aggiungono al netto senza tasse.`, 'fringe');
    if (mese >= 7 && mese <= 12) metti('Rimborso del 730', 'Se il 730 è a credito, il rimborso arriva in busta dal mese dopo l\'invio dei conti al datore.', null, 'dichiarazione');
    if (fine) metti('Conguaglio di fine anno a tuo favore', `Il datore rifà il conto dell'IRPEF dell'anno e può restituirti qualcosa.${m.conguaglio < -15 ? ` Con i tuoi dati stimo circa ${tondi(-m.conguaglio)}.` : ''}`, 'ritenute');
    metti('Arretrati o mensilità in più', 'Arretrati del contratto, tredicesima, quattordicesima, ferie non godute pagate a fine rapporto: cerca una riga a parte.', 'ritenute');
  }
  return out;
}

// ---------- la prescrizione ----------

/** Cinque anni dal giorno in cui lo stipendio è stato pagato: la lettura più prudente. */
export function prescrizione(dataPagamento) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dataPagamento || '');
  if (!m) return null;
  const giorno = m[2] === '02' && m[3] === '29' ? '28' : m[3];
  return `${Number(m[1]) + P.prescrizioneAnni}-${m[2]}-${giorno}`;
}

// ---------- il glossario ----------

export const GLOSSARIO = [
  ['Paga base o minimo tabellare', 'La paga minima del tuo livello, scritta nel contratto collettivo.', null],
  ['Contingenza ed EDR', 'Due voci storiche, fisse, che si aggiungono al minimo. In molti contratti sono già dentro la paga base.', null],
  ['Scatti di anzianità', 'Aumenti automatici dopo un certo numero di anni nella stessa azienda. Quanti e di quanto lo dice il contratto collettivo.', null],
  ['Superminimo', 'Quello che l\'azienda ti dà oltre il minimo. Se è «assorbibile», può ridursi quando sale il minimo del contratto.', null],
  ['Ratei di tredicesima e quattordicesima', 'Ogni mese maturi un dodicesimo della mensilità in più. La quattordicesima c\'è solo se il tuo contratto la prevede.', null],
  ['Totale competenze', 'Il lordo del mese: tutto quello che hai guadagnato prima di contributi e tasse.', 'busta'],
  ['Imponibile previdenziale', 'La cifra su cui si calcolano i contributi.', 'ivs'],
  ['Contributi IVS', 'I contributi per la pensione: invalidità, vecchiaia e superstiti. Il dipendente privato versa il 9,19%, il resto lo paga l\'azienda.', 'ivs'],
  ['FIS, CIGS', 'Piccoli contributi per la cassa integrazione: 0,17% o 0,27% per il fondo di integrazione salariale, 0,30% per la cassa straordinaria. Dipendono dal settore e dalla dimensione dell\'azienda.', 'fis'],
  ['Imponibile fiscale', 'Il lordo meno i contributi. Su questa cifra si calcola l\'IRPEF.', 'tuir51'],
  ['IRPEF lorda', 'L\'imposta a scaglioni: 23% fino a 28.000 euro l\'anno, 33% fino a 50.000, 43% oltre. Ogni mese gli scaglioni si dividono per dodici.', 'tuir11'],
  ['Detrazioni', 'Lo sconto sull\'IRPEF per chi lavora e per i familiari a carico. Si contano in base ai giorni. Sulla tredicesima non si applicano: per questo è più leggera di uno stipendio normale.', 'tuir13'],
  ['Trattamento integrativo', 'L\'ex «bonus Renzi»: 100 euro al mese, di solito per chi ha un reddito fino a 15.000 euro. Non è tassato.', 'integrativo'],
  ['Taglio del cuneo', 'Fino a 20.000 euro di reddito è una somma in più, non tassata; da 20.000 a 40.000 è una detrazione, fino a 1.000 euro l\'anno.', 'cuneo'],
  ['Addizionali regionale e comunale', 'Le tasse della Regione e del Comune di residenza. In busta trovi le rate di quelle dell\'anno prima, fino a novembre.', 'regionale'],
  ['Conguaglio', 'A fine anno il datore rifà il conto delle tasse di tutti i mesi: se hai pagato poco trattiene la differenza, se hai pagato troppo te la restituisce.', 'ritenute'],
  ['Imposta sostitutiva', `Una tassa più bassa al posto dell'IRPEF. Nel 2026: ${P.premi.aliquota}% sui premi di produttività, ${P.rinnovi.aliquota}% sugli aumenti dei rinnovi, ${P.notturno.aliquota}% su notti, festivi e turni, entro soglie precise.`, 'rinnovi'],
  ['Welfare e fringe benefit', 'Beni e servizi pagati dal datore. Entro certe soglie non sono tassati.', 'fringe'],
  ['Cessione del quinto', 'Un prestito che rimborsi con una trattenuta in busta, al massimo un quinto del netto.', 'cessione'],
  ['Quota TFR', 'La parte di liquidazione maturata nel mese: il lordo diviso 13,5, meno lo 0,50%. Non è nel netto: l\'azienda l\'accantona o la versa al fondo pensione.', 'tfr'],
  ['Ferie, ROL ed ex festività', 'Ore maturate, usate e residue. Controlla che il residuo di un mese sia il punto di partenza di quello dopo.', null],
  ['Netto a pagare', 'Quello che arriva sul conto. Può essere arrotondato all\'euro, con la differenza recuperata il mese dopo.', null],
];

// ---------- la funzione principale ----------

/**
 * @param {object} r risposte (id delle domande di src/domande.js): caso ('netto'|'controllo'|'aumento'), lordo, periodo
 *   ('mese'|'anno'), mensilita, rapporto ('privato'|'pubblico'), azienda, apprendista, ente, tfs, part_time, percentuale,
 *   tutto_anno, mesi, coniuge_carico, figli21, quota_figli, ascendenti, mamma3, fondo_pensione (al mese), aumento…, b_…
 * @param {{ comune?: object|null }} opz comune = preparaComune(stato, riga, scheda) di tasse/src/regole.js
 */
export function valutaBusta(r = {}, { comune = null } = {}) {
  const caso = CASI.some(([c]) => c === r.caso) ? r.caso : 'netto';
  const e = { caso, anno: P.anno, servono: [], note: [], avvertenze: avvertenze(), fonti: [], annuo: null, mese: null, tfr: null, controllo: null, aumento: null, scadenza: null, comune: comune ? { nome: comune.nome, istat: comune.istat, regione: comune.regione } : null };
  // Nel controllo, se non hai scritto il lordo fisso uso quello del mese.
  const risposte = { ...r };
  if (caso === 'controllo' && !(num(r.lordo) > 0) && num(r.b_lordo) > 0 && r.b_con_aggiuntiva !== true) { risposte.lordo = r.b_lordo; risposte.periodo = 'mese'; e.note.push('Non hai scritto la paga lorda fissa: uso il lordo di questo mese come se fosse uguale tutto l\'anno.'); }
  const l = lordoAnnuo(risposte);
  if (caso === 'aumento' && !(num(r.aumento) > 0)) l.servono = [...l.servono, { id: 'aumento', testo: 'l\'aumento lordo' }];
  e.prescrizione = prescrizione(r.data_pagamento);
  if (caso === 'controllo' && num(r.b_anno) !== null && num(r.b_anno) !== P.anno) {
    e.verdetto = { tono: 'dato', titolo: `Conosco le regole del ${P.anno}`, testo: `Detrazioni, scaglioni e contributi cambiano ogni anno: una busta del ${num(r.b_anno)} va controllata con le regole di allora. Puoi comunque usare la lettera per chiedere chiarimenti.` };
    e.fonti = fontiDi(e);
    return e;
  }
  if (l.servono.length) {
    e.servono = l.servono;
    e.verdetto = { tono: 'dato', titolo: `Per fare il conto mi serve ${l.servono.map((s) => s.testo).join(', ')}`, testo: 'Trovi tutto nel contratto, nella lettera di assunzione o nella parte alta della busta paga.' };
    e.fonti = fontiDi(e);
    return e;
  }
  risposte.fondo_annuo = (num(r.fondo_pensione) || 0) * l.mensilita * l.quota;
  const c = conto(l.annuo, risposte, comune, { mesi: l.mesi });
  const m = meseTipo(l, c, risposte);
  e.lordo = l;
  e.annuo = c;
  e.mese = m;
  if (r.rapporto !== 'pubblico') e.tfr = quotaTfr(l.annuo, l.mesi);
  e.note.push(...c.contributi.note, ...c.fisco.note);
  if (c.fondo > P.fondoPensione) e.note.push(`Dal reddito si tolgono al massimo ${it(P.fondoPensione)} euro l'anno di contributi al fondo pensione, compresi quelli del datore.`);
  if (l.mesi < 12) e.note.push('Hai lavorato solo una parte dell\'anno: detrazioni e bonus sono ridotti in proporzione ai mesi. La legge conta i giorni, quindi può cambiare di qualche euro.');
  if (comune) for (const x of [['regionale', c.regionale], ['comunale', c.comunale]]) for (const n of x[1].note || []) e.note.push(`Addizionale ${x[0]}: ${n.charAt(0).toLowerCase()}${n.slice(1)}`);
  const senza = c.completo ? '' : ' Mancano le addizionali regionale e comunale: scegli il Comune di residenza.';

  if (caso === 'controllo') {
    const k = controllaBusta(l, c, m, risposte);
    if (k.servono.length) {
      e.servono = k.servono;
      e.verdetto = { tono: 'dato', titolo: `Per il controllo mi serve ${k.servono.map((s) => s.testo).join(', ')}`, testo: `Intanto, con questo contratto un mese normale vale circa ${tondi(m.ordinario.netto)} netti${c.addizionali ? `, ${tondi(m.nettoConRate)} nei mesi con le rate delle addizionali` : ''}.` };
    } else {
      e.controllo = k;
      if (k.chiude && !k.diverse.length) e.verdetto = { tono: 'si', titolo: 'La busta torna', testo: `Dalle voci che hai scritto il netto dovrebbe essere circa ${euro(k.calcolato)}: in busta c'è ${euro(k.netto)}.${k.lette < 5 ? ' Scrivi anche le altre voci per un controllo più preciso.' : ''}` };
      else if (k.chiude) e.verdetto = { tono: 'forse', titolo: `Il totale torna, ma ${k.diverse.length === 1 ? 'una voce è diversa' : `${k.diverse.length} voci sono diverse`} da come me l'aspetto`, testo: `Da guardare: ${k.diverse.map((v) => v.nome.toLowerCase()).join(', ')}. Può esserci un motivo valido: leggi la spiegazione e, se non basta, chiedi.` };
      else e.verdetto = { tono: 'forse', titolo: `${tondi(Math.abs(k.differenza))} in ${k.differenza < 0 ? 'meno' : 'più'} di quanto risulta dalle voci`, testo: `Il conto dà circa ${euro(k.calcolato)}, in busta c'è ${euro(k.netto)}. Non vuol dire che c'è un errore: guarda sotto che cosa può spiegarlo.${k.diverse.length ? ` Guarda anche ${k.diverse.map((v) => v.nome.toLowerCase()).join(', ')}: l'importo non è quello che mi aspetto.` : ''}` };
    }
  } else if (caso === 'aumento') {
    const a = calcolaAumento(l, risposte, comune, c);
    e.aumento = a;
    const cinque = a.rinnovo?.esito === 'si';
    const netto = cinque ? a.rinnovo.netto : a.netto;
    e.verdetto = netto <= 0
      ? { tono: 'forse', titolo: `Di ${tondi(a.lordo)} lordi in un anno non ti resta nulla in più`, testo: `Il netto scende di ${tondi(-netto)}: con l'aumento passi una soglia e perdi un bonus o una detrazione.${senza}` }
      : { tono: 'si', titolo: `Di ${tondi(a.lordo)} lordi ti restano circa ${tondi(netto)} in un anno`, testo: `Sono ${it((100 * netto) / a.lordo)} euro ogni 100${cinque ? `, con l'imposta del ${P.rinnovi.aliquota}% sugli aumenti da rinnovo` : ''}: circa ${tondi(netto / ((l.mensilita * l.mesi) / 12))} per ogni mensilità.${senza}` };
    e.scaletta = [50, 100, 200, 300, 500].map((x) => { const y = calcolaAumento(l, { ...risposte, aumento: x, aumento_periodo: 'mese', rinnovo: false }, comune, c); return { lordo: x, netto: y.perMensilita.netto, annuo: y.netto }; });
  } else {
    e.verdetto = { tono: 'si', titolo: `Circa ${tondi(m.ordinario.netto)} netti in un mese normale, ${tondi(c.netto)} in un anno`, testo: `Da ${tondi(l.annuo)} lordi l'anno.${c.addizionali ? ` Nei mesi con le rate delle addizionali arrivi a circa ${tondi(m.nettoConRate)}.` : ''}${senza}` };
  }
  if (!r.rapporto) e.note.push('Non mi hai detto se lavori nel privato o nel pubblico: uso le regole del privato.');
  e.fonti = fontiDi(e);
  return e;
}

function avvertenze() {
  return [
    `Le cifre sono quelle del ${P.anno}. La legge di bilancio 2027 è in approvazione: scaglioni, detrazioni, imposte ridotte ed esoneri possono cambiare dal 1° gennaio 2027. Da quel giorno le regole sull'IRPEF passano nel nuovo testo unico (d.lgs. 117/2026).`,
    'Il conto vale per chi ha un solo lavoro e nessun altro reddito. Con due lavori, o con disoccupazione e stipendio nello stesso anno, a fine anno può esserci da pagare.',
    'Non conosco il tuo contratto collettivo: se la paga base, il livello o le maggiorazioni sono giusti te lo dice il sindacato o un consulente del lavoro.',
    'Lavoro domestico, agricolo, marittimo, giornalistico e sportivo hanno contributi diversi: qui non ci sono.',
  ];
}

function fontiDi(e) {
  const k = new Set(['tuir11', 'l199_3', 'tuir13', 'cuneo', 'integrativo', 'ritenute', 'regionale', 'comunale', 'busta', 'tuir51']);
  for (const x of e.annuo?.contributi.righe || []) k.add(x.fonte);
  for (const x of e.annuo?.fisco.detrazioni || []) k.add(x.fonte);
  if (k.has('ivs') || k.has('fis')) k.add('ivs2023');
  if (k.has('uno')) k.add('valori2026');
  if (e.annuo?.fondo) k.add('fondo');
  if (e.tfr) { k.add('tfr'); k.add('tfr_contributo'); }
  if (e.caso === 'aumento') k.add('rinnovi');
  if (e.caso === 'controllo') { for (const x of ['busta2', 'sanzioni', 'prescrizione', 'interruzione', 'mora', 'interessi', 'contributi5']) k.add(x); for (const c of e.controllo?.cause || []) if (c.fonte) k.add(c.fonte); }
  k.add('testo_unico');
  return [...k].filter((x) => FONTI[x]).map((x) => ({ id: x, ...FONTI[x] }));
}

/** L'esito in testo semplice, per l'assistente e il server MCP. */
export function testo(e) {
  const o = [`${e.verdetto.titolo}. ${e.verdetto.testo}`];
  const c = e.annuo;
  if (c) {
    o.push(`Anno ${e.anno}: lordo ${euro(c.lordo)}; contributi ${euro(c.contributi.totale)} (${perc(c.contributi.aliquota)})${c.fondo ? `; fondo pensione ${euro(c.fondo)}` : ''}; imponibile fiscale ${euro(c.imponibile)}; IRPEF lorda ${euro(c.fisco.lorda)}${c.fisco.detrazioni.map((d) => `, meno ${d.nome.toLowerCase()} ${euro(d.euro)}`).join('')}; IRPEF netta ${euro(c.fisco.netta)}.`);
    for (const b of c.fisco.bonus) o.push(`In più: ${b.nome.toLowerCase()} ${euro(b.euro)}.`);
    const add = (n, a) => `Addizionale ${n}: ${a.euro === null ? 'serve il Comune di residenza' : euro(a.euro)}.`;
    o.push(add('regionale', c.regionale), add('comunale', c.comunale));
    o.push(`Netto dell'anno ${euro(c.netto)}${c.completo ? '' : ' prima delle addizionali'}.`);
    const m = e.mese;
    o.push(`Mese normale: ${euro(m.ordinario.netto)}${m.rataAddizionali ? `, ${euro(m.nettoConRate)} con la rata delle addizionali` : ''}.${m.aggiuntiva ? ` Tredicesima${m.quante > 1 ? ' e mensilità in più' : ''}: ${euro(m.aggiuntiva.netto)} l'una, perché non ha detrazioni.` : ''}${Math.abs(m.conguaglio) > 15 ? ` Conguaglio di fine anno: circa ${tondi(Math.abs(m.conguaglio))} ${m.conguaglio > 0 ? 'da trattenere' : 'da restituire'}.` : ''}`);
    if (e.tfr) o.push(`TFR che matura: circa ${euro(e.tfr.anno)} nell'anno, fuori dal netto.`);
  }
  if (e.aumento) {
    o.push(`Aumento di ${euro(e.aumento.lordo)} lordi l'anno: ${e.aumento.righe.map((x) => `${x.nome.toLowerCase()} ${euro(x.euro)}`).join('; ')}. Restano ${euro(e.aumento.netto)} con la tassazione ordinaria.`);
    const n = e.aumento.rinnovo;
    if (n?.esito === 'si') o.push(`Se l'aumento viene da un rinnovo del contratto collettivo firmato dal 2024 al 2026: imposta del ${P.rinnovi.aliquota}% (${euro(n.imposta)}) e ${euro(n.netto)} netti, salvo rinuncia scritta.`);
  }
  if (e.controllo) {
    for (const v of e.controllo.voci) o.push(`- ${v.nome}: ${v.visto === null ? 'non scritta' : euro(v.visto)}${v.atteso === null ? '' : `, attesa ${euro(v.atteso)}`}${v.esito === 'diverso' ? `. ${v.testo}` : ''}`);
    if (e.controllo.cause.length) o.push(`Che cosa può spiegare la differenza: ${e.controllo.cause.map((x) => x.titolo.toLowerCase()).join('; ')}.`);
  }
  if (e.prescrizione) o.push(`Le differenze di stipendio si prescrivono in 5 anni: per prudenza scrivi entro il ${e.prescrizione.split('-').reverse().join('/')}.`);
  o.push(...e.note, ...e.avvertenze);
  return o.join('\n');
}
