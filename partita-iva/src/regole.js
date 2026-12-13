// Regole di «Aprire la partita IVA: quanto pago». Regime forfettario delle persone fisiche
// (legge 190/2014, art. 1, commi 54-89, testo vigente; dal 1° gennaio 2027 d.lgs. 117/2026, artt. 232-241
// e allegato D, con le stesse regole e gli stessi numeri): reddito con il coefficiente del gruppo ATECO,
// imposta sostitutiva del 5% (primi cinque anni, se ricorrono i requisiti) o del 15%, contributi INPS
// 2026 (Gestione separata; artigiani e commercianti con il minimale e la riduzione del 35%), cause che
// escludono, soglie di 85.000 e 100.000 euro, confronto con l'IRPEF a scaglioni del regime ordinario,
// calendario di saldo e acconti, bollo sulle fatture.
// Regole scritte come codice, ogni cifra con la sua fonte (FONTI, da src/dati/fonti.js, generato da
// scripts/partita-iva-dati.py dopo aver ritrovato le frasi nei testi letti il 13/12/2026 su Normattiva,
// INPS e ISTAT). Niente DOM: le stesse funzioni servono alla pagina, ai test e al server MCP.
// Il sito dell'Agenzia delle Entrate blocca i programmi: la sua prassi non è stata letta e dove conta
// lo strumento lo dice.

import { data, iso, aggiungiGiorni, festivo, giorniTra, oggi as oggiDi } from './comune/date.js';
import FONTI_DATI, { VERIFICATO as V } from './dati/fonti.js';

export const VERIFICATO = V;
/** I valori numerici (contributi, IRPEF) sono quelli del 2026: quelli del 2027 escono a gennaio-febbraio 2027. */
export const ANNO_VALORI = 2026;
export const FONTI = FONTI_DATI;

/** Gruppi dell'allegato 4 della legge 190/2014 (dal 2027 allegato D del d.lgs. 117/2026), codici ATECO 2007. */
export const GRUPPI = {
  1: { nome: 'Industrie alimentari e delle bevande', coeff: 40, codici: '10, 11' },
  2: { nome: 'Commercio all\'ingrosso e al dettaglio', coeff: 40, codici: '45; da 46.2 a 46.9; da 47.1 a 47.7; 47.9' },
  3: { nome: 'Commercio ambulante di prodotti alimentari e bevande', coeff: 40, codici: '47.81' },
  4: { nome: 'Commercio ambulante di altri prodotti', coeff: 54, codici: '47.82, 47.89' },
  5: { nome: 'Costruzioni e attività immobiliari', coeff: 86, codici: '41, 42, 43; 68' },
  6: { nome: 'Intermediari del commercio', coeff: 62, codici: '46.1' },
  7: { nome: 'Alloggio e ristorazione', coeff: 40, codici: '55, 56' },
  8: { nome: 'Attività professionali, scientifiche, tecniche, sanitarie, di istruzione, servizi finanziari e assicurativi', coeff: 78, codici: '64, 65, 66; da 69 a 75; 85; 86, 87, 88' },
  9: { nome: 'Altre attività economiche', coeff: 67, codici: 'agricoltura, industria, energia, rifiuti, trasporti, informazione e comunicazione, noleggio e servizi alle imprese, cultura e sport, servizi alla persona e le altre divisioni' },
};

/** Il gruppo dell'allegato 4 per un codice ATECO 2007 (o ATECO 2022, il suo aggiornamento). */
export function gruppoAteco2007(codice) {
  const c = String(codice || '').trim();
  const d = c.slice(0, 2), g = c.slice(0, 4), cl = c.slice(0, 5);
  if (!/^\d\d/.test(d)) return null;
  if (d === '10' || d === '11') return 1;
  if (d === '45') return 2;
  if (d === '46') return g === '46.1' ? 6 : 2;
  if (d === '47') return cl === '47.81' ? 3 : g === '47.8' ? 4 : 2;
  if (['41', '42', '43', '68'].includes(d)) return 5;
  if (d === '55' || d === '56') return 7;
  if (['64', '65', '66', '69', '70', '71', '72', '73', '74', '75', '85', '86', '87', '88'].includes(d)) return 8;
  return 9;
}

/** I numeri delle regole, con la fonte accanto. */
export const P = {
  sogliaAccesso: 85000, // l. 190/2014, c. 54, lett. a; TU 117/2026, art. 232
  sogliaUscita: 100000, // c. 71; TU art. 238
  spesePersonale: 20000, // c. 54, lett. b
  aliquota: 15, // c. 64
  aliquotaStart: 5, // c. 65
  anniStart: 5, // anno di inizio e i quattro successivi
  gs: { aliquota: 26.07, ridotta: 24, minimale: 18808, massimale: 122295 }, // INPS circ. 8/2026
  ac: { // INPS circ. 14/2026
    minimale: 18808, fascia: 56224, massimale: 122295, riduzione: 35, maternitaMese: 0.62,
    artigiani: { nome: 'artigiani', aliquota: 24, oltre: 25, fisso: 4521.36, ivsFisso: 4513.92, mese: 376.78 },
    commercianti: { nome: 'commercianti', aliquota: 24.48, oltre: 25.48, fisso: 4611.64, ivsFisso: 4604.2, mese: 384.31 },
  },
  irpef: [[28000, 23], [50000, 33], [Infinity, 43]], // TUIR art. 11 (dal 2026)
  bollo: { importo: 2, soglia: 77.47 }, // DPR 642/1972 e d.l. 43/2013
  acconto: { soglia: 51.65, primaRataMin: 103 }, // l. 97/1977; DPR 435/2001, art. 17
  maggiorazione: 0.4, // DPR 435/2001, art. 17, c. 2
};

/** Limite dei redditi di lavoro dipendente e assimilati dell'anno prima (c. 57, lett. d-ter). */
export const sogliaDipendente = (anno) => (anno === 2025 || anno === 2026 ? 35000 : 30000);

export const PREVIDENZE = [
  ['gestione_separata', 'Gestione separata INPS (professionista senza cassa, lavoro autonomo)'],
  ['artigiani', 'Artigiani INPS (impresa artigiana)'],
  ['commercianti', 'Commercianti INPS (commercio, agenti, alloggio e ristorazione, servizi)'],
  ['cassa', 'Cassa del mio ordine professionale (avvocati, medici, ingegneri…)'],
];

const r2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
const num = (v) => (v === undefined || v === null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const annoDi = (s) => Number(String(s).slice(0, 4));

/** IRPEF lorda a scaglioni (TUIR, art. 11). */
export function irpefLorda(imponibile) {
  let resto = Math.max(0, imponibile), prima = 0, tot = 0;
  for (const [fino, aliq] of P.irpef) {
    const quota = Math.min(resto, fino - prima);
    if (quota <= 0) break;
    tot += quota * aliq / 100;
    resto -= quota;
    prima = fino;
  }
  return r2(tot);
}

/** Detrazione per redditi di lavoro autonomo e d'impresa minore (TUIR, art. 13, commi 5, 5-ter e 6). */
export function detrazioneAutonomo(rc) {
  const q = (x) => Math.floor(x * 10000) / 10000; // comma 6: quattro cifre decimali
  let d = 0;
  if (rc <= 5500) d = 1265;
  else if (rc <= 28000) d = 500 + 765 * q((28000 - rc) / 22500);
  else if (rc <= 50000) d = 500 * q((50000 - rc) / 22000);
  if (rc > 11000 && rc <= 17000) d += 50;
  return r2(d);
}

/** Primo giorno utile per un versamento: se cade di sabato o festivo slitta (TU 33/2025, art. 8, c. 1). */
export function giornoUtile(s) {
  let d = data(s);
  while (d.getUTCDay() === 6 || festivo(d)) d = aggiungiGiorni(d, 1);
  return iso(d);
}

/** Contributi artigiani o commercianti su una base di reddito (INPS circ. 14/2026; riduzione l. 190/2014, c. 77). */
export function contributiAC(base, tipo, ridotti = false, mesi = 12) {
  const t = P.ac[tipo];
  const k = ridotti ? (100 - P.ac.riduzione) / 100 : 1;
  const minimale = P.ac.minimale * mesi / 12;
  const fisso = r2(t.ivsFisso * mesi / 12 * k + P.ac.maternitaMese * mesi);
  const b = Math.min(Math.max(0, base), P.ac.massimale);
  let ecc = 0;
  if (b > minimale) ecc = (Math.min(b, P.ac.fascia) - minimale) * t.aliquota / 100 + Math.max(0, b - P.ac.fascia) * t.oltre / 100;
  const eccedenza = r2(ecc * k);
  return { fisso, eccedenza, totale: r2(fisso + eccedenza), tipo, ridotti, aliquota: t.aliquota, rataFissa: r2(fisso / 4) };
}

/** Contributi della Gestione separata dei professionisti (INPS circ. 8/2026). */
export function contributiGS(base, ridotta = false) {
  const aliquota = ridotta ? P.gs.ridotta : P.gs.aliquota;
  return { totale: r2(Math.min(Math.max(0, base), P.gs.massimale) * aliquota / 100), aliquota };
}

/** I contributi per la previdenza scelta; null se serve un dato. */
function contributi(base, r, forfettario = true) {
  if (r.previdenza === 'gestione_separata') return { ...contributiGS(base, r.altra_copertura === true), gestione: 'gs' };
  if (r.previdenza === 'artigiani' || r.previdenza === 'commercianti') return { ...contributiAC(base, r.previdenza, forfettario && r.riduzione_35 === true), gestione: 'ac' };
  if (r.previdenza === 'cassa') {
    const c = num(r.contributi_cassa);
    return c === null ? null : { totale: r2(c), gestione: 'cassa' };
  }
  return null;
}

/** L'anno a cui si riferisce il conto: quello di inizio, oppure l'anno in corso se hai già aperto. */
export function annoRiferimento(r, oggi) {
  const corrente = annoDi(iso(oggiDi(oggi)));
  const inizio = num(r.anno_inizio);
  return inizio && inizio > corrente ? inizio : corrente;
}

/** Il 5% per i primi cinque anni (c. 65): 'si', 'no' o 'dato', con il perché. */
export function startUp(r, anno) {
  const inizio = num(r.anno_inizio);
  if (!inizio) return { esito: 'dato', perche: 'Serve l\'anno in cui hai aperto o aprirai la partita IVA.' };
  const fino = inizio + P.anniStart - 1;
  if (anno > fino) return { esito: 'no', fino, perche: `Il 5% vale per l'anno di inizio e i quattro successivi: per chi ha aperto nel ${inizio} è finito nel ${fino}.` };
  if (r.attivita_prima === true) return { esito: 'no', fino, perche: 'Nei tre anni prima dell\'inizio hai avuto un\'attività d\'impresa, arte o professione: il 5% non spetta.' };
  if (r.prosecuzione === true) return { esito: 'no', fino, perche: 'La nuova attività prosegue il lavoro che facevi prima da dipendente o collaboratore: il 5% non spetta (salvo che fosse la pratica obbligatoria).' };
  if (r.subentro === true) {
    const prec = num(r.ricavi_precedente);
    if (prec === null) return { esito: 'dato', fino, perche: 'Rilevi l\'attività di un altro: servono i suoi ricavi dell\'anno prima (fino a 85.000 euro il 5% resta).' };
    if (prec > P.sogliaAccesso) return { esito: 'no', fino, perche: 'L\'attività che rilevi aveva più di 85.000 euro di ricavi l\'anno prima: il 5% non spetta.' };
  }
  if (r.attivita_prima !== false || r.prosecuzione !== false || r.subentro === undefined) return { esito: 'dato', fino, perche: 'Rispondi alle domande sui tre anni prima e sul lavoro di prima per sapere se paghi il 5%.' };
  return { esito: 'si', fino, perche: `Paghi il 5% dal ${inizio} al ${fino} compreso, se i requisiti restano quelli che hai indicato.` };
}

/** Le cause che escludono dal forfettario, una per una: esito 'si' (sei escluso), 'no' (ok), 'dato', 'forse'. */
export function esclusioni(r, anno) {
  const out = [];
  const soglia = sogliaDipendente(anno);
  const dip = num(r.reddito_dip);
  // lett. d-ter: redditi di lavoro dipendente o assimilati (anche la pensione) dell'anno prima
  if (r.altro_reddito === 'nessuno') out.push({ id: 'dipendente', esito: 'no', titolo: 'Redditi da lavoro dipendente o pensione', testo: 'Non ne hai avuti nell\'anno prima: questa causa non ti riguarda.', fonte: 'l190_57' });
  else if (r.altro_reddito) {
    if (dip === null) out.push({ id: 'dipendente', esito: 'dato', titolo: 'Redditi da lavoro dipendente o pensione', testo: `Serve quanto hai avuto nel ${anno - 1}: oltre ${eurTxt(soglia)} il forfettario non è possibile, salvo che il lavoro sia finito.`, dato: 'reddito_dip', fonte: 'l190_57' });
    else if (dip <= soglia) out.push({ id: 'dipendente', esito: 'no', titolo: 'Redditi da lavoro dipendente o pensione', testo: `${eurTxt(dip)} nel ${anno - 1}: sotto il limite di ${eurTxt(soglia)}.`, fonte: soglia === 35000 ? 'l207_12' : 'l190_57' });
    else if (r.altro_reddito === 'dipendente' && r.cessato === true) out.push({ id: 'dipendente', esito: 'no', titolo: 'Redditi da lavoro dipendente', testo: `Più di ${eurTxt(soglia)}, ma il rapporto di lavoro è finito: il limite non conta.`, fonte: 'l190_57' });
    else if (r.altro_reddito === 'dipendente' && r.cessato === undefined) out.push({ id: 'dipendente', esito: 'dato', titolo: 'Redditi da lavoro dipendente', testo: `Più di ${eurTxt(soglia)}: il forfettario è possibile solo se quel lavoro è finito. Dimmi se è finito.`, dato: 'cessato', fonte: 'l190_57' });
    else out.push({ id: 'dipendente', esito: 'si', titolo: 'Redditi da lavoro dipendente o pensione', testo: `${eurTxt(dip)} nel ${anno - 1}, oltre il limite di ${eurTxt(soglia)}${r.altro_reddito === 'pensione' ? ' (la pensione conta come lavoro dipendente)' : ' e il rapporto è ancora in corso'}: nel ${anno} il forfettario non è possibile.`, fonte: soglia === 35000 ? 'l207_12' : 'l190_57' });
  } else out.push({ id: 'dipendente', esito: 'dato', titolo: 'Redditi da lavoro dipendente o pensione', testo: `Dimmi se nel ${anno - 1} hai avuto uno stipendio o una pensione: oltre ${eurTxt(soglia)} il forfettario non è possibile.`, dato: 'altro_reddito', fonte: 'l190_57' });
  // lett. d-bis: clienti che sono (o erano negli ultimi due anni) tuoi datori di lavoro
  if (r.ex_datore === true && r.pratica !== true) out.push({ id: 'ex_datore', esito: 'si', titolo: 'Lavoro soprattutto per il datore di lavoro', testo: 'Se fatturi soprattutto al datore di lavoro attuale o dei due anni prima (o a chi è collegato a lui), il forfettario non è possibile. Fa eccezione chi inizia dopo la pratica obbligatoria per una professione.', fonte: 'l190_57' });
  else if (r.ex_datore === true) out.push({ id: 'ex_datore', esito: 'no', titolo: 'Lavoro per l\'ex datore di lavoro', testo: 'Il lavoro di prima era la pratica obbligatoria per la professione: l\'esclusione non si applica.', fonte: 'l190_57' });
  else if (r.ex_datore === false) out.push({ id: 'ex_datore', esito: 'no', titolo: 'Lavoro per l\'ex datore di lavoro', testo: 'I tuoi clienti principali non sono il datore di lavoro attuale o dei due anni prima.', fonte: 'l190_57' });
  else out.push({ id: 'ex_datore', esito: 'dato', titolo: 'Lavoro per l\'ex datore di lavoro', testo: 'Dimmi se fatturerai soprattutto al datore di lavoro attuale o dei due anni prima.', dato: 'ex_datore', fonte: 'l190_57' });
  // lett. d: partecipazioni
  if (r.partecipazioni === true) out.push({ id: 'partecipazioni', esito: 'si', titolo: 'Quote in società', testo: 'Chi ha quote di una società di persone, di un\'associazione professionale o di un\'impresa familiare, o controlla una srl che fa un\'attività riconducibile alla sua, non può usare il forfettario finché le tiene.', fonte: 'l190_57' });
  else if (r.partecipazioni === false) out.push({ id: 'partecipazioni', esito: 'no', titolo: 'Quote in società', testo: 'Non hai quote che escludono il forfettario.', fonte: 'l190_57' });
  else out.push({ id: 'partecipazioni', esito: 'dato', titolo: 'Quote in società', testo: 'Dimmi se hai quote di società di persone, associazioni professionali, imprese familiari o controlli una srl simile alla tua attività.', dato: 'partecipazioni', fonte: 'l190_57' });
  // c. 54, lett. b: spese per personale
  if (r.spese_personale === true) out.push({ id: 'personale', esito: 'forse', titolo: 'Spese per dipendenti e collaboratori', testo: 'Oltre 20.000 euro lordi in un anno: dall\'anno dopo il forfettario finisce.', fonte: 'l190_54' });
  return out;
}

/** Il conto del forfettario in un anno tipo. */
export function contoForfettario(r, aliquota) {
  const ricavi = num(r.ricavi);
  const g = GRUPPI[r.gruppo];
  if (ricavi === null || !g) return null;
  const base = r2(ricavi * g.coeff / 100);
  const c = contributi(base, r, true);
  const contr = c ? c.totale : 0;
  const imponibile = r2(Math.max(0, base - contr));
  const imposta = r2(imponibile * aliquota / 100);
  const spese = num(r.spese);
  const netto = c ? r2(ricavi - (spese ?? 0) - contr - imposta) : null;
  return { ricavi, coeff: g.coeff, gruppo: Number(r.gruppo), base, contributi: c, imponibile, aliquota, imposta, spese, netto, nettoMese: netto === null ? null : r2(netto / 12), eccedenzaContributi: r2(Math.max(0, contr - base)) };
}

/** Il regime ordinario, per confronto: IRPEF a scaglioni sul reddito vero (ricavi meno spese). */
export function contoOrdinario(r) {
  const ricavi = num(r.ricavi);
  const g = GRUPPI[r.gruppo];
  if (ricavi === null || !g) return null;
  const speseDate = num(r.spese);
  const spese = speseDate ?? r2(ricavi * (100 - g.coeff) / 100);
  const reddito = r2(Math.max(0, ricavi - spese));
  const c = contributi(reddito, r, false);
  if (!c) return null;
  const imponibile = r2(Math.max(0, reddito - c.totale));
  const dip = num(r.reddito_dip);
  const insieme = (r.altro_reddito === 'dipendente' && r.cessato !== true && dip) || (r.altro_reddito === 'pensione' && dip) ? dip : 0;
  let irpef, detrazione = 0;
  if (insieme) irpef = r2(irpefLorda(insieme + imponibile) - irpefLorda(insieme));
  else {
    detrazione = detrazioneAutonomo(reddito);
    irpef = r2(Math.max(0, irpefLorda(imponibile) - detrazione));
  }
  return { ricavi, spese, speseStimate: speseDate === null, reddito, contributi: c, imponibile, irpef, detrazione, insieme, netto: r2(ricavi - spese - c.totale - irpef) };
}

const eurTxt = (n) => `${new Intl.NumberFormat('it-IT', { minimumFractionDigits: Number.isInteger(r2(n)) ? 0 : 2, maximumFractionDigits: 2, useGrouping: 'always' }).format(r2(n))} €`;
export const fmtEur = eurTxt;
export const fmtPerc = (n) => `${new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2 }).format(n)}%`;

/** Acconto dell'anno dopo sull'imposta dell'anno (l. 97/1977; TU 33/2025, art. 72; DPR 435/2001, art. 17; d.l. 124/2019, art. 58). */
export function acconti(imposta) {
  if (imposta <= P.acconto.soglia) return { totale: 0, prima: 0, seconda: 0 };
  const meta = r2(imposta / 2);
  if (meta <= P.acconto.primaRataMin) return { totale: r2(imposta), prima: 0, seconda: r2(imposta) };
  return { totale: r2(imposta), prima: meta, seconda: r2(imposta - meta) };
}

/** Le scadenze dei primi due anni (o dei prossimi, se hai già aperto), con gli importi se i ricavi restano uguali. */
export function calendario(r, e, oggi) {
  const out = [];
  const conto = e.conto;
  if (!conto || !e.possibile) return out;
  const oggiIso = iso(oggiDi(oggi));
  const inizio = num(r.anno_inizio);
  const A = e.anno;
  const nuovo = inizio === A;
  const mese = nuovo ? Math.min(12, Math.max(1, num(r.mese_inizio) || 1)) : 1;
  const mesiA = 13 - mese;
  const quota = mesiA / 12;
  // imposta dell'anno A (primo anno in proporzione ai mesi) e dell'anno dopo
  const aliqA = e.aliquota;
  const aliqB = e.startUp.esito === 'si' && A + 1 <= e.startUp.fino ? P.aliquotaStart : e.startUp.esito === 'si' ? P.aliquota : aliqA;
  const contoA = contoForfettario({ ...r, ricavi: r2(conto.ricavi * quota) }, aliqA);
  const contoB = contoForfettario(r, aliqB);
  const accA = acconti(contoA.imposta);
  const add = (d, titolo, importo, testo, fonte) => {
    const g = giornoUtile(d);
    const gm = giorniTra(data(oggiIso), data(g));
    out.push({ data: g, titolo, importo: importo === null ? null : r2(importo), testo, fonte, scaduta: gm < 0, giorniMancanti: gm });
  };
  const gs = conto.contributi?.gestione === 'gs';
  const ac = conto.contributi?.gestione === 'ac';
  // contributi fissi di artigiani e commercianti: quattro rate l'anno sul minimale
  const rateAC = (anno, mesi) => {
    if (!ac) return;
    const t = P.ac[r.previdenza];
    const k = r.riduzione_35 === true ? (100 - P.ac.riduzione) / 100 : 1;
    const mensile = (t.ivsFisso / 12) * k + P.ac.maternitaMese;
    const scad = [[`${anno}-05-16`, [1, 2, 3]], [`${anno}-08-20`, [4, 5, 6]], [`${anno}-11-16`, [7, 8, 9]], [`${anno + 1}-02-16`, [10, 11, 12]]];
    scad.forEach(([d, ms], i) => {
      const n = ms.filter((m) => m > 12 - mesi).length;
      if (n) add(d, `Contributi INPS ${t.nome}: rata ${i + 1} del ${anno} sul minimale`, mensile * n, `Contributo fisso sul reddito minimale di ${eurTxt(P.ac.minimale)}${k < 1 ? ', con la riduzione del 35%' : ''}, per ${n} mesi. Con F24 dal Cassetto previdenziale.${anno > 2026 ? ' Data calcolata con la regola del 2026: la conferma la circolare INPS di inizio anno.' : ''}`, 'inps_ac');
    });
  };
  if (nuovo) rateAC(A, mesiA);
  else rateAC(A, 12);
  // 30 giugno dell'anno dopo: saldo dell'anno A e primo acconto dell'anno A+1
  const B = A + 1;
  // chi supera 85.000 euro (o 20.000 di spese per il personale) dall'anno dopo passa all'ordinario:
  // qui solo il saldo dell'imposta sostitutiva; gli acconti dell'anno dopo seguono le regole ordinarie
  if (e.soglie?.esito === 'anno_dopo' || r.spese_personale === true) {
    const versati = nuovo ? 0 : acconti(contoA.imposta).totale;
    add(`${B}-06-30`, `Imposta sostitutiva: saldo ${A}`, Math.max(0, contoA.imposta - versati), `Saldo dell'imposta del ${A} (aliquota ${aliqA}%). Dal ${B} passi al regime ordinario: acconti IRPEF e IVA del ${B} seguono le regole ordinarie e qui non sono calcolati.`, 'dpr435');
    if (gs) {
      const cA = contributiGS(contoA.base, r.altra_copertura === true).totale;
      add(`${B}-06-30`, `Contributi Gestione separata: saldo ${A}`, Math.max(0, cA - (nuovo ? 0 : cA * 0.8)), `Saldo dei contributi del ${A}, tolti gli acconti già versati. Gli acconti del ${B} si calcolano sul reddito vero, con le regole ordinarie.`, 'l662_212');
    }
    return out.sort((a, b) => a.data.localeCompare(b.data));
  }
  const accontiVersatiA = nuovo ? 0 : acconti(contoA.imposta).totale; // chi ha già aperto ha versato acconti pari all'imposta dell'anno prima (ipotesi: ricavi uguali)
  const saldoA = r2(Math.max(0, contoA.imposta - accontiVersatiA));
  add(`${B}-06-30`, `Imposta sostitutiva: saldo ${A}${accA.prima ? ` e primo acconto ${B}` : ''}`, saldoA + accA.prima, `Saldo dell'imposta del ${A} (${eurTxt(saldoA)}, aliquota ${aliqA}%)${accA.prima ? ` e primo acconto del ${B} (${eurTxt(accA.prima)}, metà dell'imposta del ${A})` : accA.totale ? '; l\'acconto del ' + B + ' è piccolo e si versa tutto a novembre' : '; l\'acconto non è dovuto perché l\'imposta non supera 51,65 euro'}. Con F24. Si può pagare entro 30 giorni dopo con lo 0,40% in più.`, 'dpr435');
  if (gs) {
    const cA = contributiGS(contoA.base, r.altra_copertura === true).totale;
    const versati = nuovo ? 0 : r2(cA * 0.8);
    add(`${B}-06-30`, `Contributi Gestione separata: saldo ${A} e primo acconto ${B}`, Math.max(0, cA - versati) + cA * 0.4, `Saldo dei contributi del ${A} (${eurTxt(Math.max(0, cA - versati))}) e primo acconto del ${B}, il 40% dei contributi del ${A} (${eurTxt(cA * 0.4)}). Alle stesse scadenze delle imposte.`, 'l662_212');
  }
  if (ac) {
    const ecc = contributiAC(contoA.base, r.previdenza, r.riduzione_35 === true, nuovo ? mesiA : 12).eccedenza;
    if (ecc > 0) add(`${B}-06-30`, `Contributi INPS ${r.previdenza} oltre il minimale: saldo ${A} e acconto ${B}`, null, `Sul reddito oltre il minimale paghi in un anno circa ${eurTxt(ecc)}: si versano a saldo e in acconto alle scadenze delle imposte (giugno e novembre). L'importo di ogni rata lo trovi nel Cassetto previdenziale e nel modello Redditi.`, 'inps_ac');
  }
  if (accA.seconda) add(`${B}-11-30`, `Imposta sostitutiva: ${accA.prima ? 'secondo' : 'unico'} acconto ${B}`, accA.seconda, `${accA.prima ? 'L\'altra metà' : 'Tutto'} dell'acconto del ${B}, calcolato sull'imposta del ${A}. Con F24.`, 'dl124_58');
  if (gs) {
    const cA = contributiGS(contoA.base, r.altra_copertura === true).totale;
    add(`${B}-11-30`, `Contributi Gestione separata: secondo acconto ${B}`, cA * 0.4, `Il secondo acconto, il 40% dei contributi del ${A}.`, 'l662_212');
  }
  rateAC(B, 12);
  // l'anno dopo ancora: saldo dell'anno B
  const accB = acconti(contoB.imposta);
  const saldoB = r2(Math.max(0, contoB.imposta - accA.totale));
  add(`${B + 1}-06-30`, `Imposta sostitutiva: saldo ${B}${accB.prima ? ` e primo acconto ${B + 1}` : ''}`, saldoB + accB.prima, `Saldo del ${B}: imposta di ${eurTxt(contoB.imposta)} (aliquota ${aliqB}%) meno gli acconti già versati (${eurTxt(accA.totale)})${accB.prima ? `, più il primo acconto del ${B + 1}` : ''}.`, 'dpr435');
  if (gs) {
    const cA = contributiGS(contoA.base, r.altra_copertura === true).totale;
    const cB = contributiGS(contoB.base, r.altra_copertura === true).totale;
    const saldoC = r2(Math.max(0, cB - cA * 0.8));
    add(`${B + 1}-06-30`, `Contributi Gestione separata: saldo ${B} e primo acconto ${B + 1}`, saldoC + cB * 0.4, `Saldo dei contributi del ${B} (${eurTxt(saldoC)}, tolti gli acconti già versati) e primo acconto del ${B + 1} (${eurTxt(cB * 0.4)}).`, 'l662_212');
  }
  return out.sort((a, b) => a.data.localeCompare(b.data));
}

/** Il calcolo completo. */
export function calcola(r = {}, { oggi } = {}) {
  const anno = annoRiferimento(r, oggi);
  const fonti = new Set(['l190_54', 'l190_64', 'l190_all4', 'dlgs81', 'tu117', 'tu117_377']);
  const avvertenze = [];
  const g = GRUPPI[r.gruppo];
  const ricavi = num(r.ricavi);
  const su = startUp(r, anno);
  const escl = esclusioni(r, anno);
  const inizio = num(r.anno_inizio);
  // ricavi del primo anno se apri in corso d'anno (la soglia di 85.000 si confronta riportata ad anno)
  const mesiPrimo = inizio === anno && num(r.mese_inizio) ? 13 - Math.min(12, Math.max(1, num(r.mese_inizio))) : 12;
  const incassoAnno = ricavi === null ? null : r2(ricavi * mesiPrimo / 12);
  const fuori = escl.filter((x) => x.esito === 'si');
  const soglie = ricavi === null ? null : {
    ricavi, incassoAnno, mesiPrimo,
    esito: incassoAnno > P.sogliaUscita ? 'uscita' : ricavi > P.sogliaAccesso ? 'anno_dopo' : 'dentro',
  };
  const possibile = fuori.length === 0 && soglie?.esito !== 'uscita';
  const aliquota = su.esito === 'si' ? P.aliquotaStart : P.aliquota;
  const conto = g && ricavi !== null ? contoForfettario(r, aliquota) : null;
  const conto5 = conto && su.esito === 'dato' ? contoForfettario(r, P.aliquotaStart) : null;
  const ordinario = g && ricavi !== null ? contoOrdinario(r) : null;
  fonti.add('l190_57');
  if (sogliaDipendente(anno) === 35000) fonti.add('l207_12');
  fonti.add('l190_65');
  fonti.add('l190_71');
  if (conto?.contributi?.gestione === 'gs') fonti.add('inps_gs').add('l662_212');
  if (conto?.contributi?.gestione === 'ac') fonti.add('inps_ac').add('l190_77');
  if (ordinario) fonti.add('tuir11').add('tuir13');

  let verdetto;
  if (!g || ricavi === null) verdetto = { tono: 'neutro', titolo: 'Servono l\'attività e i ricavi', testo: 'Scegli la tua attività (il codice ATECO o il gruppo) e scrivi quanto pensi di incassare in un anno: ti dico quanto paghi nel forfettario.' };
  else if (fuori.length) verdetto = { tono: 'no', titolo: 'Con queste risposte il forfettario non è possibile', testo: `${fuori.map((x) => x.testo).join(' ')} Ti mostro comunque il conto del regime ordinario.` };
  else if (soglie.esito === 'uscita') verdetto = { tono: 'no', titolo: `Oltre ${eurTxt(P.sogliaUscita)} esci subito dal forfettario`, testo: `Se nell'anno incassi più di ${eurTxt(P.sogliaUscita)}, il forfettario finisce nell'anno stesso: l'IVA si applica dalla fattura che fa superare il limite e il reddito dell'anno si calcola con le regole ordinarie.` };
  else if (!conto.contributi) verdetto = { tono: 'neutro', titolo: `Imposta sostitutiva: ${eurTxt(conto.imposta)} prima dei contributi`, testo: r.previdenza === 'cassa' ? 'Scrivi quanto verserai alla tua cassa in un anno: i contributi si tolgono dal reddito prima dell\'imposta. Le regole della cassa le trovi sul suo sito.' : 'Scegli dove verserai i contributi (Gestione separata, artigiani, commercianti o cassa del tuo ordine): cambiano molto il conto.' };
  else {
    const tot = r2(conto.contributi.totale + conto.imposta);
    verdetto = { tono: soglie.esito === 'anno_dopo' ? 'forse' : 'si', titolo: `Nel forfettario paghi circa ${eurTxt(tot)} l'anno`, testo: `${eurTxt(conto.imposta)} di imposta sostitutiva al ${aliquota}% e ${eurTxt(conto.contributi.totale)} di contributi su ${eurTxt(ricavi)} incassati${conto.spese === null ? '' : `, con ${eurTxt(conto.spese)} di spese`}: ti restano ${eurTxt(conto.netto)}, circa ${eurTxt(conto.nettoMese)} al mese.${soglie.esito === 'anno_dopo' ? ` Sopra ${eurTxt(P.sogliaAccesso)} resti nel forfettario quest'anno, ma dall'anno dopo passi al regime ordinario.` : ''}` };
  }

  if (su.esito === 'dato' && conto) avvertenze.push(`Il conto usa il 15%. Se ricorrono i requisiti per il 5% (primi cinque anni), l'imposta scende a ${eurTxt(conto5.imposta)}.`);
  if (conto?.eccedenzaContributi > 0) avvertenze.push('I contributi superano il reddito forfettario: la parte in più si toglie dal reddito complessivo, se ne hai altri.');
  if (r.previdenza === 'cassa') avvertenze.push('Per chi è iscritto a una cassa professionale lo strumento non calcola i contributi: aliquote, minimi e scadenze li decide la cassa.');
  if ((r.previdenza === 'artigiani' || r.previdenza === 'commercianti') && inizio === 2025) { avvertenze.push('Se ti sei iscritto per la prima volta nel 2025 come artigiano o commerciante, potevi chiedere i contributi al 50% per 36 mesi, in alternativa alla riduzione del 35%.'); fonti.add('l207_186'); }
  if (sogliaDipendente(anno) === 30000) avvertenze.push(`Il limite dei redditi da lavoro dipendente è 35.000 euro solo per il 2025 e il 2026; per il ${anno} la legge oggi dice 30.000 euro. La legge di bilancio 2027, in approvazione, può cambiarlo.`);
  avvertenze.push('Dal 1° gennaio 2027 il forfettario passa nel nuovo testo unico delle imposte sui redditi (d.lgs. 117/2026, articoli 232-241 e allegato D): soglie, aliquote e coefficienti restano uguali, cambiano gli articoli da citare.');
  avvertenze.push(`Contributi e IRPEF sono calcolati con i valori del ${ANNO_VALORI}: quelli del 2027 li fissano l'INPS a inizio anno e la legge di bilancio 2027, ancora in approvazione.`);
  avvertenze.push('È un conto «a regime»: i contributi si tolgono dal reddito nell\'anno in cui li paghi. Nel primo anno di solito ne paghi meno, quindi un po\' più di imposta, e l\'anno dopo il contrario.');
  if (r.previdenza === 'artigiani' || r.previdenza === 'commercianti') avvertenze.push('Non sono compresi il diritto annuale della Camera di commercio, l\'eventuale premio INAIL e le spese di avvio (SCIA, iscrizioni).');

  // confronto alla pari: le stesse spese per tutti e due i regimi
  const confronto = conto?.contributi && ordinario ? {
    spese: ordinario.spese, speseStimate: ordinario.speseStimate,
    forfettario: { contributi: conto.contributi.totale, imposta: conto.imposta, netto: r2(conto.ricavi - ordinario.spese - conto.contributi.totale - conto.imposta) },
    ordinario: { contributi: ordinario.contributi.totale, imposta: ordinario.irpef, netto: ordinario.netto },
  } : null;
  if (confronto) confronto.differenza = r2(confronto.forfettario.netto - confronto.ordinario.netto);
  const e = { anno, verdetto, possibile, soglie, startUp: su, aliquota, esclusioni: escl, conto, conto5, ordinario, confronto, avvertenze, fonti: [] };
  e.calendario = calendario(r, e, oggi);
  if (e.calendario.length) fonti.add('dpr435').add('dl124_58').add('tu33_72').add('tu33_8').add('l97_1');
  fonti.add('bollo').add('fattura_el').add('l190_58').add('l190_67').add('inizio');
  if (r.previdenza === 'artigiani' || r.previdenza === 'commercianti') fonti.add('comunica').add('pec');
  fonti.add('agenzia').add('istat');
  e.fonti = [...fonti].map((k) => FONTI[k]).filter(Boolean);
  return e;
}

/** L'esito in testo semplice (per la chat, il server MCP, la copia). */
export function testo(e) {
  const righe = [`${e.verdetto.titolo}. ${e.verdetto.testo}`];
  const c = e.conto;
  if (c) {
    righe.push(`${e.possibile ? '' : 'Solo per confronto, perché il forfettario non è possibile. '}Conto del forfettario (anno ${e.anno}, valori ${ANNO_VALORI}): ricavi ${eurTxt(c.ricavi)}; coefficiente ${c.coeff}% (gruppo ${c.gruppo}, ${GRUPPI[c.gruppo].nome}); reddito forfettario ${eurTxt(c.base)}; contributi ${c.contributi ? eurTxt(c.contributi.totale) : 'da calcolare'}; reddito imponibile ${eurTxt(c.imponibile)}; imposta sostitutiva ${c.aliquota}% ${eurTxt(c.imposta)}${c.netto !== null ? `; netto ${eurTxt(c.netto)}` : ''}.`);
  }
  righe.push(`Aliquota: ${e.startUp.perche}`);
  for (const x of e.esclusioni) if (x.esito !== 'no') righe.push(`${x.titolo}: ${x.testo}`);
  const o = e.ordinario;
  if (o) righe.push(`Regime ordinario, per confronto: reddito ${eurTxt(o.reddito)}${o.speseStimate ? ' (spese stimate come nel forfettario)' : ''}, contributi ${eurTxt(o.contributi.totale)}, IRPEF ${eurTxt(o.irpef)} senza addizionali; netto ${eurTxt(o.netto)}${e.confronto ? `, contro ${eurTxt(e.confronto.forfettario.netto)} del forfettario con le stesse spese` : ''}.`);
  if (e.calendario?.length) righe.push('Scadenze: ' + e.calendario.filter((s) => !s.scaduta).map((s) => `${s.data} ${s.titolo}${s.importo !== null ? ` (${eurTxt(s.importo)})` : ''}`).join('; ') + '.');
  righe.push(`Fatture: elettroniche, senza IVA; bollo di ${eurTxt(P.bollo.importo)} su quelle oltre ${eurTxt(P.bollo.soglia)}.`);
  righe.push(...e.avvertenze);
  righe.push(`Fonti (verificate il ${VERIFICATO}): ` + e.fonti.map((f) => `${f.titolo} (${f.url})`).join('; '));
  return righe.join('\n');
}
