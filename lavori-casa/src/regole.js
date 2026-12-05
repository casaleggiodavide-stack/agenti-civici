// Regole di «Lavori in casa: quanto detrai»: per i lavori pagati nel 2025, 2026 o 2027,
// quale detrazione spetta, con aliquota, tetto di spesa, dieci rate annuali, limite per i
// redditi oltre 75.000 euro, requisiti, documenti da conservare e scadenze.
// Regole scritte come codice, con la norma accanto; niente DOM: le stesse funzioni servono
// al server MCP. Norme lette sui testi vigenti al 5/12/2026 su Normattiva e Gazzetta Ufficiale
// (elenco completo in lavori-casa/dati/fonti.json). Il sito dell'Agenzia delle Entrate blocca
// i programmi automatici: la sua prassi è citata, non letta da programma.

import { data, iso, aggiungiGiorni, giorniTra, oggi as oggiDi } from './comune/date.js';

export const VERIFICATO = '2026-12-05';
export const ANNI = [2025, 2026, 2027];

const NA = 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:';
const VIG = '!vig=2026-12-05';

/** Le fonti: id → { titolo, url }. Ogni cifra del calcolo ne cita una. */
export const FONTI = {
  dl63_16: { titolo: 'D.l. 63/2013, art. 16, comma 1 (testo dato dalla legge 207/2024, art. 1, comma 55, e dalla legge 199/2025, art. 1, comma 22): 50% nel 2025 e 2026 e 36% nel 2027 per l\'abitazione principale del proprietario, altrimenti 36% e 30%; tetto di 96.000 euro per unità; escluse le caldaie uniche a combustibili fossili', url: `${NA}stato:decreto.legge:2013-06-04;63~art16${VIG}` },
  dl63_16_sisma: { titolo: 'D.l. 63/2013, art. 16, commi 1-bis e 1-septies.1: sismabonus con le stesse aliquote fisse 2025-2027, tetto di 96.000 euro per unità e per anno', url: `${NA}stato:decreto.legge:2013-06-04;63~art16${VIG}` },
  dl63_16_mobili: { titolo: 'D.l. 63/2013, art. 16, comma 2: bonus mobili ed elettrodomestici al 50% su 5.000 euro per il 2024, 2025 e 2026, con lavori iniziati dal 1° gennaio dell\'anno prima dell\'acquisto', url: `${NA}stato:decreto.legge:2013-06-04;63~art16${VIG}` },
  dl63_16_enea: { titolo: 'D.l. 63/2013, art. 16, comma 2-bis: comunicazione all\'ENEA dei lavori che fanno risparmiare energia', url: `${NA}stato:decreto.legge:2013-06-04;63~art16${VIG}` },
  dl63_14: { titolo: 'D.l. 63/2013, art. 14, commi 2 e 3-quinquies: ecobonus 2025-2027 con le stesse aliquote (50%/36% nel 2025 e 2026, 36%/30% nel 2027), escluse le caldaie uniche a combustibili fossili; schermature solari fino a 60.000 euro di detrazione', url: `${NA}stato:decreto.legge:2013-06-04;63~art14${VIG}` },
  l296_344: { titolo: 'Legge 296/2006, art. 1, commi 344-347: detrazione massima dell\'ecobonus (100.000 euro riqualificazione globale; 60.000 involucro, finestre e infissi; 60.000 solare termico; 30.000 riscaldamento)', url: `${NA}stato:legge:2006-12-27;296~art1-com345${VIG}` },
  tuir_16bis: { titolo: 'TUIR (DPR 917/1986), art. 16-bis: lavori ammessi (comma 1, lettere a-l), progettazione (comma 2), prosecuzione dei lavori (comma 4), dieci quote annuali (comma 7)', url: `${NA}stato:decreto.presidente.repubblica:1986-12-22;917~art16bis${VIG}` },
  tuir_16ter: { titolo: 'TUIR, art. 16-ter (legge 207/2024, art. 1, comma 10): sopra 75.000 euro di reddito le spese detraibili dell\'anno, contando la rata di spesa dei lavori dal 2025, stanno entro 14.000 o 8.000 euro per un coefficiente legato ai figli', url: `${NA}stato:decreto.presidente.repubblica:1986-12-22;917~art16ter${VIG}` },
  l207: { titolo: 'Legge 30 dicembre 2024, n. 207 (bilancio 2025), art. 1: comma 10 (art. 16-ter TUIR), comma 54 (30% di base dal 2025 al 2033), comma 55 (aliquote 2025-2027 del d.l. 63/2013), comma 56 (superbonus 2025)', url: `${NA}stato:legge:2024-12-30;207~art1-com55${VIG}` },
  l199: { titolo: 'Legge 30 dicembre 2025, n. 199 (bilancio 2026), art. 1, comma 22: il 50% e il 36% valgono anche per il 2026, bonus mobili prorogato al 2026', url: `${NA}stato:legge:2025-12-30;199~art1-com22${VIG}` },
  dl34_119ter: { titolo: 'D.l. 34/2020, art. 119-ter: barriere architettoniche al 75% per le spese fino al 31 dicembre 2025, solo scale, rampe, ascensori, servoscala e piattaforme elevatrici; tetti 50.000, 40.000 o 30.000 euro per unità; asseverazione', url: `${NA}stato:decreto.legge:2020-05-19;34~art119ter${VIG}` },
  dl39_4bis: { titolo: 'D.l. 39/2024, art. 4-bis, comma 4: dal 2024 sismabonus, barriere al 75% e superbonus si dividono in dieci quote annuali', url: `${NA}stato:decreto.legge:2024-03-29;39~art4bis${VIG}` },
  dl34_119: { titolo: 'D.l. 34/2020, art. 119, commi 8-bis, 8-bis.2 e 8-ter.1: superbonus al 65% nel 2025 solo per i lavori già avviati al 15 ottobre 2024; nel 2026 solo nei crateri sismici di Abruzzo, Lazio, Marche e Umbria', url: `${NA}stato:decreto.legge:2020-05-19;34~art119${VIG}` },
  dl11_2: { titolo: 'D.l. 11/2023, art. 2, commi 1 e 1-bis: dal 17 febbraio 2023 niente cessione del credito né sconto in fattura, salvo casi residui (barriere architettoniche per condomini e per redditi fino a 15.000 euro)', url: `${NA}stato:decreto.legge:2023-02-16;11~art2${VIG}` },
  l205_verde: { titolo: 'Legge 205/2017, art. 1, commi 12-15: bonus verde al 36% fino al 2024, non prorogato', url: `${NA}stato:legge:2017-12-27;205~art1-com12${VIG}` },
  dm41: { titolo: 'DM 18 febbraio 1998, n. 41, art. 1, comma 3: pagamento con bonifico che indica la causale, il codice fiscale di chi detrae e la partita IVA di chi riceve', url: `${NA}ministero.finanze:decreto:1998-02-18;41~art1${VIG}` },
  dm_requisiti: { titolo: 'DM 6 agosto 2020 (requisiti ecobonus), art. 6: bonifico, fatture, consenso del proprietario se i lavori li fa chi detiene la casa, delibera del condominio, invio all\'ENEA entro 90 giorni dalla fine dei lavori (Gazzetta Ufficiale n. 246 del 5/10/2020)', url: 'https://www.gazzettaufficiale.it/eli/id/2020/10/05/20A05394/sg' },
  dm37: { titolo: 'DM 22 gennaio 2008, n. 37, art. 7: dichiarazione di conformità dell\'impianto rilasciata dall\'installatore', url: `${NA}ministero.sviluppo.economico:decreto:2008-01-22;37~art7${VIG}` },
  dichiarazione: { titolo: 'D.lgs. 5 agosto 2026, n. 141 (testo unico adempimenti e accertamento), allegato, art. 68, comma 3: la dichiarazione precompilata si manda entro il 30 settembre (fino al 2026: d.lgs. 175/2014, art. 4)', url: `${NA}stato:decreto.legislativo:2026-08-05;141:1~art68` },
  testo_unico: { titolo: 'D.lgs. 19 giugno 2026, n. 117: nuovo testo unico delle imposte sui redditi dal 1° gennaio 2027 (art. 17 = ex art. 16-bis, art. 18 = ex art. 16-ter)', url: `${NA}stato:decreto.legislativo:2026-06-19;117` },
  enea: { titolo: 'ENEA, detrazioni fiscali: Bonus Casa e portale per la comunicazione dei lavori', url: 'https://www.efficienzaenergetica.enea.it/detrazioni-fiscali/bonus-casa.html' },
  agenzia: { titolo: 'Agenzia delle Entrate, guide «Ristrutturazioni edilizie» e «Bonus mobili ed elettrodomestici» (prassi su familiari conviventi, inquilini e pagamento dei mobili; sito non leggibile da programmi)', url: 'https://www.agenziaentrate.gov.it/' },
};

/** I lavori che lo strumento conosce. regime: quale detrazione si applica. */
export const LAVORI = {
  ristrutturazione: { etichetta: 'Ristrutturazione o manutenzione straordinaria', regime: 'casa' },
  manutenzione_ordinaria: { etichetta: 'Manutenzione ordinaria', regime: 'casa' },
  caldaia: { etichetta: 'Caldaia o generatore di calore', regime: 'eco', tettoDetrazione: 30000, fonteTetto: 'l296_344' },
  pompa_calore: { etichetta: 'Pompa di calore', regime: 'eco', tettoDetrazione: 30000, fonteTetto: 'l296_344' },
  infissi: { etichetta: 'Finestre e infissi', regime: 'eco', tettoDetrazione: 60000, fonteTetto: 'l296_344' },
  cappotto: { etichetta: 'Cappotto e isolamento di pareti, tetto o pavimenti', regime: 'eco', tettoDetrazione: 60000, fonteTetto: 'l296_344' },
  solare_termico: { etichetta: 'Pannelli solari per l\'acqua calda', regime: 'eco', tettoDetrazione: 60000, fonteTetto: 'l296_344' },
  schermature: { etichetta: 'Tende e schermature solari', regime: 'eco', tettoDetrazione: 60000, fonteTetto: 'dl63_14' },
  fotovoltaico: { etichetta: 'Fotovoltaico (anche con batteria)', regime: 'casa' },
  sismico: { etichetta: 'Adeguamento antisismico', regime: 'sisma' },
  barriere: { etichetta: 'Barriere architettoniche', regime: 'barriere' },
  mobili: { etichetta: 'Mobili e grandi elettrodomestici', regime: 'mobili' },
  verde: { etichetta: 'Giardino, terrazzo e verde', regime: 'verde' },
  superbonus: { etichetta: 'Superbonus (cantiere già avviato)', regime: 'super' },
};

const ENERGIA = new Set(['caldaia', 'pompa_calore', 'infissi', 'cappotto', 'solare_termico', 'schermature', 'fotovoltaico']);
export const TETTO_CASA = 96000; // d.l. 63/2013, art. 16, c. 1
export const TETTO_SISMA = 96000; // d.l. 63/2013, art. 16, c. 1-bis
export const TETTO_MOBILI = 5000; // d.l. 63/2013, art. 16, c. 2
export const RATE = 10; // TUIR 16-bis c. 7; d.l. 63/2013 art. 16 c. 2; d.l. 39/2024 art. 4-bis c. 4
const TETTI_BARRIERE = { unifamiliare: 50000, piccolo: 40000, grande: 30000 }; // d.l. 34/2020, art. 119-ter, c. 2

const cent = (n) => Math.round(n * 100) / 100;
const num = (x) => (x === undefined || x === null || x === '' || !Number.isFinite(Number(x)) ? null : Number(x));
const lungo = (s) => (s ? data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
/** 12345.5 → «12.345,50 euro»: i punti delle migliaia anche sotto 10.000, come nei moduli fiscali. */
export function euro(n) {
  const [int, dec] = Math.abs(n).toFixed(2).split('.');
  return `${n < 0 ? '-' : ''}${int.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}${dec === '00' ? '' : ',' + dec} euro`;
}
const pc = (a) => `${String(a).replace('.', ',')}%`;

/**
 * Aliquota della detrazione «casa», ecobonus e sismabonus per l'anno di spesa.
 * Più alta solo se paga il proprietario (o chi ha un diritto reale: usufrutto, abitazione)
 * per lavori sulla sua abitazione principale: d.l. 63/2013, art. 16, c. 1 e 1-septies.1; art. 14, c. 3-quinquies.
 */
export function aliquotaBase(anno, maggiorata) {
  if (anno === 2025 || anno === 2026) return maggiorata ? 50 : 36;
  if (anno === 2027) return maggiorata ? 36 : 30;
  return null;
}

/** Il limite dell'art. 16-ter TUIR: tetto delle spese detraibili dell'anno, o null sotto i 75.000 euro. */
export function limiteReddito(reddito, figli = 0, disabile = false) {
  const r = num(reddito);
  if (r === null || r <= 75000) return null;
  const base = r <= 100000 ? 14000 : 8000; // c. 2
  const f = Math.max(0, Math.floor(num(figli) || 0));
  const coefficiente = disabile || f > 2 ? 1 : [0.5, 0.7, 0.85][f]; // c. 3
  return { base, coefficiente, tetto: cent(base * coefficiente) };
}

/** Dai lavori in ingresso (elenco o oggetto tipo → spesa) all'elenco normalizzato. */
function normalizzaLavori(lavori) {
  const elenco = Array.isArray(lavori)
    ? lavori.map((l) => ({ tipo: l.tipo, spesa: num(l.spesa ?? l.importo) }))
    : Object.entries(lavori || {}).map(([tipo, spesa]) => ({ tipo, spesa: typeof spesa === 'object' && spesa ? num(spesa.spesa ?? spesa.importo) : num(spesa) }));
  return elenco.filter((l) => LAVORI[l.tipo] && (l.tipo === 'superbonus' ? l.spesa !== 0 : l.spesa > 0));
}

/**
 * Calcola la detrazione per i lavori in casa.
 * @param {Array<{tipo, spesa}>|Object} lavori  tipo: una chiave di LAVORI; spesa in euro (IVA compresa)
 * @param {object} o
 *   anno: 2025 | 2026 | 2027 (anno del pagamento)
 *   reddito?: reddito complessivo in euro, senza la rendita dell'abitazione principale
 *   figli?: figli a carico; figlio_disabile?: true se almeno uno ha la disabilità accertata (legge 104)
 *   altri_oneri?: altre spese detraibili dell'anno che contano nel limite (no spese sanitarie)
 *   immobile: 'principale' | 'altro';  titolo: 'proprietario' | 'inquilino' | 'familiare'
 *   condominio: true se i lavori sono sulle parti comuni;  bonifico: true se pagato con bonifico «parlante»
 *   carta: true se i mobili sono pagati con carta di debito o credito
 *   caldaia: 'fossile' | 'ibrido' | 'biomassa';  barriere_tipo: 'ammessi' | 'altro'
 *   edificio: 'unifamiliare' | 'piccolo' (2-8 unità) | 'grande' (oltre 8);  unita: numero di unità dell'edificio
 *   inizio_lavori: 'stesso' | 'anno_prima' | 'prima' (per i mobili);  mobili_anno_prima: euro già detratti l'anno prima
 *   spese_anni_prima: spese già detratte negli anni prima per gli stessi lavori (art. 16-bis, c. 4)
 *   fine_lavori: 'AAAA-MM-GG';  oggi: 'AAAA-MM-GG'
 */
export function calcolaDetrazione(lavori, o = {}) {
  const oggi = oggiDi(o.oggi);
  const anno = num(o.anno);
  const elenco = normalizzaLavori(lavori);
  const usate = new Set();
  const voci = [];
  const requisiti = [];
  const documenti = [];
  const scadenze = [];
  const avvertenze = [];
  const usa = (...id) => id.forEach((x) => usate.add(x));

  const esito = { verificato: VERIFICATO, anno: ANNI.includes(anno) ? anno : null, voci, requisiti, documenti, scadenze, avvertenze, rate: RATE };

  if (!ANNI.includes(anno)) {
    esito.verdetto = { tono: 'neutro', titolo: 'In che anno paghi i lavori?', testo: 'Le aliquote cambiano con l\'anno del pagamento (2025, 2026 o 2027): conta la data del bonifico, non quella della fattura o della fine dei lavori.' };
    esito.totale = { spesa: 0, ammessa: 0, detrazione: 0, rata: 0 };
    esito.fonti = [FONTI.dl63_16, FONTI.l199];
    return esito;
  }
  if (!elenco.length) {
    esito.verdetto = { tono: 'neutro', titolo: 'Scrivi quanto spendi per ogni lavoro', testo: 'Indica l\'importo, IVA compresa, accanto a ciascun tipo di lavoro: il calcolo si aggiorna subito.' };
    esito.totale = { spesa: 0, ammessa: 0, detrazione: 0, rata: 0 };
    esito.fonti = [FONTI.dl63_16, FONTI.l199];
    return esito;
  }

  const principale = o.immobile === 'principale';
  const proprietario = o.titolo === 'proprietario';
  const maggiorata = principale && proprietario;
  const noto = o.immobile && o.titolo;
  const aliq = noto ? aliquotaBase(anno, maggiorata) : null;
  usa('dl63_16', anno === 2025 ? 'l207' : 'l199');

  // Il bonifico «parlante» serve a tutto tranne i mobili (che vanno bene anche con carta).
  const pagamento = (tipo) => {
    if (tipo === 'mobili') return o.bonifico === true || o.carta === true ? 'si' : o.bonifico === false && o.carta === false ? 'no' : 'dato';
    return o.bonifico === true ? 'si' : o.bonifico === false ? 'no' : 'dato';
  };

  let restoCasa = Math.max(0, TETTO_CASA - (num(o.spese_anni_prima) || 0));
  let restoSisma = TETTO_SISMA;
  const haCasa = elenco.some((l) => ['ristrutturazione', 'manutenzione_ordinaria', 'fotovoltaico', 'sismico'].includes(l.tipo) || (l.tipo === 'barriere'));

  for (const l of elenco) {
    const def = LAVORI[l.tipo];
    const v = { tipo: l.tipo, etichetta: def.etichetta, spesa: l.spesa, ammessa: 0, aliquota: null, detrazione: 0, rata: 0, rate: RATE, tetto: null, stato: 'si', motivo: '', norma: null };
    voci.push(v);
    const pag = pagamento(l.tipo);
    const nonPagato = () => { v.stato = 'no'; v.motivo = l.tipo === 'mobili' ? 'Mobili ed elettrodomestici vanno pagati con bonifico o carta di debito o credito: non in contanti né con assegno.' : 'Senza bonifico «parlante» la detrazione non spetta.'; };
    const serveAliquota = () => { v.stato = 'dato'; v.motivo = 'Serve sapere se è la tua abitazione principale e se ne sei proprietario: cambia l\'aliquota.'; };

    if (def.regime === 'verde') {
      Object.assign(v, { stato: 'no', motivo: 'Il bonus verde (36% fino a 5.000 euro) valeva per le spese fino al 31 dicembre 2024 e non è stato prorogato. Restano detraibili solo i lavori che rientrano in una ristrutturazione, come l\'impianto di irrigazione con un intervento edilizio: chiedi al tecnico.', norma: FONTI.l205_verde });
      usa('l205_verde');
      continue;
    }
    if (def.regime === 'super') {
      usa('dl34_119', 'l207');
      v.spesa = l.spesa > 0 ? l.spesa : null;
      if (anno === 2025) Object.assign(v, { stato: 'forse', motivo: 'Nel 2025 il superbonus è al 65% solo per condomini ed edifici da 2 a 4 unità di un solo proprietario, se al 15 ottobre 2024 erano già presentate la CILAS (e la delibera, nei condomini) o la domanda del titolo per demolire e ricostruire. Lo strumento non lo calcola: servono il tecnico e l\'asseverazione.', norma: FONTI.dl34_119 });
      else if (anno === 2026) Object.assign(v, { stato: 'forse', motivo: 'Nel 2026 il superbonus (110%) resta solo nei Comuni dei crateri dei terremoti del 2009 e dal 2016 in Abruzzo, Lazio, Marche e Umbria, nei casi del d.l. 11/2023 (art. 2, comma 3-ter.1) con cessione del credito o sconto in fattura. Lo strumento non lo calcola: servono il tecnico e l\'asseverazione.', norma: FONTI.dl34_119 });
      else Object.assign(v, { stato: 'no', motivo: 'Per le spese del 2027 il superbonus non è previsto: valgono le detrazioni ordinarie.', norma: FONTI.dl34_119 });
      continue;
    }
    if (def.regime === 'mobili') {
      usa('dl63_16_mobili', 'agenzia');
      v.norma = FONTI.dl63_16_mobili;
      if (anno === 2027) { Object.assign(v, { stato: 'no', motivo: 'Il bonus mobili vale per gli acquisti fino al 31 dicembre 2026. Per il 2027 la proroga è solo proposta nella legge di bilancio in discussione.' }); continue; }
      if (!o.inizio_lavori) { Object.assign(v, { stato: 'dato', motivo: 'Serve sapere quando sono iniziati i lavori di ristrutturazione della casa che arredi.' }); }
      else if (o.inizio_lavori === 'prima') { Object.assign(v, { stato: 'no', motivo: `I lavori devono essere iniziati dal 1° gennaio ${anno - 1} in poi.` }); continue; }
      else if (o.inizio_lavori === 'stesso' && !haCasa) { Object.assign(v, { stato: 'dato', motivo: 'Il bonus mobili spetta solo a chi detrae una ristrutturazione o una manutenzione straordinaria sulla stessa casa: aggiungi quei lavori.' }); }
      if (pag === 'no') { nonPagato(); continue; }
      const tetto = Math.max(0, TETTO_MOBILI - (o.inizio_lavori === 'anno_prima' ? num(o.mobili_anno_prima) || 0 : 0));
      v.tetto = { euro: tetto, tipo: 'spesa', testo: `${euro(TETTO_MOBILI)} di spesa per unità nel ${anno}${tetto < TETTO_MOBILI ? `, meno ${euro(TETTO_MOBILI - tetto)} già detratti l'anno prima per gli stessi lavori` : ''}` };
      v.aliquota = 50;
      v.ammessa = Math.min(l.spesa, tetto);
      if (v.stato === 'si' && pag === 'dato') { v.stato = 'dato'; v.motivo = 'Serve sapere come paghi: bonifico o carta sì, contanti e assegni no.'; }
      continue;
    }

    if (pag === 'no') { nonPagato(); v.norma = FONTI.dm41; usa('dm41'); continue; }

    if (l.tipo === 'manutenzione_ordinaria' && o.condominio !== true) {
      Object.assign(v, { stato: o.condominio === false ? 'no' : 'dato', motivo: o.condominio === false ? 'La manutenzione ordinaria (tinteggiatura, piastrelle, riparazioni) si detrae solo sulle parti comuni del condominio, non dentro casa.' : 'La manutenzione ordinaria si detrae solo sulle parti comuni del condominio: dimmi se è il tuo caso.', norma: FONTI.tuir_16bis });
      usa('tuir_16bis');
      continue;
    }
    if (l.tipo === 'caldaia') {
      if (o.caldaia === 'fossile') {
        Object.assign(v, { stato: 'no', motivo: 'Dal 2025 la sola caldaia a gas o a gasolio, anche a condensazione, non dà diritto né all\'ecobonus né alla detrazione per ristrutturazione. Restano detraibili la pompa di calore, i sistemi ibridi (pompa di calore con caldaia) e i generatori a biomassa.', norma: FONTI.dl63_14 });
        usa('dl63_14');
        continue;
      }
      if (!o.caldaia) { v.stato = 'dato'; v.motivo = 'Serve sapere che caldaia è: quella solo a gas o gasolio dal 2025 non si detrae.'; }
    }

    // Barriere architettoniche: 75% solo nel 2025 e solo per scale, rampe, ascensori, servoscala e piattaforme.
    if (l.tipo === 'barriere' && anno === 2025 && o.barriere_tipo === 'ammessi') {
      usa('dl34_119ter', 'dl39_4bis');
      v.norma = FONTI.dl34_119ter;
      v.aliquota = 75;
      const base = TETTI_BARRIERE[o.edificio];
      const unita = o.edificio === 'unifamiliare' ? 1 : num(o.unita);
      if (!base || !unita) { Object.assign(v, { stato: 'dato', motivo: 'Serve il tipo di edificio e il numero di unità: il tetto è 50.000 euro per la casa indipendente, 40.000 per unità fino a 8 unità, 30.000 per unità oltre.' }); v.ammessa = l.spesa; }
      else {
        const tetto = base * unita;
        v.tetto = { euro: tetto, tipo: 'spesa', testo: o.edificio === 'unifamiliare' ? 'fino a 50.000 euro di spesa (casa indipendente con accesso autonomo)' : `${euro(base)} per ${unita} unità = ${euro(tetto)} per l'edificio${o.condominio ? ': vale per tutto l\'edificio, la tua quota la indica l\'amministratore' : ''}` };
        v.ammessa = Math.min(l.spesa, tetto);
      }
      if (pag === 'dato' && v.stato === 'si') { v.stato = 'dato'; v.motivo = 'Serve il bonifico «parlante».'; }
      continue;
    }
    if (l.tipo === 'barriere' && anno === 2025 && !o.barriere_tipo) {
      Object.assign(v, { stato: 'dato', motivo: 'Nel 2025 scale, rampe, ascensori, servoscala e piattaforme elevatrici hanno il 75%; gli altri lavori contro le barriere la detrazione per ristrutturazione. Dimmi quali sono.', norma: FONTI.dl34_119ter });
      usa('dl34_119ter');
      continue;
    }

    if (!aliq) { serveAliquota(); v.norma = FONTI.dl63_16; continue; }
    v.aliquota = aliq;

    if (def.regime === 'eco') {
      usa('dl63_14', def.fonteTetto, 'dm_requisiti');
      v.norma = FONTI.dl63_14;
      const maxSpesa = cent(def.tettoDetrazione / (aliq / 100));
      v.tetto = { euro: def.tettoDetrazione, tipo: 'detrazione', testo: `al massimo ${euro(def.tettoDetrazione)} di detrazione, cioè ${euro(maxSpesa)} di spesa al ${pc(aliq)}` };
      v.ammessa = Math.min(l.spesa, maxSpesa);
    } else if (def.regime === 'sisma') {
      usa('dl63_16_sisma', 'dl39_4bis', 'tuir_16bis');
      v.norma = FONTI.dl63_16_sisma;
      v.tetto = { euro: TETTO_SISMA, tipo: 'spesa', testo: `${euro(TETTO_SISMA)} di spesa per unità e per anno` };
      v.ammessa = Math.min(l.spesa, restoSisma);
      restoSisma -= v.ammessa;
    } else {
      usa('tuir_16bis');
      v.norma = FONTI.dl63_16;
      v.tetto = { euro: TETTO_CASA, tipo: 'spesa', testo: `${euro(TETTO_CASA)} di spesa per unità, in comune con gli altri lavori di ristrutturazione${num(o.spese_anni_prima) ? `, meno ${euro(num(o.spese_anni_prima))} già spesi negli anni prima per gli stessi lavori` : ''}` };
      v.ammessa = Math.min(l.spesa, restoCasa);
      restoCasa -= v.ammessa;
      if (l.tipo === 'barriere') v.motivo = anno === 2025 ? 'Lavori contro le barriere diversi da scale, rampe, ascensori, servoscala e piattaforme: detrazione per ristrutturazione.' : 'Dal 2026 il 75% per le barriere architettoniche non c\'è più: questi lavori rientrano nella detrazione per ristrutturazione (art. 16-bis, lettera e).';
    }
    if (v.ammessa < l.spesa && !v.motivo) v.motivo = `Oltre il tetto: ${euro(cent(l.spesa - v.ammessa))} non si detraggono.`;
    if (pag === 'dato' && v.stato === 'si') { v.stato = 'dato'; v.motivo = [v.motivo, 'Spetta solo se paghi con bonifico «parlante».'].filter(Boolean).join(' '); }
  }

  for (const v of voci) {
    if (v.aliquota && v.ammessa > 0 && v.stato !== 'no') {
      v.ammessa = cent(v.ammessa);
      v.detrazione = cent(v.ammessa * v.aliquota / 100);
      v.rata = cent(v.detrazione / RATE);
    } else if (v.stato === 'no') { v.ammessa = 0; v.detrazione = 0; v.rata = 0; }
  }

  // Limite per i redditi oltre 75.000 euro (art. 16-ter TUIR): contano le rate di SPESA dell'anno.
  const contano = voci.filter((v) => v.detrazione > 0);
  const lim = limiteReddito(o.reddito, o.figli, o.figlio_disabile === true);
  const rateSpesa = cent(contano.reduce((s, v) => s + v.ammessa / RATE, 0));
  const rataPiena = cent(contano.reduce((s, v) => s + v.rata, 0));
  let rataEffettiva = rataPiena;
  if (lim) {
    usa('tuir_16ter', 'l207');
    const altri = Math.max(0, num(o.altri_oneri) || 0);
    const spazio = Math.max(0, lim.tetto - altri);
    const fattore = rateSpesa > 0 ? Math.min(1, spazio / rateSpesa) : 1;
    rataEffettiva = cent(contano.reduce((s, v) => s + v.rata * fattore, 0));
    esito.limiteReddito = {
      ...lim, reddito: num(o.reddito), altriOneri: altri, rateSpesa, spazio: cent(spazio), applicato: fattore < 1, rataPiena, rataEffettiva, persaOgniAnno: cent(rataPiena - rataEffettiva),
      testo: fattore < 1
        ? `Con ${euro(num(o.reddito))} di reddito le spese detraibili di ogni anno stanno entro ${euro(lim.base)} × ${String(lim.coefficiente).replace('.', ',')} = ${euro(lim.tetto)}. Quest'anno i lavori contano ${euro(rateSpesa)} (un decimo della spesa)${altri ? ` e le altre spese ${euro(altri)}` : ''}: la rata scende da ${euro(rataPiena)} a ${euro(rataEffettiva)}.`
        : `Con ${euro(num(o.reddito))} di reddito le spese detraibili di ogni anno stanno entro ${euro(lim.tetto)}: i lavori contano ${euro(rateSpesa)} l'anno${altri ? `, le altre spese ${euro(altri)}` : ''}, quindi il limite non taglia la rata.`,
    };
    if (num(o.reddito) > 200000) avvertenze.push({ titolo: 'Oltre 200.000 euro di reddito', testo: 'Il taglio di 440 euro introdotto dalla legge di bilancio 2026 (art. 16-ter, comma 5-bis) riguarda le detrazioni al 19%, le erogazioni ai partiti e le polizze contro le calamità, non i lavori in casa.' });
  } else if (num(o.reddito) === null) {
    avvertenze.push({ titolo: 'Se il tuo reddito supera 75.000 euro', testo: 'Le spese detraibili di ogni anno, compresa la rata di spesa dei lavori pagati dal 2025, hanno un tetto (14.000 o 8.000 euro per un coefficiente legato ai figli). Scrivi il reddito per controllarlo.' });
    usa('tuir_16ter');
  }

  const spesa = cent(elenco.reduce((s, l) => s + (l.spesa > 0 ? l.spesa : 0), 0));
  const ammessa = cent(contano.reduce((s, v) => s + v.ammessa, 0));
  const detrazionePiena = cent(contano.reduce((s, v) => s + v.detrazione, 0));
  const detrazione = rataEffettiva < rataPiena ? cent(rataEffettiva * RATE) : detrazionePiena;
  esito.totale = { spesa, ammessa, detrazione, detrazioneSenzaLimite: detrazionePiena, rata: rataEffettiva, primoAnno: anno, ultimoAnno: anno + RATE - 1 };
  esito.aliquota = aliq;
  esito.maggiorata = noto ? maggiorata : null;

  // ---- Requisiti, uno per uno ----
  const req = (esito, titolo, spiegazione, dato = null) => requisiti.push({ esito, titolo, spiegazione, dato });
  req('si', `Anno della spesa: ${anno}`, 'Conta il giorno in cui paghi (la data del bonifico), non la fattura né la fine dei lavori.');
  if (!o.immobile) req('dato', 'Abitazione principale o altro immobile?', 'L\'aliquota più alta vale solo per la casa dove abiti.', 'immobile');
  if (!o.titolo) req('dato', 'Sei proprietario, inquilino o familiare convivente?', 'L\'aliquota più alta vale solo per il proprietario o per chi ha un diritto reale (usufrutto, uso, abitazione).', 'titolo');
  if (noto) {
    if (maggiorata) req('si', `Aliquota maggiorata: ${pc(aliq)}`, 'Sei proprietario (o titolare di un diritto reale) e i lavori sono sulla tua abitazione principale.');
    else req('forse', `Aliquota ordinaria: ${pc(aliq)}`, principale ? 'L\'aliquota più alta spetta solo al proprietario o a chi ha un diritto reale: inquilini, comodatari e familiari conviventi hanno quella ordinaria anche sulla casa dove abitano.' : 'Per le seconde case e gli altri immobili vale l\'aliquota ordinaria.');
  }
  if (o.titolo === 'inquilino') req('forse', 'Inquilino o comodatario', 'Puoi detrarre se paghi tu, con un contratto registrato e il consenso scritto del proprietario ai lavori.');
  if (o.titolo === 'familiare') req('forse', 'Familiare convivente', 'Puoi detrarre se paghi tu, se convivi con il proprietario già quando iniziano i lavori e se le fatture e il bonifico sono intestati a te (prassi dell\'Agenzia delle Entrate).');
  if (o.titolo === 'inquilino' || o.titolo === 'familiare') usa('agenzia', 'tuir_16bis');
  const conBonifico = voci.some((v) => v.tipo !== 'mobili' && LAVORI[v.tipo].regime !== 'verde');
  if (conBonifico) {
    if (o.bonifico === true) req('si', 'Bonifico «parlante»', 'Il bonifico per le detrazioni edilizie indica la norma nella causale, il tuo codice fiscale e la partita IVA dell\'impresa.');
    else if (o.bonifico === false) req('no', 'Manca il bonifico «parlante»', 'Con contanti, carta o bonifico normale la detrazione dei lavori non spetta. Se hai già pagato con un bonifico normale, chiedi al CAF o al commercialista prima di fare altro.', 'bonifico');
    else req('dato', 'Come paghi?', 'Per i lavori serve il bonifico «parlante» che la banca offre per le detrazioni edilizie.', 'bonifico');
    usa('dm41');
  }
  if (o.condominio === true) req('si', 'Parti comuni del condominio', 'Detrai la tua quota, come indicata dall\'amministratore, che paga con bonifico «parlante» e ti rilascia la certificazione.');
  if (elenco.some((l) => l.tipo === 'caldaia') && o.caldaia === 'fossile') req('no', 'Caldaia solo a gas o gasolio', 'Dal 2025 non si detrae. Una pompa di calore o un sistema ibrido sì.');
  if (lim) req(esito.limiteReddito.applicato ? 'forse' : 'si', 'Limite per i redditi oltre 75.000 euro', esito.limiteReddito.testo);
  req('forse', 'Imposta sufficiente', 'La detrazione toglie solo l\'IRPEF che devi: la parte che non trova imposta in un anno si perde e non passa agli anni dopo.');

  // ---- Documenti da conservare ----
  const tipi = new Set(contano.map((v) => v.tipo).concat(voci.filter((v) => v.stato === 'dato').map((v) => v.tipo)));
  const energia = [...tipi].filter((t) => ENERGIA.has(t));
  documenti.push('Le fatture intestate a chi detrae, con la descrizione dei lavori.');
  if ([...tipi].some((t) => t !== 'mobili')) documenti.push('La ricevuta di ogni bonifico «parlante» (causale con la norma, tuo codice fiscale, partita IVA dell\'impresa).');
  if (tipi.has('mobili')) documenti.push('Per i mobili: la ricevuta del bonifico o della carta (addebito sul conto) e le fatture con natura, qualità e quantità dei beni.');
  if ([...tipi].some((t) => ['ristrutturazione', 'sismico', 'barriere', 'fotovoltaico', 'manutenzione_ordinaria'].includes(t))) documenti.push('Il titolo edilizio se i lavori lo richiedono (CILA, SCIA o permesso di costruire); se non serve, una dichiarazione sostitutiva con la data di inizio dei lavori e il tipo di intervento.');
  if (energia.length) documenti.push(`La ricevuta della comunicazione all'ENEA per ${energia.map((t) => LAVORI[t].etichetta.toLowerCase()).join(', ')}, da mandare entro 90 giorni dalla fine dei lavori.`);
  if (energia.some((t) => LAVORI[t].regime === 'eco')) documenti.push('Per l\'ecobonus: l\'asseverazione del tecnico o la dichiarazione del produttore sui requisiti (per esempio la trasmittanza degli infissi) e, se richiesto, l\'attestato di prestazione energetica.');
  if ([...tipi].some((t) => ['caldaia', 'pompa_calore', 'fotovoltaico', 'solare_termico', 'ristrutturazione'].includes(t))) { documenti.push('Se installi o rifai impianti (elettrico, gas, riscaldamento, fotovoltaico): la dichiarazione di conformità rilasciata dall\'installatore (DM 37/2008).'); usa('dm37'); }
  if (tipi.has('sismico')) documenti.push('Il progetto e l\'asseverazione del tecnico sulla classe di rischio sismico.');
  if (tipi.has('barriere') && anno === 2025 && o.barriere_tipo === 'ammessi') documenti.push('L\'asseverazione di un tecnico sul rispetto dei requisiti del DM 236/1989 (barriere al 75%).');
  if (o.titolo === 'inquilino') documenti.push('Il contratto di affitto o comodato registrato e il consenso scritto del proprietario ai lavori.');
  if (o.titolo === 'familiare') documenti.push('Il certificato di residenza o una dichiarazione che provi la convivenza all\'inizio dei lavori.');
  if (o.condominio === true) documenti.push('La delibera dell\'assemblea, la tabella dei millesimi e la certificazione dell\'amministratore sulla tua quota.');
  documenti.push('Conserva tutto per le dieci rate e per gli anni dei controlli che seguono l\'ultima dichiarazione.');
  if (energia.length) usa('dm_requisiti', 'dl63_16_enea', 'enea');

  // ---- Scadenze ----
  const scad = (d, titolo, testo) => {
    const x = data(d);
    scadenze.push({ data: iso(x), titolo, testo, scaduta: x < oggi, giorniMancanti: giorniTra(oggi, x) });
  };
  if (energia.length && contano.concat(voci.filter((v) => v.stato === 'dato')).some((v) => ENERGIA.has(v.tipo))) {
    if (o.fine_lavori && data(o.fine_lavori)) scad(iso(aggiungiGiorni(data(o.fine_lavori), 90)), 'Comunicazione all\'ENEA', `Entro 90 giorni dalla fine dei lavori (${lungo(o.fine_lavori)}), sul portale ENEA dell'anno. È il termine del DM 6 agosto 2020 per l'ecobonus; per prudenza rispettalo anche per gli altri lavori che fanno risparmiare energia.`);
    else req('dato', 'Data di fine dei lavori', 'Serve per calcolare la scadenza della comunicazione all\'ENEA: 90 giorni da quel giorno.', 'fine_lavori');
  }
  if (anno >= oggi.getUTCFullYear()) {
    scad(`${anno}-12-31`, `Ultimo giorno per pagare con le regole del ${anno}`, anno === 2026 ? 'Conta la data del bonifico. Dal 2027, con le regole in vigore oggi, l\'aliquota scende al 36% per l\'abitazione principale e al 30% per gli altri immobili, e il bonus mobili finisce: la legge di bilancio 2027 in discussione propone di prorogare le aliquote del 2026.' : 'Conta la data del bonifico.');
  }
  scad(`${anno + 1}-09-30`, `730 con la prima rata (spese del ${anno})`, `La prima delle dieci rate va nella dichiarazione dei redditi presentata nel ${anno + 1}; il 730 si manda entro il 30 settembre. Se non l'hai indicata, chiedi al CAF come recuperarla con una dichiarazione integrativa.`);
  usa('dichiarazione');

  // ---- Avvertenze ----
  usa('dl11_2');
  avvertenze.push({ titolo: 'Niente cessione del credito né sconto in fattura', testo: anno === 2025 && voci.some((v) => v.tipo === 'barriere' && v.aliquota === 75)
    ? 'Dal 17 febbraio 2023 non si possono più scegliere. Per le barriere al 75% del 2025 restano possibili per i lavori condominiali e per chi, sulla propria abitazione principale, ha un reddito di riferimento fino a 15.000 euro (o un familiare con disabilità).'
    : 'Dal 17 febbraio 2023 non si possono più scegliere: la detrazione si usa solo nella dichiarazione dei redditi, in dieci rate. Restano pochi casi residui (barriere architettoniche, superbonus nei crateri sismici).' });
  if (anno === 2027 || (anno === 2026 && oggi.getUTCFullYear() === 2026)) avvertenze.push({ titolo: 'Legge di bilancio 2027 in discussione', testo: 'Il disegno di legge propone di tenere anche nel 2027 il 50% per l\'abitazione principale e il 36% per gli altri immobili, di prorogare il bonus mobili e di cambiare i tetti dell\'ecobonus. Finché non è approvata valgono le regole qui sopra: ricontrolla a gennaio.' });
  if (anno === 2027) avvertenze.push({ titolo: 'Dal 2027 il nuovo testo unico dei redditi', testo: 'Il d.lgs. 117/2026 sostituisce il TUIR dal 1° gennaio 2027: l\'art. 16-bis diventa l\'art. 17 e il limite per reddito (16-ter) l\'art. 18, e le aliquote temporanee passano nelle disposizioni finali. Le regole non cambiano, ma la causale del bonifico può citare i nuovi articoli: usa il modulo della banca aggiornato.' });
  if (anno === 2027 || anno === 2026) usa('testo_unico');
  if (voci.some((v) => v.tipo === 'sismico')) avvertenze.push({ titolo: 'Sismabonus', testo: 'Dal 2025 l\'aliquota è fissa per tutti gli interventi antisismici (niente più 70-85% per il salto di classe). I lavori devono riguardare le parti strutturali dell\'intero edificio; il tetto di 96.000 euro è proprio del sismabonus: se fai anche una ristrutturazione, verifica con il tecnico come si sommano.' });
  if (voci.some((v) => LAVORI[v.tipo].regime === 'eco' && v.stato !== 'no')) avvertenze.push({ titolo: 'Ecobonus o ristrutturazione', testo: 'Per infissi, cappotto, pompa di calore e solare termico l\'aliquota è la stessa nelle due detrazioni. L\'ecobonus ha tetti propri e più alti, ma chiede requisiti tecnici: se non li hai, gli stessi lavori possono rientrare nella ristrutturazione, dentro il tetto di 96.000 euro.' });

  // ---- Verdetto ----
  const dati = voci.filter((v) => v.stato === 'dato');
  const si = contano.filter((v) => v.stato === 'si');
  if (!contano.length && !dati.length) {
    esito.verdetto = { tono: voci.some((v) => v.stato === 'forse') ? 'forse' : 'no', titolo: voci.some((v) => v.stato === 'forse') ? 'Solo in casi particolari' : 'Con questi dati la detrazione non spetta', testo: voci.map((v) => v.motivo).filter(Boolean)[0] || '' };
  } else if (dati.length) {
    esito.verdetto = { tono: 'forse', titolo: detrazione > 0 ? `Fino a ${euro(detrazione)} in ${RATE} anni, se confermi i dati` : 'Manca qualche risposta', testo: `${dati.map((v) => v.motivo).filter(Boolean)[0] || 'Completa le risposte segnate.'}` };
  } else {
    esito.verdetto = { tono: 'si', titolo: `Detrai ${euro(detrazione)}: ${RATE} rate da ${euro(rataEffettiva)}`, testo: `Sulle spese pagate nel ${anno}, dal 730 del ${anno + 1} al 730 del ${anno + RATE}.${si.length < voci.length ? ' Alcuni lavori non danno diritto alla detrazione: vedi sotto.' : ''}${esito.limiteReddito?.applicato ? ' Il limite per reddito riduce la rata.' : ''}` };
  }

  esito.fonti = [...usate].map((id) => ({ id, ...FONTI[id] }));
  return esito;
}

const SEGNI = { si: 'sì', no: 'no', dato: 'serve un dato', forse: 'da verificare' };
const eurT = (n) => (n === null || n === undefined ? '-' : euro(n));

/** L'esito in testo semplice, per l'assistente e per il server MCP. */
export function testo(e) {
  if (!e?.verdetto) return '';
  const r = [e.verdetto.titolo, e.verdetto.testo].filter(Boolean);
  if (e.voci?.length) {
    r.push('', `Lavori pagati nel ${e.anno}:`);
    for (const v of e.voci) {
      r.push(`- ${v.etichetta}: spesa ${eurT(v.spesa)}${v.aliquota ? `, aliquota ${pc(v.aliquota)}` : ''}${v.ammessa ? `, spesa ammessa ${euro(v.ammessa)}` : ''}${v.detrazione ? `, detrazione ${euro(v.detrazione)} in ${v.rate} rate da ${euro(v.rata)}` : ''} [${SEGNI[v.stato] || v.stato}]${v.tetto ? ` Tetto: ${v.tetto.testo}.` : ''}${v.motivo ? ` ${v.motivo}` : ''}`);
    }
  }
  if (e.totale?.detrazione) r.push('', `Totale: ${euro(e.totale.detrazione)} di detrazione, ${e.rate} rate annuali da ${euro(e.totale.rata)} negli anni d\'imposta dal ${e.totale.primoAnno} al ${e.totale.ultimoAnno}, cioè nelle dichiarazioni dal ${e.totale.primoAnno + 1} al ${e.totale.ultimoAnno + 1}).`);
  if (e.limiteReddito) r.push(`Limite per reddito: ${e.limiteReddito.testo}`);
  if (e.requisiti?.length) r.push('', 'Requisiti:', ...e.requisiti.map((x) => `- [${SEGNI[x.esito] || x.esito}] ${x.titolo}. ${x.spiegazione}`));
  if (e.documenti?.length) r.push('', 'Documenti da conservare:', ...e.documenti.map((x) => `- ${x}`));
  if (e.scadenze?.length) r.push('', 'Scadenze:', ...e.scadenze.map((s) => `- ${lungo(s.data)}${s.scaduta ? ' (passata)' : ''}: ${s.titolo}. ${s.testo}`));
  if (e.avvertenze?.length) r.push('', 'Da sapere:', ...e.avvertenze.map((a) => `- ${a.titolo}: ${a.testo}`));
  if (e.fonti?.length) r.push('', `Fonti verificate il ${lungo(e.verificato)}:`, ...e.fonti.map((f) => `- ${f.titolo}: ${f.url}`));
  r.push('', 'Informazioni sulle regole, non una consulenza fiscale: la detrazione la indichi tu nella dichiarazione dei redditi, con il CAF o il commercialista se serve.');
  return r.join('\n');
}
