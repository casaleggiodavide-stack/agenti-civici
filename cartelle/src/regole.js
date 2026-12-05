// Regole di «Una cartella o un avviso da pagare». Funzioni pure, senza DOM: le usano la pagina,
// i test e il server MCP. Ogni termine, soglia e testo viene da cartelle/dati/fonti.json
// (norme lette su Normattiva il 5/12/2026 nel testo vigente, vedi scripts/cartelle-dati.py).
//
//   valutaCartella(atto, { oggi })  termini per pagare e contestare, prescrizione, rate, lettere, fonti
//   prescrizione(atto)              solo il controllo della prescrizione (e della decadenza)
//   maxRate(importo, quando)        rate massime con l'Agenzia delle entrate-Riscossione
//   rateEntiLocali(importo)         rate con Comune o Regione senza regolamento proprio
//   testo(esito)                    l'esito in testo semplice
//
// Tool MCP proposto: valuta_cartella(tipo_atto, materia, data_notifica, anno, importo,
// pagato, annullato, atti_prima, data_atto_precedente, data_violazione, verbale_notificato,
// dichiarazione, oggi) → testo(valutaCartella(...)).

import FONTI from './dati/fonti.js';
import { data, iso, scadenza, oggi as oggiDi, giorniTra, aggiungiGiorni } from './comune/date.js';

export const VERIFICATO = FONTI.verificato;
export { FONTI };
const R = FONTI.regole;

export const ATTI = [
  ['cartella', 'Cartella di pagamento'],
  ['addebito_inps', 'Avviso di addebito dell\'INPS'],
  ['accertamento', 'Avviso di accertamento dell\'Agenzia delle Entrate'],
  ['accertamento_locale', 'Avviso di accertamento del Comune o della Regione'],
  ['ingiunzione', 'Ingiunzione di pagamento (ingiunzione fiscale)'],
  ['intimazione', 'Avviso di intimazione o sollecito dopo una cartella'],
];

export const MATERIE = [
  ['imposte', 'Imposte statali: IRPEF, IVA, imposta di registro'],
  ['contributi', 'Contributi previdenziali (INPS)'],
  ['multe', 'Multe e altre sanzioni amministrative'],
  ['tributi_locali', 'Tributi del Comune: IMU, TARI'],
  ['bollo', 'Bollo auto'],
];

const ENTE = { imposte: 'Agenzia delle Entrate', contributi: 'INPS', multe: 'Comune o Prefettura che ha fatto la multa', tributi_locali: 'Comune', bollo: 'Regione' };
const PRESCRIZIONE = { imposte: 'prescrizione_ordinaria', tributi_locali: 'prescrizione_periodica', contributi: 'prescrizione_contributi', multe: 'prescrizione_multe', bollo: 'prescrizione_bollo' };
const AGENTE = ['cartella', 'intimazione', 'addebito_inps'];
const LOCALI = ['accertamento_locale', 'ingiunzione'];
const TRIBUTI = ['imposte', 'tributi_locali', 'bollo'];

// ---------- utilità ----------

const fonte = (id) => (R[id] ? { id, titolo: R[id].norma.titolo, url: R[id].norma.url } : null);
const unici = (lista) => [...new Map(lista.filter((f) => f?.url).map((f) => [f.titolo + f.url, f])).values()];
export const lungo = (d) => data(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const fmtEur = (n) => Number(n).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
const fineAnno = (a) => data(`${a}-12-31`);

/** Numero da stringa o numero; accetta la virgola decimale e il punto delle migliaia. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  const n = Number(String(x).replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

/** Stessa data n anni dopo (29 febbraio → 28 febbraio). */
export function piuAnni(d, n) {
  const x = data(d);
  const a = x.getUTCFullYear() + n, m = x.getUTCMonth();
  const ultimo = new Date(Date.UTC(a, m + 1, 0, 12)).getUTCDate();
  return new Date(Date.UTC(a, m, Math.min(x.getUTCDate(), ultimo), 12));
}

const siNo = (v) => (v === true || v === 'si' || v === 'sì' ? true : v === false || v === 'no' ? false : null);

/** Le risposte ripulite: tipi, coerenza tra atto e materia, anno. */
export function normalizza(atto = {}) {
  const a = { ...atto };
  if (!ATTI.some(([k]) => k === a.tipo_atto)) a.tipo_atto = null;
  if (!MATERIE.some(([k]) => k === a.materia)) a.materia = null;
  if (a.tipo_atto === 'addebito_inps') a.materia = 'contributi';
  if (a.tipo_atto === 'accertamento') a.materia = 'imposte';
  a.anno = num(a.anno);
  if (a.anno !== null && (a.anno < 1950 || a.anno > 2100)) a.anno = null;
  a.importo = num(a.importo);
  for (const k of ['data_notifica', 'data_atto_precedente', 'data_violazione', 'data_pagamento']) a[k] = data(a[k]) ? iso(data(a[k])) : null;
  a.verbale_notificato = siNo(a.verbale_notificato);
  a.dichiarazione = siNo(a.dichiarazione);
  if (a.atti_prima === true) a.atti_prima = 'si';
  if (a.atti_prima === false) a.atti_prima = 'no';
  if (!['si', 'no', 'non_so'].includes(a.atti_prima)) a.atti_prima = null;
  if (!['no', 'tutto_prima', 'parte', 'rate'].includes(a.pagato)) a.pagato = null;
  if (!['no', 'sgravio', 'sentenza', 'sospensione'].includes(a.annullato)) a.annullato = null;
  return a;
}

// ---------- 1. Entro quando pagare ----------

/** Ultimo giorno per pagare senza interessi o sanzioni in più, con la regola che lo fissa. */
export function terminePagamento(a) {
  const n = a.data_notifica;
  if (!n || !a.tipo_atto) return null;
  const ricorso = { feriale: true, slitta: true, sabato: true };
  switch (a.tipo_atto) {
    case 'cartella': return { data: iso(scadenza(n, R.pagamento_cartella.giorni, { slitta: true, sabato: true })), giorni: 60, regola: 'pagamento_cartella' };
    case 'addebito_inps': return { data: iso(scadenza(n, R.addebito_inps.giorni, { slitta: true, sabato: true })), giorni: 60, regola: 'addebito_inps' };
    case 'accertamento': return { data: iso(scadenza(n, R.ricorso_tributario.giorni, ricorso)), giorni: 60, regola: 'accertamento_esecutivo', conRicorso: true };
    case 'accertamento_locale':
      return a.materia === 'multe'
        ? { data: iso(scadenza(n, R.accertamento_locale.giorni, { slitta: true })), giorni: 60, regola: 'accertamento_locale' }
        : { data: iso(scadenza(n, R.ricorso_tributario.giorni, ricorso)), giorni: 60, regola: 'accertamento_locale', conRicorso: true };
    case 'ingiunzione': return { data: iso(scadenza(n, R.ingiunzione.giorni, { slitta: true })), giorni: 30, regola: 'ingiunzione' };
    case 'intimazione': return { data: iso(scadenza(n, R.esecuzione.giorni_intimazione, { slitta: true })), giorni: 5, regola: 'esecuzione' };
    default: return null;
  }
}

// ---------- 2. Come contestare ----------

/** Le strade per contestare, con il termine calcolato quando c'è. */
export function vieContestazione(a) {
  const n = a.data_notifica;
  const vie = [];
  const t = (giorni, o) => (n ? iso(scadenza(n, giorni, o)) : null);
  if (!a.tipo_atto || !a.materia) return vie;
  const tributo = TRIBUTI.includes(a.materia) && a.tipo_atto !== 'addebito_inps';
  if (tributo) {
    const nota = a.tipo_atto === 'cartella' || a.tipo_atto === 'intimazione'
      ? ` ${R.vizi_propri.testo}` : '';
    vie.push({
      id: 'ricorso_tributario', titolo: 'Ricorso alla Corte di giustizia tributaria di primo grado',
      testo: `${R.ricorso_tributario.testo}${nota} ${R.difesa_tremila.testo} ${R.reclamo_abolito.testo}`,
      scadenza: t(R.ricorso_tributario.giorni, { feriale: true, slitta: true, sabato: true }),
      fonti: ['ricorso_tributario', 'giurisdizione_tributaria', 'vizi_propri', 'difesa_tremila', 'reclamo_abolito', 'sospensione_feriale', 'tu_giustizia_2027'],
    });
    if (a.tipo_atto === 'accertamento') vie.push({ id: 'adesione', titolo: 'Accertamento con adesione', testo: R.adesione.testo, scadenza: null, fonti: ['adesione'] });
  } else if (a.materia === 'contributi') {
    vie.push({
      id: 'opposizione_inps', titolo: 'Opposizione al giudice del lavoro',
      testo: `${R.opposizione_inps.testo} Per questa causa agosto si conta: la sospensione feriale non vale per la previdenza.`,
      scadenza: t(R.opposizione_inps.giorni, { slitta: true, sabato: true }),
      fonti: ['opposizione_inps', 'sospensione_feriale'],
    });
    vie.push({ id: 'opposizione_atti', titolo: 'Se contesti solo la forma o la notifica', testo: R.opposizione_atti.testo, scadenza: t(R.opposizione_atti.giorni, { slitta: true, sabato: true }), fonti: ['opposizione_atti'] });
  } else if (a.materia === 'multe') {
    if (a.verbale_notificato === false) {
      vie.push({
        id: 'opposizione_multa', titolo: 'Opposizione al giudice di pace (verbale mai ricevuto)',
        testo: `${R.opposizione_multa.testo} Per prudenza considera i 30 giorni dalla notifica di questo atto. Per i motivi e il ricorso pronto usa lo strumento «Faccio ricorso?».`,
        scadenza: t(R.opposizione_multa.giorni, { feriale: true, slitta: true, sabato: true }), link: '../faccio-ricorso/',
        fonti: ['opposizione_multa', 'sospensione_feriale'],
      });
    } else if (a.verbale_notificato === null) {
      vie.push({ id: 'verbale', titolo: 'Ti era arrivato il verbale della multa?', testo: 'Se il verbale non ti è mai stato notificato, puoi contestare la multa stessa al giudice di pace; se ti era arrivato e non l\'hai contestato, ora puoi far valere solo i vizi di questo atto, la prescrizione o il pagamento.', scadenza: null, fonti: ['opposizione_multa'] });
    }
    if (a.tipo_atto === 'ingiunzione') vie.push({ id: 'opposizione_ingiunzione', titolo: 'Opposizione all\'ingiunzione davanti al giudice ordinario', testo: `${R.opposizione_ingiunzione.testo} Per prudenza muoviti entro i 30 giorni dati per pagare.`, scadenza: t(R.ingiunzione.giorni, { slitta: true }), fonti: ['opposizione_ingiunzione', 'ingiunzione'] });
    vie.push({ id: 'opposizione_atti', titolo: 'Se contesti la forma dell\'atto o la sua notifica', testo: R.opposizione_atti.testo, scadenza: t(R.opposizione_atti.giorni, { feriale: true, slitta: true, sabato: true }), fonti: ['opposizione_atti', 'sospensione_feriale'] });
  }
  if (a.materia !== 'imposte' || a.tipo_atto !== 'accertamento') {
    vie.push({ id: 'opposizione_esecuzione', titolo: 'Se il debito si è prescritto dopo la notifica o è già pagato', testo: tributo ? `Per i tributi, contro l'atto che ricevi (per esempio l'intimazione) si fa ricorso alla Corte di giustizia tributaria entro 60 giorni; contro i pignoramenti si va dal giudice ordinario. ${R.opposizione_esecuzione.testo}` : R.opposizione_esecuzione.testo, scadenza: null, fonti: tributo ? ['giurisdizione_tributaria', 'opposizione_esecuzione'] : ['opposizione_esecuzione'] });
  }
  const tributi = TRIBUTI.includes(a.materia);
  vie.push({
    id: 'autotutela', titolo: `Chiedi all'ente di annullare l'atto (autotutela o sgravio)`,
    testo: tributi
      ? `${R.autotutela_obbligatoria.testo} ${R.autotutela_facoltativa.testo}`
      : `Puoi chiedere all'ente (${ENTE[a.materia]}) di correggere o annullare l'atto se c'è un errore o se hai già pagato. La domanda non ferma i termini per contestare davanti al giudice.`,
    scadenza: null, fonti: tributi ? ['autotutela_obbligatoria', 'autotutela_facoltativa'] : [],
  });
  return vie;
}

// ---------- 3. Prescrizione e decadenza ----------

const COVID_DAL = data(R.covid_sospensione.dal), COVID_AL = data(R.covid_sospensione.al);
const GIORNI_COVID = giorniTra(COVID_DAL, COVID_AL) + 1;

/**
 * Il debito può essere prescritto? È un segnale: il calcolo usa solo le date che hai dato.
 * @returns {{esito:'possibile'|'verifica'|'no'|'dato', anni, regola, inizio, fine, fine_con_sospensioni, prudente, covid, sanzioni, prossima, testo, decadenza}}
 */
export function prescrizione(atto) {
  const a = atto?.__normalizzato ? atto : normalizza(atto);
  const out = { esito: 'dato', anni: null, regola: null, inizio: null, fine: null, fine_con_sospensioni: null, prudente: false, covid: false, sanzioni: null, prossima: null, testo: '', decadenza: null, mancano: [] };
  if (!a.materia) { out.mancano.push('materia'); out.testo = 'Serve sapere a cosa si riferisce il debito: il termine cambia da 3 a 10 anni.'; return out; }
  const id = PRESCRIZIONE[a.materia];
  out.regola = id; out.anni = R[id].anni;
  if (!a.data_notifica) out.mancano.push('data_notifica');
  if (a.atti_prima === 'si' && !a.data_atto_precedente) out.mancano.push('data_atto_precedente');
  if (a.atti_prima === 'no' && a.anno === null && !(a.materia === 'multe' && a.data_violazione)) out.mancano.push('anno');
  if (!a.atti_prima) out.mancano.push('atti_prima');
  if (a.atti_prima === 'non_so') {
    out.testo = 'Per sapere se il debito è prescritto serve la data dell\'ultimo atto che ti è stato notificato prima di questo. Chiedi all\'ente o all\'agente della riscossione la copia degli atti con la prova della notifica: devono conservarla e mostrartela.';
    out.mancano.push('atti_prima');
    return out;
  }
  if (out.mancano.length) { out.testo = 'Mancano alcune date per fare il conto.'; return out; }

  // da quando corre il termine
  let inizio, fine;
  if (a.atti_prima === 'si') {
    inizio = data(a.data_atto_precedente);
    fine = piuAnni(inizio, out.anni);
  } else if (a.materia === 'multe') {
    inizio = a.data_violazione ? data(a.data_violazione) : fineAnno(a.anno);
    out.prudente = !a.data_violazione;
    fine = piuAnni(inizio, out.anni);
  } else if (a.materia === 'bollo') {
    inizio = data(`${a.anno}-01-01`);
    fine = fineAnno(a.anno + out.anni);
  } else {
    // imposte, contributi e tributi locali: il pagamento poteva scadere anche l'anno dopo;
    // per non segnalare una prescrizione che non c'è, si parte dal 31 dicembre dell'anno successivo.
    inizio = fineAnno(a.anno + 1);
    out.prudente = true;
    fine = piuAnni(inizio, out.anni);
  }
  const notifica = data(a.data_notifica);
  if (notifica < inizio) { out.esito = 'dato'; out.testo = 'La data di notifica viene prima della data da cui parte il conto: ricontrolla le date.'; out.mancano.push('data_notifica'); return out; }

  // sospensioni dell'emergenza Covid
  let fineMax = fine;
  if (inizio <= COVID_AL && fine >= COVID_DAL) {
    out.covid = true;
    fineMax = aggiungiGiorni(fine, GIORNI_COVID);
    if (fine.getUTCFullYear() >= 2020 && fine.getUTCFullYear() <= 2021) fineMax = new Date(Math.max(fineMax, fineAnno(2023)));
  }
  out.inizio = iso(inizio); out.fine = iso(fine); out.fine_con_sospensioni = iso(fineMax);
  out.prossima = iso(piuAnni(notifica, out.anni));

  if (notifica > fineMax) {
    out.esito = 'possibile';
    const da = a.atti_prima === 'si' ? `l'atto precedente (${lungo(inizio)})` : a.materia === 'bollo' ? `il bollo del ${a.anno}` : a.materia === 'multe' && a.data_violazione ? `la violazione (${lungo(inizio)})` : `la scadenza del debito (al più tardi il ${lungo(inizio)})`;
    out.testo = `${a.materia === 'bollo' && a.atti_prima !== 'si' ? `Il bollo del ${a.anno} si prescriveva il ${lungo(fine)}${out.covid ? ` (il ${lungo(fineMax)} contando le sospensioni Covid)` : ''}; l'atto è stato notificato il ${lungo(notifica)}.` : `Tra ${da} e questa notifica (${lungo(notifica)}) sono passati più di ${out.anni} anni${out.covid ? ', anche contando le sospensioni del periodo Covid' : ''}.`} Il debito potrebbe essere prescritto, ma solo se nel frattempo non ti è stato notificato nient'altro e non hai riconosciuto il debito (per esempio chiedendo le rate).`;
  } else if (notifica > fine) {
    out.esito = 'verifica';
    out.testo = `Senza le sospensioni Covid il termine di ${out.anni} anni sarebbe finito il ${lungo(fine)}; contandole arriva al ${lungo(fineMax)}. Il calcolo esatto dipende dalle sospensioni applicate al tuo debito: serve una verifica.`;
  } else {
    out.esito = 'no';
    out.testo = `Con le date che hai dato il debito non è prescritto: il termine di ${out.anni} anni scadeva il ${lungo(fineMax)}${out.covid ? ' (con le sospensioni Covid)' : ''}, dopo la notifica.`;
  }
  // sanzioni e interessi delle imposte: 5 anni
  if (a.materia === 'imposte') {
    let f5 = piuAnni(inizio, R.prescrizione_sanzioni_tributarie.anni);
    if (out.covid) f5 = aggiungiGiorni(f5, GIORNI_COVID);
    out.sanzioni = { fine: iso(f5), possibile: notifica > f5 && out.esito !== 'possibile' };
  }
  out.decadenza = decadenza(a);
  return out;
}

/** L'atto è arrivato oltre il termine di decadenza? Solo quando è il primo atto per quel debito. */
export function decadenza(a) {
  if (a.atti_prima !== 'no' || a.anno === null || !a.data_notifica) return null;
  const n = data(a.data_notifica);
  const res = (limite, limiteLargo, regola, testo, verifica) => {
    const l = fineAnno(limite), L = fineAnno(limiteLargo);
    const esito = verifica && n > l ? 'verifica' : n > L ? 'possibile' : n > l ? 'forse' : 'no';
    return { esito, limite: iso(l), limite_largo: iso(L), regola, testo };
  };
  if (a.materia === 'imposte' && a.tipo_atto === 'cartella') {
    const dich = a.anno + 1;
    return res(dich + R.decadenza_cartella.anni_controllo_automatico, dich + R.decadenza_cartella.anni_controllo_formale, 'decadenza_cartella',
      `Se la cartella viene dal controllo della dichiarazione presentata nel ${dich}, doveva arrivare entro il 31 dicembre ${dich + 3} (controllo automatico) o ${dich + 4} (controllo formale). Se viene da un avviso di accertamento che non hai mai ricevuto, puoi contestare anche quello.`,
      dich >= 2017 && dich <= 2020);
  }
  if (a.materia === 'imposte' && a.tipo_atto === 'accertamento') {
    const dich = a.anno + 1;
    const base = dich + R.decadenza_accertamento.anni, omessa = dich + R.decadenza_accertamento.anni_omessa;
    const lim = a.dichiarazione === false ? omessa : base;
    const largo = a.dichiarazione === true ? base : omessa;
    return res(lim, largo, 'decadenza_accertamento', `L'avviso per l'anno ${a.anno} doveva arrivare entro il 31 dicembre ${base} se la dichiarazione è stata presentata, entro il 31 dicembre ${omessa} se non è stata presentata.`, base === 2020 || omessa === 2020);
  }
  if (a.materia === 'tributi_locali' && a.tipo_atto === 'accertamento_locale') {
    const lim = a.anno + R.decadenza_locali.anni;
    return res(lim, lim + 1, 'decadenza_locali', `Se il tributo andava pagato nel ${a.anno}, l'avviso doveva arrivare entro il 31 dicembre ${lim}; se andava pagato nel ${a.anno + 1} (succede per la TARI), entro il 31 dicembre ${lim + 1}.`, lim === 2020 || lim === 2021);
  }
  return null;
}

// ---------- 4. Le rate ----------

/** Rate massime con l'Agenzia delle entrate-Riscossione per una richiesta presentata in una data. */
export function maxRate(importo, quando) {
  const d = iso(data(quando));
  const scaglioni = R.rate_ader.rate;
  let semplice = null;
  for (const [dal, n] of scaglioni) if (d >= dal) semplice = n;
  const prossimo = scaglioni.find(([dal]) => dal > d) || null;
  const I = num(importo);
  if (I !== null && I > R.rate_ader.euro) return { semplice: null, documentate: R.rate_documentate.rate_massime, minimoDocumentate: null, prossimo, sopraSoglia: true };
  return { semplice, documentate: R.rate_documentate.rate_massime, minimoDocumentate: semplice !== null ? semplice + 1 : null, prossimo: prossimo ? { dal: prossimo[0], rate: prossimo[1] } : null, sopraSoglia: false };
}

/** Rate con Comune o Regione quando l'ente non ha un regolamento suo (legge 160/2019, c. 796). */
export function rateEntiLocali(importo) {
  const I = num(importo);
  if (I === null) return null;
  for (const [soglia, min, max] of R.rate_enti_locali.scaglioni) if (soglia === null || I <= soglia) return { min, max };
  return null;
}

function rateizzazione(a, oggi) {
  const ader = AGENTE.includes(a.tipo_atto) || a.tipo_atto === 'accertamento';
  if (!a.tipo_atto) return null;
  if (ader) {
    const m = maxRate(a.importo, oggi);
    const r = { ente: 'ader', ...m, rata: null, fonti: ['rate_ader', 'rate_documentate', 'rate_effetti', 'rate_decadenza'] };
    if (a.importo !== null && m.semplice) r.rata = Math.ceil((a.importo / m.semplice) * 100) / 100;
    r.testo = m.sopraSoglia
      ? `Sopra 120.000 euro la rateizzazione si chiede documentando la difficoltà economica: fino a ${m.documentate} rate mensili. ${R.rate_effetti.testo}`
      : `${R.rate_ader.testo} ${R.rate_documentate.testo}`;
    if (a.tipo_atto === 'accertamento') r.testo = `Per l'avviso di accertamento le rate si chiedono all'ufficio dopo l'adesione o la rinuncia al ricorso; quando il debito passa all'agente della riscossione valgono queste regole. ${r.testo}`;
    if (a.tipo_atto === 'addebito_inps') r.testo = `${r.testo} Per l'avviso di addebito la domanda va all'agente della riscossione indicato nell'avviso.`;
    return r;
  }
  if (LOCALI.includes(a.tipo_atto)) {
    const s = rateEntiLocali(a.importo);
    return { ente: 'locale', scaglione: s, rata: s && s.max ? Math.ceil((a.importo / s.max) * 100) / 100 : null, testo: `${R.rate_enti_locali.testo} ${R.rate_enti_locali_decadenza.testo}`, fonti: ['rate_enti_locali', 'rate_enti_locali_decadenza'] };
  }
  return null;
}

// ---------- 5. L'esito ----------

function nuovoEsito() {
  return { atto: null, materia: null, ente: null, verdetto: null, pagamento: null, vie: [], prescrizione: null, rateizzazione: null, sospensione_legale: null, definizione: null, voci: [], scadenze: [], passi: [], documenti: [], aiuto: [], avvertenze: [], fonti: [] };
}

/**
 * Valuta una cartella o un avviso.
 * @param {object} atto
 *   tipo_atto: cartella | addebito_inps | accertamento | accertamento_locale | ingiunzione | intimazione
 *   materia: imposte | contributi | multe | tributi_locali | bollo
 *   data_notifica: 'AAAA-MM-GG'   anno: anno del debito (d'imposta, del bollo, della multa)
 *   importo: euro                  pagato: no | tutto_prima | parte | rate
 *   annullato: no | sgravio | sentenza | sospensione
 *   atti_prima: si | no | non_so   data_atto_precedente: 'AAAA-MM-GG'
 *   data_violazione (multe), verbale_notificato (multe, sì/no), dichiarazione (accertamento, sì/no)
 * @param {object} opz { oggi: 'AAAA-MM-GG' }
 */
export function valutaCartella(atto = {}, opz = {}) {
  const oggi = oggiDi(opz.oggi);
  const a = { ...normalizza(atto), __normalizzato: true };
  const e = nuovoEsito();
  e.atto = a.tipo_atto; e.materia = a.materia; e.ente = a.materia ? ENTE[a.materia] : null;
  const F = (...ids) => e.fonti.push(...ids.map(fonte));
  const scad = (d, titolo, testo, tipo) => d && e.scadenze.push({ data: d, titolo, testo, tipo, scaduta: data(d) < oggi, giorniMancanti: Math.max(0, giorniTra(oggi, data(d))) });
  const dato = (id, titolo, spiegazione) => e.voci.push({ esito: 'dato', titolo, spiegazione, dato: id });

  if (!a.tipo_atto) {
    e.verdetto = { tono: 'dato', titolo: 'Che atto ti è arrivato?', testo: 'Cartella, avviso di addebito, avviso di accertamento, ingiunzione o intimazione: il nome è scritto in alto sull\'atto. Da questo dipendono i termini.' };
    dato('tipo_atto', 'Scegli il tipo di atto', 'Lo trovi nel titolo del documento.');
    return chiudi(e);
  }
  if (!a.materia) dato('materia', 'A cosa si riferisce il debito?', 'Imposte, contributi, multe, tributi del Comune o bollo auto: cambiano il giudice e la prescrizione.');
  if (!a.data_notifica) dato('data_notifica', 'Quando ti è stato notificato?', 'La data di consegna della raccomandata, della PEC o del messo. I termini partono da lì.');
  if (a.materia && LOCALI.includes(a.tipo_atto) && !['multe', 'tributi_locali', 'bollo'].includes(a.materia)) e.voci.push({ esito: 'forse', titolo: 'Combinazione insolita', spiegazione: 'Gli avvisi di Comune e Regione e le ingiunzioni riguardano di solito tributi locali, bollo o multe. Controlla chi ha emesso l\'atto.' });

  // 1. pagare
  const p = terminePagamento(a);
  e.pagamento = p;
  if (p) {
    F(p.regola);
    const r = R[p.regola];
    let dopo;
    if (a.tipo_atto === 'cartella' || a.tipo_atto === 'addebito_inps') {
      const extra = a.materia === 'contributi' ? 'sanzioni_contributi_crescono' : a.materia === 'multe' ? null : 'interessi_mora';
      dopo = `${extra ? `${R[extra].testo} ` : ''}${R.esecuzione.testo}`;
      F(...[extra, 'esecuzione', 'fermo', 'ipoteca'].filter(Boolean));
    } else if (a.tipo_atto === 'accertamento') { dopo = `${R.accertamento_esecutivo.testo} ${R.acquiescenza.testo}`; F('acquiescenza'); }
    else if (a.tipo_atto === 'accertamento_locale') dopo = R.accertamento_locale.testo;
    else if (a.tipo_atto === 'ingiunzione') dopo = R.ingiunzione.testo;
    else dopo = R.esecuzione.testo;
    p.dopo = dopo;
    p.testo = r.testo;
    const titoli = {
      cartella: a.materia === 'multe' ? 'Ultimo giorno per pagare la cartella' : 'Ultimo giorno per pagare la cartella senza interessi di mora',
      addebito_inps: 'Ultimo giorno per pagare l\'avviso di addebito',
      accertamento: 'Ultimo giorno per pagare (con le sanzioni ridotte a un terzo) o fare ricorso',
      accertamento_locale: 'Ultimo giorno per pagare l\'avviso o fare ricorso',
      ingiunzione: 'Ultimo giorno per pagare l\'ingiunzione',
      intimazione: 'Ultimo giorno indicato dall\'intimazione',
    };
    scad(p.data, titoli[a.tipo_atto], `${p.giorni} giorni dalla notifica. ${a.tipo_atto === 'cartella' ? 'Se cade di sabato o in un festivo si va al primo giorno lavorativo.' : ''}`.trim(), 'pagamento');
    if (a.tipo_atto === 'intimazione') e.voci.push({ esito: 'forse', titolo: 'L\'intimazione arriva dopo una cartella', spiegazione: `${R.esecuzione.testo} Se non paghi nei 5 giorni, possono partire pignoramenti senza altri avvisi.` });
  }

  // 2. contestare
  e.vie = vieContestazione(a);
  for (const v of e.vie) {
    F(...v.fonti);
    if (v.scadenza && !['opposizione_atti'].includes(v.id)) scad(v.scadenza, `Ultimo giorno: ${v.titolo.charAt(0).toLowerCase()}${v.titolo.slice(1)}`, v.id === 'ricorso_tributario' ? 'Il ricorso va notificato all\'ente entro questa data. Agosto non si conta; sabato e festivi spostano al primo giorno lavorativo.' : v.id === 'opposizione_inps' ? 'Il ricorso va depositato al giudice del lavoro entro questa data. Agosto si conta.' : 'Agosto non si conta; sabato e festivi spostano al primo giorno lavorativo.', 'contestazione');
  }

  // 3. prescrizione e decadenza
  const pr = a.materia ? prescrizione(a) : null;
  e.prescrizione = pr;
  if (pr) {
    F(pr.regola, 'interruzione');
    if (pr.covid) F('covid_sospensione');
    if (pr.esito === 'possibile') e.voci.push({ esito: 'si', titolo: `Il debito potrebbe essere prescritto (${pr.anni} anni)`, spiegazione: `${pr.testo} ${R.interruzione.testo}` });
    else if (pr.esito === 'verifica') e.voci.push({ esito: 'forse', titolo: 'Prescrizione: serve una verifica', spiegazione: `${pr.testo} ${R.covid_sospensione.testo}` });
    else if (pr.esito === 'no') e.voci.push({ esito: 'no', titolo: `Non risulta prescritto (${pr.anni} anni)`, spiegazione: `${pr.testo} Da questa notifica il termine riparte: se non arrivano altri atti, si compirebbe il ${lungo(pr.prossima)}.` });
    else e.voci.push({ esito: 'dato', titolo: 'Prescrizione: mancano dati', spiegazione: pr.testo, dato: pr.mancano[0] || 'atti_prima' });
    if (pr.prudente && pr.esito !== 'dato') e.voci.push({ esito: 'forse', titolo: 'Conto prudente', spiegazione: a.materia === 'multe' ? 'Senza la data della violazione si parte dal 31 dicembre dell\'anno della multa.' : 'Senza la data esatta del pagamento dovuto si parte dal 31 dicembre dell\'anno dopo quello del debito: se la scadenza era prima, la prescrizione può essere già maturata prima.' });
    if (pr.sanzioni?.possibile) e.voci.push({ esito: 'si', titolo: 'Sanzioni e interessi: 5 anni', spiegazione: `${R.prescrizione_sanzioni_tributarie.testo} Con le tue date le sanzioni e gli interessi potrebbero essere prescritti dal ${lungo(pr.sanzioni.fine)}, anche se l'imposta no.` });
    if (pr.sanzioni) F('prescrizione_sanzioni_tributarie', 'prescrizione_periodica');
    const dc = pr.decadenza;
    if (dc) {
      F(dc.regola);
      const t = dc.esito === 'possibile' ? { esito: 'si', titolo: 'L\'atto potrebbe essere arrivato troppo tardi' }
        : dc.esito === 'forse' ? { esito: 'forse', titolo: 'Termine di decadenza: dipende dal caso' }
          : dc.esito === 'verifica' ? { esito: 'forse', titolo: 'Termine di decadenza: proroghe Covid da verificare' }
            : { esito: 'no', titolo: 'Arrivato entro il termine di decadenza' };
      e.voci.push({ ...t, spiegazione: `${dc.testo} ${R[dc.regola].testo}` });
      if (dc.esito === 'verifica') F('covid_sospensione');
    }
  } else if (a.materia) F('interruzione');

  // 4. già pagato, annullato, sospensione legale
  const dagliAgenti = AGENTE.includes(a.tipo_atto);
  const motivi = [];
  if (a.pagato === 'tutto_prima') motivi.push('pagamento');
  if (['sgravio', 'sentenza', 'sospensione'].includes(a.annullato)) motivi.push(a.annullato);
  // la sospensione legale copre la prescrizione maturata prima del ruolo: non quella dopo la cartella (intimazione)
  if ((pr?.esito === 'possibile' || pr?.decadenza?.esito === 'possibile') && a.tipo_atto !== 'intimazione') motivi.push('prescrizione');
  if (dagliAgenti) {
    const fine = a.data_notifica ? iso(aggiungiGiorni(data(a.data_notifica), R.sospensione_legale.giorni)) : null;
    e.sospensione_legale = { applicabile: true, motivi, scadenza: fine, scaduta: fine ? data(fine) < oggi : null, testo: `${R.sospensione_legale.testo} ${R.sospensione_legale_esito.testo}` };
    F('sospensione_legale', 'sospensione_legale_esito');
    if (motivi.length) {
      scad(fine, 'Ultimo giorno per la dichiarazione di sospensione legale', 'Va presentata all\'agente della riscossione, con i documenti, entro 60 giorni dalla notifica. Per prudenza non contiamo lo spostamento dei festivi.', 'sospensione');
      e.documenti.push({ tipo: 'sospensione', titolo: 'La dichiarazione di sospensione legale' });
      if (a.tipo_atto === 'addebito_inps') e.voci.push({ esito: 'forse', titolo: 'Sospensione legale e avviso di addebito', spiegazione: 'I 60 giorni partono dal primo atto notificato dall\'agente della riscossione: per l\'avviso di addebito, che manda l\'INPS, può essere un atto successivo. Per prudenza usa questa data.' });
    }
  }
  if (a.pagato === 'tutto_prima') e.voci.push({ esito: 'si', titolo: 'Avevi già pagato', spiegazione: 'Conserva la ricevuta (F24, bollettino, pagoPA). Se il pagamento è stato fatto all\'ente prima che il debito passasse alla riscossione, puoi chiedere la sospensione legale; in ogni caso chiedi all\'ente di annullare l\'atto (sgravio).' });
  if (a.pagato === 'parte') e.voci.push({ esito: 'forse', titolo: 'Pagamento parziale', spiegazione: 'Devi solo la differenza: chiedi all\'ente lo sgravio della parte già pagata, allegando le ricevute. Un pagamento parziale può valere come riconoscimento del debito e far ripartire la prescrizione.' });
  if (a.pagato === 'rate') e.voci.push({ esito: 'forse', titolo: 'Sei già a rate', spiegazione: AGENTE.includes(a.tipo_atto) ? R.rate_decadenza.testo : R.rate_enti_locali_decadenza.testo });
  if (a.annullato && a.annullato !== 'no') e.voci.push({ esito: 'si', titolo: a.annullato === 'sentenza' ? 'C\'è una sentenza che annulla il debito' : a.annullato === 'sgravio' ? 'L\'ente ha già annullato il debito (sgravio)' : 'La riscossione era sospesa', spiegazione: dagliAgenti ? 'È uno dei casi della sospensione legale: allega il provvedimento o la sentenza alla dichiarazione.' : 'Manda il provvedimento all\'ente e chiedi di annullare l\'atto.' });

  // 5. rate
  const rz = rateizzazione(a, oggi);
  e.rateizzazione = rz;
  if (rz) {
    F(...rz.fonti);
    if (a.importo === null) dato('importo', 'Quanto è l\'importo?', 'Il totale da pagare scritto sull\'atto: serve per le rate.');
    if (rz.ente === 'ader' && rz.semplice) {
      e.voci.push({ esito: 'si', titolo: `Fino a ${rz.semplice} rate mensili con una semplice richiesta`, spiegazione: `${rz.rata ? `Con ${fmtEur(a.importo)} sono circa ${fmtEur(rz.rata)} al mese, senza contare gli interessi di dilazione. ` : ''}${rz.prossimo ? `Le richieste presentate dal ${lungo(rz.prossimo.dal)} possono arrivare a ${rz.prossimo.rate} rate. ` : ''}${R.rate_effetti.testo} ${R.rate_decadenza.testo}` });
      if (a.pagato !== 'tutto_prima') e.documenti.push({ tipo: 'rateizzazione', titolo: 'La richiesta di rateizzazione' });
    } else if (rz.ente === 'ader' && rz.sopraSoglia) {
      e.voci.push({ esito: 'forse', titolo: `Oltre 120.000 euro: fino a ${rz.documentate} rate documentando la difficoltà`, spiegazione: `${R.rate_documentate.testo} ${R.rate_decadenza.testo}` });
    } else if (rz.ente === 'locale') {
      if (rz.scaglione) e.voci.push({ esito: rz.scaglione.max ? 'si' : 'no', titolo: rz.scaglione.max ? `Da ${rz.scaglione.min} a ${rz.scaglione.max} rate mensili, se l'ente non ha un regolamento suo` : 'Fino a 100 euro niente rate', spiegazione: `${rz.rata ? `Con ${fmtEur(a.importo)} e ${rz.scaglione.max} rate sono circa ${fmtEur(rz.rata)} al mese. ` : ''}${R.rate_enti_locali.testo} ${R.rate_enti_locali_decadenza.testo}` });
      if (rz.scaglione?.max && a.pagato !== 'tutto_prima') e.documenti.push({ tipo: 'rateizzazione', titolo: 'La richiesta di rateizzazione' });
    }
  }

  // 6. rottamazione
  if (AGENTE.includes(a.tipo_atto)) {
    e.definizione = { aperta: false, testo: R.rottamazione_quinquies.testo };
    e.voci.push({ esito: 'no', titolo: 'Nessuna «rottamazione» aperta', spiegazione: `${R.rottamazione_quinquies.testo} La legge di bilancio 2027 è in discussione: se introduce una nuova definizione agevolata, i termini li fisserà lei.` });
    F('rottamazione_quinquies');
  }

  // 7. documenti, passi, aiuto, avvertenze
  if (a.tipo_atto && a.materia) e.documenti.push({ tipo: 'autotutela', titolo: TRIBUTI.includes(a.materia) ? 'L\'istanza di annullamento in autotutela' : 'La richiesta di annullamento o sgravio' });
  if (a.atti_prima === 'non_so' || pr?.esito === 'possibile' || pr?.esito === 'verifica') {
    e.documenti.push({ tipo: 'atti', titolo: 'La richiesta degli atti e delle notifiche' });
    F('conservazione_notifica');
  }
  e.documenti.sort((x, y) => ORDINE_DOC.indexOf(x.tipo) - ORDINE_DOC.indexOf(y.tipo));

  e.passi.push({ titolo: 'Controlla l\'atto', testo: 'Chi lo manda, per quale anno e per quale tributo o contributo, gli importi divisi tra imposta, sanzioni e interessi, la data di notifica. Sull\'atto ci sono anche il giudice a cui rivolgerti e il termine.' });
  if (motivi.length && dagliAgenti) e.passi.push({ titolo: 'Ferma la riscossione', testo: 'Presenta la dichiarazione di sospensione legale all\'agente della riscossione entro 60 giorni, con i documenti (ricevute, sgravio, sentenza, date degli atti).' });
  if (pr?.esito === 'possibile' || pr?.esito === 'verifica' || a.atti_prima === 'non_so') e.passi.push({ titolo: 'Ricostruisci gli atti', testo: `Chiedi la copia degli atti precedenti con la prova della notifica. ${R.conservazione_notifica.testo}` });
  const viaPrincipale = e.vie.find((v) => v.scadenza && v.id !== 'opposizione_atti');
  if (viaPrincipale) e.passi.push({ titolo: 'Se vuoi contestare, non aspettare', testo: `${viaPrincipale.titolo}: entro il ${lungo(viaPrincipale.scadenza)}. La domanda di annullamento all'ente non ferma questo termine.` });
  if (rz && (rz.semplice || rz.scaglione?.max)) e.passi.push({ titolo: 'Se devi pagare e non ce la fai in una volta', testo: rz.ente === 'ader' ? 'Chiedi la rateizzazione all\'agente della riscossione: online, allo sportello o per PEC. Dalla domanda si fermano nuovi fermi, ipoteche e pignoramenti.' : 'Chiedi le rate all\'ufficio del Comune o della Regione (o alla società che riscuote per loro), prima che scadano i termini.' });
  e.passi.push({ titolo: 'Fatti aiutare', testo: 'Una persona vera può guardare le tue carte: vedi sotto a chi rivolgerti.' });

  e.aiuto.push({ chi: 'CAF e commercialista', quando: 'Per imposte, tributi locali, bollo, rate e calcoli.' });
  if (a.materia === 'contributi') e.aiuto.push({ chi: 'Patronato', quando: 'Per contributi e avvisi dell\'INPS, gratis.' });
  e.aiuto.push({ chi: 'Avvocato', quando: 'Per ricorsi e opposizioni; nelle liti tributarie sopra 3.000 euro serve un difensore abilitato (anche un commercialista).' });
  if (TRIBUTI.includes(a.materia)) { e.aiuto.push({ chi: 'Garante nazionale del contribuente', quando: R.garante.testo }); F('garante'); }
  e.aiuto.push({ chi: 'Associazioni dei consumatori', quando: 'Per un primo orientamento sui tuoi diritti.' });

  if (oggi < data('2027-01-01')) {
    e.avvertenze.push('Dal 1° gennaio 2027 si applicano il testo unico della giustizia tributaria (d.lgs. 175/2024) e il testo unico versamenti e riscossione (d.lgs. 33/2025): termini e regole restano quelli descritti qui, ma cambiano i numeri degli articoli. Le richieste di rate presentate dal 2027 arrivano a 96 rate.');
    F('tu_riscossione_2027');
    if (TRIBUTI.includes(a.materia)) F('tu_giustizia_2027');
  }
  e.avvertenze.push('La legge di bilancio 2027 è in approvazione: controlla se cambia qualcosa dal 1° gennaio 2027.');

  // verdetto
  e.verdetto = verdetto(a, e, pr, motivi, oggi);
  return chiudi(e);
}

const ORDINE_DOC = ['sospensione', 'autotutela', 'atti', 'rateizzazione'];

function verdetto(a, e, pr, motivi, oggi) {
  const p = e.pagamento;
  const via = e.vie.find((v) => v.scadenza && v.id !== 'opposizione_atti');
  const viaTesto = via ? (data(via.scadenza) >= oggi ? ` Per contestare: ${via.titolo.charAt(0).toLowerCase()}${via.titolo.slice(1)} entro il ${lungo(via.scadenza)}.` : ` Il termine per ${via.titolo.charAt(0).toLowerCase()}${via.titolo.slice(1)} è passato il ${lungo(via.scadenza)}.`) : '';
  if (!a.data_notifica) return { tono: 'dato', titolo: 'Serve la data di notifica', testo: 'Tutti i termini, per pagare e per contestare, partono dal giorno in cui l\'atto ti è stato consegnato.' };
  if (!a.materia) return { tono: 'dato', titolo: 'A cosa si riferisce il debito?', testo: 'Imposte, contributi, multe, tributi del Comune o bollo: il giudice e la prescrizione cambiano.' };
  const sl = e.sospensione_legale;
  if (motivi.includes('pagamento') || motivi.some((m) => ['sgravio', 'sentenza', 'sospensione'].includes(m))) {
    const perche = motivi.includes('pagamento') ? 'Avevi già pagato' : 'Il debito è già stato annullato o sospeso';
    if (sl && !sl.scaduta) return { tono: 'si', titolo: `${perche}: puoi far fermare la riscossione`, testo: `Presenta la dichiarazione di sospensione legale all'agente della riscossione entro il ${lungo(sl.scadenza)}, con le prove. Se l'ente non risponde entro 220 giorni, quelle somme sono annullate per legge.${viaTesto}` };
    return { tono: 'si', titolo: `${perche}: chiedi l'annullamento all'ente`, testo: `Manda all'ente (${e.ente}) la richiesta di annullamento con le prove.${viaTesto}` };
  }
  if (pr?.esito === 'possibile' || pr?.decadenza?.esito === 'possibile') {
    const dec = pr?.esito !== 'possibile';
    return { tono: 'forse', titolo: dec ? 'L\'atto potrebbe essere arrivato troppo tardi' : 'Il debito potrebbe essere prescritto', testo: `È un segnale, non una certezza: ${dec ? pr.decadenza.testo : pr.testo} La prescrizione si interrompe con ogni atto notificato.${sl && !sl.scaduta && motivi.includes('prescrizione') ? ` Se era già scaduto prima che il ruolo diventasse esecutivo (la data è sulla cartella), puoi chiedere la sospensione legale entro il ${lungo(sl.scadenza)}.` : ''}${viaTesto}` };
  }
  if (p && data(p.data) < oggi) {
    return { tono: 'no', titolo: `Il termine per pagare è passato il ${lungo(p.data)}`, testo: `${p.dopo}${viaTesto} Puoi ancora chiedere le rate.` };
  }
  if (p) {
    return { tono: 'si', titolo: `Hai tempo fino al ${lungo(p.data)} per pagare`, testo: `${a.tipo_atto === 'accertamento' ? 'Pagando entro questa data senza fare ricorso, le sanzioni si riducono a un terzo.' : a.materia === 'multe' || a.tipo_atto === 'ingiunzione' || a.tipo_atto === 'intimazione' ? 'Entro questa data non parte la riscossione forzata.' : 'Entro questa data non si aggiungono interessi di mora e non parte la riscossione forzata.'}${viaTesto}` };
  }
  return { tono: 'dato', titolo: 'Servono altri dati', testo: 'Completa le domande sull\'atto.' };
}

function chiudi(e) {
  e.fonti = unici(e.fonti);
  e.scadenze.sort((x, y) => x.data.localeCompare(y.data));
  return e;
}

// ---------- testo semplice ----------

/** L'esito di valutaCartella in testo semplice, per il server MCP e per la chat. */
export function testo(esito) {
  if (!esito) return '';
  const righe = [];
  const v = esito.verdetto;
  if (v) righe.push(`${v.titolo}.`, v.testo);
  if (esito.pagamento) righe.push(`Pagamento: entro il ${lungo(esito.pagamento.data)}. Dopo: ${esito.pagamento.dopo}`);
  if (esito.vie?.length) {
    righe.push('Come contestare:');
    for (const x of esito.vie) righe.push(`- ${x.titolo}${x.scadenza ? ` (entro il ${lungo(x.scadenza)})` : ''}: ${x.testo}`);
  }
  for (const x of esito.voci || []) righe.push(`- ${x.titolo}: ${x.spiegazione}`);
  if (esito.scadenze?.length) {
    righe.push('Scadenze:');
    for (const s of esito.scadenze) righe.push(`- ${lungo(s.data)}: ${s.titolo}${s.scaduta ? ' (passata)' : ''}.`);
  }
  if (esito.documenti?.length) righe.push(`Lettere pronte nella pagina: ${esito.documenti.map((d) => d.titolo.toLowerCase()).join('; ')}.`);
  if (esito.passi?.length) {
    righe.push('Passi:');
    esito.passi.forEach((p, i) => righe.push(`${i + 1}. ${p.titolo}. ${p.testo}`));
  }
  if (esito.aiuto?.length) righe.push(`A chi chiedere: ${esito.aiuto.map((x) => x.chi).join(', ')}.`);
  for (const x of esito.avvertenze || []) righe.push(`Attenzione: ${x}`);
  if (esito.fonti?.length) {
    righe.push(`Fonti (verificate il ${lungo(VERIFICATO)}):`);
    for (const f of esito.fonti) righe.push(`- ${f.titolo}: ${f.url}`);
  }
  righe.push('Informazioni sulle regole, non un parere legale: decide l\'ente o il giudice.');
  return righe.join('\n');
}
