// Regole di «Quanto pago di TARI». Funzioni pure, senza DOM: le usano la pagina, lo sportello,
// i test e il server MCP. Ogni termine, soglia e percentuale viene da tari/dati/fonti.json
// (norme lette il 13/12/2026 su Normattiva e sul sito di ARERA; vedi scripts/tari-dati.py).
// I costi del servizio per Comune vengono dal Catasto rifiuti di ISPRA (tari/dati/p/<sigla>.json).
//
//   schedaComune(riga, dato, confronto)   costo del servizio per abitante, voci, mediana dei Comuni simili,
//                                         raccolta differenziata e chili per abitante
//   stimaTari(r)                          la TARI di una casa con le cifre della delibera scritte dalla persona
//   bonusSociale(r)                       il bonus sociale rifiuti: spetta, non spetta o serve un dato
//   valutaTari(r, { oggi, comune })       tutto l'esito: verdetto, stima, controlli, scadenze, lettere, passi, fonti
//   testo(esito)                          l'esito in testo semplice (assistente AI, server MCP)
//   riquadroPerTe(scheda)                 il riquadro per «Per te»
//
// Avvertenza: dal 1° gennaio 2027 il processo tributario segue il testo unico della giustizia tributaria
// (d.lgs. 175/2024): il termine di 60 giorni non cambia, cambiano i numeri degli articoli.

import FONTI from './dati/fonti.js';
import { data, iso, scadenza, oggi as oggiDi, giorniTra } from './comune/date.js';

export const VERIFICATO = FONTI.verificato;
export { FONTI };
const R = FONTI.regole;

export const VOCI_COSTO = {
  CRT: 'Raccolta e trasporto dell\'indifferenziato',
  CTS: 'Trattamento e smaltimento dell\'indifferenziato',
  CRD: 'Raccolta della differenziata',
  CTR: 'Trattamento e riciclo della differenziata',
  CSL: 'Spazzamento e lavaggio delle strade',
  CC: 'Costi comuni (amministrazione, riscossione, personale)',
  CK: 'Remunerazione del capitale (investimenti)',
  ALTRI: 'Altri costi',
};

export const FONTE_ISPRA = {
  titolo: 'ISPRA, Catasto rifiuti: costi di gestione del servizio di igiene urbana e raccolta differenziata per Comune (CC BY 4.0)',
  url: 'https://www.catasto-rifiuti.isprambiente.it/index.php?pg=downloadcosticomune',
};

// ---------- utilità ----------

const fonte = (id) => (R[id] ? { id, titolo: R[id].norma.titolo, url: R[id].norma.url } : null);
const unici = (lista) => [...new Map(lista.filter((f) => f?.url).map((f) => [f.titolo + f.url, f])).values()];
const cent = (n) => Math.round(n * 100) / 100;
const num = (v) => (v === undefined || v === null || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
const euroInteri = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: 'always' });
const euroCent = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' });
/** Euro all'italiana: 1.200 €, 121,10 €. */
export const fmtEur = (n) => (Math.abs(n - Math.round(n)) < 0.005 ? euroInteri : euroCent).format(n);
const fmtNum = (n, c = 1) => new Intl.NumberFormat('it-IT', { maximumFractionDigits: c, useGrouping: 'always' }).format(n);
export const lungo = (s) => (s ? data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');

// ---------- il Comune: costo del servizio e confronto ----------

/** La fascia di abitanti usata per il confronto (la stessa di scripts/tari-dati.py). */
export function fasciaDi(pop) {
  const p = num(pop);
  if (p === null || p <= 0) return null;
  if (p <= 2000) return 'fino a 2.000 abitanti';
  if (p <= 5000) return 'da 2.001 a 5.000 abitanti';
  if (p <= 15000) return 'da 5.001 a 15.000 abitanti';
  if (p <= 50000) return 'da 15.001 a 50.000 abitanti';
  return 'oltre 50.000 abitanti';
}

/** Come sta un valore rispetto alla mediana: «in linea» entro il 10%, altrimenti più o meno, in percento. */
export function rispetto(valore, mediana, tolleranza = 0.1) {
  const v = num(valore), m = num(mediana);
  if (v === null || !m) return null;
  const r = v / m;
  const diff = Math.round(Math.abs(r - 1) * 100);
  if (r > 1 + tolleranza) return { tono: 'piu', parola: `${diff}% in più`, rapporto: r };
  if (r < 1 - tolleranza) return { tono: 'meno', parola: `${diff}% in meno`, rapporto: r };
  return { tono: 'pari', parola: 'in linea', rapporto: r };
}

/**
 * Il servizio rifiuti di un Comune.
 * @param {{istat, nome, sigla, regione}} riga  dall'elenco dei Comuni (tari/dati/comuni.json)
 * @param {object|null} dato                    la scheda del Comune in tari/dati/p/<sigla>.json
 * @param {{gruppi: object}} confronto          tari/dati/confronto.json
 */
export function schedaComune(riga, dato, confronto) {
  const s = { istat: riga.istat, nome: riga.nome, sigla: riga.sigla, regione: riga.regione, pec: dato?.pec || null, sito: dato?.sito || null, pop: dato?.pop || null, fascia: dato?.fascia || null };
  if (!dato) return { ...s, costo: null, rd: null, kg: null };
  const g = confronto?.gruppi?.[dato.gruppo] || null;
  const ambito = dato.gruppo?.startsWith('Italia|') ? `Comuni italiani ${dato.fascia}` : `Comuni ${s.regione === 'Trentino-Alto Adige' ? 'del Trentino-Alto Adige' : `della Regione ${s.regione}`} ${dato.fascia}`;
  if (dato.costo !== undefined) {
    const sim = g?.[String(dato.anno)] || null;
    const voci = Object.entries(dato.voci || {}).map(([id, euro]) => ({ id, nome: VOCI_COSTO[id] || id, euro, quota: cent((100 * euro) / dato.costo) })).sort((a, b) => b.euro - a.euro);
    s.costo = {
      euro: dato.costo, anno: dato.anno, voci,
      mediana: sim?.mediana ?? null, nSimili: sim?.n ?? 0, ambito,
      rispetto: rispetto(dato.costo, sim?.mediana),
      unione: dato.agg_costo || null,
    };
  } else s.costo = null;
  if (dato.rd !== undefined) {
    s.rd = { percento: dato.rd, anno: dato.anno_rd, mediana: g?.rd?.mediana ?? null, nSimili: g?.rd?.n ?? 0, ambito, rispetto: rispetto(dato.rd, g?.rd?.mediana, 0.05), unione: dato.agg_rd || null };
  } else s.rd = null;
  if (dato.kg !== undefined) {
    s.kg = { kg: dato.kg, anno: dato.anno_rd, mediana: g?.kg?.mediana ?? null, rispetto: rispetto(dato.kg, g?.kg?.mediana) };
  } else s.kg = null;
  return s;
}

/** Il costo del servizio per una famiglia di n persone (solo un ordine di grandezza: la TARI la pagano anche negozi e imprese). */
export const costoPerFamiglia = (scheda, n) => (scheda?.costo && num(n) > 0 ? Math.round(scheda.costo.euro * num(n)) : null);

// ---------- la stima della TARI ----------

const RIDUZIONI = [
  ['rid_unico', 'Riduzione per chi vive da solo', 'riduzioni_facoltative'],
  ['rid_compostaggio', 'Riduzione per il compostaggio domestico', 'compostaggio'],
  ['rid_disposizione', 'Riduzione per la casa tenuta a disposizione', 'riduzioni_facoltative'],
];

/**
 * La TARI annua di un'abitazione con le cifre della delibera del Comune.
 * Serve: mq, componenti, quota_fissa (€/mq per quel numero di componenti), quota_variabile (€/anno).
 * Facoltativi: tefa (%), riduzioni in percento (rid_unico, rid_compostaggio, rid_disposizione) con rid_base
 * e cumulabili, zona_non_servita con perc_zona.
 */
export function stimaTari(r) {
  const servono = [];
  const mq = num(r.mq), n = num(r.componenti), qf = num(r.quota_fissa), qv = num(r.quota_variabile);
  if (!(mq > 0)) servono.push({ id: 'mq', testo: 'i metri quadri calpestabili' });
  if (!(n > 0)) servono.push({ id: 'componenti', testo: 'il numero di occupanti' });
  if (!(qf > 0)) servono.push({ id: 'quota_fissa', testo: 'la quota fissa al metro quadro della delibera' });
  if (qv === null || qv < 0) servono.push({ id: 'quota_variabile', testo: 'la quota variabile annua della delibera' });
  if (servono.length) return { stato: 'serve', servono };

  const righe = [];
  const fissa = cent(qf * mq), variabile = cent(qv);
  righe.push({ voce: `Quota fissa: ${fmtNum(qf, 4)} € al m² × ${fmtNum(mq, 2)} m²`, euro: fissa });
  righe.push({ voce: `Quota variabile per ${n} ${n === 1 ? 'occupante' : 'occupanti'}`, euro: variabile });
  let f = fissa, v = variabile;
  const note = [];
  const fonti = ['metodo'];

  // riduzioni del regolamento: la più alta, o tutte una dopo l'altra se il regolamento lo permette
  const rid = RIDUZIONI.map(([id, nome, fid]) => ({ id, nome, fid, perc: Math.min(100, num(r[id]) || 0) })).filter((x) => x.perc > 0);
  const applicate = rid.length > 1 && r.cumulabili !== true ? [rid.reduce((a, b) => (b.perc > a.perc ? b : a))] : rid;
  if (rid.length > 1 && r.cumulabili !== true) note.push(`Il regolamento non le somma (o non l'hai indicato): si applica solo la riduzione più alta, ${applicate[0].nome.toLowerCase()}.`);
  const soloVariabile = r.rid_base === 'variabile';
  for (const x of applicate) {
    const prima = soloVariabile ? v : f + v;
    const meno = cent((prima * x.perc) / 100);
    if (soloVariabile) v = cent(v - meno);
    else { const k = 1 - x.perc / 100; f = cent(f * k); v = cent(v * k); }
    righe.push({ voce: `${x.nome} (${fmtNum(x.perc)}%${soloVariabile ? ' sulla quota variabile' : ''})`, euro: -meno });
    fonti.push(x.fid);
  }

  // zona non servita: al massimo il 40% della tariffa
  let tariffa = cent(f + v);
  let massimo = null;
  if (r.zona_non_servita === true) {
    fonti.push('zona_non_servita');
    const p = num(r.perc_zona);
    const tetto = R.zona_non_servita.percento_massimo;
    if (p !== null && p >= 0) {
      const usa = Math.min(p, tetto);
      if (p > tetto) note.push(`Il regolamento non può chiedere più del ${tetto}% nelle zone non servite: usiamo ${tetto}%.`);
      const dopo = cent((tariffa * usa) / 100);
      righe.push({ voce: `Zona non servita: paghi il ${fmtNum(usa)}% della tariffa`, euro: cent(dopo - tariffa) });
      tariffa = dopo;
    } else {
      massimo = cent((tariffa * tetto) / 100);
      note.push(`Nelle zone dove la raccolta non passa la legge fissa un tetto: non più del ${tetto}% della tariffa, cioè ${fmtEur(massimo)}. La percentuale esatta è nel regolamento.`);
    }
  }

  const tefaPerc = num(r.tefa) ?? R.tefa.percento_base;
  const tefaDaLegge = num(r.tefa) === null;
  const tefa = cent((tariffa * tefaPerc) / 100);
  fonti.push('tefa');
  righe.push({ voce: `Tributo provinciale TEFA (${fmtNum(tefaPerc)}%${tefaDaLegge ? ', misura di legge dal 2020 salvo delibera diversa' : ''})`, euro: tefa });
  const totale = cent(tariffa + tefa);
  note.push(`Nell'avviso possono comparire anche le piccole componenti nazionali fissate da ARERA, come la UR3 di ${fmtEur(R.ur3.euro)} all'anno che finanzia il bonus sociale.`);
  fonti.push('ur3');

  return { stato: 'ok', righe, tariffa, tefa, tefaPerc, tefaDaLegge, totale, massimoZona: massimo, note, fonti: unici(fonti.map(fonte)) };
}

// ---------- il bonus sociale rifiuti ----------

/** La soglia ISEE del bonus per l'anno della DSU (9.530 € nel 2025, 9.796 € dal 2026). */
export function sogliaBonus(annoDsu) {
  const s = R.bonus_sociale.soglie;
  const anni = Object.keys(s).map(Number).sort((a, b) => a - b);
  const a = num(annoDsu) ?? anni.at(-1);
  if (a < anni[0]) return null;
  return s[String(anni.filter((x) => x <= a).at(-1))];
}

/** { esito: 'si' | 'no' | 'dato', titolo, testo, soglia, euro? } */
export function bonusSociale(r, tariAnnua = null) {
  const B = R.bonus_sociale;
  const isee = num(r.isee);
  if (isee === null) return { esito: 'dato', titolo: 'Bonus sociale rifiuti: serve l\'ISEE', testo: `Spetta con un ISEE fino a ${fmtEur(B.soglie['2026'])} (DSU dal 2026), o fino a ${fmtEur(B.soglia_famiglie_numerose)} con almeno ${B.figli_minimi} figli a carico: lo sconto è il ${B.percento}% della TARI ed è automatico.`, dato: 'isee' };
  const anno = num(r.anno_dsu);
  const soglia = sogliaBonus(anno);
  if (soglia === null) return { esito: 'no', titolo: 'Il bonus sociale rifiuti parte con le DSU del 2025', testo: 'Per le DSU degli anni prima non è previsto.' };
  const annoTesto = anno ? `per una DSU del ${anno}` : 'per le DSU dal 2026';
  const euro = tariAnnua ? cent((tariAnnua * B.percento) / 100) : null;
  const quando = anno ? `nel primo avviso del ${anno + 1} (o con un rimborso diretto)` : 'nel primo avviso dell\'anno dopo la DSU (o con un rimborso diretto)';
  const conEuro = euro ? `: circa ${fmtEur(euro)} su una TARI di ${fmtEur(tariAnnua)}` : '';
  if (isee <= soglia) {
    return { esito: 'si', soglia, euro, titolo: `Il bonus sociale rifiuti ti spetta: il ${B.percento}% della TARI${conEuro}`, testo: `Il tuo ISEE (${fmtEur(isee)}) non supera ${fmtEur(soglia)} ${annoTesto}. È automatico: l'INPS passa i dati e lo sconto arriva ${quando}. Vale per una sola utenza domestica, intestata a una persona del nucleo ISEE.` };
  }
  if (isee <= B.soglia_famiglie_numerose) {
    if (r.figli4 === true) return { esito: 'si', soglia: B.soglia_famiglie_numerose, euro, titolo: `Il bonus sociale rifiuti ti spetta come famiglia numerosa: il ${B.percento}% della TARI${conEuro}`, testo: `Con almeno ${B.figli_minimi} figli a carico la soglia sale a ${fmtEur(B.soglia_famiglie_numerose)}. È automatico con la DSU: lo sconto arriva ${quando}.` };
    if (r.figli4 === undefined || r.figli4 === null || r.figli4 === 'non_so') return { esito: 'dato', soglia, titolo: 'Bonus sociale rifiuti: dipende dai figli a carico', testo: `Il tuo ISEE supera ${fmtEur(soglia)} ma non ${fmtEur(B.soglia_famiglie_numerose)}: il bonus spetta solo se nel nucleo ci sono almeno ${B.figli_minimi} figli a carico.`, dato: 'figli4' };
  }
  return { esito: 'no', soglia, titolo: 'Il bonus sociale rifiuti non ti spetta', testo: `Il tuo ISEE (${fmtEur(isee)}) supera la soglia di ${fmtEur(soglia)}${isee <= B.soglia_famiglie_numerose ? ` e nel nucleo non ci sono ${B.figli_minimi} figli a carico` : ` (e quella di ${fmtEur(B.soglia_famiglie_numerose)} per le famiglie numerose)`}. Il Comune può però avere agevolazioni sue: guarda il regolamento TARI.` };
}

// ---------- le scadenze ----------

const ricorsoOpz = { feriale: true, slitta: true, sabato: true };

/** Ultimo giorno per il ricorso contro l'avviso di accertamento (60 giorni, agosto escluso, sabato e festivi spostano). */
export const ultimoGiornoRicorso = (notifica) => (data(notifica) ? iso(scadenza(notifica, R.ricorso_tributario.giorni, ricorsoOpz)) : null);

/** Ultimo giorno per chiedere il rimborso: cinque anni dal pagamento (stesso giorno del quinto anno). */
export function ultimoGiornoRimborso(pagamento) {
  const d = data(pagamento);
  if (!d) return null;
  const a = d.getUTCFullYear() + R.rimborso.anni, m = d.getUTCMonth(), g = d.getUTCDate();
  const fine = new Date(Date.UTC(a, m, g, 12));
  if (fine.getUTCMonth() !== m) fine.setUTCDate(0); // 29 febbraio → 28 febbraio
  return iso(fine);
}

/** Ultimo giorno per comunicare la cessazione o una variazione: 90 giorni solari (TQRIF art. 10.1; legge 147/2013 c. 685). */
export const ultimoGiornoCessazione = (giorno) => (data(giorno) ? iso(scadenza(giorno, R.cessazione_tqrif.giorni)) : null);

/** Fino a quando il Comune può notificare l'accertamento per la TARI di un anno: 31 dicembre del quinto anno dopo. */
export const decadenzaAccertamento = (anno) => (num(anno) ? `${num(anno) + R.decadenza_accertamento.anni}-12-31` : null);

// ---------- l'esito completo ----------

const TITOLI_ERRORE = Object.fromEntries([
  ['mq', 'Metri quadri sbagliati'], ['occupanti', 'Occupanti sbagliati'], ['riduzione', 'Riduzione non applicata'], ['bonus', 'Bonus sociale non applicato'],
  ['non_servita', 'Zona non servita'], ['venduto', 'Casa non più tua'], ['gia_pagato', 'Già pagato'], ['altro', 'Altro errore'],
]);

/**
 * Tutto l'esito per le risposte del questionario.
 * @param {object} r      risposte (vedi src/domande.js)
 * @param {{ oggi?: string, comune?: object }} opz   comune = schedaComune(...) se il Comune è stato scelto
 */
export function valutaTari(r = {}, { oggi, comune = null } = {}) {
  const oggiD = oggiDi(oggi);
  const voci = [], scadenze = [], passi = [], documenti = [], rimandi = [];
  const fonti = ['presupposto', 'metodo'];
  const add = (...ids) => fonti.push(...ids);

  const scad = (giorno, titolo, testo) => {
    if (!giorno) return;
    const gm = giorniTra(oggiD, data(giorno));
    scadenze.push({ data: giorno, titolo, testo, giorniMancanti: gm, scaduta: gm < 0 });
  };

  // la stima
  const stima = r.uso === 'vuota' ? null : stimaTari(r);
  if (stima?.stato === 'ok') add(...stima.fonti.map((f) => f.id));
  if (r.uso === 'vuota') {
    voci.push({ esito: 'forse', titolo: 'Casa vuota, senza mobili e senza allacci', spiegazione: 'La TARI si paga sui locali che possono produrre rifiuti. Molti regolamenti comunali escludono le abitazioni senza mobili e senza contratti di luce, acqua e gas: va dichiarato al Comune, di solito con le prove (disdette delle utenze). Controlla il regolamento TARI.', fonti: ['presupposto'] });
  }
  if (r.uso === 'disposizione') {
    voci.push({ esito: 'forse', titolo: 'Seconda casa: occupanti e riduzione', spiegazione: 'Per le case di chi non ha la residenza il regolamento fissa un numero di occupanti convenzionale e può prevedere una riduzione per l\'uso stagionale o limitato.', fonti: ['riduzioni_facoltative'] });
    add('riduzioni_facoltative');
  }
  if (r.compostaggio === true && !(num(r.rid_compostaggio) > 0)) {
    voci.push({ esito: 'si', titolo: 'Compostaggio domestico: la riduzione è prevista dalla legge', spiegazione: 'La legge 147/2013 (comma 658) dice che alle famiglie che fanno il compostaggio domestico si applica una riduzione. Quanto vale e come chiederla (di solito con un modulo e un controllo) lo dice il regolamento del Comune.', fonti: ['compostaggio'], dato: 'rid_compostaggio' });
    add('compostaggio');
  }
  if (Number(r.componenti) === 1 && r.uso !== 'disposizione' && !(num(r.rid_unico) > 0)) {
    voci.push({ esito: 'forse', titolo: 'Vivi da solo: guarda il regolamento', spiegazione: 'Il Comune può prevedere una riduzione per le abitazioni con un solo occupante (legge 147/2013, comma 659, lettera a). Non è obbligatoria: se c\'è, è nel regolamento TARI.', fonti: ['riduzioni_facoltative'], dato: 'rid_unico' });
    add('riduzioni_facoltative');
  }
  if (r.zona_non_servita === true) {
    voci.push({ esito: 'si', titolo: `Zona non servita: al massimo il ${R.zona_non_servita.percento_massimo}% della tariffa`, spiegazione: R.zona_non_servita.testo, fonti: ['zona_non_servita'] });
    add('zona_non_servita');
  }

  // il bonus sociale
  const bonus = num(r.isee) !== null || r.tipo_errore === 'bonus' ? bonusSociale(r, stima?.stato === 'ok' ? stima.tariffa : null) : null;
  if (bonus) {
    voci.push({ esito: bonus.esito, titolo: bonus.titolo, spiegazione: bonus.testo, fonti: ['bonus_sociale', 'bonus_norma'], dato: bonus.dato });
    add('bonus_sociale', 'bonus_norma');
  }

  // il problema
  const tipo = r.tipo_errore;
  const anno = num(r.anno_tari);
  if (r.caso === 'errore' || r.caso === 'accertamento') add('trasparenza_titr', 'rettifica_tqrif');
  if (tipo === 'mq') {
    const a = num(r.mq_avviso), v = num(r.mq);
    if (a !== null && v !== null) {
      if (a > v) {
        const diff = cent(a - v);
        const qf = num(r.quota_fissa);
        voci.push({ esito: 'si', titolo: `Nell'avviso ci sono ${fmtNum(diff, 2)} m² in più`, spiegazione: `Per le abitazioni conta la superficie calpestabile (${fmtNum(v, 2)} m² secondo te, ${fmtNum(a, 2)} nell'avviso).${qf ? ` Con la tua quota fissa la differenza vale circa ${fmtEur(cent(diff * qf))} l'anno, più la TEFA.` : ''} Chiedi la rettifica allegando la planimetria o una misurazione, e presenta la dichiarazione di variazione.`, fonti: ['superficie', 'dichiarazione'] });
        documenti.push('rettifica');
      } else voci.push({ esito: 'no', titolo: 'I metri quadri dell\'avviso non sono più dei tuoi', spiegazione: 'Se l\'avviso ha la stessa superficie o una più piccola, su questo punto non c\'è niente da correggere a tuo favore.', fonti: ['superficie'] });
    } else voci.push({ esito: 'dato', titolo: 'Metri quadri: servono le due cifre', spiegazione: 'Scrivi la superficie calpestabile vera e quella dell\'avviso.', dato: a === null ? 'mq_avviso' : 'mq', fonti: ['superficie'] });
    add('superficie', 'dichiarazione');
  }
  if (tipo === 'occupanti') {
    const a = num(r.occupanti_avviso), v = num(r.componenti);
    if (a !== null && v !== null && a > v) {
      voci.push({ esito: 'si', titolo: `Nell'avviso ci sono ${a - v} ${a - v === 1 ? 'occupante' : 'occupanti'} in più`, spiegazione: 'Il numero di occupanti decide la quota variabile e il coefficiente della quota fissa. Per i residenti il Comune usa di solito l\'anagrafe: se qualcuno ha spostato la residenza, indicalo con la data. Chiedi la rettifica e presenta la dichiarazione di variazione entro 90 giorni dal cambiamento.', fonti: ['metodo', 'dichiarazione'] });
      documenti.push('rettifica');
    } else if (a !== null && v !== null) voci.push({ esito: 'no', titolo: 'Gli occupanti dell\'avviso non sono più dei tuoi', spiegazione: 'Con meno occupanti di quelli veri l\'importo è più basso: se la differenza è un errore, il Comune può chiederti il conguaglio.', fonti: ['metodo'] });
    else voci.push({ esito: 'dato', titolo: 'Occupanti: servono le due cifre', spiegazione: 'Scrivi quante persone ci vivono e quante ne indica l\'avviso.', dato: a === null ? 'occupanti_avviso' : 'componenti', fonti: ['metodo'] });
    add('dichiarazione');
  }
  if (tipo === 'riduzione' || tipo === 'bonus') {
    voci.push({ esito: tipo === 'bonus' && bonus?.esito === 'no' ? 'no' : 'forse', titolo: tipo === 'bonus' ? 'Bonus non applicato: controlla la DSU e l\'intestazione' : 'Riduzione non applicata: serve la domanda?', spiegazione: tipo === 'bonus' ? 'Il bonus arriva solo se la DSU è stata presentata, se l\'utenza è domestica e intestata a una persona del nucleo ISEE, e una sola volta per nucleo. Lo sconto si vede nell\'avviso dell\'anno dopo la DSU. Se i requisiti ci sono, chiedi la rettifica al gestore.' : 'Molte riduzioni del regolamento (persona sola, compostaggio, seconda casa) si applicano solo dopo una domanda o una dichiarazione, spesso dall\'anno dopo. Se l\'avevi chiesta, chiedi la rettifica allegando la ricevuta.', fonti: tipo === 'bonus' ? ['bonus_sociale'] : ['riduzioni_facoltative', 'compostaggio'] });
    if (bonus?.esito !== 'no') documenti.push('rettifica');
  }
  if (tipo === 'non_servita') {
    voci.push({ esito: 'si', titolo: `Raccolta che non passa: non più del ${R.zona_non_servita.percento_massimo}%`, spiegazione: `${R.zona_non_servita.testo} Se il servizio non viene proprio svolto, o si interrompe con un pericolo riconosciuto dall'autorità sanitaria, la TARI è dovuta al massimo al ${R.servizio_mancato.percento_massimo}%.`, fonti: ['zona_non_servita', 'servizio_mancato'] });
    documenti.push('rettifica');
    add('zona_non_servita', 'servizio_mancato');
    rimandi.push({ strumento: 'raccolta', titolo: 'Chi raccoglie i rifiuti?', testo: 'Il gestore, il calendario e i tuoi diritti sul servizio.' });
  }
  if (tipo === 'gia_pagato') {
    voci.push({ esito: 'si', titolo: 'Avevi già pagato: va considerato il pagamento', spiegazione: 'Un avviso che non tiene conto di un pagamento regolare è un caso di autotutela obbligatoria: il Comune deve annullarlo. Allega la ricevuta (F24 o pagoPA).', fonti: ['autotutela_obbligatoria'] });
    documenti.push('rettifica');
    add('autotutela_obbligatoria');
  }

  // casa venduta o lasciata
  if (r.caso === 'cessazione' || tipo === 'venduto') {
    add('dichiarazione', 'cessazione_tqrif');
    const fine = r.data_cessazione;
    if (fine) {
      const ultimo = ultimoGiornoCessazione(fine);
      const com = r.data_comunicazione;
      if (com) {
        const inTempo = data(com) <= data(ultimo);
        voci.push({ esito: inTempo ? 'si' : 'forse', titolo: inTempo ? `Comunicata in tempo: la TARI si ferma al ${lungo(fine)}` : `Comunicata dopo 90 giorni: la TARI si ferma al ${lungo(com)}`, spiegazione: inTempo ? 'Hai comunicato la cessazione entro 90 giorni: vale dal giorno in cui è avvenuta.' : `Il termine era il ${lungo(ultimo)}. Per le regole ARERA la cessazione comunicata dopo vale dal giorno della richiesta; se dimostri di non avere più la casa (rogito, verbale di riconsegna), il Comune non può chiederti la TARI di chi l'ha occupata dopo di te.`, fonti: ['cessazione_tqrif'] });
      } else {
        const gm = giorniTra(oggiD, data(ultimo));
        voci.push({ esito: gm >= 0 ? 'si' : 'forse', titolo: gm >= 0 ? `Comunicala entro il ${lungo(ultimo)}` : `I 90 giorni sono passati il ${lungo(ultimo)}: comunicala subito`, spiegazione: gm >= 0 ? 'Se la mandi entro 90 giorni, la cessazione vale dal giorno in cui hai lasciato la casa.' : 'Mandata adesso, per le regole ARERA vale dal giorno della richiesta. Allega il rogito o il verbale di riconsegna delle chiavi: per il periodo in cui la casa era di un altro la TARI la deve chi la possedeva o occupava.', fonti: ['cessazione_tqrif', 'dichiarazione'] });
        scad(ultimo, 'Ultimo giorno per comunicare la cessazione della TARI', 'Entro 90 giorni la cessazione vale dal giorno in cui è avvenuta (ARERA, TQRIF art. 11.2).');
        documenti.push('cessazione');
      }
      const annoFine = data(fine).getUTCFullYear();
      if (anno && annoFine < anno) {
        voci.push({ esito: 'si', titolo: `La TARI ${anno} riguarda un periodo in cui la casa non era più tua`, spiegazione: 'Hai lasciato la casa prima dell\'anno chiesto: chiedi l\'annullamento con la prova della data (rogito, contratto chiuso, verbale di riconsegna).', fonti: ['presupposto', 'autotutela_obbligatoria'] });
        add('autotutela_obbligatoria');
      } else if (anno && annoFine === anno && r.caso !== 'cessazione') {
        voci.push({ esito: 'si', titolo: `Per la TARI ${anno} contano solo i giorni fino al ${lungo(fine)}`, spiegazione: 'La TARI è un\'obbligazione per anno solare, ma il presupposto è il possesso o la detenzione: dopo la data in cui hai lasciato la casa non la devi tu. Chiedi il ricalcolo con la prova della data.', fonti: ['presupposto'] });
      }
      if (r.caso !== 'cessazione' && (!anno || annoFine <= anno)) documenti.push('rettifica');
    } else voci.push({ esito: 'dato', titolo: 'Serve la data in cui hai lasciato la casa', spiegazione: 'Da quella data partono i 90 giorni per comunicare la cessazione.', dato: 'data_cessazione', fonti: ['cessazione_tqrif'] });
    if (r.motivo_cessazione === 'decesso') passi.push({ titolo: 'Se è morto l\'intestatario', testo: 'Gli eredi, o chi continua ad abitare la casa, comunicano la variazione o la cessazione. Per le altre scadenze usa lo strumento sull\'eredità.', link: '../eredita/' });
    if (r.motivo_cessazione === 'fine_affitto') passi.push({ titolo: 'Allega il verbale di riconsegna', testo: 'Per chi era in affitto la prova è il verbale di riconsegna delle chiavi o la disdetta registrata.' });
  }

  // avviso di accertamento
  if (r.caso === 'accertamento') {
    add('accertamento', 'decadenza_accertamento', 'ricorso_tributario', 'sospensione_feriale', 'giurisdizione_tributaria', 'difesa_tremila', 'autotutela_obbligatoria', 'autotutela_facoltativa', 'tu_giustizia_2027');
    if (r.data_notifica) {
      const ultimo = ultimoGiornoRicorso(r.data_notifica);
      scad(ultimo, 'Ultimo giorno per pagare l\'avviso o fare ricorso', 'Ricorso alla Corte di giustizia tributaria notificato al Comune entro 60 giorni dalla notifica. Agosto non si conta; sabato e festivi spostano al primo giorno lavorativo.');
      const gm = giorniTra(oggiD, data(ultimo));
      voci.push({ esito: gm >= 0 ? 'si' : 'no', titolo: gm >= 0 ? `Hai tempo fino al ${lungo(ultimo)} per il ricorso` : `Il termine per il ricorso è passato il ${lungo(ultimo)}`, spiegazione: gm >= 0 ? `${R.ricorso_tributario.testo} La domanda di autotutela al Comune non ferma questo termine.` : 'Passati i 60 giorni l\'avviso diventa definitivo. Resta l\'autotutela obbligatoria per gli errori evidenti (persona, calcolo, pagamenti non considerati), entro un anno da quando è diventato definitivo.', fonti: ['ricorso_tributario', 'sospensione_feriale', 'autotutela_facoltativa'] });
    } else voci.push({ esito: 'dato', titolo: 'Serve la data di notifica dell\'avviso', spiegazione: 'Da quel giorno partono i 60 giorni per pagare o fare ricorso.', dato: 'data_notifica', fonti: ['ricorso_tributario'] });
    if (anno) {
      const limite = decadenzaAccertamento(anno);
      const not = r.data_notifica ? data(r.data_notifica) : null;
      if (not) {
        const dopoUno = data(`${anno + R.decadenza_accertamento.anni + 1}-12-31`);
        if (not > dopoUno) voci.push({ esito: 'si', titolo: `Per la TARI ${anno} l'avviso sembra arrivato tardi`, spiegazione: `L'accertamento va notificato entro il 31 dicembre del quinto anno dopo quello in cui si doveva pagare o dichiarare: per la TARI ${anno}, al più tardi il 31 dicembre ${anno + R.decadenza_accertamento.anni + 1} anche se la dichiarazione scadeva l'anno dopo. È un motivo di ricorso.`, fonti: ['decadenza_accertamento'] });
        else if (not > data(limite)) voci.push({ esito: 'forse', titolo: 'Termine di notifica: da controllare', spiegazione: `Per la TARI ${anno} pagata nel ${anno} il termine era il ${lungo(limite)}; se la rata o la dichiarazione scadevano nel ${anno + 1}, il termine si sposta di un anno. Guarda le scadenze di quell'anno.`, fonti: ['decadenza_accertamento'] });
        else voci.push({ esito: 'no', titolo: `Avviso notificato nei termini per la TARI ${anno}`, spiegazione: `Il Comune poteva notificarlo almeno fino al ${lungo(limite)}.`, fonti: ['decadenza_accertamento'] });
      }
    }
    if (r.omessa === 'omessa' || r.omessa === 'infedele') {
      voci.push({ esito: 'info', titolo: 'Se accetti e paghi entro 60 giorni, la sanzione scende a un terzo', spiegazione: R.sanzioni.testo, fonti: ['sanzioni'] });
      add('sanzioni');
    }
    const imp = num(r.importo);
    if (imp !== null) voci.push({ esito: 'info', titolo: imp <= R.difesa_tremila.euro ? 'Fino a 3.000 euro puoi fare ricorso senza avvocato' : 'Sopra 3.000 euro serve un difensore', spiegazione: R.difesa_tremila.testo, fonti: ['difesa_tremila'] });
    if (!documenti.length && tipo && tipo !== 'altro') documenti.push('rettifica');
    if (r.chi_riscuote === 'gestore') voci.push({ esito: 'forse', titolo: 'Tariffa corrispettiva: la strada può essere diversa', spiegazione: 'Se paghi una tariffa corrispettiva con fattura del gestore (legge 147/2013, comma 668) non è un tributo: per le contestazioni chiedi al gestore la rettifica e, per la causa, rivolgiti a un\'associazione di consumatori o a un avvocato.', fonti: ['rettifica_tqrif'] });
    passi.push({ titolo: 'Leggi l\'avviso', testo: 'Deve indicare l\'ufficio, il responsabile, a chi chiedere il riesame, il giudice e il termine per il ricorso (legge 296/2006, comma 162).' });
    passi.push({ titolo: 'Chiedi il riesame', testo: 'Manda subito l\'istanza di autotutela qui sotto: se il Comune annulla l\'avviso, non serve il ricorso. Non ferma però i 60 giorni.' });
    passi.push({ titolo: 'Se non risponde in tempo, fai ricorso', testo: 'Il ricorso si notifica al Comune e poi si deposita alla Corte di giustizia tributaria di primo grado, con il servizio telematico della giustizia tributaria.' });
  }

  // rimborso
  if (r.caso === 'rimborso' || tipo === 'gia_pagato') {
    add('rimborso', 'silenzio_rimborso', 'rettifica_tqrif');
    if (r.data_pagamento) {
      const ultimo = ultimoGiornoRimborso(r.data_pagamento);
      const gm = giorniTra(oggiD, data(ultimo));
      voci.push({ esito: gm >= 0 ? 'si' : 'no', titolo: gm >= 0 ? `Puoi chiedere il rimborso fino al ${lungo(ultimo)}` : `I cinque anni per il rimborso sono finiti il ${lungo(ultimo)}`, spiegazione: gm >= 0 ? `${R.rimborso.testo} Se non risponde, dopo 90 giorni puoi fare ricorso contro il rifiuto tacito.` : 'Passati cinque anni dal pagamento il rimborso non si può più chiedere, salvo che il diritto sia stato riconosciuto dopo (per esempio da una sentenza).', fonti: ['rimborso', 'silenzio_rimborso'] });
      if (gm >= 0) scad(ultimo, 'Ultimo giorno per chiedere il rimborso della TARI', 'Cinque anni dal pagamento (legge 296/2006, comma 164).');
      if (gm >= 0 && r.caso === 'rimborso') documenti.push('rimborso');
    } else voci.push({ esito: 'dato', titolo: 'Serve la data del pagamento', spiegazione: 'Da quel giorno partono i cinque anni per chiedere il rimborso.', dato: 'data_pagamento', fonti: ['rimborso'] });
  }

  if (r.caso === 'capire' || !r.caso) {
    passi.push({ titolo: 'Trova la delibera delle tariffe', testo: 'Sul sito del Comune o del gestore, sezione TARI: il gestore deve pubblicare le regole di calcolo con esempi, gli atti che approvano la tariffa e il regolamento (ARERA, TITR art. 3). Nella tabella delle utenze domestiche prendi la riga del tuo numero di occupanti.' });
    passi.push({ titolo: 'Controlla l\'avviso', testo: 'Metri quadri, occupanti, riduzioni e periodo devono corrispondere alla tua casa. Se qualcosa è cambiato, la dichiarazione di variazione va presentata entro 90 giorni.' });
    add('trasparenza_titr', 'dichiarazione', 'rate');
  }
  if (r.caso && r.caso !== 'capire') {
    if (documenti.includes('rettifica') && r.caso !== 'accertamento') passi.push({ titolo: 'Manda la richiesta di rettifica', testo: `Il gestore delle tariffe deve rispondere per iscritto entro ${R.rettifica_tqrif.giorni_risposta_lavorativi} giorni lavorativi e, se ti spetta, accreditare la differenza entro ${R.rettifica_tqrif.giorni_accredito_lavorativi} giorni lavorativi (ARERA, TQRIF).` });
    if (documenti.includes('cessazione')) passi.push({ titolo: 'Manda la dichiarazione di cessazione', testo: 'Usa il modulo del Comune o del gestore se c\'è; altrimenti va bene la lettera qui sotto, con la data documentata. Tieni la ricevuta.' });
    if (documenti.includes('rimborso')) passi.push({ titolo: 'Chiedi il rimborso', testo: `Il Comune deve rimborsare entro ${R.rimborso.giorni_ente} giorni, con gli interessi dal pagamento. Indica l'IBAN nella domanda (scrivilo tu a mano: lo strumento non lo chiede).` });
  }
  if (comune?.istat) {
    rimandi.push({ strumento: 'raccolta', titolo: 'Chi raccoglie i rifiuti?', testo: 'Gestore, calendario, numero verde e i tuoi diritti sul servizio.' });
    rimandi.push({ strumento: 'tasse', titolo: 'Dove finiscono le mie tasse', testo: 'Addizionali IRPEF e come spende il tuo Comune.' });
  }

  const ORDINE = ['rettifica', 'rimborso', 'cessazione'];
  const docs = [...new Set(documenti)].sort((a, b) => ORDINE.indexOf(a) - ORDINE.indexOf(b));
  const verdetto = verdettoDi(r, { stima, bonus, voci, comune, scadenze, docs });
  return {
    verdetto, comune, stima, bonus, voci, scadenze: scadenze.sort((a, b) => a.data.localeCompare(b.data)),
    documenti: docs, passi, rimandi: [...new Map(rimandi.map((x) => [x.strumento, x])).values()],
    fonti: unici(fonti.map(fonte)), verificato: VERIFICATO,
  };
}

function verdettoDi(r, { stima, bonus, voci, comune, scadenze, docs }) {
  const prossima = scadenze.filter((s) => !s.scaduta).sort((a, b) => a.data.localeCompare(b.data))[0];
  if (r.caso === 'accertamento' && prossima) return { tono: 'si', titolo: `Hai tempo fino al ${lungo(prossima.data)} per pagare o fare ricorso`, testo: 'Intanto chiedi al Comune di correggere l\'avviso con l\'istanza qui sotto: se lo annulla, il ricorso non serve.' };
  if (r.caso === 'accertamento' && r.data_notifica) return { tono: 'no', titolo: 'Il termine per il ricorso è passato', testo: 'Puoi ancora chiedere l\'annullamento in autotutela se l\'errore è evidente.' };
  if (r.caso === 'cessazione' && prossima) return { tono: 'si', titolo: `Comunica la cessazione entro il ${lungo(prossima.data)}`, testo: 'Così la TARI si ferma dal giorno in cui hai lasciato la casa. La dichiarazione è pronta qui sotto.' };
  if (r.caso === 'rimborso' && docs.includes('rimborso')) return { tono: 'si', titolo: 'Puoi chiedere il rimborso', testo: `Il Comune deve rispondere e rimborsare entro ${R.rimborso.giorni_ente} giorni dalla domanda. La richiesta è pronta qui sotto.` };
  if (docs.includes('rettifica')) return { tono: 'si', titolo: 'C\'è qualcosa da far correggere', testo: 'Abbiamo preparato la richiesta di rettifica con le norme: completala e mandala al Comune o al gestore.' };
  if (stima?.stato === 'ok') return { tono: 'si', titolo: `Con le cifre della delibera paghi circa ${fmtEur(stima.totale)} l'anno`, testo: `${fmtEur(stima.tariffa)} di TARI più ${fmtEur(stima.tefa)} di tributo provinciale.${bonus?.esito === 'si' && bonus.euro ? ` Con il bonus sociale, l'anno dopo ti tornano circa ${fmtEur(bonus.euro)}.` : ''}` };
  const dato = voci.find((v) => v.esito === 'dato');
  if (dato && r.caso && r.caso !== 'capire') return { tono: 'forse', titolo: dato.titolo, testo: dato.spiegazione };
  if (comune?.costo) {
    const c = comune.costo;
    return { tono: 'info', titolo: `A ${comune.nome} il servizio rifiuti costa ${fmtEur(c.euro)} per abitante`, testo: `Dato ISPRA ${c.anno}${c.mediana ? `: ${c.rispetto.tono === 'pari' ? 'in linea con' : `${c.rispetto.parola} rispetto al`} valore tipico dei ${c.ambito} (${fmtEur(c.mediana)})` : ''}. Per la tua TARI scrivi le cifre della delibera.` };
  }
  if (comune) return { tono: 'forse', titolo: `Per ${comune.nome} ISPRA non ha il costo del servizio`, testo: 'Il Comune non è nel campione dei costi del Catasto rifiuti. Per la tua TARI scrivi le cifre della delibera.' };
  return { tono: 'forse', titolo: 'Scegli il tuo Comune e cosa ti serve', testo: 'Ti mostriamo quanto costa il servizio rifiuti per abitante, accanto ai Comuni simili, e come leggere la tua tariffa.' };
}

// ---------- testo semplice ----------

export function testo(e) {
  const righe = [];
  righe.push(`${e.verdetto.titolo}. ${e.verdetto.testo}`);
  const c = e.comune;
  if (c?.costo) {
    righe.push(`${c.nome} (${c.sigla}): il servizio di igiene urbana costa ${fmtEur(c.costo.euro)} per abitante all'anno (ISPRA, ${c.costo.anno}${c.costo.unione ? `, dato dell'unione «${c.costo.unione.nome}»` : ''})${c.costo.mediana ? `; valore tipico dei ${c.costo.ambito}: ${fmtEur(c.costo.mediana)} (${c.costo.rispetto.parola})` : ''}.`);
  }
  if (c?.rd) righe.push(`Raccolta differenziata ${c.rd.anno}: ${fmtNum(c.rd.percento)}%${c.rd.mediana ? ` (tipico ${fmtNum(c.rd.mediana)}%)` : ''}.`);
  if (e.stima?.stato === 'ok') {
    righe.push('Stima della TARI con le cifre della delibera:');
    for (const x of e.stima.righe) righe.push(`- ${x.voce}: ${fmtEur(x.euro)}`);
    righe.push(`Totale: ${fmtEur(e.stima.totale)} l'anno.`);
  } else if (e.stima?.stato === 'serve') righe.push(`Per stimare la TARI servono: ${e.stima.servono.map((s) => s.testo).join(', ')}.`);
  for (const v of e.voci) righe.push(`- ${v.titolo}. ${v.spiegazione}`);
  for (const s of e.scadenze) righe.push(`Scadenza ${lungo(s.data)}${s.scaduta ? ' (passata)' : ''}: ${s.titolo}.`);
  if (e.documenti.length) righe.push(`Lettere pronte: ${e.documenti.map((d) => ({ rettifica: 'istanza di rettifica o annullamento in autotutela', rimborso: 'richiesta di rimborso', cessazione: 'dichiarazione di cessazione' }[d])).join(', ')}.`);
  for (const p of e.passi) righe.push(`Passo: ${p.titolo}. ${p.testo}`);
  if (e.fonti.length) righe.push(`Fonti (verificate il ${lungo(e.verificato)}): ${e.fonti.map((f) => f.titolo).join('; ')}.`);
  righe.push('Informazioni, non un parere legale: decidono il Comune o il giudice.');
  return righe.join('\n');
}

// ---------- il riquadro di «Per te» ----------

/** Dalla scheda del Comune (schedaComune) al riquadro di «Per te», nello stesso formato di imu e tasse. */
export function riquadroPerTe(s) {
  if (!s?.costo) return null;
  const c = s.costo;
  const tono = c.rispetto?.tono === 'piu' && c.rispetto.rapporto > 1.25 ? 'forse' : null;
  return {
    id: 'tari', gruppo: 'comune', etichetta: `Rifiuti, costo del servizio ${c.anno}`,
    titolo: `${fmtEur(Math.round(c.euro))} per abitante${c.mediana ? `, ${c.rispetto.tono === 'pari' ? 'in linea con i Comuni simili' : `${c.rispetto.parola} dei Comuni simili`}` : ''}`,
    testo: `${c.mediana ? `Valore tipico dei ${c.ambito}: ${fmtEur(Math.round(c.mediana))}. ` : ''}${s.rd ? `Raccolta differenziata ${fmtNum(s.rd.percento)}%${s.rd.mediana ? ` (tipico ${fmtNum(s.rd.mediana)}%)` : ''}.` : ''}`.trim(),
    tono,
    azioni: [{ strumento: 'tari', ancora: `istat=${s.istat}`, testo: 'Quanto pago di TARI' }],
    fonte: 'ISPRA, Catasto rifiuti',
  };
}
