// Regole di «Comprare casa: tasse e controlli». Funzioni pure, niente DOM: le usano la pagina,
// i test, lo sportello e il server MCP.
//
//   valutaAcquisto(risposte, { oggi })   imposte con e senza prima casa, requisiti, scadenze, credito,
//                                        Fondo Consap, mutuo, mediazione, controlli prima del rogito
//   imposte(dati)                        registro, IVA, ipotecaria e catastale di un acquisto
//   confrontoImposte(dati)               le stesse con e senza agevolazione prima casa
//   valoreCasa(dati)                     valore catastale (prezzo-valore), con valoreCatastale di eredita/
//   requisitiPrimaCasa(risposte)         i requisiti della nota II-bis, uno per uno
//   creditoImposta(dati)                 credito d'imposta per il riacquisto
//   fondoGaranzia(dati, { oggi })        garanzia del Fondo prima casa (Consap), in percentuale e in euro
//   interessiPrimoAnno, detrazioneInteressi, sostitutivaMutuo, mediazione
//   testo(esito)                         l'esito in testo semplice
//
// Norme lette sul testo vigente di Normattiva il 13/12/2026 (copie in ~/dati-civici/comprare-casa/norme,
// script in ~/dati-civici/comprare-casa/script), pagine del Fondo prima casa sul sito Consap lette lo
// stesso giorno. Il sito dell'Agenzia delle Entrate blocca i programmi («Access Denied» anche su
// robots.txt): la sua prassi non è stata letta e va controllata a mano (vedi DA_VERIFICARE).
// Dal 1° gennaio 2027 registro, ipotecaria e catastale passano nel testo unico d.lgs. 123/2025
// (Allegato 1, Tariffa parte I, art. 1 e nota I; Allegato 2), l'IVA nel testo unico d.lgs. 10/2026 e
// l'IRPEF nel testo unico d.lgs. 117/2026: nei testi letti aliquote, minimi e termini restano uguali.

import { valoreCatastale, aggiungiMesi } from '../../eredita/src/regole.js';
import { data, iso, oggi as oggiDi, giorniTra, aggiungiGiorni } from './comune/date.js';

export const VERIFICATO = '2026-12-13';

const NA = 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:';
const VIG = '!vig=2026-12-13';
const DPR131 = `${NA}presidente.repubblica:decreto:1986-04-26;131`;
const DPR633 = `${NA}presidente.repubblica:decreto:1972-10-26;633`;
const TUIR = `${NA}presidente.repubblica:decreto:1986-12-22;917`;
const CC = `${NA}stato:regio.decreto:1942-03-16;262`;

/** Le fonti: id → { titolo, url }. Ogni cifra e ogni termine del calcolo ne cita una. */
export const FONTI = {
  registro: { titolo: 'D.P.R. 131/1986, Tariffa parte I, art. 1: registro al 9%, al 2% per la prima casa (escluse le categorie A/1, A/8 e A/9)', url: `${DPR131}${VIG}` },
  nota2bis: { titolo: 'D.P.R. 131/1986, Tariffa parte I, art. 1, nota II-bis, comma 1: i requisiti della prima casa (residenza entro 18 mesi, nessuna altra casa nel Comune, nessuna casa agevolata in Italia); comma 3: una pertinenza per categoria C/2, C/6, C/7', url: `${DPR131}${VIG}` },
  decadenza: { titolo: 'D.P.R. 131/1986, Tariffa parte I, art. 1, nota II-bis, comma 4: vendita o donazione entro 5 anni senza riacquisto entro un anno, o dichiarazione falsa: imposte piene, sanzione del 30% e interessi', url: `${DPR131}${VIG}` },
  vendita2anni: { titolo: 'D.P.R. 131/1986, Tariffa parte I, art. 1, nota II-bis, comma 4-bis, come modificato dalla legge 207/2024, art. 1, comma 116: la vecchia casa agevolata si vende entro due anni dal nuovo acquisto', url: `${NA}stato:legge:2024-12-30;207~art1-com116${VIG}` },
  minimo: { titolo: 'D.lgs. 23/2011, art. 10, commi 2 e 3: registro non inferiore a 1.000 euro; ipotecaria e catastale fisse di 50 euro ciascuna, niente bollo e tasse ipotecarie', url: `${NA}stato:decreto.legislativo:2011-03-14;23~art10${VIG}` },
  fisse200: { titolo: 'D.l. 104/2013, art. 26, comma 2: le imposte fisse di registro, ipotecaria e catastale sono di 200 euro', url: `${NA}stato:decreto.legge:2013-09-12;104~art26${VIG}` },
  registroIva: { titolo: 'D.P.R. 131/1986, art. 40: per le vendite soggette a IVA il registro è in misura fissa (escluse quelle esenti dell\'art. 10, n. 8-bis, del d.P.R. 633/1972)', url: `${DPR131}~art40${VIG}` },
  ipocatIva: { titolo: 'D.lgs. 347/1990, artt. 1 e 10: ipotecaria e catastale in misura fissa per gli atti soggetti a IVA', url: `${NA}stato:decreto.legislativo:1990-10-31;347~art10${VIG}` },
  prezzoValore: { titolo: 'Legge 266/2005, art. 1, comma 497: «prezzo-valore», imposte sul valore catastale se chi compra è una persona fisica e lo chiede al notaio; onorari notarili ridotti del 30%', url: `${NA}stato:legge:2005-12-23;266~art1-com497${VIG}` },
  valoreCatastale: { titolo: 'D.P.R. 131/1986, art. 52, commi 4 e 5, e legge 662/1996, art. 3, comma 48: rendita rivalutata del 5% per 110 (prima casa) o 120 (altre abitazioni e pertinenze)', url: `${DPR131}~art52${VIG}` },
  ivaEsente: { titolo: 'D.P.R. 633/1972, art. 10, primo comma, n. 8-bis: vendita di case esente da IVA, salvo l\'impresa che le ha costruite o ristrutturate entro 5 anni o che sceglie l\'IVA', url: `${DPR633}~art10${VIG}` },
  iva4: { titolo: 'D.P.R. 633/1972, Tabella A, parte II, n. 21: IVA al 4% per la prima casa (escluse A/1, A/8, A/9)', url: `${DPR633}${VIG}` },
  iva10: { titolo: 'D.P.R. 633/1972, Tabella A, parte III, n. 127-undecies: IVA al 10% per le case non di lusso (criteri del d.m. 2 agosto 1969); le altre al 22%', url: `${DPR633}${VIG}` },
  credito: { titolo: 'Legge 448/1998, art. 7, commi 1 e 2: credito d\'imposta per chi ricompra la prima casa entro un anno dalla vendita di quella agevolata', url: `${NA}stato:legge:1998-12-23;448~art7${VIG}` },
  under36: { titolo: 'D.l. 73/2021, art. 64, commi 6-9, e d.l. 215/2023, art. 3, comma 12-terdecies: esenzione under 36 con ISEE fino a 40.000 euro, solo per i rogiti fino al 31/12/2023 (o fino al 31/12/2024 con preliminare registrato entro il 2023)', url: `${NA}stato:decreto.legge:2021-05-25;73~art64${VIG}` },
  sostitutiva: { titolo: 'D.P.R. 601/1973, art. 18: imposta sostitutiva sul mutuo dello 0,25%, del 2% se non è per la prima casa', url: `${NA}presidente.repubblica:decreto:1973-09-29;601~art18${VIG}` },
  fondo: { titolo: 'Legge 147/2013, art. 1, comma 48, lettera c): Fondo di garanzia per la prima casa, garanzia del 50% della quota capitale, solo per giovani coppie, nuclei con un solo genitore e figli minori, inquilini delle case popolari, giovani sotto i 36 anni', url: `${NA}stato:legge:2013-12-27;147~art1-com48${VIG}` },
  fondo80: { titolo: 'D.l. 73/2021, art. 64, comma 3, e legge 207/2024, art. 1, comma 112: garanzia all\'80% con ISEE fino a 40.000 euro e mutuo oltre l\'80% del prezzo, per le domande fino al 31/12/2027', url: `${NA}stato:legge:2024-12-30;207~art1-com112${VIG}` },
  fondoNumerose: { titolo: 'Legge 213/2023, art. 1, commi 9 e 10, e legge 207/2024, art. 1, comma 113: famiglie con 3, 4, 5 o più figli sotto i 21 anni (ISEE fino a 40.000, 45.000, 50.000 euro), garanzia all\'80%, 85%, 90% fino al 31/12/2027', url: `${NA}stato:legge:2023-12-30;213~art1-com9${VIG}` },
  fondoDisabili: { titolo: 'D.l. 66/2026, art. 4-bis (legge 116/2026): dal 3 agosto 2026 anche persone con disabilità grave (legge 104, art. 3, comma 3) e i loro familiari conviventi; garanzia al 50%, all\'80% con ISEE fino a 40.000 euro', url: `${NA}stato:decreto.legge:2026-05-07;66~art4bis${VIG}` },
  consap: { titolo: 'Consap, Fondo prima casa (pagina aggiornata al 23/10/2026): mutuo fino a 250.000 euro, nessun altro immobile abitativo in proprietà, domanda alla banca', url: 'https://www.consap.it/fondo-prima-casa/' },
  interessi: { titolo: 'TUIR (d.P.R. 917/1986), art. 15, comma 1, lettera b), e comma 3-quater: detrazione del 19% degli interessi del mutuo per l\'abitazione principale, fino a 4.000 euro l\'anno, per qualunque reddito', url: `${TUIR}~art15${VIG}` },
  mediazione: { titolo: 'TUIR, art. 15, comma 1, lettera b-bis), e comma 3-bis: detrazione del 19% della provvigione dell\'agenzia per l\'abitazione principale, fino a 1.000 euro; si riduce sopra 120.000 euro di reddito', url: `${TUIR}~art15${VIG}` },
  limite75: { titolo: 'TUIR, art. 16-ter, comma 5: sopra 75.000 euro di reddito gli interessi dei mutui stipulati dal 2025 entrano nel tetto complessivo delle detrazioni', url: `${TUIR}~art16ter${VIG}` },
  provvigione: { titolo: 'Codice civile, art. 1755: la provvigione la devono entrambe le parti, se l\'affare si conclude grazie al mediatore; la misura la decidono gli accordi', url: `${CC}~art1755` },
  caparra: { titolo: 'Codice civile, art. 1385: caparra confirmatoria (chi non adempie la perde, o restituisce il doppio)', url: `${CC}~art1385` },
  caparraPen: { titolo: 'Codice civile, art. 1386: caparra penitenziale (il prezzo per poter recedere)', url: `${CC}~art1386` },
  trascrizione: { titolo: 'Codice civile, art. 2645-bis: trascrizione del preliminare fatto dal notaio; vale fino a un anno dopo la data prevista per il rogito e al massimo tre anni', url: `${CC}~art2645bis` },
  preliminare: { titolo: 'D.P.R. 131/1986, art. 13 (registrazione entro 30 giorni) e Tariffa parte I, art. 10 e nota: 200 euro più lo 0,5% di caparra e acconti, che poi si scalano dal registro del rogito', url: `${DPR131}~art13${VIG}` },
  condominio: { titolo: 'Disposizioni di attuazione del codice civile, art. 63: chi compra risponde con il venditore delle spese condominiali dell\'anno in corso e di quello prima', url: `${NA}stato:regio.decreto:1942-03-30;318~art63` },
  catastale: { titolo: 'Legge 52/1985, art. 29, comma 1-bis: nel rogito la dichiarazione di conformità della planimetria catastale allo stato di fatto, a pena di nullità', url: `${NA}stato:legge:1985-02-27;52~art29${VIG}` },
  urbanistica: { titolo: 'D.P.R. 380/2001, art. 46: nullo il rogito senza gli estremi del titolo edilizio per le costruzioni iniziate dopo il 17 marzo 1985', url: `${NA}presidente.repubblica:decreto:2001-06-06;380~art46${VIG}` },
  ape: { titolo: 'D.lgs. 192/2005, art. 6, comma 3: l\'attestato di prestazione energetica (APE) va consegnato e allegato al rogito; sanzione da 3.000 a 18.000 euro', url: `${NA}stato:decreto.legislativo:2005-08-19;192~art6${VIG}` },
  tu2027: { titolo: 'D.lgs. 123/2025, testo unico del registro e degli altri tributi indiretti (artt. 205 e Allegati 1 e 2): si applica dal 1° gennaio 2027, con le stesse aliquote, gli stessi minimi e la nota I sulla prima casa', url: `${NA}stato:decreto.legislativo:2025-08-01;123` },
  sanzioni2027: { titolo: 'D.lgs. 173/2024, art. 44-bis: dal 2027 la sanzione per la decadenza dalla prima casa è del 30% (come oggi)', url: `${NA}stato:decreto.legislativo:2024-11-05;173~art44bis` },
  iva2027: { titolo: 'D.lgs. 10/2026, testo unico IVA dal 1° gennaio 2027: art. 37, comma 1, lettera i) (vendite esenti), Tabella A, parte II, n. 19 (4%) e parte III, n. 114 (10%, escluse le A/1, A/8, A/9)', url: `${NA}stato:decreto.legislativo:2026-01-19;10` },
  irpef2027: { titolo: 'D.lgs. 117/2026, testo unico delle imposte sui redditi dal 1° gennaio 2027: art. 14 (detrazione degli interessi e della provvigione, stessi limiti)', url: `${NA}stato:decreto.legislativo:2026-06-19;117` },
  agenzia: { titolo: 'Agenzia delle Entrate, guide e prassi sulla prima casa (sito bloccato ai programmi: da leggere a mano)', url: 'https://www.agenziaentrate.gov.it/portale/' },
};

/** Le cifre, ognuna con la sua fonte. */
export const REGOLE = {
  registro: { ordinaria: 9, prima_casa: 2, minimo: 1000, fonte: 'registro' },
  ipocatRegistro: { ipotecaria: 50, catastale: 50, fonte: 'minimo' },
  fisse: { registro: 200, ipotecaria: 200, catastale: 200, fonte: 'fisse200' },
  iva: { prima_casa: 4, ordinaria: 10, lusso: 22, fonte: 'iva10' },
  catasto: { rivalutazione: 0.05, prima_casa: 110, altre: 120, fonte: 'valoreCatastale' },
  termini: { residenza_mesi: 18, vendita_vecchia_mesi: 24, decadenza_anni: 5, riacquisto_mesi: 12, sanzione: 0.3 },
  interessi: { aliquota: 0.19, tetto: 4000 },
  mediazione: { aliquota: 0.19, tetto: 1000, iva: 0.22 },
  sostitutiva: { prima_casa: 0.0025, altre: 0.02 },
  preliminare: { fissa: 200, caparra: 0.005, giorni: 30 },
  fondo: { base: 50, elevata: 80, tetto_mutuo: 250000, ltv: 0.8, isee: 40000, fino_al: '2027-12-31', disabili_dal: '2026-08-03',
    numerose: [[5, 50000, 90], [4, 45000, 85], [3, 40000, 80]] },
  under36: { rogiti_fino_al: '2023-12-31', con_preliminare_fino_al: '2024-12-31' },
  testo_unico_dal: '2027-01-01',
};

export const CATEGORIE_LUSSO = ['A/1', 'A/8', 'A/9'];

export const VENDITORI = {
  privato: 'Un privato',
  impresa_iva: 'Un\'impresa, con IVA (di solito chi l\'ha costruita o ristrutturata da meno di 5 anni)',
  impresa_esente: 'Un\'impresa, senza IVA (vendita esente)',
};

export const CATEGORIE_FONDO = {
  under36: 'Ho meno di 36 anni',
  coppia: 'Giovane coppia: sposati o conviventi da almeno 2 anni, almeno uno sotto i 36 anni',
  monogenitore: 'Genitore solo con figli minorenni',
  iacp: 'Inquilino di una casa popolare (IACP, ATER, ALER…)',
  numerosa: 'Famiglia con almeno 3 figli sotto i 21 anni',
  disabile: 'Persona con disabilità grave (legge 104, art. 3, comma 3) o suo familiare convivente da 2 anni',
  nessuna: 'Nessuna di queste',
};

// ---------- utilità ----------

const tondo = (n) => Math.round(n * 100) / 100;
/** Numero da stringa o numero; accetta la virgola decimale. null se manca o non è valido. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  const n = Number(String(x).replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
const pos = (x) => { const n = num(x); return n !== null && n > 0 ? n : null; };
/** «1.234 euro», «1.234,50 euro». */
export const euro = (n) => `${Number(n).toLocaleString('it-IT', { minimumFractionDigits: Number.isInteger(tondo(n)) ? 0 : 2, maximumFractionDigits: 2, useGrouping: 'always' })} euro`;
const pc = (n) => `${String(n).replace('.', ',')}%`;
/** «al 2%», «all'8%», «all'80%», «all'11%». */
export const alla = (n) => `${/^(8|11|18)(\D|$)|^8\d/.test(String(n)) ? 'all\'' : 'al '}${pc(n)}`;
const lungo = (d) => (d ? data(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
const fonte = (id) => ({ id, ...FONTI[id] });

/** La categoria catastale è di lusso (A/1, A/8, A/9)? 'lusso' | 'normale' | null. */
export function tipoCategoria(cat) {
  if (!cat || cat === 'non_so') return null;
  if (cat === 'lusso' || CATEGORIE_LUSSO.includes(cat)) return 'lusso';
  return 'normale';
}

// ---------- valore catastale (prezzo-valore) ----------

/**
 * Valore catastale della casa e delle pertinenze: si usa con il prezzo-valore.
 * Chiama valoreCatastale di eredita/ (stesse regole: d.P.R. 131/1986, art. 52, commi 4 e 5).
 * @param {{ rendita, rendita_pertinenze, prima_casa: boolean }} d
 */
export function valoreCasa({ rendita, rendita_pertinenze, prima_casa } = {}) {
  const r = (pos(rendita) || 0) + (pos(rendita_pertinenze) || 0);
  if (!r) return null;
  const v = valoreCatastale(prima_casa ? { rendita_prima_casa: r } : { rendita_abitazioni: r });
  const voce = v.voci[0];
  return { rendita: r, moltiplicatore: voce.moltiplicatore, valore: v.totale };
}

// ---------- le imposte ----------

/**
 * Imposte di un acquisto.
 * @param {object} d venditore 'privato' | 'impresa_iva' | 'impresa_esente'; prima_casa bool; lusso bool;
 *   prezzo (euro, IVA esclusa); rendita, rendita_pertinenze (euro); prezzo_valore bool
 * @returns {{ regime, agevolata, aliquota, base, base_tipo, valore_catastale, registro, ipotecaria, catastale, iva, totale, manca, fonti }}
 */
export function imposte(d = {}) {
  const venditore = d.venditore || 'privato';
  const lusso = d.lusso === true;
  const agevolata = d.prima_casa === true && !lusso;
  const prezzo = pos(d.prezzo);
  const fonti = [];
  if (venditore === 'impresa_iva') {
    const aliquota = agevolata ? REGOLE.iva.prima_casa : lusso ? REGOLE.iva.lusso : REGOLE.iva.ordinaria;
    fonti.push(agevolata ? 'iva4' : 'iva10', 'registroIva', 'ipocatIva', 'fisse200');
    const f = REGOLE.fisse;
    if (!prezzo) return { regime: 'iva', agevolata, aliquota, base: null, base_tipo: 'prezzo', registro: f.registro, ipotecaria: f.ipotecaria, catastale: f.catastale, iva: null, totale: null, manca: 'prezzo', fonti };
    const iva = tondo(prezzo * aliquota / 100);
    return { regime: 'iva', agevolata, aliquota, base: prezzo, base_tipo: 'prezzo', registro: f.registro, ipotecaria: f.ipotecaria, catastale: f.catastale, iva, totale: tondo(iva + f.registro + f.ipotecaria + f.catastale), manca: null, fonti };
  }
  const aliquota = agevolata ? REGOLE.registro.prima_casa : REGOLE.registro.ordinaria;
  fonti.push('registro', 'minimo');
  if (venditore === 'impresa_esente') fonti.push('ivaEsente');
  const vc = valoreCasa({ rendita: d.rendita, rendita_pertinenze: d.rendita_pertinenze, prima_casa: agevolata });
  let base = null, tipo = 'prezzo';
  if (d.prezzo_valore === true && vc) { base = vc.valore; tipo = 'catastale'; fonti.push('prezzoValore', 'valoreCatastale'); } else if (prezzo) base = prezzo;
  const { ipotecaria, catastale } = REGOLE.ipocatRegistro;
  if (base === null) return { regime: 'registro', agevolata, aliquota, base: null, base_tipo: tipo, valore_catastale: vc, registro: null, ipotecaria, catastale, iva: 0, totale: null, manca: d.prezzo_valore === true ? 'rendita' : 'prezzo', fonti };
  const calcolato = Math.round(base * aliquota / 100);
  const registro = Math.max(REGOLE.registro.minimo, calcolato);
  return { regime: 'registro', agevolata, aliquota, base, base_tipo: tipo, valore_catastale: vc, registro, minimo_applicato: registro > calcolato, ipotecaria, catastale, iva: 0, totale: registro + ipotecaria + catastale, manca: null, fonti };
}

/** Le imposte con e senza agevolazione prima casa, e il risparmio. */
export function confrontoImposte(d = {}) {
  const con = d.lusso === true ? null : imposte({ ...d, prima_casa: true });
  const senza = imposte({ ...d, prima_casa: false });
  const risparmio = con && con.totale !== null && senza.totale !== null ? tondo(senza.totale - con.totale) : null;
  return { con, senza, risparmio };
}

// ---------- i requisiti della prima casa ----------

const ESITI = { si: 'Ci sei', no: 'Non ci sei', forse: 'Da controllare', dato: 'Serve un dato' };

/**
 * I requisiti della nota II-bis, uno per uno. Ogni voce: { id, titolo, esito, spiegazione, fonte, dato }.
 * @param {object} r categoria; residenza 'gia' | 'entro18' | 'lavoro' | 'estero' | 'no'; altra_casa_comune bool;
 *   altra_casa_agevolata bool; vendo_vecchia bool; pertinenze_stessa_categoria bool
 */
export function requisitiPrimaCasa(r = {}) {
  const out = [];
  const v = (id, titolo, esito, spiegazione, fonteId, dato) => out.push({ id, titolo, esito, stato: ESITI[esito], spiegazione, fonte: fonte(fonteId), dato: dato || null });
  const cat = tipoCategoria(r.categoria);
  if (cat === 'lusso') v('categoria', 'Casa non di lusso', 'no', 'Le categorie A/1, A/8 e A/9 sono escluse dall\'agevolazione.', 'registro');
  else if (cat === 'normale') v('categoria', 'Casa non di lusso', 'si', 'La categoria catastale non è A/1, A/8 o A/9.', 'registro');
  else v('categoria', 'Casa non di lusso', 'dato', 'Serve la categoria catastale: la trovi nella visura o nel preliminare.', 'registro', 'categoria');

  const res = r.residenza;
  if (res === 'gia') v('residenza', 'Residenza nel Comune', 'si', 'Hai già la residenza nel Comune della casa.', 'nota2bis');
  else if (res === 'entro18') v('residenza', 'Residenza nel Comune', 'forse', 'Devi dichiararlo nel rogito e spostare la residenza entro 18 mesi: se no perdi l\'agevolazione.', 'nota2bis');
  else if (res === 'lavoro') v('residenza', 'Residenza nel Comune', 'si', 'Va bene anche il Comune dove lavori o studi (attività): va dichiarato nel rogito.', 'nota2bis');
  else if (res === 'estero') v('residenza', 'Residenza nel Comune', 'forse', 'Se ti sei trasferito all\'estero per lavoro dopo almeno 5 anni in Italia, va bene il Comune di nascita o quello dove vivevi o lavoravi prima.', 'nota2bis');
  else if (res === 'no') v('residenza', 'Residenza nel Comune', 'no', 'Senza residenza (o lavoro) nel Comune entro 18 mesi l\'agevolazione non spetta.', 'nota2bis');
  else v('residenza', 'Residenza nel Comune', 'dato', 'Dove hai o avrai la residenza?', 'nota2bis', 'residenza');

  if (r.altra_casa_comune === true && r.altra_casa_agevolata === true && r.vendo_vecchia === true) v('altra_comune', 'Nessun\'altra casa nello stesso Comune', 'forse', 'Se l\'unica altra casa nel Comune è quella comprata con le agevolazioni che vendi entro due anni, non conta. Se ne hai anche un\'altra, l\'agevolazione non spetta.', 'vendita2anni');
  else if (r.altra_casa_comune === true) v('altra_comune', 'Nessun\'altra casa nello stesso Comune', 'no', 'Non devi avere (da solo o in comunione con il coniuge) proprietà, usufrutto, uso o abitazione di un\'altra casa nello stesso Comune.', 'nota2bis');
  else if (r.altra_casa_comune === false) v('altra_comune', 'Nessun\'altra casa nello stesso Comune', 'si', 'Lo dichiari nel rogito.', 'nota2bis');
  else v('altra_comune', 'Nessun\'altra casa nello stesso Comune', 'dato', 'Hai già un\'altra casa nello stesso Comune?', 'nota2bis', 'altra_casa_comune');

  if (r.altra_casa_agevolata === true) {
    if (r.vendo_vecchia === true) v('agevolata', 'Nessuna casa comprata con la prima casa', 'forse', 'Puoi avere di nuovo l\'agevolazione se vendi la casa agevolata entro due anni dal nuovo rogito (dal 2025: prima era un anno). Se non la vendi in tempo perdi l\'agevolazione.', 'vendita2anni');
    else v('agevolata', 'Nessuna casa comprata con la prima casa', 'no', 'Hai già in Italia una casa comprata con le agevolazioni: l\'agevolazione spetta solo se la vendi entro due anni dal nuovo rogito.', 'nota2bis', 'vendo_vecchia');
  } else if (r.altra_casa_agevolata === false) v('agevolata', 'Nessuna casa comprata con la prima casa', 'si', 'Non hai in Italia, neanche in parte o con il coniuge in comunione, case comprate con l\'agevolazione prima casa.', 'nota2bis');
  else v('agevolata', 'Nessuna casa comprata con la prima casa', 'dato', 'Hai già in Italia una casa comprata con le agevolazioni prima casa?', 'nota2bis', 'altra_casa_agevolata');

  if (r.pertinenza === true) v('pertinenze', 'Box, cantina o tettoia', r.pertinenze_stessa_categoria === true ? 'forse' : 'si', r.pertinenze_stessa_categoria === true ? 'L\'agevolazione vale per una sola pertinenza per categoria (C/2 cantina, C/6 box, C/7 tettoia): la seconda della stessa categoria paga le imposte piene.' : 'Una pertinenza per categoria (C/2, C/6, C/7) ha la stessa agevolazione, anche con un atto separato.', 'nota2bis');
  return out;
}

/** Il verdetto sui requisiti: 'si' | 'no' | 'forse' | 'dato'. */
export function esitoRequisiti(voci) {
  if (voci.some((x) => x.esito === 'no')) return 'no';
  if (voci.some((x) => x.esito === 'dato')) return 'dato';
  if (voci.some((x) => x.esito === 'forse')) return 'forse';
  return 'si';
}

// ---------- credito d'imposta per il riacquisto ----------

/**
 * Credito d'imposta (legge 448/1998, art. 7; dal 2027 nota I, commi 7-8, del d.lgs. 123/2025).
 * @param {{ imposta_pagata_prima, imposta_nuova, data_vendita, data_rogito, oggi }} d
 */
export function creditoImposta(d = {}) {
  const prima = pos(d.imposta_pagata_prima);
  const nuova = num(d.imposta_nuova);
  const vendita = data(d.data_vendita), rogito = data(d.data_rogito);
  const entro = vendita ? aggiungiMesi(vendita, REGOLE.termini.riacquisto_mesi) : null;
  let esito = 'forse', motivo = '';
  if (vendita && rogito) {
    if (rogito < vendita) { esito = 'forse'; motivo = 'Compri prima di vendere: secondo l\'Agenzia delle Entrate il credito spetta anche così, se vendi entro i termini (prassi da controllare a mano).'; }
    else if (rogito <= entro) { esito = 'si'; motivo = `Ricompri entro un anno dalla vendita (entro il ${lungo(iso(entro))}).`; }
    else { esito = 'no'; motivo = `Il rogito è oltre un anno dalla vendita (il termine era il ${lungo(iso(entro))}).`; }
  } else if (vendita) motivo = `Per avere il credito devi comprare entro il ${lungo(iso(entro))}.`;
  else motivo = 'Serve la data in cui hai venduto (o vendi) la casa agevolata.';
  const importo = prima !== null && nuova !== null ? tondo(Math.min(prima, nuova)) : null;
  return { esito, importo, imposta_pagata_prima: prima, imposta_nuova: nuova, entro: entro ? iso(entro) : null, motivo,
    uso: 'Lo puoi scalare dal registro del nuovo rogito, oppure usarlo per intero contro registro, ipotecaria, catastale, successioni e donazioni degli atti successivi, contro l\'IRPEF della dichiarazione successiva o in compensazione con l\'F24. Non si rimborsa.',
    fonte: fonte('credito') };
}

// ---------- Fondo di garanzia prima casa (Consap) ----------

/**
 * La garanzia del Fondo prima casa, in percentuale della quota capitale e in euro.
 * @param {object} d categoria (vedi CATEGORIE_FONDO); isee; figli_under21; mutuo; prezzo; oneri; proprietario_altri bool; lusso bool
 * @param {{ oggi?: string }} opz la data della domanda (oggi)
 */
export function fondoGaranzia(d = {}, opz = {}) {
  const oggi = iso(oggiDi(opz.oggi));
  const F = REGOLE.fondo;
  const motivi = [];
  const fonti = [fonte('fondo'), fonte('consap')];
  const no = (motivo) => ({ esito: 'no', percentuale: 0, garanzia: 0, motivi: [motivo], fonti });
  const cat = d.categoria;
  if (!cat) return { esito: 'dato', percentuale: null, garanzia: null, motivi: ['Serve la tua situazione: il Fondo è solo per alcune categorie.'], fonti, dato: 'categoria_fondo' };
  if (cat === 'nessuna') return no('Il Fondo è riservato a giovani sotto i 36 anni, giovani coppie, genitori soli con figli minori, inquilini delle case popolari, famiglie con almeno 3 figli sotto i 21 anni e, dal 3 agosto 2026, persone con disabilità grave e loro familiari.');
  if (cat === 'disabile' && oggi < F.disabili_dal) return no('Questa categoria vale per le domande dal 3 agosto 2026.');
  if (cat === 'under36' && d.eta !== undefined && num(d.eta) !== null && num(d.eta) >= 36) return no('La categoria giovani vale fino a 35 anni compiuti (prima dei 36).');
  if (d.proprietario_altri === true) return no('Chi chiede la garanzia non deve avere altri immobili a uso abitativo, anche all\'estero (salvo quelli ereditati e dati in uso gratuito a genitori o fratelli).');
  if (d.lusso === true) return no('La casa non deve essere A/1, A/8, A/9 né avere le caratteristiche di lusso.');
  const mutuo = pos(d.mutuo);
  if (mutuo !== null && mutuo > F.tetto_mutuo) return no(`Il mutuo non può superare ${euro(F.tetto_mutuo)}.`);
  const isee = num(d.isee);
  const prezzo = pos(d.prezzo);
  const spesa = prezzo !== null ? prezzo + (pos(d.oneri) || 0) : null;
  const ltv = mutuo !== null && spesa ? mutuo / spesa : null;
  const oltre80 = ltv !== null ? ltv > F.ltv : null;
  const inTempo = oggi <= F.fino_al;
  let percentuale = F.base, esito = 'si';
  if (cat === 'numerosa') {
    const figli = num(d.figli_under21);
    if (figli === null) return { esito: 'dato', percentuale: null, garanzia: null, motivi: ['Quanti figli sotto i 21 anni ci sono nel nucleo?'], fonti, dato: 'figli_under21' };
    const riga = F.numerose.find(([n]) => figli >= n);
    if (!riga) return no('Per questa categoria servono almeno 3 figli sotto i 21 anni.');
    fonti.push(fonte('fondoNumerose'));
    if (isee === null) return { esito: 'dato', percentuale: null, garanzia: null, motivi: [`Con ${figli} figli la categoria vale con ISEE fino a ${euro(riga[1])}: serve l'ISEE.`], fonti, dato: 'isee' };
    if (isee > riga[1]) return no(`Con ${figli} figli la categoria vale con ISEE fino a ${euro(riga[1])}.`);
    if (oltre80 && inTempo) { percentuale = riga[2]; motivi.push(`Garanzia ${alla(riga[2])}: ${figli} figli sotto i 21 anni, ISEE fino a ${euro(riga[1])} e mutuo oltre l'80% del prezzo con gli oneri.`); }
    else if (oltre80 === null) { esito = 'forse'; motivi.push(`${alla(riga[2]).replace(/^a/, 'A')} se il mutuo supera l'80% del prezzo più gli oneri; altrimenti al 50%.`); }
    else motivi.push('Garanzia al 50%: il mutuo non supera l\'80% del prezzo più gli oneri.');
  } else if (cat === 'disabile') {
    fonti.push(fonte('fondoDisabili'));
    if (isee !== null && isee <= F.isee) { percentuale = F.elevata; motivi.push(`Garanzia all'80%: ISEE fino a ${euro(F.isee)}.`); }
    else if (isee === null) { esito = 'forse'; motivi.push(`All'80% con ISEE fino a ${euro(F.isee)}, altrimenti al 50%.`); }
    else motivi.push('Garanzia al 50%: l\'ISEE supera 40.000 euro.');
  } else {
    fonti.push(fonte('fondo80'));
    if (isee !== null && isee <= F.isee && oltre80 && inTempo) { percentuale = F.elevata; motivi.push(`Garanzia all'80%: ISEE fino a ${euro(F.isee)} e mutuo oltre l'80% del prezzo più gli oneri.`); }
    else if (isee === null || oltre80 === null) { esito = 'forse'; motivi.push(`All'80% con ISEE fino a ${euro(F.isee)} e mutuo oltre l'80% del prezzo più gli oneri; altrimenti al 50%.`); }
    else motivi.push(`Garanzia al 50%: ${isee > F.isee ? 'l\'ISEE supera 40.000 euro' : 'il mutuo non supera l\'80% del prezzo più gli oneri'}.`);
  }
  if (!inTempo && percentuale > F.base) percentuale = F.base;
  motivi.push(`La domanda la presenti alla banca insieme a quella del mutuo, non a Consap; il mutuo massimo è ${euro(F.tetto_mutuo)}. La banca decide se concedere il mutuo.`);
  return { esito, percentuale, garanzia: mutuo !== null ? tondo(mutuo * percentuale / 100) : null, ltv: ltv !== null ? tondo(ltv * 100) : null, motivi, fonti };
}

// ---------- mutuo, mediazione ----------

/** Interessi pagati nei primi 12 mesi di un mutuo a rata costante (alla francese), tasso annuo in percento. */
export function interessiPrimoAnno(capitale, tassoAnnuo, anni) {
  const C = pos(capitale), t = num(tassoAnnuo), n = pos(anni);
  if (C === null || t === null || t < 0 || n === null) return null;
  const mesi = Math.round(n * 12), i = t / 100 / 12;
  if (i === 0) return { rata: tondo(C / mesi), interessi: 0 };
  const rata = C * i / (1 - (1 + i) ** -mesi);
  let debito = C, interessi = 0;
  for (let k = 0; k < Math.min(12, mesi); k++) { const q = debito * i; interessi += q; debito -= rata - q; }
  return { rata: tondo(rata), interessi: tondo(interessi) };
}

/** Detrazione del 19% degli interessi del mutuo per l'abitazione principale, fino a 4.000 euro l'anno. */
export function detrazioneInteressi(interessi) {
  const x = pos(interessi);
  if (x === null) return null;
  const ammessi = Math.min(x, REGOLE.interessi.tetto);
  return { interessi: x, ammessi, detrazione: tondo(ammessi * REGOLE.interessi.aliquota), fonte: fonte('interessi') };
}

/** Imposta sostitutiva sul mutuo: 0,25% per la prima casa, 2% altrimenti. */
export function sostitutivaMutuo(mutuo, primaCasa) {
  const m = pos(mutuo);
  if (m === null) return null;
  const aliquota = primaCasa ? REGOLE.sostitutiva.prima_casa : REGOLE.sostitutiva.altre;
  return { mutuo: m, aliquota: tondo(aliquota * 100), imposta: tondo(m * aliquota), fonte: fonte('sostitutiva') };
}

/** Provvigione dell'agenzia (percentuale sul prezzo più IVA al 22%) e detrazione del 19% fino a 1.000 euro. */
export function mediazione({ prezzo, percento, importo, abitazione_principale } = {}) {
  let netto = pos(importo);
  const p = pos(prezzo), perc = num(percento);
  if (netto === null && p !== null && perc !== null && perc > 0) netto = tondo(p * perc / 100);
  if (netto === null) return null;
  const lordo = tondo(netto * (1 + REGOLE.mediazione.iva));
  const detrazione = abitazione_principale ? tondo(Math.min(lordo, REGOLE.mediazione.tetto) * REGOLE.mediazione.aliquota) : 0;
  return { netto, lordo, detrazione, fonte: fonte('mediazione') };
}

// ---------- controlli prima del rogito ----------

/** I controlli da fare prima del rogito, con la norma. */
export const CONTROLLI = [
  { id: 'urbanistica', titolo: 'Conformità urbanistica', testo: 'Chiedi al venditore il titolo edilizio (licenza, concessione, permesso di costruire, eventuale condono o sanatoria) e fai controllare da un tecnico che la casa corrisponda ai progetti depositati in Comune. Per le costruzioni iniziate dopo il 17 marzo 1985 il rogito senza gli estremi del titolo è nullo.', fonte: 'urbanistica' },
  { id: 'catastale', titolo: 'Conformità catastale', testo: 'La planimetria depositata al catasto deve corrispondere allo stato di fatto: nel rogito va la dichiarazione di conformità (o l\'attestazione di un tecnico), altrimenti l\'atto è nullo. Chiedi visura e planimetria catastale.', fonte: 'catastale' },
  { id: 'ipoteche', titolo: 'Ipoteche, pignoramenti e altri vincoli', testo: 'Fai fare le visure ipotecarie sul venditore e sulla casa (di solito le fa il notaio): ipoteche, pignoramenti, sequestri, servitù, diritti di altri. Un\'ipoteca del mutuo del venditore va cancellata al rogito, con il pagamento del debito residuo.', fonte: 'agenzia' },
  { id: 'condominio', titolo: 'Spese condominiali arretrate', testo: 'Chi compra risponde, insieme al venditore, delle spese condominiali dell\'anno in corso e di quello prima. Chiedi una dichiarazione dell\'amministratore sui pagamenti, sulle spese straordinarie già deliberate e sulle liti in corso, e decidi nel preliminare chi paga cosa.', fonte: 'condominio' },
  { id: 'ape', titolo: 'Attestato di prestazione energetica (APE)', testo: 'Il venditore deve darti l\'APE già con l\'annuncio e al preliminare; va allegato al rogito. Senza, la sanzione va da 3.000 a 18.000 euro.', fonte: 'ape' },
  { id: 'caparra', titolo: 'Caparra confirmatoria o penitenziale', testo: 'Confirmatoria: se non compri la perdi, se il venditore si tira indietro ti deve il doppio (e puoi chiedere il contratto o i danni). Penitenziale: è solo il prezzo per potersi ritirare, niente altro. Scrivi nel preliminare quale scegli.', fonte: 'caparra', altre: ['caparraPen'] },
  { id: 'preliminare', titolo: 'Registrazione e trascrizione del preliminare', testo: 'Il preliminare va registrato entro 30 giorni: 200 euro più lo 0,5% di caparra e acconti, che poi si scalano dal registro del rogito. Se lo fai dal notaio puoi trascriverlo: ti protegge da ipoteche, pignoramenti e vendite ad altri fino al rogito.', fonte: 'preliminare', altre: ['trascrizione'] },
  { id: 'impianti', titolo: 'Impianti e agibilità', testo: 'Chiedi le dichiarazioni di conformità degli impianti e la segnalazione certificata di agibilità (o il vecchio certificato di abitabilità). Se mancano, scrivi nel preliminare chi se ne occupa e a che prezzo.', fonte: 'urbanistica' },
];

// ---------- la valutazione ----------

/**
 * Dalle risposte del questionario a tutto l'esito.
 * @param {object} r risposte (vedi src/domande.js): venditore, prezzo, categoria, rendita, pertinenza, rendita_pertinenze,
 *   prezzo_valore, prima_casa, residenza, altra_casa_comune, altra_casa_agevolata, vendo_vecchia, data_rogito,
 *   venduta_agevolata, data_vendita, imposta_pagata_prima, mutuo, tasso, durata, eta, categoria_fondo, figli_under21,
 *   isee, proprietario_altri, oneri, provvigione_percento, notaio_preventivo, data_preliminare, caparra, tipo_caparra
 * @param {{ oggi?: string }} opz
 */
export function valutaAcquisto(r = {}, opz = {}) {
  const oggi = oggiDi(opz.oggi);
  const usate = new Set();
  const usa = (...ids) => ids.forEach((i) => FONTI[i] && usate.add(i));
  const avvertenze = [];
  const venditore = VENDITORI[r.venditore] ? r.venditore : null;
  const lusso = tipoCategoria(r.categoria) === 'lusso';
  const dati = { venditore: venditore || 'privato', lusso, prezzo: r.prezzo, rendita: r.rendita, rendita_pertinenze: r.pertinenza === true ? r.rendita_pertinenze : null, prezzo_valore: venditore !== 'impresa_iva' && r.prezzo_valore === true };
  const confronto = confrontoImposte(dati);
  [...(confronto.con?.fonti || []), ...confronto.senza.fonti].forEach((i) => usa(i));

  // requisiti
  const vuolePrima = r.prima_casa === true;
  const requisiti = vuolePrima || r.prima_casa === 'non_so' ? requisitiPrimaCasa(r) : [];
  const esitoReq = requisiti.length ? esitoRequisiti(requisiti) : null;
  if (requisiti.length) usa('nota2bis');
  const spetta = vuolePrima && !lusso && esitoReq !== 'no';
  const scelto = spetta ? confronto.con : confronto.senza;

  // verdetto
  let verdetto;
  const datoMancante = !venditore ? 'venditore' : scelto?.manca || null;
  if (!venditore && !pos(r.prezzo)) verdetto = { tono: 'neutro', titolo: 'Dimmi chi vende e a quanto', testo: 'Con il venditore (privato o impresa) e il prezzo ti calcolo le imposte, con e senza agevolazione prima casa.' };
  else if (datoMancante) verdetto = { tono: 'forse', titolo: 'Serve un dato', testo: { venditore: 'Chi vende: un privato o un\'impresa? Cambia tutto: registro o IVA.', prezzo: 'Serve il prezzo.', rendita: 'Per il prezzo-valore serve la rendita catastale (dalla visura).' }[datoMancante], dato: datoMancante };
  else {
    const nome = scelto.regime === 'iva' ? `IVA ${alla(scelto.aliquota)}` : `Registro ${alla(scelto.aliquota)}`;
    const risp = confronto.risparmio;
    if (spetta && esitoReq === 'si') verdetto = { tono: 'si', titolo: `Imposte: ${euro(scelto.totale)} con l'agevolazione prima casa`, testo: `${nome}, più ipotecaria e catastale.${risp ? ` Senza agevolazione pagheresti ${euro(confronto.senza.totale)}: risparmi ${euro(risp)}.` : ''}` };
    else if (spetta) verdetto = { tono: 'forse', titolo: `Imposte: ${euro(scelto.totale)} se hai i requisiti della prima casa`, testo: `${nome}, più ipotecaria e catastale. Senza i requisiti: ${euro(confronto.senza.totale)}. Controlla i requisiti qui sotto.` };
    else if (vuolePrima) verdetto = { tono: 'no', titolo: `Imposte: ${euro(scelto.totale)}, senza agevolazione`, testo: lusso ? 'Le case A/1, A/8, A/9 non hanno l\'agevolazione prima casa.' : 'Con le risposte date manca almeno un requisito della prima casa: guarda qui sotto quale.' };
    else verdetto = { tono: 'neutro', titolo: `Imposte: ${euro(scelto.totale)}`, testo: `${nome}, più ipotecaria e catastale.${confronto.con?.totale && r.prima_casa !== false ? ` Con l'agevolazione prima casa sarebbero ${euro(confronto.con.totale)}.` : ''}` };
  }

  // voci (info su opportunità e limiti)
  const voci = [];
  const voce = (id, titolo, esito, testoVoce, fonti = []) => { voci.push({ id, titolo, esito, testo: testoVoce, fonti: fonti.map(fonte) }); usa(...fonti); };
  if (venditore && venditore !== 'impresa_iva' && r.prezzo_valore !== true) {
    const vc = valoreCasa({ rendita: r.rendita, rendita_pertinenze: dati.rendita_pertinenze, prima_casa: spetta });
    const p = pos(r.prezzo);
    if (vc && p && vc.valore < p) {
      const alt = imposte({ ...dati, prima_casa: spetta, prezzo_valore: true });
      voce('prezzo_valore', 'Puoi pagare sul valore catastale (prezzo-valore)', 'si', `Il valore catastale è ${euro(vc.valore)} (rendita ${euro(vc.rendita)} × 1,05 × ${vc.moltiplicatore}), meno del prezzo: chiedendolo al notaio le imposte scendono a ${euro(alt.totale)}. Nell'atto va comunque scritto il prezzo vero, e gli onorari del notaio sono ridotti del 30%.`, ['prezzoValore', 'valoreCatastale']);
    } else if (!vc) voce('prezzo_valore', 'Con la rendita catastale le imposte possono scendere', 'dato', 'Se compri come persona fisica, puoi chiedere al notaio di pagare le imposte sul valore catastale invece che sul prezzo («prezzo-valore»). Scrivi la rendita (la trovi nella visura catastale).', ['prezzoValore']);
  }
  if (venditore === 'impresa_iva') voce('iva', 'Comprare da un\'impresa con IVA', 'info', 'L\'IVA la paghi all\'impresa con il prezzo (in fattura); registro, ipotecaria e catastale sono fisse di 200 euro ciascuna. Il prezzo-valore non vale per le vendite con IVA. Chiedi in anticipo all\'impresa se la vendita è con IVA o esente.', ['ivaEsente', 'iva10']);
  if (scelto?.minimo_applicato) voce('minimo', 'Registro minimo di 1.000 euro', 'info', `Il conto darebbe meno di 1.000 euro: si paga comunque il minimo.`, ['minimo']);

  // credito d'imposta
  let credito = null;
  if (r.venduta_agevolata === true) {
    credito = creditoImposta({ imposta_pagata_prima: r.imposta_pagata_prima, imposta_nuova: spetta && scelto ? (scelto.regime === 'iva' ? scelto.iva : scelto.registro) : null, data_vendita: r.data_vendita, data_rogito: r.data_rogito });
    usa('credito');
    if (!spetta) credito = { ...credito, esito: 'no', importo: null, motivo: 'Il credito spetta solo se anche il nuovo acquisto ha l\'agevolazione prima casa.' };
    else if (credito.importo === null) credito = { ...credito, motivo: `${credito.motivo} Per la cifra serve l'imposta (registro o IVA) pagata per la casa che vendi.`.trim() };
    if (scelto?.regime === 'iva' && credito.esito !== 'no') credito.uso = `Comprando con IVA non lo puoi scalare dall'IVA del nuovo acquisto: ${credito.uso.charAt(0).toLowerCase()}${credito.uso.slice(1).replace('Lo puoi scalare dal registro del nuovo rogito, oppure usarlo', 'lo usi')}`;
  }

  // under 36
  const eta = num(r.eta);
  const under36 = eta !== null && eta < 36 ? { esito: 'no', titolo: 'Esenzione under 36: non c\'è più', testo: `Valeva per i rogiti fino al ${lungo(REGOLE.under36.rogiti_fino_al)} (fino al ${lungo(REGOLE.under36.con_preliminare_fino_al)} con preliminare registrato entro il 2023) e non è stata prorogata. Per chi ha meno di 36 anni resta il Fondo di garanzia Consap.`, fonte: fonte('under36') } : null;
  if (under36) usa('under36');

  // mutuo
  let mutuo = null;
  if (pos(r.mutuo)) {
    const sost = sostitutivaMutuo(r.mutuo, spetta);
    const ip = interessiPrimoAnno(r.mutuo, r.tasso, r.durata);
    const det = ip && spetta ? detrazioneInteressi(ip.interessi) : null;
    const fondo = r.categoria_fondo ? fondoGaranzia({ categoria: r.categoria_fondo, isee: r.isee, figli_under21: r.figli_under21, mutuo: r.mutuo, prezzo: r.prezzo, oneri: r.oneri, proprietario_altri: r.proprietario_altri, lusso, eta: r.eta }, { oggi: iso(oggi) }) : null;
    mutuo = { sostitutiva: sost, primo_anno: ip, detrazione: det, fondo };
    usa('sostitutiva');
    if (det) usa('interessi', 'limite75');
    if (fondo) fondo.fonti.forEach((f) => usa(f.id));
  }

  // mediazione e notaio
  const agenzia = mediazione({ prezzo: r.prezzo, percento: r.provvigione_percento, abitazione_principale: spetta });
  if (agenzia) usa('mediazione', 'provvigione');
  const notaio = pos(r.notaio_preventivo);
  const preliminare = pos(r.caparra) ? { caparra: pos(r.caparra), imposta: tondo(REGOLE.preliminare.fissa + pos(r.caparra) * REGOLE.preliminare.caparra) } : null;
  if (preliminare) {
    usa('preliminare');
    const t = r.tipo_caparra;
    if (t === 'confirmatoria') voce('caparra', 'Caparra confirmatoria', 'info', `Se non compri perdi ${euro(preliminare.caparra)}; se il venditore si tira indietro ti deve il doppio, oppure puoi chiedere il rogito o i danni davanti al giudice.`, ['caparra']);
    else if (t === 'penitenziale') voce('caparra', 'Caparra penitenziale', 'forse', `È il prezzo del recesso: chi si ritira perde la caparra (o restituisce il doppio) e basta. Niente richiesta di danni o di rogito.`, ['caparraPen']);
    else if (t === 'acconto') voce('caparra', 'Solo un acconto', 'forse', 'Un acconto sul prezzo non è una caparra: se il contratto salta va restituito, e i danni vanno provati.', ['caparra']);
    else voce('caparra', 'Che caparra è?', 'dato', 'Leggi il preliminare: confirmatoria e penitenziale funzionano in modo molto diverso se qualcuno si ritira.', ['caparra', 'caparraPen']);
  }

  // il conto totale
  const righe = [];
  if (scelto?.totale !== null && scelto?.totale !== undefined) {
    if (scelto.regime === 'iva') righe.push(['IVA', scelto.iva], ['Registro, ipotecaria e catastale', scelto.registro + scelto.ipotecaria + scelto.catastale]);
    else righe.push(['Imposta di registro', scelto.registro], ['Ipotecaria e catastale', scelto.ipotecaria + scelto.catastale]);
  }
  if (credito?.esito === 'si' && credito.importo && scelto?.regime === 'registro') righe.push(['Credito d\'imposta (se lo usi nel rogito)', -Math.min(credito.importo, scelto.registro)]);
  if (mutuo?.sostitutiva) righe.push([`Imposta sostitutiva sul mutuo (${pc(mutuo.sostitutiva.aliquota)})`, mutuo.sostitutiva.imposta]);
  if (agenzia) righe.push(['Agenzia immobiliare, IVA compresa', agenzia.lordo]);
  if (notaio) righe.push(['Notaio (il tuo preventivo)', notaio]);
  const totale = righe.length ? tondo(righe.reduce((s, [, v]) => s + v, 0)) : null;

  // scadenze
  const scadenze = [];
  const scad = (id, quando, titolo, testoS, fonteId) => {
    if (!quando) return;
    const g = giorniTra(oggi, quando);
    scadenze.push({ id, data: iso(quando), titolo, testo: testoS, fonte: fonte(fonteId), scaduta: g < 0, giorniMancanti: g });
    usa(fonteId);
  };
  const rogito = data(r.data_rogito);
  if (rogito && spetta) {
    if (r.residenza === 'entro18') scad('residenza', aggiungiMesi(rogito, REGOLE.termini.residenza_mesi), 'Residenza nel Comune della casa', 'Entro 18 mesi dal rogito: se no perdi l\'agevolazione e paghi la differenza, la sanzione del 30% e gli interessi.', 'nota2bis');
    if (r.altra_casa_agevolata === true && r.vendo_vecchia === true) scad('vendita', aggiungiMesi(rogito, REGOLE.termini.vendita_vecchia_mesi), 'Vendere la vecchia casa agevolata', 'Entro due anni dal nuovo rogito; se no perdi l\'agevolazione sul nuovo acquisto.', 'vendita2anni');
    scad('cinque_anni', aggiungiMesi(rogito, REGOLE.termini.decadenza_anni * 12), 'Fine dei 5 anni', 'Se vendi o doni la casa prima di questa data perdi l\'agevolazione, salvo che entro un anno ricompri un\'altra casa da usare come abitazione principale.', 'decadenza');
    if (pos(r.mutuo)) scad('abitazione', aggiungiMesi(rogito, 12), 'Abitarci, per detrarre gli interessi', 'Per la detrazione degli interessi la casa deve diventare la tua abitazione principale entro un anno dall\'acquisto, e il mutuo va stipulato tra un anno prima e un anno dopo l\'acquisto.', 'interessi');
  }
  if (credito?.entro && rogito === null) scad('riacquisto', data(credito.entro), 'Ricomprare per avere il credito d\'imposta', 'Entro un anno dalla vendita della casa agevolata.', 'credito');
  const prel = data(r.data_preliminare);
  if (prel) scad('registrazione', aggiungiGiorni(prel, REGOLE.preliminare.giorni), 'Registrare il preliminare', `Entro 30 giorni dalla firma: 200 euro più lo 0,5% di caparra e acconti${preliminare ? ` (con la tua caparra: ${euro(preliminare.imposta)})` : ''}. Di solito lo fa l'agenzia o il notaio.`, 'preliminare');
  scadenze.sort((a, b) => a.data.localeCompare(b.data));

  // avvertenze
  const dal2027 = !rogito || iso(rogito) >= REGOLE.testo_unico_dal;
  if (dal2027) { avvertenze.push({ titolo: 'Dal 1° gennaio 2027 i nuovi testi unici', testo: 'Registro, ipotecaria e catastale passano nel testo unico d.lgs. 123/2025 (la prima casa è la nota I all\'articolo 1 della tariffa), l\'IVA nel testo unico d.lgs. 10/2026, la detrazione degli interessi nel testo unico d.lgs. 117/2026. Nei testi letti aliquote, minimi e termini sono gli stessi; dal 2027 l\'IVA al 10% vale per tutte le case tranne A/1, A/8 e A/9. La norma del prezzo-valore rinvia ancora al vecchio testo unico: chiedi al notaio come la applica dal 2027.' }); usa('tu2027', 'iva2027', 'irpef2027', 'sanzioni2027'); }
  avvertenze.push({ titolo: 'Legge di bilancio 2027', testo: 'È in discussione in Parlamento: può cambiare qualcosa per i rogiti e le domande al Fondo dal 1° gennaio 2027. Qui ci sono solo le norme in vigore oggi.' });
  if (mutuo?.detrazione) avvertenze.push({ titolo: 'Reddito oltre 75.000 euro', testo: 'Per i mutui stipulati dal 2025 gli interessi entrano nel tetto complessivo delle detrazioni: la detrazione può essere più bassa.' });
  avvertenze.push({ titolo: 'Da controllare con il notaio', testo: 'Sul sito dell\'Agenzia delle Entrate (che blocca i programmi) ci sono le istruzioni di dettaglio: dichiarazioni nel rogito, residenza, credito d\'imposta, prezzo-valore. Il notaio le conosce e le applica.' });
  usa('agenzia');

  return {
    verificato: VERIFICATO, oggi: iso(oggi), verdetto, confronto, scelto, agevolazione: spetta, requisiti, esito_requisiti: esitoReq,
    voci, credito, under36, mutuo, mediazione: agenzia, notaio, preliminare, righe, totale, scadenze, controlli: CONTROLLI.map((c) => ({ ...c, fonte: fonte(c.fonte), altre: (c.altre || []).map(fonte) })),
    avvertenze, fonti: [...usate, ...CONTROLLI.flatMap((c) => [c.fonte, ...(c.altre || [])])].filter((v, i, a) => a.indexOf(v) === i).map(fonte),
  };
}

// ---------- testo semplice ----------

/** L'esito in testo semplice (per copiarlo, per il server MCP). */
export function testo(e) {
  if (!e?.verdetto) return '';
  const r = [e.verdetto.titolo, e.verdetto.testo].filter(Boolean);
  const riga = (x, nome) => (x && x.totale !== null ? `- ${nome}: ${x.regime === 'iva' ? `IVA ${x.aliquota}% ${euro(x.iva)}, registro, ipotecaria e catastale 200 euro ciascuna` : `registro ${x.aliquota}% su ${euro(x.base)} (${x.base_tipo === 'catastale' ? 'valore catastale' : 'prezzo'}) = ${euro(x.registro)}, ipotecaria e catastale 50 euro ciascuna`}; totale ${euro(x.totale)}` : null);
  const c = e.confronto;
  const conf = [riga(c?.con, 'Con agevolazione prima casa'), riga(c?.senza, 'Senza agevolazione')].filter(Boolean);
  if (conf.length) r.push('', 'Imposte:', ...conf);
  if (e.requisiti?.length) r.push('', 'Requisiti prima casa:', ...e.requisiti.map((x) => `- [${x.stato}] ${x.titolo}. ${x.spiegazione}`));
  if (e.voci?.length) r.push('', ...e.voci.map((v) => `- ${v.titolo}. ${v.testo}`));
  if (e.credito) r.push('', `Credito d'imposta: ${e.credito.importo !== null && e.credito.esito !== 'no' ? euro(e.credito.importo) : 'da calcolare'}. ${e.credito.motivo} ${e.credito.esito !== 'no' ? e.credito.uso : ''}`.trim());
  if (e.under36) r.push('', `${e.under36.titolo}. ${e.under36.testo}`);
  if (e.mutuo) {
    const m = e.mutuo;
    r.push('', 'Mutuo:');
    if (m.sostitutiva) r.push(`- Imposta sostitutiva ${pc(m.sostitutiva.aliquota)}: ${euro(m.sostitutiva.imposta)}`);
    if (m.primo_anno) r.push(`- Rata ${euro(m.primo_anno.rata)}; interessi del primo anno ${euro(m.primo_anno.interessi)}`);
    if (m.detrazione) r.push(`- Detrazione del 19% degli interessi (fino a 4.000 euro): ${euro(m.detrazione.detrazione)} l'anno`);
    if (m.fondo) r.push(`- Fondo prima casa (Consap): ${m.fondo.percentuale ? `garanzia ${m.fondo.esito === 'forse' ? 'almeno ' : ''}${alla(m.fondo.percentuale)}${m.fondo.garanzia ? ` (${euro(m.fondo.garanzia)})` : ''}` : m.fondo.esito === 'no' ? 'non spetta' : 'serve un dato'}. ${m.fondo.motivi.join(' ')}`);
  }
  if (e.mediazione) r.push('', `Agenzia: ${euro(e.mediazione.lordo)} IVA compresa${e.mediazione.detrazione ? `, detrazione del 19% fino a 1.000 euro: ${euro(e.mediazione.detrazione)}` : ''}.`);
  if (e.righe?.length) r.push('', 'Il conto:', ...e.righe.map(([n, v]) => `- ${n}: ${euro(v)}`), `Totale: ${euro(e.totale)}`);
  if (e.scadenze?.length) r.push('', 'Scadenze:', ...e.scadenze.map((s) => `- ${lungo(s.data)}${s.scaduta ? ' (passata)' : ''}: ${s.titolo}. ${s.testo}`));
  r.push('', 'Controlli prima del rogito:', ...e.controlli.map((x) => `- ${x.titolo}: ${x.testo}`));
  if (e.avvertenze?.length) r.push('', 'Da sapere:', ...e.avvertenze.map((a) => `- ${a.titolo}: ${a.testo}`));
  if (e.fonti?.length) r.push('', `Fonti verificate il ${lungo(e.verificato)}:`, ...e.fonti.map((f) => `- ${f.titolo}: ${f.url}`));
  r.push('', 'Informazioni sulle regole, non una consulenza: le imposte le calcola e le versa il notaio, che risponde dell\'atto.');
  return r.join('\n');
}

/** Il tool per il server MCP: comprare_casa_tasse. */
export const TOOL_MCP = {
  nome: 'comprare_casa_tasse',
  descrizione: 'Imposte per comprare casa con e senza agevolazione prima casa (registro o IVA, ipotecaria, catastale, prezzo-valore), requisiti e scadenze, credito d\'imposta, Fondo di garanzia Consap, detrazione interessi del mutuo, controlli prima del rogito.',
  parametri: {
    venditore: 'privato | impresa_iva | impresa_esente', prezzo: 'euro (IVA esclusa se da impresa)', categoria: 'categoria catastale, es. A/2', rendita: 'rendita catastale in euro',
    prezzo_valore: 'bool', prima_casa: 'bool', residenza: 'gia | entro18 | lavoro | estero | no', altra_casa_comune: 'bool', altra_casa_agevolata: 'bool', vendo_vecchia: 'bool',
    data_rogito: 'AAAA-MM-GG', mutuo: 'euro', tasso: 'percento', durata: 'anni', eta: 'anni', categoria_fondo: Object.keys(CATEGORIE_FONDO).join(' | '), isee: 'euro', figli_under21: 'numero',
  },
  esegui: (args, oggi) => testo(valutaAcquisto(args, { oggi })),
};
