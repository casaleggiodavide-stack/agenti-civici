// Regole di «Iscrivere i figli a scuola e al nido». Funzioni pure, senza DOM: le usano la pagina,
// i test, lo sportello e il server MCP. Norme, date e importi vengono da iscrizioni/dati/fonti.json
// (letti il 19/12/2026 su Normattiva, INPS e nelle note del Ministero; vedi scripts/iscrizioni-dati.py).
//
//   valutaIscrizione(situazione, { oggi, comune, circolare })   verdetto, scheda, controlli, scadenze, passi, lettere, regole, fonti
//   scuolaPer({ nascita, classe, anno })   a quale scuola si iscrive, se è un obbligo, una scelta o un anticipo
//   finestra({ circolare, oggi })          le date delle iscrizioni: quelle dell'anno, o quelle dell'anno prima come riferimento
//   bonusNido({ nascita, isee, retta, mesi })   il bonus INPS
//   tasseScolastiche({ classe, isee, media })   le tasse del quarto e quinto anno e gli esoneri
//   terminiRifiuto(dataRifiuto), terminiAccesso(dataRichiesta)   reclamo, ricorsi, accesso agli atti
//   testo(esito)                           l'esito in testo semplice
//   riquadroPerTe({ istat, nome, sigla, scuole })   il riquadro per «Per te»

import FONTI from './dati/fonti.js';
import { data, iso, aggiungiGiorni, giorniTra, scadenza, oggi as oggiDi } from './comune/date.js';

export const VERIFICATO = FONTI.verificato;
export { FONTI };
const R = FONTI.regole;
const V = FONTI.valori;
const C = FONTI.circolare;
const P = FONTI.precedente;
export const ANNO = V.anno_scolastico;
const Y = V.anno_inizio;
export const AVVERTENZA_2027 = `Le età valgono per l'anno scolastico ${ANNO}; gli importi del bonus nido sono quelli del ${V.bonus_nido.anno}. La legge di bilancio 2027 è in approvazione e può cambiare bonus e aiuti dal 1° gennaio 2027.`;

export const CASI = [
  ['iscrivere', 'Capire a quale scuola si iscrive, quando e come'],
  ['nido', 'Asilo nido: la domanda e il bonus INPS'],
  ['rifiuto', 'La scuola è piena o non ha accolto la domanda'],
  ['trasferire', 'Cambiare scuola (nulla osta)'],
  ['soldi', 'Contributo volontario, tasse, libri, mensa e aiuti'],
  ['parentale', 'Istruzione a casa (parentale)'],
];
export const CLASSI = [
  ['nessuna', 'Non va ancora a scuola o è appena arrivato in Italia'],
  ['nido', 'Nido o sezione primavera'],
  ['infanzia', 'Scuola dell\'infanzia (materna)'],
  ['primaria', 'Dalla prima alla quarta elementare'],
  ['primaria5', 'Quinta elementare'],
  ['media12', 'Prima o seconda media'],
  ['media3', 'Terza media'],
  ['superiore1', 'Prima superiore'],
  ['superiore2', 'Seconda superiore'],
  ['superiore3', 'Terza superiore'],
  ['superiore4', 'Quarta superiore'],
  ['superiore5', 'Quinta superiore'],
  ['casa', 'Istruzione a casa (parentale)'],
];
export const LUOGHI = [
  ['ordinaria', 'In tutte le altre Regioni'],
  ['vda', 'Valle d\'Aosta'],
  ['trento', 'Provincia di Trento'],
  ['bolzano', 'Provincia di Bolzano'],
];
export const BISOGNI = [['no', 'No'], ['disabilita', 'Disabilità certificata (legge 104)'], ['dsa', 'DSA: dislessia, disgrafia, discalculia']];
export const TIPI_SCUOLA = [['statale', 'Statale'], ['comunale', 'Comunale'], ['paritaria', 'Paritaria privata']];
export const RIFIUTI = [
  ['posti', 'Non ci sono posti, o sei in lista d\'attesa'],
  ['anticipo', 'È un anticipo: compie gli anni tra gennaio e aprile'],
  ['ordine', 'Altri hanno fatto domanda prima'],
  ['test', 'Non ha superato un test d\'ingresso'],
  ['documenti', 'Mancano documenti o il permesso di soggiorno'],
  ['nessuno', 'Non mi ha spiegato il motivo'],
];
export const MOMENTI = [
  ['inizio', 'Prima che inizi la scuola o nei primi mesi'],
  ['corso', 'Ad anno scolastico avanzato'],
  ['prossimo', 'Per l\'anno prossimo'],
];
export const RICHIESTE = [
  ['contributo', 'La scuola mi chiede un contributo'],
  ['gia_pagato', 'Ho già pagato il contributo e vorrei indietro i soldi'],
  ['tasse', 'Le tasse scolastiche del quarto e quinto anno'],
  ['aiuti', 'Libri, mensa, trasporto e borse: cosa c\'è'],
];

// ---------- utilità ----------

const fonte = (id) => (R[id] ? { id, titolo: R[id].norma.titolo, url: R[id].norma.url } : null);
const unici = (lista) => [...new Map(lista.filter(Boolean).map((f) => [f.titolo + f.url, f])).values()];
const euroInteri = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: 'always' });
const euroCent = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, useGrouping: 'always' });
export const eur = (n) => (Math.abs(n - Math.round(n)) < 0.005 ? euroInteri : euroCent).format(n);
const cent = (n) => Math.round(n * 100) / 100;
const lungo = (d) => { const x = data(d); const g = x.getUTCDate(); return `${g === 1 ? '1°' : g} ${x.toLocaleDateString('it-IT', { month: 'long', year: 'numeric', timeZone: 'UTC' })}`; };
const il = (d) => (/^(8|11) /.test(lungo(d)) ? `l'${lungo(d)}` : `il ${lungo(d)}`);
const dal = (d) => (/^(8|11) /.test(lungo(d)) ? `dall'${lungo(d)}` : `dal ${lungo(d)}`);
const al = (d) => (/^(8|11) /.test(lungo(d)) ? `all'${lungo(d)}` : `al ${lungo(d)}`);
const giorno = (a, m, g) => new Date(Date.UTC(a, m - 1, g, 12));
/** Numero da stringa o numero (virgola decimale, punti delle migliaia); null se manca o è negativo. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  const n = typeof x === 'number' ? x : Number(String(x).replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : null;
}
const vero = (x) => x === true || x === 'si';
const falso = (x) => x === false || x === 'no';

/** Il giorno in cui compie n anni (il 29 febbraio, negli anni non bisestili, conta dal 1° marzo). */
export const compie = (nascita, n) => { const d = data(nascita); return giorno(d.getUTCFullYear() + n, d.getUTCMonth() + 1, d.getUTCDate()); };
/** Gli anni compiuti in un certo giorno. */
export function anniAl(nascita, quando) {
  let n = data(quando).getUTCFullYear() - data(nascita).getUTCFullYear();
  if (compie(nascita, n) > data(quando)) n -= 1;
  return n;
}
/** Una data di nascita plausibile per un minore (o uno studente fino a 20 anni). */
const nascitaValida = (s, oggi) => { const d = data(s); return Boolean(d) && !Number.isNaN(d.getTime()) && d <= aggiungiGiorni(oggi, 300) && anniAl(s, oggi) <= 25; };

export const ordineDaClasse = (c) => ({ nido: 'nido', infanzia: 'infanzia', primaria: 'primaria', primaria5: 'primaria', media12: 'media', media3: 'media' }[c] || (/^superiore/.test(c || '') ? 'superiore' : null));
/** La zona dalle sigle di provincia: in Valle d'Aosta, Trento e Bolzano le iscrizioni hanno regole proprie. */
export const luogoDa = (sigla) => ({ AO: 'vda', TN: 'trento', BZ: 'bolzano' }[sigla] || 'ordinaria');

// ---------- le date delle iscrizioni ----------

/**
 * @returns {{ ufficiale:boolean, apertura:string, chiusura:string, anno:string, stato:'attesa'|'prima'|'aperta'|'chiusa' }}
 */
export function finestra({ circolare = C, oggi } = {}) {
  const o = oggiDi(oggi);
  if (!circolare?.apertura || !circolare?.chiusura) return { ufficiale: false, anno: P.anno, apertura: P.apertura, chiusura: P.proroga || P.chiusura, stato: 'attesa' };
  const a = data(circolare.apertura), b = data(circolare.chiusura);
  return { ufficiale: true, anno: circolare.anno, apertura: circolare.apertura, chiusura: circolare.chiusura, url: circolare.url, protocollo: circolare.protocollo, stato: o < a ? 'prima' : o > b ? 'chiusa' : 'aperta' };
}

// ---------- a quale scuola ----------

/**
 * A quale scuola si iscrive un bambino o un ragazzo per l'anno scolastico che inizia a settembre di «anno».
 * @param {{ nascita?:string, classe:string, anno?:number }} p   classe = quella frequentata quest'anno
 * @returns {{ esito:string, ordine:string|null, dove:string, obbligo:boolean, scelta:'deve'|'puo'|'no', modo:string, altra?:object }}
 *   esito: nido | infanzia | infanzia_anticipo | primaria | primaria_anticipo | primaria_ritardo | media | superiore | terza | ufficio | fine | idoneita | classe_da_stabilire | adulti | dato
 */
export function scuolaPer({ nascita, classe, anno = Y }) {
  const fine = giorno(anno, 12, 31), anticipo = giorno(anno + 1, 4, 30);
  const entro = (n, limite) => compie(nascita, n) <= limite;
  if (!classe) return { esito: 'dato', manca: 'classe' };
  if (classe === 'primaria5') return { esito: 'media', ordine: 'media', dove: 'prima media', obbligo: true, scelta: 'deve', modo: 'online' };
  if (classe === 'media3') return { esito: 'superiore', ordine: 'superiore', dove: 'prima superiore, o un percorso di formazione professionale (IeFP)', obbligo: true, scelta: 'deve', modo: 'online' };
  if (classe === 'superiore5') return { esito: 'fine', ordine: 'superiore', dove: 'nessuna iscrizione: dopo la maturità la scuola è finita', obbligo: false, scelta: 'no', modo: 'nessuna' };
  if (classe === 'superiore2') return { esito: 'terza', ordine: 'superiore', dove: 'terza superiore', obbligo: false, scelta: 'deve', modo: 'terza' };
  if (['primaria', 'media12', 'superiore1', 'superiore3', 'superiore4'].includes(classe)) {
    return { esito: 'ufficio', ordine: ordineDaClasse(classe), dove: 'la classe successiva, nella stessa scuola', obbligo: ['primaria', 'media12', 'superiore1'].includes(classe), scelta: 'no', modo: 'ufficio' };
  }
  if (!data(nascita)) return { esito: 'dato', manca: 'nascita' };
  if (classe === 'casa') return { esito: 'idoneita', ordine: null, dove: 'la classe per cui supera l\'esame di idoneità', obbligo: !entro(16, giorno(anno, 9, 1)), scelta: 'puo', modo: 'segreteria' };

  const eta = anniAl(nascita, fine);
  if (entro(6, fine)) {
    if (eta >= 16 && classe === 'nessuna' && entro(16, giorno(anno, 9, 1))) return { esito: 'adulti', ordine: null, dove: 'una scuola superiore o un CPIA, il centro per l\'istruzione degli adulti', obbligo: false, scelta: 'puo', modo: 'segreteria' };
    if (eta === 6) return { esito: 'primaria', ordine: 'primaria', dove: 'prima elementare', obbligo: true, scelta: 'deve', modo: 'online' };
    if (classe === 'nessuna') return { esito: 'classe_da_stabilire', ordine: eta <= 10 ? 'primaria' : eta <= 13 ? 'media' : 'superiore', dove: `una classe della ${eta <= 10 ? 'scuola primaria' : eta <= 13 ? 'scuola media' : 'scuola superiore'}, o quella adatta agli studi già fatti`, obbligo: true, scelta: 'deve', modo: 'segreteria' };
    return { esito: 'primaria_ritardo', ordine: 'primaria', dove: 'prima elementare', obbligo: true, scelta: 'deve', modo: 'online' };
  }
  if (entro(6, anticipo)) {
    return { esito: 'primaria_anticipo', ordine: 'primaria', dove: 'prima elementare in anticipo, oppure un altro anno di scuola dell\'infanzia', obbligo: false, scelta: 'puo', modo: 'online' };
  }
  if (entro(3, fine)) return { esito: 'infanzia', ordine: 'infanzia', dove: 'scuola dell\'infanzia', obbligo: false, scelta: 'puo', modo: 'cartacea' };
  if (entro(3, anticipo)) return { esito: 'infanzia_anticipo', ordine: 'infanzia', dove: 'scuola dell\'infanzia in anticipo, se ci sono posti, oppure nido', obbligo: false, scelta: 'puo', modo: 'cartacea' };
  return { esito: 'nido', ordine: 'nido', dove: entro(2, giorno(anno, 9, 1)) ? 'nido o sezione primavera' : 'nido', obbligo: false, scelta: 'puo', modo: 'comune' };
}

/** Ha l'età dell'obbligo in un certo giorno (dai sei ai sedici anni)? */
const inObbligo = (nascita, quando) => anniAl(nascita, quando) >= 6 && anniAl(nascita, quando) < 16;

// ---------- bonus nido ----------

/**
 * Il bonus nido INPS per un anno solare.
 * @param {{ nascita:string, isee?:number, retta?:number, mesi?:number }} p
 * @returns {{ massimo:number, rata:number, mesi:number, totale:number|null, resto:number|null, righe:string[] }|null}
 */
export function bonusNido({ nascita, isee, retta, mesi }) {
  if (!data(nascita)) return null;
  const B = V.bonus_nido, I = num(isee), Q = num(retta);
  const dopo = data(nascita) >= giorno(2024, 1, 1);
  const fasce = dopo ? B.dal_2024 : B.prima_2024;
  const [limite, massimo, rata, ultima] = I === null ? fasce.at(-1) : fasce.find(([max]) => max === null || I <= max);
  const M = num(mesi) === null ? null : Math.min(Math.floor(num(mesi)), B.mesi_massimi);
  const righe = [`${dopo ? 'nato dal 2024' : 'nato prima del 2024'}, ${I === null ? 'senza ISEE: importo minimo' : limite === null ? `ISEE di ${eur(I)}, sopra ${eur(40000)}: importo minimo` : `ISEE di ${eur(I)}, entro ${eur(Math.floor(limite))}`}: fino a ${eur(massimo)} l'anno`, `al mese: fino a ${eur(rata)}, per 11 mesi al massimo`];
  if (Q === null || M === null) return { massimo, rata, mesi: M, totale: null, resto: null, righe };
  let totale = 0;
  for (let i = 1; i <= M; i++) totale += Math.min(Q, i === B.mesi_massimi ? ultima : rata);
  totale = cent(totale);
  const resto = cent(Q * Math.floor(num(mesi)) - totale);
  righe.push(`retta di ${eur(Q)}: rimborso di ${eur(Math.min(Q, rata))} al mese`, `per ${M} ${M === 1 ? 'mese' : 'mesi'}: ${eur(totale)}`, `a tuo carico: ${eur(resto)}`);
  return { massimo, rata, mesi: M, totale, resto, righe };
}

// ---------- tasse scolastiche ----------

/** Le tasse dello Stato nelle superiori: solo quarto e quinto anno. Esonero con ISEE o con la media. */
export function tasseScolastiche({ classe, isee, media }) {
  const T = V.tasse, I = num(isee), M = num(media);
  const dovute = ['superiore3', 'superiore4', 'superiore5'].includes(classe);
  const esonero = I !== null && I <= V.tasse_isee ? 'isee' : M !== null && M >= V.tasse_media ? 'media' : null;
  const righe = [
    `quarto anno: iscrizione ${eur(T.iscrizione)} + frequenza ${eur(T.frequenza)} = ${eur(cent(T.iscrizione + T.frequenza))}`,
    `quinto anno: frequenza ${eur(T.frequenza)} + esame di maturità ${eur(T.esame)} = ${eur(cent(T.frequenza + T.esame))}`,
    `ritiro del diploma: ${eur(T.diploma)}`,
  ];
  return { dovute, esonero, righe, quarto: cent(T.iscrizione + T.frequenza), quinto: cent(T.frequenza + T.esame), diploma: T.diploma };
}

// ---------- termini dopo un rifiuto ----------

const TAR = { feriale: true, slitta: true, sabato: true };
export function terminiRifiuto(quando) {
  if (!data(quando)) return null;
  return { reclamo: iso(scadenza(quando, 15)), tar: iso(scadenza(quando, 60, TAR)), presidente: iso(scadenza(quando, 120)) };
}
/** Accesso agli atti: dopo 30 giorni il silenzio vale come rifiuto; poi 30 giorni per la Commissione o il TAR. */
export function terminiAccesso(richiesta) {
  if (!data(richiesta)) return null;
  const silenzio = iso(scadenza(richiesta, 30));
  return { silenzio, ricorso: iso(scadenza(silenzio, 30)) };
}

// ---------- esito ----------

function nuovo(caso) {
  return { caso, anno: ANNO, verdetto: null, scuola: null, scheda: [], calcolo: [], voci: [], scadenze: [], passi: [], documenti: [], temi: [], rimandi: [], fonti: [] };
}
function attrezzi(e, o) {
  return {
    voce: (esito, titolo, spiegazione, dato) => e.voci.push(dato ? { esito, titolo, spiegazione, dato } : { esito, titolo, spiegazione }),
    scad: (d, titolo, testo) => { const x = data(d); e.scadenze.push({ data: iso(x), titolo, testo, scaduta: x < o, giorniMancanti: Math.max(0, giorniTra(o, x)) }); },
    usa: (...ids) => e.fonti.push(...ids.map(fonte)),
    tema: (id, titolo, regole, aggiunta = '') => e.temi.push({ id, titolo, testo: [...regole.map((k) => R[k].testo), aggiunta].filter(Boolean).join(' '), fonti: unici(regole.map(fonte)) }),
    passo: (titolo, testo) => e.passi.push({ titolo, testo }),
    lettera: (tipo, titolo, quando) => e.documenti.push({ tipo, titolo, quando }),
    vai: (titolo, url, testo) => e.rimandi.push({ titolo, url, testo }),
  };
}

const testoFinestra = (f) => (f.ufficiale
  ? `${f.stato === 'chiusa' ? 'Le domande si sono chiuse' : `Le domande si presentano ${dal(f.apertura)} ${al(f.chiusura)}`}${f.stato === 'chiusa' ? ` ${il(f.chiusura)}: rivolgiti subito alla segreteria della scuola.` : '.'}`
  : `Le date del ${ANNO} non ci sono ancora: ${al(C.cercata_il)} la circolare del Ministero non risultava pubblicata. Come riferimento, per il ${P.anno} le domande si presentavano ${dal(P.apertura)} ${al(P.proroga)} (il termine, fissato ${al(P.chiusura)}, fu prorogato).`);

function dateIscrizioni(e, o, f, t) {
  if (f.ufficiale) {
    if (f.stato !== 'chiusa') {
      t.scad(f.apertura, `Si aprono le iscrizioni ${ANNO}`, 'Non serve correre: chi manda prima la domanda non ha la precedenza.');
      t.scad(f.chiusura, `Ultimo giorno per le iscrizioni ${ANNO}`, 'La domanda online si invia entro le 20. Controlla orario e date nella circolare.');
    }
  } else {
    const r = data(C.ricontrolla) > o ? data(C.ricontrolla) : aggiungiGiorni(o, 7);
    t.scad(r, `Controlla se è uscita la circolare sulle iscrizioni ${ANNO}`, `L'anno scorso è uscita il 17 dicembre e le domande si sono aperte il 13 gennaio. La trovi sul sito del Ministero, su Unica e su quello della scuola.`);
  }
}

const COME = {
  online: 'Online sulla piattaforma Unica del Ministero, con SPID, CIE, CNS o eIDAS. Se non hai il computer o l\'identità digitale, la scuola ti aiuta a compilare la domanda. Le scuole paritarie usano Unica solo se hanno aderito: altrimenti la domanda si fa a scuola.',
  cartacea: 'Su carta, alla scuola scelta: una sola domanda, con il modulo della scuola o la lettera qui sotto. Per la scuola comunale la domanda va al Comune, con le date del suo bando.',
  comune: 'Con una domanda al Comune per il nido comunale o convenzionato, secondo il bando, o direttamente al nido privato.',
  segreteria: 'Di persona alla segreteria della scuola, in qualunque momento dell\'anno.',
  ufficio: 'Non devi fare niente: l\'iscrizione alla classe successiva è automatica.',
  terza: 'Al liceo artistico, nei tecnici con articolazioni e se cambia indirizzo serve una domanda su carta alla scuola, entro il termine delle iscrizioni. Negli altri casi l\'iscrizione è automatica.',
  nessuna: 'Nessuna domanda.',
};
const UNICA = { testo: 'Apri Unica', url: 'https://unica.istruzione.gov.it/it/orientamento/iscrizioni' };

function rimandoScuole(t, comune, ordine) {
  if (comune && Number(comune.scuole) === 0) return;
  t.vai(comune ? `Le scuole statali di ${comune.nome}` : 'Le scuole del mio Comune', `../scuole/${comune ? `#istat=${comune.istat}` : ''}`, `L'elenco delle scuole ${ordine === 'superiore' ? 'superiori ' : ''}statali, con indirizzo, alunni, sicurezza e barriere degli edifici.`);
}

function verdettoScuola(s, r) {
  const n = data(r.nascita) ? lungo(r.nascita) : '';
  const titoli = {
    nido: ['forse', `Nel ${ANNO} è ancora l'età del nido`, `Compie tre anni ${data(r.nascita) ? il(compie(r.nascita, 3)) : ''}, dopo il 30 aprile ${Y + 1}: la scuola dell'infanzia non può accoglierlo, neanche se ci sono posti.`],
    infanzia: ['si', `Può andare alla scuola dell'infanzia dal settembre ${Y}`, 'È un\'opportunità, non un obbligo. Se i posti non bastano valgono i criteri di precedenza della scuola.'],
    infanzia_anticipo: ['forse', 'Può chiedere la scuola dell\'infanzia in anticipo', `Compie tre anni ${data(r.nascita) ? il(compie(r.nascita, 3)) : ''}, tra il 1° gennaio e il 30 aprile ${Y + 1}. Entra solo se restano posti, dopo chi compie gli anni entro il 31 dicembre, e se la scuola è attrezzata. Tieni pronta anche la domanda per il nido.`],
    primaria: ['si', `Nel ${ANNO} deve andare in prima elementare`, `È nato o nata il ${n} e compie sei anni entro il 31 dicembre ${Y}: da settembre ${Y} comincia l'obbligo di istruzione.`],
    primaria_anticipo: ['forse', 'Puoi scegliere: prima elementare in anticipo o un altro anno di infanzia', `Compie sei anni ${data(r.nascita) ? il(compie(r.nascita, 6)) : ''}: entro il 30 aprile ${Y + 1} l'anticipo è permesso, ma non è un obbligo. Ascolta le maestre della scuola dell'infanzia prima di decidere.`],
    primaria_ritardo: ['no', 'Ha già l\'età dell\'obbligo: va iscritto in prima elementare adesso', 'Ha compiuto sei anni entro il 31 dicembre di un anno già passato. Restare un altro anno alla scuola dell\'infanzia è possibile solo in casi eccezionali e documentati, per bambini con disabilità o adottati: parlane subito con le due scuole.'],
    media: ['si', `Nel ${ANNO} va in prima media`, 'L\'iscrizione va fatta anche se la scuola media è nello stesso istituto comprensivo: non è automatica, ma chi viene dalla primaria dello stesso istituto ha la precedenza.'],
    superiore: ['si', `Nel ${ANNO} va alle superiori`, 'Dopo la terza media l\'obbligo continua: un liceo, un percorso tecnico o professionale, o la formazione professionale regionale. Il consiglio di orientamento della scuola media aiuta, ma non può impedire nessuna scelta.'],
    terza: ['forse', 'Per la terza superiore può servire una domanda', COME.terza],
    ufficio: ['si', 'Non devi fare una nuova iscrizione', 'Passa da solo alla classe successiva nella stessa scuola, se è promosso, e resta iscritto anche se ripete.'],
    fine: ['si', 'Nessuna iscrizione a scuola', 'Dopo la maturità può iscriversi all\'università, a un ITS Academy o cercare lavoro.'],
    idoneita: ['forse', 'Per tornare a scuola serve l\'esame di idoneità', 'La classe dipende dall\'esame. Per il primo ciclo la domanda d\'esame si fa entro il 30 aprile a una scuola statale o paritaria.'],
    classe_da_stabilire: ['si', 'Ha diritto di andare a scuola, e va iscritto adesso', 'È nell\'età dell\'obbligo: non aspettare la finestra di gennaio, vai in segreteria. Per chi arriva da un altro Paese la classe la decide il collegio dei docenti, in base agli studi fatti e alle competenze.'],
    adulti: ['forse', 'Può tornare a studiare', 'Con la licenza media può iscriversi alle superiori; senza, al CPIA, che porta al titolo del primo ciclo e insegna anche l\'italiano.'],
  };
  const [tono, titolo, testo] = titoli[s.esito];
  return { tono, titolo, testo };
}

function iscrivere(r, e, o, t, { comune, circolare }) {
  const manca = !r.classe ? 'classe' : !nascitaValida(r.nascita, o) && ['nessuna', 'nido', 'infanzia', 'casa'].includes(r.classe) ? 'nascita' : null;
  if (manca) {
    e.verdetto = { tono: 'dato', titolo: manca === 'classe' ? 'Cosa frequenta quest\'anno?' : 'Quando è nato o nata?', testo: 'Con la data di nascita e la classe di oggi ti dico a quale scuola si iscrive e se è un obbligo.' };
    t.voce('dato', e.verdetto.titolo, manca === 'classe' ? 'Scegli «Non va ancora a scuola» se è piccolo o se è appena arrivato in Italia.' : 'Le date che contano sono il 31 dicembre e il 30 aprile.', manca);
    t.usa('circolare');
    return;
  }
  const s = scuolaPer(r);
  e.scuola = s;
  e.verdetto = verdettoScuola(s, r);
  const f = finestra({ circolare, oggi: iso(o) });
  const speciale = ['trento', 'bolzano', 'vda'].includes(r.luogo);
  const iscrive = !['ufficio', 'fine'].includes(s.esito);
  const paritaria = r.tipo_scuola === 'paritaria', comunale = r.tipo_scuola === 'comunale' && ['infanzia', 'nido'].includes(s.ordine);
  const subito = s.modo === 'segreteria' || s.esito === 'primaria_ritardo';

  // ---- in breve
  e.scheda.push({ etichetta: 'Dove', valore: `${s.dove[0].toUpperCase()}${s.dove.slice(1)}.` });
  e.scheda.push({ etichetta: 'È un obbligo?', valore: s.obbligo ? 'Sì: l\'istruzione è obbligatoria per dieci anni.' : ['infanzia', 'nido'].includes(s.ordine) ? 'No, è una scelta.' : s.esito === 'primaria_anticipo' ? 'No: l\'obbligo comincia l\'anno dopo.' : 'No.' });
  if (iscrive) {
    const quando = subito ? 'Adesso: l\'iscrizione si può chiedere in qualunque periodo dell\'anno.'
      : speciale ? `In ${LUOGHI.find(([k]) => k === r.luogo)[1].replace('Provincia', 'provincia')} le date le decide ${r.luogo === 'vda' ? 'la Regione' : 'la Provincia'}: controlla il suo sito.`
        : s.modo === 'comune' || comunale ? 'Con il bando del Comune: di solito esce tra gennaio e la primavera, ma ogni Comune ha le sue date.' : testoFinestra(f);
    e.scheda.push({ etichetta: 'Quando', valore: quando, ...(f.ufficiale && !subito && !speciale && f.url ? { link: { testo: 'La circolare', url: f.url } } : {}) });
    const come = comunale ? 'Con una domanda al Comune, secondo il suo bando.'
      : speciale && s.modo === 'online' ? (r.luogo === 'vda' ? 'Su carta alla scuola: la Valle d\'Aosta non usa la piattaforma Unica.' : 'Con la procedura della Provincia: la piattaforma Unica non vale per queste scuole.')
        : paritaria && s.modo === 'online' ? 'Su Unica se la scuola paritaria ha aderito, altrimenti direttamente a scuola. Chiedilo alla segreteria.' : COME[s.modo];
    e.scheda.push({ etichetta: 'Come', valore: come, ...(s.modo === 'online' && !speciale ? { link: UNICA } : {}) });
    e.scheda.push({ etichetta: 'Cosa serve', valore: s.modo === 'comune' || comunale ? 'Quello che chiede il bando: di solito i dati della famiglia, il lavoro dei genitori e l\'ISEE.' : 'Nome, data di nascita, codice fiscale e residenza del bambino; i dati dei genitori; l\'orario che preferisci; la scelta sull\'ora di religione; le informazioni per i criteri di precedenza. Per la domanda online cerca la scuola su «Scuola in Chiaro».' });
  } else e.scheda.push({ etichetta: 'Come', valore: COME[s.modo] });

  // ---- controlli
  if (s.esito === 'infanzia_anticipo') t.voce('forse', 'Anticipo: passa dopo gli altri', R.infanzia_eta.testo);
  else if (s.ordine === 'infanzia') t.voce('si', `Ha tre anni entro il 31 dicembre ${Y}`, R.infanzia_eta.testo);
  else if (s.esito === 'nido') t.voce('no', `Non compie tre anni entro il 30 aprile ${Y + 1}`, R.infanzia_eta.testo);
  else if (s.esito === 'primaria_anticipo') t.voce('forse', `Compie sei anni tra il 1° gennaio e il 30 aprile ${Y + 1}`, R.primaria_eta.testo);
  else if (['primaria', 'primaria_ritardo'].includes(s.esito)) t.voce('si', `Ha sei anni entro il 31 dicembre ${Y}`, R.primaria_eta.testo);
  if (s.obbligo && iscrive) t.voce('si', 'È nell\'obbligo di istruzione', `${R.obbligo.testo} ${R.vigilanza.testo}`);
  if (iscrive && s.modo === 'online' && !subito) t.voce('si', 'Non conta chi arriva primo', 'La data di invio non può dare la precedenza: hai tempo fino all\'ultimo giorno per scegliere bene e indicare altre due scuole di riserva.');

  if (vero(r.straniero)) {
    t.voce('si', 'La cittadinanza non cambia il diritto alla scuola', R.stranieri.testo);
    if (vero(r.senza_documenti)) t.voce('si', 'Senza documenti l\'iscrizione si fa «con riserva»', `${R.permesso.testo} ${R.codice_provvisorio.testo}`);
  }
  if (r.bisogno === 'disabilita') t.voce('si', 'La disabilità non può essere un motivo di rifiuto', R.disabilita.testo);
  if (r.bisogno === 'dsa') t.voce('si', 'Con il DSA ha diritto a misure su misura', R.dsa.testo);
  const piccoli = ['infanzia', 'nido'].includes(s.ordine);
  if (falso(r.vaccini)) t.voce(piccoli ? 'no' : 'forse', piccoli ? 'Senza vaccinazioni perde il posto' : 'Senza vaccinazioni va a scuola lo stesso, ma può arrivare una sanzione', `${R.vaccini_scuola.testo} Per la sanzione amministrativa (da 100 a 500 euro) ti convoca prima la ASL. Se hai già chiesto l'appuntamento alla ASL, basta quella richiesta.`);
  else if (r.vaccini === 'non_so') t.voce('forse', 'Controlla il libretto vaccinale', `${R.vaccini_scuola.testo} Puoi chiedere il certificato alla ASL o al pediatra.`);
  else if (r.vaccini === undefined && iscrive) t.voce('dato', 'È in regola con le vaccinazioni?', piccoli ? 'Per il nido e la scuola dell\'infanzia è una condizione per frequentare.' : 'Dalla primaria in poi non blocca l\'iscrizione.', 'vaccini');
  if (vero(r.separati) && iscrive) t.voce('forse', 'Serve l\'accordo di tutti e due i genitori', R.genitori.testo);
  if (speciale && iscrive) t.voce('forse', 'Qui valgono regole locali', `Le scuole ${r.luogo === 'vda' ? 'della Valle d\'Aosta' : r.luogo === 'trento' ? 'della provincia di Trento' : 'della provincia di Bolzano'} non usano la piattaforma Unica e hanno date e moduli propri${r.luogo === 'vda' ? '' : '; anche le età per la scuola dell\'infanzia possono essere diverse'}. L'obbligo di istruzione è lo stesso.`);

  // ---- date
  if (iscrive && !subito && !speciale && s.modo !== 'comune' && !comunale) dateIscrizioni(e, o, f, t);
  if ((falso(r.vaccini) || r.vaccini === 'non_so') && iscrive) t.scad(giorno(Y, 7, 10), 'Vaccinazioni: ultimo giorno per portare i documenti a scuola', R.vaccini_scuola.testo);
  if (r.bisogno === 'disabilita' && iscrive) t.scad(giorno(Y, 6, 30), 'PEI provvisorio per chi è nuovo nella scuola', 'Il gruppo di lavoro della scuola, con la famiglia, lo scrive entro giugno. Quello definitivo arriva entro il 15 ottobre.');
  if (s.esito === 'idoneita') t.scad(data(`${o.getUTCFullYear()}-04-30`) >= o ? `${o.getUTCFullYear()}-04-30` : `${o.getUTCFullYear() + 1}-04-30`, 'Domanda per l\'esame di idoneità (primo ciclo)', R.parentale_linee.testo);

  // ---- passi
  if (subito) {
    t.passo('Vai alla segreteria della scuola più vicina', 'Porta i documenti che hai: passaporto o carta d\'identità, certificato di nascita, pagelle. Se ne manca qualcuno l\'iscrizione si fa lo stesso.');
    t.passo('Consegna la richiesta scritta', 'Fatti dare una copia con il numero di protocollo.');
    t.passo('Se non c\'è posto', 'La scuola e l\'Ufficio di ambito territoriale (l\'ex provveditorato) devono trovarne un\'altra: chiedilo per iscritto.');
  } else if (s.modo === 'online' && !speciale) {
    t.passo('Visita le scuole e leggi i criteri di precedenza', 'Sono sul sito della scuola: dicono chi passa prima se le domande sono troppe.');
    t.passo('Prepara l\'accesso', 'Serve SPID, CIE, CNS o eIDAS di uno dei genitori. Se non ce l\'hai richiedila adesso: può volerci qualche giorno.');
    t.passo('Compila la domanda su Unica', 'Indica la prima scelta e altre due scuole. Scegli l\'orario e l\'ora di religione o no.');
    t.passo('Segui lo stato', 'Email e app IO ti avvisano se la domanda è accolta o passata alla seconda scelta.');
  } else if (s.modo === 'cartacea' && !comunale && !speciale) {
    t.passo('Scegli una sola scuola', 'Per l\'infanzia si presenta una domanda sola. Guarda i criteri di precedenza e chiedi quanti posti ci sono.');
    t.passo('Consegna la domanda su carta', 'Con il modulo della scuola o con la lettera qui sotto, entro il termine. Fatti dare la copia protocollata.');
    t.passo('Guarda la graduatoria', 'Se non entra, la scuola deve dirtelo per iscritto con il motivo.');
  } else if (s.modo === 'comune' || comunale) {
    t.passo('Cerca il bando sul sito del Comune', 'La voce di solito è «Servizi educativi» o «Scuola». Segna la data di chiusura: cambia da Comune a Comune.');
    t.passo('Rifai l\'ISEE a gennaio', 'Serve per la retta del nido comunale e per il bonus INPS.');
  }

  // ---- lettere
  if (s.ordine === 'infanzia' && !comunale) t.lettera('infanzia', 'Domanda alla scuola dell\'infanzia', 'Se la scuola ha un suo modulo usa quello: questa lettera contiene le stesse informazioni.');
  if (subito && (vero(r.straniero) || r.classe === 'nessuna')) t.lettera('riserva', 'Richiesta di iscrizione con documenti mancanti', 'Per un minore con cittadinanza non italiana, in qualunque periodo dell\'anno.');

  // ---- le regole, una per una
  if (iscrive) {
    if (s.ordine === 'primaria') t.tema('orario', 'Tempo pieno e orario', ['primaria_orario']);
    if (s.ordine === 'media') t.tema('orario', 'Tempo prolungato, musica e latino', ['media_orario', 'latino']);
    if (s.ordine === 'infanzia') t.tema('orario', 'Orario della scuola dell\'infanzia', ['infanzia_orario']);
    if (s.ordine === 'superiore') t.tema('indirizzi', 'Licei, tecnici e professionali: i nuovi nomi', ['licei_nomi'], 'Se dopo l\'inizio vuole cambiare: entro il 31 gennaio dei primi due anni può chiedere di passare a un altro indirizzo.');
    if (s.ordine !== 'nido') {
      t.tema('piena', 'Se la scuola è piena', s.ordine === 'infanzia' ? ['eccedenza', 'infanzia_rifiuto'] : ['eccedenza', 'ultima_scuola']);
      t.tema('religione', 'Ora di religione o attività alternativa', ['religione', 'alternativa']);
      t.tema('dati', 'Quali dati può chiederti la scuola', ['dati_eccedenti']);
    }
    t.tema('vaccini', 'Vaccinazioni', ['vaccini_quali', 'vaccini_scuola']);
    if (!vero(r.straniero) && s.ordine !== 'nido') t.tema('stranieri', 'Alunni stranieri e senza documenti', ['stranieri', 'permesso', 'codice_provvisorio']);
    if (r.bisogno !== 'disabilita') t.tema('disabilita', 'Alunni con disabilità e con DSA', ['disabilita', 'dsa']);
    if (!vero(r.separati)) t.tema('genitori', 'La scelta dei due genitori', ['genitori']);
    if (s.ordine === 'nido') t.tema('nido', 'Il nido comunale e la retta', ['nido_servizi', 'nido_tariffe']);
  }
  costi(t, s.ordine, paritaria);

  // ---- rimandi e fonti
  if (s.ordine !== 'nido' && s.esito !== 'fine') rimandoScuole(t, comune, s.ordine);
  if (s.ordine === 'nido' || s.esito === 'infanzia_anticipo') t.vai('Il bonus nido', '#questionario', 'Scegli «Asilo nido» nella prima domanda: calcolo il rimborso dell\'INPS con il tuo ISEE.');
  if (s.esito === 'fine') t.vai('Università: tasse e borse di studio', '../universita/', 'Quanto si paga e come chiedere la borsa.');
  if (r.bisogno === 'disabilita') t.vai('Disabilità: i tuoi diritti', '../disabilita/', 'Sostegno, PEI, indennità di frequenza e permessi per i genitori.');
  if (vero(r.senza_documenti)) t.vai('Permesso di soggiorno e cittadinanza', '../soggiorno/', 'Permessi, rinnovi e documenti della famiglia.');
  if (vero(r.separati)) t.vai('Separazione e divorzio', '../separazione/', 'Le decisioni sui figli quando i genitori non sono d\'accordo.');
  t.usa('circolare', s.ordine === 'infanzia' || s.esito === 'nido' ? 'infanzia_eta' : 'primaria_eta', 'obbligo', 'online');
  if (!f.ufficiale) t.usa('proroga');
}

function costi(t, ordine, paritaria) {
  if (!ordine || ordine === 'nido') return;
  const regole = { infanzia: ['mensa'], primaria: ['libri_primaria', 'mensa', 'trasporto'], media: ['libri_comuni', 'libri_fondo', 'mensa'], superiore: ['libri_comuni', 'libri_fondo', 'borse', 'tasse', 'tasse_esonero'] }[ordine];
  t.tema('aiuti', 'Libri, mensa, trasporto e aiuti', regole);
  t.tema('contributo', 'Il contributo volontario', ['contributo']);
  if (paritaria && ['media', 'superiore'].includes(ordine)) t.tema('paritarie', 'Il contributo per le scuole paritarie', ['paritarie']);
}

// ---------- nido ----------

function nido(r, e, o, t, { comune }) {
  t.usa('bonus_nido', 'bonus_domanda', 'bonus_isee', 'bonus_documenti', 'nido_servizi', 'nido_tariffe');
  t.vai('Che bonus mi spettano', '../mi-spetta/', 'Assegno unico, bonus nuovi nati e gli aiuti della tua Regione per il nido.');
  t.vai('ISEE: quanto viene e come si fa', '../isee/', 'La stima e i documenti per la DSU.');
  t.vai('Il 730: cosa detrarre', '../dichiarazione/', R.detrazione_nido.testo);
  if (comune?.regione) t.vai(`Scuole e servizi di ${comune.nome}`, `../scuole/#istat=${comune.istat}`, 'Le scuole dell\'infanzia statali del Comune, per quando compie tre anni.');
  if (!nascitaValida(r.nascita, o)) {
    e.verdetto = { tono: 'dato', titolo: 'Quando è nato o nata?', testo: 'Il nido accoglie i bambini da tre mesi a tre anni e il bonus cambia per chi è nato dal 2024.' };
    t.voce('dato', 'La data di nascita', 'Anche quella prevista, se aspetti un bambino.', 'nascita');
    return;
  }
  const tre = compie(r.nascita, 3), agosto = giorno(tre.getUTCFullYear(), 8, 31);
  const b = bonusNido(r);
  const anno = o.getUTCFullYear();
  t.tema('domanda', 'Come si chiede il bonus', ['bonus_domanda', 'bonus_requisiti']);
  t.tema('documenti', 'Quali documenti caricare', ['bonus_documenti']);
  t.tema('comune', 'Il nido comunale: domanda e retta', ['nido_servizi', 'nido_tariffe']);
  t.tema('vaccini', 'Vaccinazioni', ['vaccini_quali', 'vaccini_scuola']);
  t.tema('detrazione', 'Bonus o detrazione nel 730', ['detrazione_nido']);

  if (agosto < o) {
    e.verdetto = { tono: 'no', titolo: tre <= o ? 'Ha già compiuto tre anni: il bonus nido è finito' : 'Quest\'anno compie tre anni: il bonus nido si è fermato ad agosto', testo: `Il bonus vale per i bambini sotto i tre anni e la domanda arriva al massimo ad agosto dell'anno in cui li compiono. Puoi ancora caricare i documenti dei mesi già chiesti, entro il 30 aprile dell'anno dopo.` };
    t.voce('no', 'I tre anni', `Li compie ${il(tre)}: l'ultimo mese possibile era agosto ${tre.getUTCFullYear()}. Guarda la scuola dell'infanzia: scegli «Capire a quale scuola si iscrive».`);
    return;
  }
  e.calcolo = vero(r.malattia) ? b.righe.slice(0, 1) : b.righe;
  const ostacoli = [];
  if (vero(r.malattia)) t.voce('si', 'Non può andare al nido per una malattia grave', `C'è la stessa somma come aiuto a casa, pagata tutta insieme: ${eur(b.massimo)}. Serve l'attestazione del pediatra che vale per tutto l'anno. Nello stesso anno non si somma al rimborso delle rette.`);
  else if (falso(r.autorizzato)) ostacoli.push(['Il nido non è autorizzato', 'Il bonus vale solo per strutture con l\'autorizzazione regionale: nidi e micronidi, sezioni primavera, spazi gioco, nidi in casa. Non per ludoteche, baby parking e servizi ricreativi.']);
  else if (r.autorizzato === 'non_so' || r.autorizzato === undefined) t.voce(r.autorizzato ? 'forse' : 'dato', 'Il nido è autorizzato?', 'Chiedi alla struttura il numero dell\'autorizzazione: l\'INPS lo vuole nella domanda per i nidi privati.', r.autorizzato ? undefined : 'autorizzato');
  else t.voce('si', 'Nido comunale o autorizzato', 'È una delle strutture ammesse.');
  if (vero(r.extra_ue)) t.voce('forse', 'Serve un permesso di soggiorno tra quelli ammessi', R.bonus_requisiti.testo);
  if (num(r.isee) === null) t.voce('dato', 'Senza ISEE il bonus è quello minimo', `${eur(V.bonus_nido.dal_2024.at(-1)[1])} l'anno. Con un ISEE fino a 40.000 euro può arrivare a ${eur(data(r.nascita) >= giorno(2024, 1, 1) ? 3600 : 3000)}. Se lo fai dopo, l'importo sale da quel momento, senza arretrati.`, 'isee');
  else t.voce('si', b.massimo > 1500 ? `Con il tuo ISEE il bonus arriva a ${eur(b.massimo)} l'anno` : 'ISEE sopra 40.000 euro: importo minimo', R.bonus_isee.testo);
  if (!vero(r.malattia)) {
    if (num(r.retta) === null) t.voce('dato', 'Quanto paghi al mese?', 'Il rimborso non supera mai la retta pagata, pasti compresi.', 'retta');
    if (num(r.mesi) === null) t.voce('dato', 'Per quanti mesi?', 'Al massimo undici per anno solare.', 'mesi');
  }
  for (const [x, y] of ostacoli) t.voce('no', x, y);

  if (ostacoli.length) e.verdetto = { tono: 'no', titolo: 'Con questo nido il bonus non spetta', testo: ostacoli[0][1] };
  else if (vero(r.malattia)) e.verdetto = { tono: 'si', titolo: `Può avere ${eur(b.massimo)} come aiuto a casa`, testo: 'È il contributo per i bambini sotto i tre anni con una grave malattia cronica che non possono andare al nido.' };
  else if (b.totale === null) e.verdetto = { tono: 'si', titolo: `Bonus nido fino a ${eur(b.massimo)} l'anno`, testo: `Fino a ${eur(b.rata)} al mese, per undici mesi al massimo. Scrivi la retta e i mesi per il conto preciso.` };
  else e.verdetto = { tono: 'si', titolo: `L'INPS può rimborsarti ${eur(b.totale)} in un anno`, testo: `${eur(Math.min(num(r.retta), b.rata))} al mese per ${b.mesi} ${b.mesi === 1 ? 'mese' : 'mesi'}. A tuo carico restano ${eur(b.resto)}. Decide l'INPS, finché ci sono i fondi dell'anno.` };
  e.bonus = b;

  // il bonus di quest'anno si chiede fino al 31 dicembre; per l'anno nuovo si rientra nella domanda
  t.scad(giorno(anno, 12, 31), `Bonus nido ${anno}: ultimo giorno per la domanda`, 'Serve almeno la ricevuta del primo mese chiesto. Chi ha già la domanda accolta indica solo i mesi.');
  if (agosto > giorno(anno + 1, 1, 31)) t.scad(giorno(anno + 1, 1, 31), `Rifai l'ISEE ${anno + 1}`, `Quello del ${anno} scade il 31 dicembre. Senza un ISEE valido alla fine di gennaio, da febbraio il bonus scende al minimo.`);
  t.scad(giorno(anno + 1, 4, 30), `Bonus nido ${anno}: ultimo giorno per caricare le ricevute`, `${R.bonus_documenti.testo}`);
  if (giorno(anno, 4, 30) >= o) t.scad(giorno(anno, 4, 30), `Bonus nido ${anno - 1}: ultimo giorno per caricare le ricevute`, 'Dopo questa data il rimborso dei mesi dell\'anno scorso si perde.');
  e.scheda.push(
    { etichetta: 'Fino a quando', valore: `Compie tre anni ${il(tre)}: la domanda copre i mesi fino ad agosto ${tre.getUTCFullYear()}.` },
    { etichetta: 'Dove si chiede', valore: 'Sul sito dell\'INPS con SPID, CIE o CNS, oppure con un patronato.', link: { testo: 'Scheda INPS', url: 'https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.bonus-asilo-nido-e-forme-di-supporto-presso-la-propria-abitazione-51105.bonus-asilo-nido-e-forme-di-supporto-presso-la-propria-abitazione.html' } },
    { etichetta: 'Il posto al nido', valore: 'È un\'altra domanda: per il nido comunale guarda il bando del Comune, per quello privato parla con la struttura.' },
  );
  t.passo('Trova il posto', 'Guarda il bando del Comune: ha date, punteggi e tariffe sue.');
  t.passo('Fai l\'ISEE', 'Serve quello per le prestazioni familiari del bambino. È gratis, online o al CAF.');
  t.passo('Paga in modo tracciabile', 'Bonifico, carta o pagoPA, con fattura o ricevuta che indica il nome del bambino e il mese.');
  t.passo('Chiedi il bonus e carica le ricevute mese per mese', 'La prenotazione dei fondi vale dal momento in cui carichi i documenti: non aspettare.');
}

// ---------- rifiuto ----------

function rifiuto(r, e, o, t, { comune }) {
  t.usa('eccedenza', 'ultima_scuola', 'motivazione', 'accesso', 'reclamo', 'tar');
  const nata = nascitaValida(r.nascita, o);
  const obbligo = r.classe ? (['primaria', 'primaria5', 'media12', 'media3', 'superiore1'].includes(r.classe) || (nata && inObbligo(r.nascita, giorno(Y, 12, 31)))) : nata ? inObbligo(r.nascita, giorno(Y, 12, 31)) : null;
  const comunale = r.tipo_scuola === 'comunale', paritaria = r.tipo_scuola === 'paritaria';
  const m = r.motivo_rifiuto;
  if (obbligo === null) t.voce('dato', 'Quando è nato o nata?', 'Nell\'età dell\'obbligo una scuola la devono trovare; alla scuola dell\'infanzia si entra se c\'è posto.', 'nascita');
  else if (obbligo) t.voce('si', 'È nell\'età dell\'obbligo: un posto lo devono trovare', R.ultima_scuola.testo);
  else t.voce('forse', 'La scuola dell\'infanzia non è obbligatoria', `${R.infanzia_rifiuto.testo} Resta in lista d'attesa e prova anche le scuole comunali e paritarie: ogni estate si liberano posti.`);

  if (m === 'ordine') t.voce('si', 'La data di invio non può contare', R.eccedenza.testo);
  else if (m === 'test') t.voce('si', 'Il test d\'ingresso è da evitare', `${R.eccedenza.testo} Fanno eccezione le prove previste dalla legge: licei musicali e coreutici e indirizzo musicale delle medie.`);
  else if (m === 'documenti' && obbligo === false) t.voce('forse', 'Alla scuola dell\'infanzia contano le vaccinazioni', `${R.vaccini_scuola.testo} Gli altri documenti mancanti, compreso il permesso di soggiorno, non tolgono il diritto a chiedere l'iscrizione.`);
  else if (m === 'documenti') t.voce('si', 'I documenti mancanti non bloccano la scuola dell\'obbligo', `${R.stranieri.testo} ${R.permesso.testo}`);
  else if (m === 'anticipo') t.voce('forse', 'L\'anticipo dipende dai posti', 'Passano prima i bambini che compiono gli anni entro il 31 dicembre. Controlla però che la scuola abbia applicato i criteri pubblicati e finito la lista d\'attesa in ordine.');
  else if (m === 'posti') t.voce('forse', 'I posti finiti sono un motivo valido, se i criteri sono rispettati', R.eccedenza.testo);
  if (m === 'nessuno' || !m) t.voce(m ? 'si' : 'dato', m ? 'Il rifiuto va spiegato' : 'Cosa ti ha risposto la scuola?', R.motivazione.testo, m ? undefined : 'motivo_rifiuto');
  if (paritaria) t.voce('forse', 'È una scuola paritaria', `${R.paritaria_accoglie.testo} I termini per i ricorsi qui sotto valgono per le scuole statali e comunali: per una scuola privata chiedi a un avvocato.`);
  if (paritaria) t.usa('paritaria_accoglie');

  const forte = ['ordine', 'test', 'nessuno'].includes(m) || (m === 'documenti' && obbligo !== false);
  e.verdetto = !m && obbligo === null ? { tono: 'dato', titolo: 'Cosa ti ha risposto la scuola?', testo: 'Dimmi il motivo e l\'età: ti dico se regge e quali date contano.' }
    : forte ? { tono: 'si', titolo: 'Questo motivo non convince: chiedi spiegazioni scritte', testo: `${m === 'nessuno' ? 'La scuola deve dirti perché.' : 'Le regole dicono altro.'} Comincia con la richiesta dei motivi e degli atti, qui sotto. ${obbligo ? 'Intanto la scuola e l\'Ufficio di ambito territoriale devono aiutarti a trovare un posto.' : ''}`.trim() }
      : obbligo ? { tono: 'si', titolo: 'Quella scuola può essere piena, ma un posto a scuola gli spetta', testo: 'Chiedi i criteri e la graduatoria, e chiedi per iscritto quale altra scuola può accoglierlo.' }
        : { tono: 'forse', titolo: 'Può restare in lista d\'attesa: intanto controlla la graduatoria', testo: 'Alla scuola dell\'infanzia il posto non è garantito. Puoi però vedere i criteri, il punteggio e a che punto è la lista.' };

  if (data(r.data_rifiuto)) {
    const x = terminiRifiuto(r.data_rifiuto);
    if (!paritaria) {
      if (!comunale) t.scad(x.reclamo, 'Reclamo alla scuola', `${R.reclamo.testo} Il conto qui parte dalla data che hai scritto: controlla quella di pubblicazione all'albo.`);
      t.scad(x.tar, 'Ricorso al TAR', `Sessanta giorni da quando hai saputo del rifiuto, senza contare agosto. Serve un avvocato.`);
      t.scad(x.presidente, 'Ricorso straordinario al Presidente della Repubblica', 'Centoventi giorni. È l\'alternativa al TAR, non si fanno tutti e due.');
    }
  } else t.voce('dato', 'Quando te l\'ha comunicato?', 'Da quel giorno partono i termini per il reclamo e per il ricorso.', 'data_rifiuto');
  if (data(r.data_accesso) && !paritaria) {
    const x = terminiAccesso(r.data_accesso);
    t.scad(x.silenzio, 'La scuola deve rispondere alla richiesta di atti', 'Trenta giorni. Se non risponde vale come un no.');
    t.scad(x.ricorso, comunale ? 'Difensore civico o TAR per gli atti non dati' : 'Commissione per l\'accesso o TAR per gli atti non dati', R.accesso.testo);
  }
  t.passo('Chiedi i motivi e gli atti', 'Con la lettera qui sotto: criteri, posti, punteggio, graduatoria.');
  t.passo('Controlla il punteggio', 'Confronta i criteri pubblicati con quello che avevi dichiarato nella domanda.');
  t.passo('Scrivi all\'Ufficio di ambito territoriale', 'È l\'ufficio del Ministero nella tua provincia (l\'ex provveditorato): coordina le iscrizioni e aiuta a trovare un posto.');
  t.passo('Se non si risolve', 'Entro i termini puoi fare reclamo alla scuola o, con un avvocato, ricorso al TAR.');
  t.lettera('accesso', 'Richiesta dei motivi e della graduatoria', comunale ? 'Per la scuola comunale mandala all\'ufficio scuola del Comune.' : 'Mandala alla scuola che ha rifiutato la domanda.');
  t.tema('criteri', 'I criteri di precedenza', ['eccedenza', 'ultima_scuola']);
  t.tema('accesso', 'Vedere gli atti', ['motivazione', 'accesso']);
  t.tema('ricorsi', 'Reclamo e ricorsi', ['reclamo', 'tar']);
  rimandoScuole(t, comune, ordineDaClasse(r.classe));
  t.vai('Avvocato pagato dallo Stato', '../patrocinio/', 'Se il reddito è basso, il ricorso può costarti zero.');
  if (comunale) t.vai('Chiedo gli atti', '../chiedo-gli-atti/', 'La richiesta di accesso al Comune, con la sua PEC.');
}

// ---------- trasferimento ----------

function trasferire(r, e, o, t, { comune, circolare }) {
  t.usa('trasferimento', 'indirizzo', 'genitori');
  const sup = ordineDaClasse(r.classe) === 'superiore', infanzia = ordineDaClasse(r.classe) === 'infanzia';
  if (!r.classe) t.voce('dato', 'Che classe fa?', 'Per elementari e medie le regole sono diverse da quelle delle superiori.', 'classe');
  if (!r.momento) t.voce('dato', 'Quando vuoi cambiare?', 'A inizio anno è più facile; più avanti serve un motivo forte.', 'momento');
  const biennio = ['superiore1', 'superiore2'].includes(r.classe);
  const annoGen = o.getUTCMonth() >= 8 ? o.getUTCFullYear() + 1 : o.getUTCFullYear();
  if (sup && vero(r.altro_indirizzo)) {
    if (biennio) {
      const lim = giorno(annoGen, 1, 31), tardi = r.momento !== 'prossimo' && lim < o;
      t.voce(tardi ? 'no' : 'si', tardi ? 'Il termine del 31 gennaio è passato' : 'Primi due anni: si cambia indirizzo fino al 31 gennaio', R.indirizzo.testo);
      if (!tardi) t.scad(lim, 'Ultimo giorno per chiedere un altro indirizzo', R.indirizzo.testo);
    } else t.voce('forse', 'Dal terzo anno serve l\'esame integrativo', R.indirizzo.testo);
  }
  if (!sup && r.momento === 'corso' && r.classe) t.voce(vero(r.trasloco) ? 'si' : 'forse', vero(r.trasloco) ? 'Il trasferimento della famiglia è un motivo valido in ogni momento' : 'Ad anno avanzato servono motivi eccezionali', R.trasferimento.testo);
  else if (!sup && r.momento === 'inizio') t.voce('si', 'In questo periodo basta una richiesta motivata', R.trasferimento.testo);
  else if (r.momento === 'prossimo') {
    const prima = ['primaria5', 'media3', 'nido', 'infanzia'].includes(r.classe) && scuolaPer(r).modo === 'online';
    t.voce('forse', prima ? 'Per la prima classe fai la domanda di iscrizione, non il nulla osta' : 'Per le classi dopo la prima chiedi prima il posto, poi il nulla osta', prima ? testoFinestra(finestra({ circolare, oggi: iso(o) })) : 'La domanda va alla scuola nuova, di solito nel periodo delle iscrizioni; avvisa per iscritto quella di adesso.');
  } else if (sup && !vero(r.altro_indirizzo) && r.momento) t.voce('forse', 'Stesso indirizzo, altra scuola: conta il posto', 'Nelle superiori la richiesta si accoglie se la scuola nuova ha posto. Poi quella di partenza invia il nulla osta.');
  t.voce('forse', 'Prima il posto, poi il nulla osta', 'Non chiudere con la scuola di adesso finché la nuova non ti ha confermato il posto: nell\'età dell\'obbligo non può restare senza scuola.');
  if (vero(r.nulla_osta_negato)) t.voce('si', 'Se la nuova scuola ha accettato, il nulla osta va inviato', 'La circolare del Ministero dice che il dirigente della prima scuola «è tenuto» a inviarlo all\'interessato e alla scuola di destinazione. Chiedilo per iscritto e, se non arriva, scrivi all\'Ufficio di ambito territoriale.');
  t.voce('si', 'Decidono tutti e due i genitori', R.genitori.testo);
  const negato = e.voci.some((x) => x.esito === 'no');
  e.verdetto = !r.classe || !r.momento ? { tono: 'dato', titolo: 'Dimmi la classe e quando vuoi cambiare', testo: 'Cambiare scuola si può: conta se c\'è posto nella nuova.' }
    : negato ? { tono: 'forse', titolo: 'Per quest\'anno il cambio di indirizzo è chiuso', testo: 'Può finire l\'anno e chiedere il passaggio dopo lo scrutinio finale, oppure cambiare scuola restando nello stesso indirizzo.' }
      : { tono: 'si', titolo: 'Puoi chiedere il trasferimento, se nella nuova scuola c\'è posto', testo: `${infanzia ? 'Alla scuola dell\'infanzia contano anche i criteri di precedenza e la lista d\'attesa. ' : ''}Serve una richiesta motivata a tutte e due le scuole.` };
  t.passo('Chiama la scuola nuova', 'Chiedi se c\'è posto nella classe e fatti dare una conferma scritta.');
  t.passo('Manda la richiesta alle due scuole', 'Con la lettera qui sotto, firmata dai due genitori.');
  t.passo('Controlla l\'arrivo del nulla osta', 'La scuola di partenza lo invia a te e alla nuova scuola, con i documenti del percorso.');
  if (vero(r.trasloco)) t.passo('Se non c\'è posto nel nuovo Comune', 'Scrivi all\'Ufficio di ambito territoriale: anche a metà anno deve aiutarti a trovare una scuola.');
  t.lettera('nulla_osta', 'Richiesta di nulla osta', 'Mandala alla scuola di adesso e, per conoscenza, a quella nuova.');
  t.tema('posto', 'Se la nuova scuola è piena', ['ultima_scuola', 'eccedenza']);
  t.tema('indirizzo', 'Cambiare indirizzo alle superiori', ['indirizzo']);
  t.tema('disabilita', 'Alunni con disabilità: il PEI segue l\'alunno', ['disabilita']);
  rimandoScuole(t, comune, ordineDaClasse(r.classe));
  if (vero(r.trasloco)) t.vai('Cambio di casa e residenza', '../residenza/', 'Tutto quello che va comunicato quando traslochi.');
}

// ---------- soldi ----------

function soldi(r, e, o, t) {
  const ordine = ordineDaClasse(r.classe), paritaria = r.tipo_scuola === 'paritaria';
  t.usa('contributo');
  t.vai('Il 730: cosa detrarre', '../dichiarazione/', 'Mensa, gite, contributi e rette scolastiche danno una detrazione del 19%, con un tetto per alunno.');
  t.vai('Che bonus mi spettano', '../mi-spetta/', 'Gli aiuti della tua Regione per libri e scuola, con soglie ISEE e date.');
  if (!r.richiesta) {
    e.verdetto = { tono: 'dato', titolo: 'Di cosa si tratta?', testo: 'Contributo volontario, tasse scolastiche e spese per i servizi hanno regole diverse.' };
    t.voce('dato', 'Scegli la voce', 'Guarda come si chiama nella richiesta della scuola.', 'richiesta');
    return;
  }
  if (['contributo', 'gia_pagato'].includes(r.richiesta)) {
    const gia = r.richiesta === 'gia_pagato';
    if (paritaria) {
      e.verdetto = { tono: 'forse', titolo: 'In una scuola paritaria conta il contratto di iscrizione', testo: 'Il contributo volontario riguarda le scuole statali. La scuola paritaria chiede una retta: guarda cosa hai firmato al momento dell\'iscrizione.' };
      if (['media', 'superiore'].includes(ordine)) t.tema('paritarie', 'Il contributo dello Stato per le scuole paritarie', ['paritarie']);
      t.usa('paritarie');
      return;
    }
    e.verdetto = gia
      ? { tono: 'forse', titolo: 'Puoi chiedere il rimborso, ma non è automatico', testo: 'Un contributo dato come volontario di solito resta alla scuola. La richiesta è più solida se te l\'hanno presentato come obbligatorio, se hai pagato due volte o se l\'attività non si è fatta. Alcune spese, come l\'assicurazione, possono essere già state sostenute.' }
      : { tono: 'si', titolo: 'Il contributo è volontario: puoi non pagarlo o dare meno', testo: 'Iscrizione e lezioni non dipendono dal versamento. Chiedi però cosa comprende: assicurazione, libretto e uscite sono spese che la scuola anticipa per te.' };
    t.voce('si', 'Non è una tassa', R.contributo.testo);
    if (!gia) t.voce('forse', 'Separa le voci', 'Chiedi quanto è contributo volontario e quanto è rimborso di spese per tuo figlio, come assicurazione e diario.');
    if (num(r.importo)) t.voce('forse', `Se paghi ${eur(num(r.importo))}, fallo in modo tracciabile`, 'Solo i pagamenti tracciabili si possono portare nel 730.');
    if (gia) t.lettera('contributo_rimborso', 'Richiesta di rimborso', 'Mandala alla scuola; chiedi una risposta scritta.');
    else t.lettera('contributo_no', 'Richiesta di chiarimenti sul contributo', 'Se la richiesta della scuola fa sembrare obbligatorio il versamento.');
    t.passo('Chiedi il dettaglio delle voci', 'Con la lettera qui sotto, prima di pagare o per farti rimborsare.');
    t.passo('Guarda il programma annuale della scuola', 'È sul sito, in «Amministrazione trasparente»: dice come sono usati i contributi delle famiglie.');
    t.passo('Se ti dicono che è obbligatorio', 'Rispondi per iscritto e, se insistono, segnalalo all\'Ufficio scolastico regionale.');
  } else if (r.richiesta === 'tasse') {
    t.usa('tasse', 'tasse_esonero');
    const x = tasseScolastiche({ classe: r.classe, isee: r.isee_scuola, media: r.media });
    e.calcolo = x.righe;
    e.tasse = x;
    if (r.classe && !x.dovute) {
      e.verdetto = { tono: 'si', titolo: 'In questa classe non si pagano tasse scolastiche', testo: R.tasse.testo };
      t.voce('si', 'Solo dal quarto anno delle superiori', 'Se ti chiedono soldi adesso è un contributo volontario o il costo di un servizio.');
    } else if (x.esonero) {
      e.verdetto = { tono: 'si', titolo: x.esonero === 'isee' ? `ISEE fino a ${eur(V.tasse_isee)}: non paga le tasse scolastiche` : 'Media di almeno otto decimi: non paga le tasse scolastiche', testo: `${x.esonero === 'isee' ? 'L\'esonero va chiesto alla scuola, con l\'ISEE valido.' : 'Vale la media degli scrutini finali.'} Servono almeno otto in condotta e nessuna sospensione oltre cinque giorni.` };
      t.voce('si', 'Esonero', R.tasse_esonero.testo);
    } else {
      e.verdetto = { tono: num(r.isee_scuola) === null ? 'dato' : 'forse', titolo: `Al quarto anno ${eur(x.quarto)}, al quinto ${eur(x.quinto)}`, testo: 'Sono le tasse dello Stato, con importi fissi. Si può essere esonerati per reddito o per merito.' };
      if (num(r.isee_scuola) === null) t.voce('dato', 'Qual è il tuo ISEE?', `Fino a ${eur(V.tasse_isee)} l'esonero è totale.`, 'isee_scuola');
      if (num(r.media) === null) t.voce('dato', 'Che media ha?', 'Con almeno otto decimi negli scrutini finali non paga.', 'media');
      t.voce('forse', 'Altri esoneri', R.tasse_esonero.testo);
    }
    t.passo('Paga solo le tasse dello Stato', 'Chiedi alla segreteria come versarle. Il contributo della scuola è a parte, ed è volontario.');
  } else {
    if (!r.classe) t.voce('dato', 'Che classe fa?', 'Gli aiuti cambiano tra elementari, medie e superiori.', 'classe');
    const I = num(r.isee_scuola);
    // gli aiuti valgono per la scuola di quest'anno; quelli per l'anno prossimo guardano la classe dopo
    const prossima = { primaria5: 'media', media3: 'superiore' }[r.classe] || ordine;
    const el = [];
    if (['nido', 'infanzia', 'primaria'].includes(ordine)) el.push('mensa');
    if (ordine === 'primaria') { t.voce('si', 'Libri gratis alle elementari', R.libri_primaria.testo); t.voce('forse', 'Scuolabus', R.trasporto.testo); t.usa('libri_primaria', 'trasporto'); }
    if (ordine === 'media' || ordine === 'superiore' || prossima === 'media') { t.voce('forse', 'Libri di medie e superiori: il bando del Comune', R.libri_comuni.testo); t.usa('libri_comuni'); }
    if (ordine === 'media') el.push('mensa');
    if (['primaria5', 'media3', 'superiore2'].includes(r.classe)) {
      t.voce(I === null ? 'dato' : I <= V.libri_fondo_isee ? 'forse' : 'no', `Nuovo contributo per i libri del ${ANNO}`, R.libri_fondo.testo, I === null ? 'isee_scuola' : undefined);
      t.usa('libri_fondo');
    }
    if (ordine === 'superiore' || r.classe === 'media3') { t.voce(I === null ? 'dato' : I <= V.borsa.isee ? 'forse' : 'no', 'Borsa di studio IoStudio', R.borse.testo, I === null ? 'isee_scuola' : undefined); t.usa('borse'); }
    if (paritaria && ['media', 'superiore'].includes(ordine)) { t.voce('forse', 'Contributo per le scuole paritarie', R.paritarie.testo); t.usa('paritarie'); }
    if (el.length) { t.voce('forse', 'Mensa: riduzioni con l\'ISEE', R.mensa.testo); t.usa('mensa'); }
    const n = e.voci.filter((x) => ['si', 'forse'].includes(x.esito)).length;
    e.verdetto = !r.classe ? { tono: 'dato', titolo: 'Dimmi la classe', testo: 'Ti dico quali aiuti ci sono.' }
      : n ? { tono: 'forse', titolo: n === 1 ? 'C\'è un aiuto da controllare' : `Ci sono ${n} aiuti da controllare`, testo: 'Quasi tutti passano dal Comune o dalla Regione, con un ISEE e un bando. Le date cambiano ogni anno.' }
        : { tono: 'forse', titolo: 'Con questi dati restano solo gli aiuti locali', testo: 'Guarda il sito del Comune e della Regione: alcuni hanno soglie ISEE più alte.' };
    t.passo('Rifai l\'ISEE a gennaio', 'Serve per quasi tutti gli aiuti, per la mensa e per i libri.');
    t.passo('Cerca il bando del Comune', 'Per mensa, trasporto e libri guarda la sezione «Scuola» del sito, tra l\'estate e l\'autunno.');
  }
  t.tema('contributo', 'Il contributo volontario', ['contributo']);
  if (r.richiesta !== 'aiuti') costi({ tema: (id, ...a) => { if (id === 'aiuti') t.tema(id, ...a); } }, ordine, false);
}

// ---------- istruzione parentale ----------

function parentale(r, e, o, t, { circolare }) {
  t.usa('parentale', 'parentale_linee', 'obbligo', 'vigilanza');
  const f = finestra({ circolare, oggi: iso(o) });
  const nata = nascitaValida(r.nascita, o);
  const obbligo = nata ? inObbligo(r.nascita, giorno(Y, 12, 31)) : null;
  e.verdetto = obbligo === false
    ? { tono: 'forse', titolo: `Nel ${ANNO} non è nell'età dell'obbligo`, testo: 'La comunicazione serve dai sei ai sedici anni. Prima non c\'è niente da comunicare.' }
    : { tono: 'si', titolo: 'Puoi istruirlo a casa, con una comunicazione e un esame ogni anno', testo: 'Non serve un permesso: serve una comunicazione scritta al dirigente di una scuola della tua zona, e ogni anno l\'esame di idoneità.' };
  if (obbligo === null) t.voce('dato', 'Quando è nato o nata?', 'Le regole valgono nell\'età dell\'obbligo, dai sei ai sedici anni.', 'nascita');
  t.voce('si', 'La comunicazione si rinnova ogni anno', R.parentale_linee.testo);
  t.voce('si', 'L\'esame è obbligatorio ogni anno', R.parentale.testo);
  t.voce('forse', 'Cosa succede se manca', R.vigilanza.testo);
  e.scheda.push({ etichetta: 'Quando', valore: `Entro il termine delle iscrizioni. ${testoFinestra(f)}` }, { etichetta: 'Come', valore: 'Su carta, firmata dai due genitori, con il progetto didattico e la dichiarazione sulla capacità tecnica o economica.' }, { etichetta: 'A chi', valore: 'Al dirigente di una scuola della zona di residenza, del grado giusto: diventa la «scuola vigilante».' });
  if (!['trento', 'bolzano', 'vda'].includes(r.luogo)) dateIscrizioni(e, o, f, t);
  else t.voce('forse', 'Qui valgono regole locali', 'In Valle d\'Aosta, Trento e Bolzano moduli e date possono essere diversi: chiedi alla scuola o alla Provincia.');
  const aprile = giorno(Y + 1, 4, 30);
  t.scad(aprile, 'Domanda per l\'esame di idoneità (primo ciclo)', `Per l'anno scolastico ${ANNO}. Chi esce dalla terza media si iscrive invece all'esame di Stato entro il 20 marzo ${Y + 1}.`);
  t.passo('Scrivi il progetto didattico', 'Coerente con le Indicazioni nazionali del grado di scuola.');
  t.passo('Consegna la comunicazione', 'Entro il termine delle iscrizioni, con i due allegati. Fatti dare il protocollo.');
  t.passo('Iscrivilo all\'esame', 'In una scuola statale o paritaria, entro il 30 aprile per elementari e medie.');
  t.lettera('parentale', 'Comunicazione preventiva', 'Va consegnata su carta, con gli allegati.');
  t.tema('parentale', 'Le regole dell\'istruzione a casa', ['parentale', 'parentale_linee']);
  t.tema('libri', 'I libri delle elementari', ['libri_primaria'], 'La Corte costituzionale (sentenza 454/1994) ha esteso la gratuità a chi assolve l\'obbligo a casa.');
}

// ---------- funzione principale ----------

/**
 * @param {object} situazione le risposte del questionario (id in src/domande.js)
 * @param {{ oggi?:string, comune?:{istat,nome,sigla,regione}, circolare?:object }} [opz]
 */
export function valutaIscrizione(situazione, { oggi, comune = null, circolare = C } = {}) {
  const r = { ...(situazione || {}) };
  if (!r.luogo && comune?.sigla) r.luogo = luogoDa(comune.sigla);
  const o = oggiDi(oggi ? `${oggi}T12:00:00` : undefined);
  const e = nuovo(r.caso || null);
  const t = attrezzi(e, o);
  const f = { iscrivere, nido, rifiuto, trasferire, soldi, parentale }[r.caso];
  if (f) f(r, e, o, t, { comune, circolare });
  else {
    e.verdetto = { tono: 'dato', titolo: 'Dimmi cosa ti serve', testo: 'Scegli una voce a sinistra o prova con un esempio: bastano la data di nascita e la classe di oggi.' };
    const x = finestra({ circolare, oggi: iso(o) });
    e.scheda.push({ etichetta: `Iscrizioni ${ANNO}`, valore: testoFinestra(x) });
    dateIscrizioni(e, o, x, t);
    t.usa('circolare');
  }
  e.scadenze.sort((a, b) => a.data.localeCompare(b.data));
  for (const x of e.temi) e.fonti.push(...x.fonti);
  e.fonti = unici(e.fonti).map(({ titolo, url }) => ({ titolo, url }));
  return e;
}

/** L'esito in testo semplice (chat, server MCP). */
export function testo(e) {
  if (!e?.verdetto) return '';
  const righe = [`${e.verdetto.titolo}${/[.?!]$/.test(e.verdetto.titolo) ? '' : '.'}`, e.verdetto.testo];
  for (const x of e.scheda) righe.push(`${x.etichetta}: ${x.valore}${x.link?.url.startsWith('http') ? ` (${x.link.url})` : ''}`);
  for (const x of e.calcolo) righe.push(`Calcolo: ${x}`);
  for (const x of e.voci) righe.push(`- ${x.titolo}: ${x.spiegazione}`);
  if (e.scadenze.length) { righe.push('Date:'); for (const s of e.scadenze) righe.push(`- ${lungo(s.data)}: ${s.titolo}${s.scaduta ? ' (passata)' : ''}. ${s.testo}`); }
  if (e.passi.length) { righe.push('Passi:'); e.passi.forEach((p, i) => righe.push(`${i + 1}. ${p.titolo}. ${p.testo}`)); }
  for (const d of e.documenti) righe.push(`Lettera pronta nello strumento: ${d.titolo}. ${d.quando}`);
  for (const x of e.temi) righe.push(`${x.titolo}: ${x.testo}`);
  if (e.fonti.length) { righe.push(`Fonti (verificate il ${lungo(VERIFICATO)}):`); for (const f of e.fonti) righe.push(`- ${f.titolo}: ${f.url}`); }
  righe.push(AVVERTENZA_2027, 'Informazioni sulle regole, non un parere legale: decidono la scuola, il Comune, l\'INPS o il giudice.');
  return righe.join('\n');
}

/** Il riquadro per «Per te»: le iscrizioni e l'elenco delle scuole del Comune. `scuole` = numero di scuole statali. */
export function riquadroPerTe({ istat, nome, sigla, scuole } = {}, { oggi, circolare = C } = {}) {
  if (!/^\d{6}$/.test(String(istat || '')) || !nome) return null;
  const f = finestra({ circolare, oggi }), locale = luogoDa(sigla) !== 'ordinaria';
  return {
    id: 'iscrizioni', gruppo: 'diritti', etichetta: 'Iscrizioni a scuola',
    titolo: locale ? `Iscrizioni ${ANNO}: date decise ${sigla === 'AO' ? 'dalla Regione' : 'dalla Provincia'}` : f.ufficiale ? `Iscrizioni ${ANNO}: ${f.stato === 'chiusa' ? 'domande chiuse' : `domande ${dal(f.apertura)} ${al(f.chiusura)}`}` : `Iscrizioni ${ANNO}: date non ancora pubblicate`,
    testo: [`Prima elementare per chi compie sei anni entro il 31 dicembre ${Y}; scuola dell'infanzia per chi ne compie tre.`, !locale && !f.ufficiale ? 'L\'anno scorso le domande si aprivano il 13 gennaio.' : '', Number(scuole) > 0 ? `A ${nome} l'anagrafe del Ministero conta ${scuole} ${Number(scuole) === 1 ? 'scuola statale' : 'scuole statali'}.` : ''].filter(Boolean).join(' '),
    tono: null,
    azioni: [{ strumento: 'iscrizioni', ancora: `istat=${istat}`, testo: 'A quale scuola e quando' }, ...(Number(scuole) > 0 ? [{ strumento: 'scuole', ancora: `istat=${istat}`, testo: 'Le scuole del Comune' }] : [])],
    fonte: 'D.P.R. 89/2009; nota MIM n. 100847/2025; anagrafe delle scuole statali (IODL 2.0)',
  };
}
