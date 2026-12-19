// Regole di «TFR: in azienda o nel fondo pensione». Funzioni pure, senza DOM: le usano la pagina,
// i test, lo sportello e il server MCP. Termini, percentuali e testi vengono da dati/fonti.json
// (norme lette il 19/12/2026), rendimenti e costi medi da dati/covip.json (COVIP): vedi
// scripts/fondo-pensione-dati.py. Lo strumento non consiglia fondi e non prevede rendimenti.
//
//   valutaTfr(r, { oggi })       l'esito completo: termine, conti, controlli, scadenze, lettera, fonti
//   scelta(r, oggi)              quale regola vale per la data di assunzione, entro quando, cosa fa il silenzio
//   confronta(p)                 lo stesso TFR in azienda e nel fondo, al netto delle tasse
//   pareggio(p)                  il rendimento netto del fondo che dà lo stesso risultato del TFR in azienda
//   linee(p)                     il risultato con i rendimenti medi passati di ogni tipo di linea (COVIP)
//   aliquotaFondo(anni)          dal 15% al 9%
//   irpef(reddito)               imposta lorda per scaglioni
//   testo(esito)                 l'esito in testo semplice

import FONTI from './dati/fonti.js';
import COVIP from './dati/covip.js';
import { data, iso, aggiungiGiorni, oggi as oggiDi, giorniTra } from './comune/date.js';

export const VERIFICATO = FONTI.verificato;
export { FONTI, COVIP };
const R = FONTI.regole;
/** Le cifre che cambiano ogni anno, in un punto solo (dati/fonti.json, «cifre_annuali»). */
export const CIFRE = FONTI.cifre;
export const ASSEGNO_SOCIALE_ANNO = Math.round(CIFRE.assegno_sociale_mese * CIFRE.assegno_sociale_mensilita * 100) / 100;

export const OBIETTIVI = [
  ['scelta', 'Capire cosa devo scegliere ed entro quando'],
  ['confronto', 'Fare i conti: TFR in azienda o nel fondo'],
  ['soldi', 'Avere i soldi dal fondo prima della pensione'],
  ['trasferimento', 'Cambiare fondo pensione'],
  ['problema', 'Il fondo non risponde o il datore non versa'],
];
export const TIPI = { negoziale: 'Fondo del contratto (negoziale)', aperto: 'Fondo aperto', pip: 'PIP (polizza pensionistica)' };

// ---------- numeri e date ----------

/** Numero da stringa o numero; accetta la virgola decimale e i punti delle migliaia. null se manca. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  const n = Number(String(x).replace(/\s|€|%/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
const pos = (x) => { const n = num(x); return n !== null && n >= 0 ? n : null; };
const vero = (x) => x === true || x === 'si';
const falso = (x) => x === false || x === 'no';
const cent = (n) => Math.round(n * 100) / 100;
const fmt0 = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: 'always' });
/** Euro arrotondati all'unità: sono stime, i centesimi sarebbero finta precisione. */
export const fmtEur = (n) => fmt0.format(Math.round(n) + 0);
/** Percentuale all'italiana: 2,43%. */
export const fmtPct = (n, c = 2) => `${new Intl.NumberFormat('it-IT', { maximumFractionDigits: c }).format(n)}%`;
const vocale = (t) => /^(1,|1%|8|11[,%])/.test(t);
const ilPct = (n, c) => { const t = fmtPct(n, c); return `${vocale(t) ? "l'" : 'il '}${t}`; };
const delPct = (n, c) => { const t = fmtPct(n, c); return `${vocale(t) ? "dell'" : 'del '}${t}`; };
export const lungo = (d) => {
  const x = data(d);
  const t = x.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  return x.getUTCDate() === 1 ? t.replace(/^1 /, '1° ') : t;
};
const al = (d) => { const t = lungo(d); return /^(8|11) /.test(t) ? `l'${t}` : `il ${t}`; };
const quantiAnni = (n) => `${new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1 }).format(n)} ${n === 1 ? 'anno' : 'anni'}`;

/** Aggiunge mesi di calendario: 31 agosto + 6 mesi = 28 (o 29) febbraio. */
export function aggiungiMesi(d, n) {
  const x = data(d);
  if (!x) return null;
  const a = x.getUTCFullYear(), m = x.getUTCMonth() + n, g = x.getUTCDate();
  const ultimo = new Date(Date.UTC(a, m + 1, 0, 12)).getUTCDate();
  return new Date(Date.UTC(a, m, Math.min(g, ultimo), 12));
}
/** Mesi interi passati tra due date. */
export function mesiPassati(da, a) {
  const x = data(da), y = data(a);
  if (!x || !y || y < x) return 0;
  let m = 0;
  while (aggiungiMesi(x, m + 1) <= y) m += 1;
  return m;
}

// ---------- tasse ----------

/** Imposta lorda IRPEF per scaglioni, senza detrazioni né addizionali. */
export function irpef(reddito) {
  let resto = Math.max(0, reddito), giu = 0, imposta = 0;
  for (const [fino, pct] of CIFRE.irpef) {
    const parte = Math.min(resto, (fino ?? Infinity) - giu);
    imposta += parte * pct / 100;
    resto -= parte; giu = fino ?? giu;
    if (resto <= 0) break;
  }
  return imposta;
}

/** L'aliquota finale del fondo: 15%, meno 0,30 punti per ogni anno dopo il quindicesimo, minimo 9%. */
export function aliquotaFondo(anni) {
  const p = R.prestazioni_tassa;
  return cent(Math.max(p.minima, p.massima - p.riduzione * Math.max(0, Math.floor(anni) - p.dopo)));
}

/** La quota di TFR che matura in un anno: retribuzione / 13,5, meno lo 0,50% per l'INPS. */
export const quotaTfr = (retribuzione) => retribuzione / R.tfr.divisore - retribuzione * R.tfr_trattenuta.percento / 100;

/** La rivalutazione annua del TFR in azienda, in percento: lorda e al netto dell'imposta del 17%. */
export function rivalutazione(inflazione) {
  const lorda = R.tfr.fisso + R.tfr.quota_prezzi / 100 * Math.max(0, inflazione);
  return { lorda, netta: lorda * (1 - R.tfr_tassa_rivalutazione.percento / 100) };
}

/** Il costo medio annuo (ISC, COVIP) per tipo di fondo e anni di permanenza: si usa la durata della tavola uguale o più breve. */
export function iscMedio(tipo, anni) {
  const t = COVIP.isc[tipo];
  if (!t) return null;
  return t[anni >= 35 ? '35' : anni >= 10 ? '10' : anni >= 5 ? '5' : '2'];
}

// ---------- la simulazione ----------

/** Versamenti uguali a fine anno per n anni, al tasso annuo netto indicato (percento). */
export function montante(versamento, anni, tasso) {
  let m = 0;
  for (let k = 0; k < anni; k += 1) m = m * (1 + tasso / 100) + versamento;
  return m;
}

/**
 * Il TFR in azienda: quota annua, rivalutazione di legge, tassazione separata.
 * L'aliquota è quella della liquidazione; l'Agenzia delle Entrate poi la ricalcola.
 */
export function tfrInAzienda({ quota, anni, inflazione }) {
  const riv = rivalutazione(inflazione);
  const lordo = montante(quota, anni, riv.netta);
  const base = quota * anni;
  const reddito = quota * 12; // base / anni × 12
  const aliquota = reddito > 0 ? irpef(reddito) / reddito * 100 : 0;
  const tassa = base * aliquota / 100;
  return { versato: cent(base), rivalutazione: riv, lordo: cent(lordo), aliquota: cent(aliquota), tassa: cent(tassa), netto: cent(lordo - tassa) };
}

/**
 * Il fondo pensione: versamenti annui, rendimento netto di costi e imposta sui rendimenti, tassa finale 15%-9%.
 * @param {{ versamento: number, tassabile?: number, anni: number, rendimento: number }} p tassabile = la parte del versamento dedotta (o TFR)
 */
export function nelFondo({ versamento, tassabile = versamento, anni, rendimento }) {
  const lordo = montante(versamento, anni, rendimento);
  const aliquota = aliquotaFondo(anni);
  const tassa = Math.min(lordo, tassabile * anni) * aliquota / 100;
  return { versato: cent(versamento * anni), lordo: cent(lordo), aliquota, tassa: cent(tassa), netto: cent(lordo - tassa) };
}

/** Il rendimento netto di un fondo a partire da quello lordo scelto dalla persona: meno i costi (ISC), meno l'imposta del 20%. */
export function rendimentoNetto(lordo, isc) {
  const dopoCosti = lordo - isc;
  return dopoCosti > 0 ? dopoCosti * (1 - R.tassa_rendimenti.percento / 100) : dopoCosti;
}

/** Il rendimento netto annuo del fondo che dà lo stesso importo netto del TFR in azienda. */
export function pareggio({ quota, anni, inflazione }) {
  const obiettivo = tfrInAzienda({ quota, anni, inflazione }).netto;
  if (anni < 2) return null; // con un solo versamento a fine anno il rendimento non conta
  let a = -30, b = 30;
  for (let k = 0; k < 60; k += 1) {
    const m = (a + b) / 2;
    if (nelFondo({ versamento: quota, anni, rendimento: m }).netto < obiettivo) a = m; else b = m;
  }
  return cent((a + b) / 2);
}

/** I contributi in più, oltre al TFR: quanto mette il datore, quanto metti tu, quanto risparmi di IRPEF. */
export function contributi({ retribuzione, mio = 0, datore = 0, imponibile = null }) {
  const tuo = retribuzione * mio / 100, suo = retribuzione * datore / 100;
  const reddito = imponibile ?? retribuzione * (1 - CIFRE.contributo_inps_lavoratore / 100);
  const spazio = Math.max(0, CIFRE.deducibile - suo);
  const dedotto = Math.min(tuo, spazio);
  const risparmio = irpef(reddito) - irpef(Math.max(0, reddito - dedotto));
  return { tuo: cent(tuo), datore: cent(suo), dedotto: cent(dedotto), tassabile: cent(Math.min(suo, CIFRE.deducibile) + dedotto), risparmio: cent(risparmio), costo: cent(tuo - risparmio), oltreTetto: tuo + suo > CIFRE.deducibile + 0.005 };
}

/**
 * Lo stesso TFR in azienda e nel fondo, e poi il fondo con i contributi.
 * @param {{ retribuzione, anni, inflazione, rendimento: number|null, mio?, datore?, imponibile? }} p
 *   rendimento: annuo, già al netto di costi e imposta sui rendimenti (percento); null = solo TFR in azienda e pareggio
 */
export function confronta({ retribuzione, anni, inflazione, rendimento = null, mio = 0, datore = 0, imponibile = null }) {
  const n = Math.max(1, Math.round(anni));
  const quota = quotaTfr(retribuzione);
  const azienda = tfrInAzienda({ quota, anni: n, inflazione });
  const c = contributi({ retribuzione, mio, datore, imponibile });
  const e = { anni: n, quota: cent(quota), inflazione, rendimento, azienda, contributi: c, pareggio: pareggio({ quota, anni: n, inflazione }), fondo: null, fondoConContributi: null, differenza: null };
  if (rendimento === null) return e;
  e.fondo = nelFondo({ versamento: quota, anni: n, rendimento });
  e.differenza = cent(e.fondo.netto - azienda.netto);
  if (c.tuo > 0 || c.datore > 0) {
    e.fondoConContributi = nelFondo({ versamento: quota + c.tuo + c.datore, tassabile: quota + c.tassabile, anni: n, rendimento });
    e.costoTuo = cent(c.costo * n);
  }
  return e;
}

/** Il risultato se si ripetesse il rendimento medio di dieci anni di ogni tipo di linea (COVIP, 2014-2024). In ordine di tipo, non di risultato. */
export function linee({ retribuzione, anni, mio = 0, datore = 0, imponibile = null }) {
  const n = Math.max(1, Math.round(anni)), quota = quotaTfr(retribuzione), c = contributi({ retribuzione, mio, datore, imponibile });
  const chiavi = COVIP.colonne;
  return COVIP.rendimenti.map((r, i) => {
    const x = Object.fromEntries(chiavi.map((k, j) => [k, r[j]]));
    return { ordine: i, ...x, solo: nelFondo({ versamento: quota, anni: n, rendimento: x.r10 }).netto,
      conContributi: c.tuo || c.datore ? nelFondo({ versamento: quota + c.tuo + c.datore, tassabile: quota + c.tassabile, anni: n, rendimento: x.r10 }).netto : null };
  });
}

// ---------- la scelta e il termine ----------

/**
 * Quale regola vale, entro quando scegliere e cosa succede con il silenzio.
 * regime: 'nuovo' (assunti dal 1/7/2026), 'vecchio' (fino al 30/6/2026), 'fuori' (domestici e pubblici), 'dato'.
 * esito: 'termine' (c'è un termine e il silenzio ha effetto), 'azienda' (il silenzio lascia il TFR in azienda), 'verifica', 'dato', 'fuori'.
 */
export function scelta(r, oggi) {
  if (r.settore === 'domestico' || r.settore === 'pubblico') return { regime: 'fuori', esito: 'fuori', settore: r.settore };
  if (!r.settore) return { regime: 'dato', esito: 'dato', manca: 'settore' };
  const a = data(r.data_assunzione);
  if (!a) return { regime: 'dato', esito: 'dato', manca: 'data_assunzione' };
  const nuovo = iso(a) >= R.adesione_automatica.dal;
  const base = { regime: nuovo ? 'nuovo' : 'vecchio', assunzione: iso(a), modulo: nuovo ? 'TFR3' : iso(a) >= '2007-01-01' ? 'TFR2' : 'TFR1' };
  const prima = vero(r.prima_assunzione) ? true : falso(r.prima_assunzione) ? false : null;
  if (prima === null) return { ...base, esito: 'dato', manca: 'prima_assunzione' };
  if (nuovo) {
    if (vero(r.contratto_breve)) return { ...base, prima, esito: 'azienda', motivo: 'breve' };
    if (!prima) {
      if (!r.fondo_attivo) return { ...base, prima, esito: 'dato', manca: 'fondo_attivo' };
      if (r.fondo_attivo !== 'si_tfr') return { ...base, prima, esito: 'azienda', motivo: r.fondo_attivo };
    }
    const termine = aggiungiGiorni(a, R.rinuncia.giorni);
    return { ...base, prima, esito: 'termine', termine: iso(termine), scaduto: termine < oggi };
  }
  if (!prima) return { ...base, prima, esito: 'verifica' };
  const termine = aggiungiMesi(a, R.regime_prima.mesi);
  return { ...base, prima, esito: 'termine', termine: iso(termine), scaduto: termine < oggi };
}

// ---------- l'esito ----------

const fonte = (id) => (R[id] ? { id, titolo: R[id].norma.titolo, url: R[id].norma.url } : null);
const unici = (lista) => [...new Map(lista.filter((f) => f?.url).map((f) => [f.titolo + f.url, f])).values()];
export const NON_CONSULENZA = 'I rendimenti passati non garantiscono quelli futuri: possono essere più bassi o negativi. Questo strumento informa e fa i conti, non è consulenza finanziaria e non consiglia un fondo.';

/**
 * Valuta la situazione.
 * @param {object} r risposte: obiettivo, settore, data_assunzione, prima_assunzione, fondo_attivo, contratto_breve, decisione, fondo_contratto,
 *   retribuzione, imponibile, anni, inflazione, contributo_mio, contributo_datore, scenario, tipo_fondo, linea, rendimento, isc,
 *   motivo, anni_fondo, posizione, data_fine_lavoro, anni_alla_vecchiaia, anni_contributi,
 *   perche_trasferisci, data_adesione, data_richiesta, problema, data_reclamo, risposta
 * @param {{ oggi?: string }} opzioni
 */
export function valutaTfr(r = {}, { oggi: o } = {}) {
  const oggi = o ? data(o) : oggiDi();
  const e = { obiettivo: r.obiettivo || null, verdetto: null, numeri: [], scelta: null, confronto: null, linee: null, costi: null, voci: [], scadenze: [], passi: [], fonti: [], documento: null, rimandi: [], avvertenze: [] };
  const voce = (esito, titolo, spiegazione, dato) => e.voci.push(dato ? { esito, titolo, spiegazione, dato } : { esito, titolo, spiegazione });
  const scad = (d, titolo, t) => d && e.scadenze.push({ data: iso(data(d)), titolo, testo: t, scaduta: data(d) < oggi, giorniMancanti: Math.max(0, giorniTra(oggi, data(d))) });
  const usa = (...ids) => e.fonti.push(...ids.map(fonte));
  const casi = { scelta: casoScelta, confronto: casoConfronto, soldi: casoSoldi, trasferimento: casoTrasferimento, problema: casoProblema };
  if (!casi[r.obiettivo]) {
    e.verdetto = { tono: 'dato', titolo: 'Dimmi cosa ti serve', testo: 'Il termine per scegliere, i conti tra azienda e fondo, i soldi prima della pensione, il cambio di fondo o un problema con il fondo o con il datore.' };
    voce('dato', 'Cosa vuoi fare?', 'Scegli una voce: compaiono solo le domande che servono.', 'obiettivo');
    usa('adesione_automatica', 'rinuncia');
  } else casi[r.obiettivo]({ r, e, oggi, voce, scad, usa });
  e.fonti = unici(e.fonti);
  e.scadenze.sort((a, b) => a.data.localeCompare(b.data));
  return e;
}

const IL_FONDO = (r) => (falso(r.fondo_contratto) ? 'al fondo residuale indicato dalla legge, con il solo TFR' : 'al fondo pensione del tuo contratto');

function casoScelta({ r, e, oggi, voce, scad, usa }) {
  const s = scelta(r, oggi);
  e.scelta = s;
  const dec = r.decisione;
  const ral = pos(r.retribuzione), cd = pos(r.contributo_datore);
  e.rimandi.push({ titolo: 'Lavoro: i tuoi diritti', url: '../lavoro/', testo: 'Il TFR che non arriva alla fine del rapporto e l\'anticipo del TFR rimasto in azienda.' });

  if (s.esito === 'fuori') {
    e.verdetto = s.settore === 'domestico'
      ? { tono: 'no', titolo: 'Per colf e badanti l\'adesione automatica non c\'è', testo: 'Il TFR resta al datore di lavoro, che lo paga alla fine del rapporto. Puoi aderire a un fondo per conto tuo.' }
      : { tono: 'no', titolo: 'Per i dipendenti pubblici valgono altre regole', testo: 'Il termine di 60 giorni non ti riguarda: adesione e silenzio-assenso sono scritti negli accordi del tuo comparto. Chiedi all\'ufficio del personale e al fondo del comparto.' };
    usa(s.settore === 'domestico' ? 'adesione_automatica' : 'direttive');
    if (s.settore === 'domestico') e.rimandi.unshift({ titolo: 'Colf, badanti e baby sitter', url: '../colf-badanti/', testo: 'Il calcolo del TFR nel lavoro domestico.' });
    return;
  }
  if (s.esito === 'dato') {
    const t = { settore: ['Che lavoro fai?', 'Lavoratori domestici e dipendenti pubblici hanno regole diverse.'], data_assunzione: ['Quando sei stato assunto?', 'Da quel giorno partono i 60 giorni; per chi è stato assunto entro il 30 giugno 2026 i mesi sono sei.'], prima_assunzione: ['È il tuo primo lavoro da dipendente?', 'L\'adesione automatica riguarda soprattutto chi è assunto per la prima volta.'], fondo_attivo: ['Hai già un fondo pensione?', 'Se cambi lavoro, l\'automatismo scatta solo se a un fondo versi già il TFR.'] }[s.manca];
    voce('dato', t[0], t[1], s.manca);
    e.verdetto = { tono: 'dato', titolo: 'Manca una risposta', testo: s.regime === 'nuovo' ? 'Sei stato assunto con le regole nuove, in vigore dal 1° luglio 2026.' : 'Con la data di assunzione calcolo entro quando puoi scegliere e cosa succede se non dici niente.' };
    usa('adesione_automatica', 'rinuncia', 'regime_prima');
    return;
  }

  const nuovo = s.regime === 'nuovo';
  // quanto vale il contributo del datore
  if (ral && cd) {
    const c = contributi({ retribuzione: ral, datore: cd, mio: pos(r.contributo_mio) || 0, imponibile: pos(r.imponibile) });
    e.numeri.push(['Il contributo del datore', `${fmtEur(c.datore)} l'anno`, dec === 'azienda' ? 'è quello che non ricevi se resti fuori dal fondo' : `${fmtPct(cd)} di ${fmtEur(ral)}`]);
    if (c.tuo) e.numeri.push(['Il tuo contributo', `${fmtEur(c.tuo)} l'anno`, `ti costa circa ${fmtEur(c.costo)}: il resto è IRPEF che non paghi`]);
  }
  if (ral) e.numeri.push(['Il TFR di un anno', fmtEur(quotaTfr(ral)), 'retribuzione diviso 13,5, meno lo 0,50% per l\'INPS']);
  const contributoPerso = () => {
    usa('contributo_datore');
    if (falso(r.fondo_contratto)) voce('no', 'Nessun contributo del datore previsto', 'Se il contratto non prevede un fondo, il datore non è tenuto a versare un contributo: va solo il TFR.');
    else voce('forse', cd && ral ? `Fuori dal fondo non ricevi ${fmtEur(ral * cd / 100)} l'anno dal datore` : 'Fuori dal fondo perdi il contributo del datore', 'Se il contratto lo prevede, il datore lo versa a chi aderisce al fondo; di solito devi versare anche il tuo. Chiedi se puoi aderire con i soli contributi e tenere il TFR in azienda.');
  };

  if (s.esito === 'azienda') {
    usa(nuovo && s.motivo !== 'breve' ? 'non_prima' : 'direttive', 'tfr', 'modulo');
    e.verdetto = { tono: 'no', titolo: 'Nessuna adesione automatica: il TFR resta in azienda', testo: { breve: 'Con un contratto a termine più breve di 60 giorni l\'automatismo non scatta.', no: 'Non hai un fondo pensione: se cambi lavoro il silenzio non ti iscrive a nessun fondo.', si_contributi: 'Al tuo fondo versi solo contributi, non il TFR: il silenzio non sposta il TFR.', riscattato: 'Hai riscattato tutta la posizione: per la legge è come non avere un fondo.' }[s.motivo] };
    voce('si', 'Puoi aderire quando vuoi', 'Chi ha il TFR in azienda può in ogni momento destinare al fondo il TFR futuro.');
    if (s.motivo !== 'breve') voce('forse', 'Il datore ti chiede comunque una dichiarazione', 'All\'assunzione deve chiederti se sei iscritto a un fondo con il TFR: rispondi per iscritto e tieni una copia.');
    contributoPerso();
    e.documento = { tipo: 'richiesta_datore' };
  } else if (s.esito === 'verifica') {
    usa('regime_prima', 'contributo_datore', 'modulo', 'trasferimento');
    e.verdetto = { tono: 'forse', titolo: 'Conta la scelta che hai già fatto', testo: 'Sei stato assunto entro il 30 giugno 2026 e non era il tuo primo lavoro: i 60 giorni nuovi non ti riguardano. Chiedi al datore dove va oggi il tuo TFR.' };
    voce('forse', 'Guarda la busta paga', 'Se c\'è la voce «TFR a fondo pensione», il TFR va al fondo. Se trovi solo il TFR accantonato o versato al Fondo di Tesoreria dell\'INPS, hai il TFR in azienda.');
    voce('si', 'Se il TFR è in azienda puoi aderire quando vuoi', 'La scelta di lasciarlo in azienda si può cambiare; vale per il TFR futuro.');
    contributoPerso();
    e.documento = { tipo: 'richiesta_datore' };
  } else {
    usa(...(nuovo ? [s.prima ? 'adesione_automatica' : 'non_prima', 'rinuncia', 'decorrenza', 'informativa', 'direttive', 'linea_automatica', 'modulo'] : ['regime_prima', 'modulo', 'direttive']));
    const g = giorniTra(oggi, data(s.termine));
    scad(s.termine, nuovo ? 'Ultimo giorno per consegnare la scelta sul TFR' : 'Ultimo giorno per scegliere dove va il TFR', nuovo ? '60 giorni dall\'assunzione: la dichiarazione deve arrivare al datore entro questo giorno. Le sospensioni del lavoro non allungano il termine.' : 'Sei mesi dall\'assunzione (regole valide per gli assunti fino al 30 giugno 2026).');
    if (dec === 'azienda' || dec === 'altro_fondo' || dec === 'fondo_contratto') {
      const fatto = s.scaduto;
      const T = { azienda: 'lasciare il TFR in azienda', altro_fondo: 'mandare il TFR a un fondo scelto da te', fondo_contratto: 'aderire al fondo del contratto' }[dec];
      if (dec === 'azienda' && nuovo && !s.prima) {
        e.verdetto = { tono: 'no', titolo: 'Hai già un fondo con il TFR: puoi scegliere quale, non tornare in azienda', testo: `Entro ${al(s.termine)} puoi indicare a quale fondo mandare il TFR del nuovo lavoro. Se non lo fai va ${IL_FONDO(r)}.` };
        voce('no', 'Il modulo TFR3 non prevede il ritorno in azienda', 'Per chi ha già un fondo con il TFR, la legge parla solo di scelta tra fondi. Se pensi che il tuo caso sia diverso, chiedi al fondo.');
      } else if (fatto && nuovo) {
        e.verdetto = { tono: 'forse', titolo: `I 60 giorni sono finiti ${al(s.termine)}`, testo: `Se la tua scelta di ${T} è arrivata al datore entro quel giorno, vale. Se non l'hai consegnata, l'adesione automatica è scattata ${IL_FONDO(r)}.` };
        voce('dato', 'Hai la copia della dichiarazione?', 'Il datore deve conservarla e darti una copia: è la tua prova.');
      } else if (fatto) {
        e.verdetto = { tono: 'forse', titolo: `I sei mesi sono finiti ${al(s.termine)}`, testo: `Vale la scelta consegnata entro quel giorno. Se non hai detto niente, il TFR va ${IL_FONDO(r)}, nella linea garantita.` };
      } else {
        e.verdetto = { tono: 'si', titolo: `Puoi ${T}: consegna il modulo entro ${al(s.termine)}`, testo: `${g === 0 ? 'È oggi.' : g === 1 ? 'Manca 1 giorno.' : `Mancano ${g} giorni.`} Conta il giorno in cui il datore riceve il modulo ${s.modulo}, non quello in cui lo firmi.` };
      }
      if (dec === 'azienda') { contributoPerso(); if (s.prima) voce('si', 'Puoi cambiare idea più avanti', 'Chi lascia il TFR in azienda può poi versare al fondo il TFR futuro. Il percorso inverso la legge non lo prevede.'); }
      if (dec === 'altro_fondo') { usa('contributo_datore', 'trasferimento'); voce('forse', 'Il contributo del datore può non seguirti', 'Se scegli subito un fondo diverso da quello del contratto, il contributo del datore arriva solo nei limiti scritti nel contratto. Dopo due anni nel fondo, se trasferisci la posizione, dal 31 ottobre 2026 ne hai diritto per legge.'); }
      if (dec === 'fondo_contratto') { usa('contributo_datore'); voce('forse', 'Guarda quanto versi e in quale linea', nuovo ? 'Con l\'adesione al fondo del contratto ci vanno il TFR, il contributo del datore e il tuo. Puoi scegliere una linea diversa da quella automatica.' : 'Con il solo TFR il datore non è obbligato a versare il suo contributo: di solito lo aggiunge se versi anche il tuo.'); }
      e.documento = fatto || (dec === 'azienda' && nuovo && !s.prima) ? { tipo: 'richiesta_datore' } : { tipo: 'comunica_scelta', decisione: dec, modulo: s.modulo };
    } else if (!s.scaduto) {
      e.verdetto = { tono: 'forse', titolo: `Hai tempo fino ${/^l'/.test(al(s.termine)) ? 'al' + al(s.termine) : al(s.termine).replace(/^il /, 'al ')}`, testo: nuovo ? `${g === 0 ? 'È oggi.' : g === 1 ? 'Manca 1 giorno.' : `Mancano ${g} giorni.`} Se non dici niente il TFR va ${IL_FONDO(r)}${falso(r.fondo_contratto) ? '' : ', con il contributo del datore e il tuo'}, dal giorno dell'assunzione.` : `Se non dici niente, dal mese dopo il TFR va ${IL_FONDO(r)}, nella linea garantita e senza contributi.` };
      voce('dato', 'Hai già un\'idea?', 'Puoi lasciare il TFR in azienda, scegliere il fondo del contratto o un altro fondo. Se me lo dici, preparo la lettera che accompagna il modulo.', 'decisione');
      e.documento = { tipo: 'richiesta_datore' };
    } else {
      e.verdetto = nuovo
        ? { tono: 'forse', titolo: `Dopo ${al(s.termine)} l'adesione automatica è scattata`, testo: `Se non hai consegnato una rinuncia, il TFR va ${IL_FONDO(r)}${falso(r.fondo_contratto) ? '' : ', con il contributo del datore e il tuo'}, dal giorno dell'assunzione. Il fondo deve scriverti per dirti in quale linea sono i soldi.` }
        : { tono: 'forse', titolo: `I sei mesi sono finiti ${al(s.termine)}`, testo: `Se non hai scelto, dal mese dopo il TFR va ${IL_FONDO(r)}, nella linea garantita. Puoi cambiare linea e, dopo due anni, cambiare fondo.` };
      voce('forse', 'Il TFR già versato resta nel fondo', 'La legge permette di passare dall\'azienda al fondo, non il contrario. Puoi cambiare linea e, dopo due anni, fondo.');
      if (!nuovo) voce('forse', 'Con il solo TFR manca il contributo del datore', 'L\'adesione per silenzio comprendeva solo il TFR. Se il contratto lo prevede, il datore aggiunge il suo contributo quando versi anche il tuo.');
      usa('trasferimento', 'contributo_datore');
      e.documento = { tipo: 'richiesta_datore' };
    }
    if (nuovo && ral !== null && ral < ASSEGNO_SOCIALE_ANNO) { usa('contributo_basso'); voce('si', 'Puoi non versare il tuo contributo', `La retribuzione è sotto l'assegno sociale annuo (${fmtEur(ASSEGNO_SOCIALE_ANNO)} nel ${CIFRE.anno}): puoi dichiarare entro i 60 giorni che non vuoi versarlo.`); }
    if (nuovo && s.prima && r.contratto_breve === undefined) voce('dato', 'Hai un contratto a termine più breve di 60 giorni?', 'In quel caso l\'adesione automatica non scatta.', 'contratto_breve');
  }
  if (r.fondo_contratto === undefined || r.fondo_contratto === 'non_so') voce('dato', 'Il tuo contratto ha un fondo pensione?', 'Lo dice il contratto collettivo scritto in busta paga o nella lettera di assunzione. Il datore deve informarti.', 'fondo_contratto');
  if (cd === null && !falso(r.fondo_contratto)) voce('dato', 'Quanto versa il datore a chi aderisce?', 'È una percentuale della retribuzione scritta nel contratto collettivo e nella nota informativa del fondo.', 'contributo_datore');
  e.passi.push(
    { titolo: 'Chiedi le informazioni per iscritto', testo: 'Quale fondo prevede il contratto, quanto versa il datore, quanto versi tu, quale linea usa il fondo per le adesioni automatiche.' },
    { titolo: 'Leggi i documenti del fondo', testo: 'Nella nota informativa trovi costi, linee e rendimenti passati; la scheda dei costi usa lo stesso indicatore (ISC) per tutti i fondi.' },
    { titolo: 'Fai i conti con i tuoi numeri', testo: 'Scegli «Fare i conti» all\'inizio: confronto il TFR in azienda e nel fondo con le ipotesi che decidi tu.' },
    { titolo: `Consegna il modulo ${s.modulo} e tieni la copia`, testo: 'A mano con firma e data per ricevuta, per PEC o per raccomandata. Il datore deve conservarlo e dartene una copia.' },
  );
}

function casoConfronto({ r, e, voce, usa }) {
  usa('tfr', 'tfr_trattenuta', 'tfr_tassa_rivalutazione', 'tfr_tassa', 'irpef', 'prestazioni_tassa', 'tassa_rendimenti', 'deducibilita', 'contributo_datore', 'prestazioni');
  e.fonti.push(COVIP.fonte, ...COVIP.aggiornamento_2025.fonti, CIFRE.fonti.contributo_inps);
  e.rimandi.push(
    { titolo: 'Il 730 senza perdere soldi', url: '../dichiarazione/', testo: 'Come dedurre i contributi al fondo pensione e recuperare l\'IRPEF.' },
    { titolo: 'Quando vado in pensione?', url: '../pensione/', testo: 'Per sapere quanti anni mancano.' },
  );
  e.avvertenze.push(NON_CONSULENZA);
  const ral = pos(r.retribuzione), anni = pos(r.anni);
  if (!ral || !anni) {
    if (!ral) voce('dato', 'Qual è la tua retribuzione annua lorda?', 'Da lì calcolo la quota di TFR.', 'retribuzione');
    if (!anni) voce('dato', 'Tra quanti anni vuoi fare il confronto?', 'Di solito gli anni che mancano alla pensione, o alla fine del lavoro.', 'anni');
    e.verdetto = { tono: 'dato', titolo: 'Servono retribuzione e anni', testo: 'Con questi due numeri calcolo quanto diventa il TFR in azienda e quanto dovrebbe rendere il fondo per fare lo stesso.' };
    return;
  }
  const inflScelta = num(r.inflazione);
  const inflazione = inflScelta ?? COVIP.inflazione.r10;
  const mio = pos(r.contributo_mio) || 0, datore = pos(r.contributo_datore) || 0;
  const n = Math.min(50, Math.max(1, Math.round(anni)));
  const p = { retribuzione: ral, anni: n, inflazione, mio, datore, imponibile: pos(r.imponibile) };

  // il rendimento: scelto dalla persona (lordo) o media passata di una linea (già netta)
  let rendimento = null, come = null;
  if (r.scenario === 'mio') {
    const lordo = num(r.rendimento), isc = pos(r.isc) ?? iscMedio(r.tipo_fondo, n);
    if (lordo === null) voce('dato', 'Che rendimento annuo vuoi provare?', 'Scrivi un\'ipotesi prima dei costi e delle tasse: lo strumento non ne propone una.', 'rendimento');
    else if (isc === null) voce('dato', 'Che tipo di fondo vuoi provare?', 'Serve per togliere i costi medi. In alternativa scrivi l\'ISC del tuo fondo.', 'tipo_fondo');
    else {
      rendimento = rendimentoNetto(lordo, isc);
      come = `${fmtPct(lordo)} l'anno scelto da te, meno ${fmtPct(isc)} di costi${pos(r.isc) !== null ? '' : ' medi'} e il 20% di imposta sui rendimenti: ${fmtPct(rendimento)} netto`;
      e.costi = Object.keys(TIPI).map((t) => { const c = iscMedio(t, n); return { tipo: t, isc: c, netto: nelFondo({ versamento: quotaTfr(ral), anni: n, rendimento: rendimentoNetto(lordo, c) }).netto }; });
    }
  } else if (r.scenario === 'medie') {
    const l = COVIP.rendimenti.find((x) => x[0] === r.tipo_fondo && x[1] === r.linea);
    if (!r.tipo_fondo) voce('dato', 'Che tipo di fondo?', 'Fondo del contratto, fondo aperto o PIP: hanno medie e costi diversi.', 'tipo_fondo');
    else if (!r.linea) voce('dato', 'Quale tipo di linea?', 'Garantita, obbligazionaria, bilanciata o azionaria.', 'linea');
    else if (!l) voce('no', 'Questa combinazione non c\'è nella tavola COVIP', 'Per i PIP la COVIP non pubblica la linea obbligazionaria mista: scegline un\'altra.');
    else { rendimento = l[5]; come = `${fmtPct(l[5])} l'anno: è la media di questo tipo di linea ${COVIP.periodo}, già al netto di costi e imposta sui rendimenti`; }
  } else voce('dato', 'Che rendimento uso per il fondo?', 'Puoi scrivere un\'ipotesi tua o usare le medie passate della COVIP. Intanto guarda la tabella qui sotto.', 'scenario');

  const c = confronta({ ...p, rendimento });
  e.confronto = { ...c, come, inflazioneScelta: inflScelta !== null };
  e.linee = linee(p);
  e.numeri.push(['Il TFR di un anno', fmtEur(c.quota), 'retribuzione diviso 13,5, meno lo 0,50% per l\'INPS']);
  e.numeri.push([`In azienda, dopo ${quantiAnni(n)}`, fmtEur(c.azienda.netto), `netto; la tassa è circa ${ilPct(c.azienda.aliquota, 1)}`]);
  if (c.fondo) e.numeri.push([`Nel fondo, dopo ${quantiAnni(n)}`, fmtEur(c.fondo.netto), `netto, solo TFR; la tassa è ${ilPct(c.fondo.aliquota, 1)}`]);
  if (c.pareggio !== null) e.numeri.push(['Rendimento di pareggio', `${fmtPct(c.pareggio)} l'anno`, 'netto: con questo rendimento i due importi sono uguali']);
  if (c.contributi.datore) e.numeri.push(['Versa il datore', `${fmtEur(c.contributi.datore * n)}`, `in ${quantiAnni(n)}, solo se aderisci`]);
  if (c.fondoConContributi) e.numeri.push(['Nel fondo, con i contributi', fmtEur(c.fondoConContributi.netto), c.costoTuo ? `netto; a te i contributi costano circa ${fmtEur(c.costoTuo)} in tutto, dopo il risparmio IRPEF` : 'netto']);

  if (c.fondo) {
    const d = c.differenza;
    e.verdetto = { tono: 'neutro', titolo: `Stesso TFR: ${fmtEur(c.azienda.netto)} in azienda, ${fmtEur(c.fondo.netto)} nel fondo`, testo: `${Math.abs(d) < 1 ? 'Con queste ipotesi i due importi sono uguali.' : `Con queste ipotesi ${d > 0 ? 'il fondo dà' : 'l\'azienda dà'} ${fmtEur(Math.abs(d))} in più.`} ${c.pareggio !== null ? `Il risultato si ribalta se il fondo rende ${d > 0 ? 'meno' : 'più'} ${delPct(c.pareggio)} netto l'anno. ` : ''}Cambia le ipotesi e guarda cosa succede.` };
  } else e.verdetto = { tono: 'neutro', titolo: `In azienda il TFR diventa circa ${fmtEur(c.azienda.netto)} netti`, testo: `Sono ${quantiAnni(n)} di TFR con i prezzi che salgono ${delPct(inflazione)} l'anno.${c.pareggio !== null ? ` Per fare lo stesso, il fondo dovrebbe rendere ${ilPct(c.pareggio)} l'anno, già tolti costi e tasse sui rendimenti.` : ''}` };

  voce(inflScelta === null ? 'forse' : 'si', `Prezzi: più ${fmtPct(inflazione)} l'anno`, inflScelta === null ? `È la media ${COVIP.periodo}. Se i prezzi salgono di più, il TFR in azienda cresce di più: prova un altro numero.` : `Il TFR in azienda cresce ${delPct(c.azienda.rivalutazione.lorda)} l'anno, ${fmtPct(c.azienda.rivalutazione.netta)} dopo l'imposta del 17%.`);
  voce('forse', 'In azienda non perdi mai, nel fondo può succedere', 'La rivalutazione del TFR è fissata dalla legge e non può essere negativa, ma se i prezzi salgono più di circa il 3,3% l\'anno cresce meno dei prezzi. Il valore del fondo segue i mercati: può scendere, anche poco prima della pensione.');
  voce('forse', 'I soldi arrivano in momenti diversi', 'Il TFR in azienda lo prendi alla fine di ogni lavoro, tutto insieme. Il fondo resta fino alla pensione: lì in capitale puoi prendere al massimo metà, salvo somme piccole.');
  if (!datore) voce('dato', 'Quanto versa il datore se aderisci?', 'Può essere la differenza più grande, e chi resta fuori dal fondo non la riceve. Lo trovi nel contratto collettivo.', 'contributo_datore');
  if (c.contributi.oltreTetto) voce('forse', `Contributi oltre ${fmtEur(CIFRE.deducibile)} l'anno`, 'La parte oltre il limite non si deduce. Comunicala al fondo entro il 31 dicembre dell\'anno dopo: così non sarà tassata alla fine.');
  voce('forse', 'La tassa sul TFR in azienda è una stima', 'Uso l\'aliquota della liquidazione. Poi l\'Agenzia delle Entrate la ricalcola sui redditi degli ultimi cinque anni: se guadagnavi di più, chiede la differenza.');
  e.avvertenze.push(`Come faccio il conto: retribuzione e contributi sempre uguali, versamenti a fine anno, importi in euro di allora senza togliere l'inflazione, aliquote del ${CIFRE.anno} senza addizionali né detrazioni. Se riscatti per aver perso i requisiti, la tassa del fondo è il 23% e non ${ilPct(aliquotaFondo(n), 1)}.`);
  e.avvertenze.push(COVIP.aggiornamento_2025.testo);
  e.passi.push(
    { titolo: 'Cambia un\'ipotesi per volta', testo: 'Prova un rendimento più basso e uno più alto, e un\'inflazione diversa: conta quanto cambia il risultato, non il numero preciso.' },
    { titolo: 'Cerca il contributo del datore', testo: 'È nel contratto collettivo o nella nota informativa del fondo.' },
    { titolo: 'Confronta i costi', testo: 'Cerca l\'ISC nella scheda dei costi del fondo: è calcolato allo stesso modo per tutti.' },
  );
}

const MOTIVI_SOLDI = ['sanitarie', 'casa', 'altro', 'senza_lavoro', 'cassa_integrazione', 'invalidita', 'cambio', 'pensione_vicina'];

function casoSoldi({ r, e, oggi, voce, scad, usa }) {
  const P = pos(r.posizione), af = pos(r.anni_fondo), m = r.motivo;
  e.rimandi.push({ titolo: 'Lavoro: i tuoi diritti', url: '../lavoro/', testo: 'L\'anticipo del TFR rimasto in azienda ha altre regole e la sua lettera.' });
  e.avvertenze.push('Dal 1° gennaio 2027 le regole sulla tassazione di anticipi e riscatti passano nel nuovo testo unico delle imposte sui redditi (d.lgs. 117/2026, artt. 258 e 259): percentuali, anni e aliquote sono le stesse.');
  if (!MOTIVI_SOLDI.includes(m)) {
    voce('dato', 'Perché ti servono i soldi?', 'Il motivo decide quanto puoi chiedere, quando e con quale tassa.', 'motivo');
    e.verdetto = { tono: 'dato', titolo: 'Dimmi perché ti servono i soldi', testo: 'Salute, casa, altre esigenze, perdita del lavoro o pensione vicina: ogni caso ha la sua regola.' };
    usa('anticipazioni', 'riscatti', 'rita');
    return;
  }
  const tassaBassa = aliquotaFondo(af || 0);
  const massimo = (pct, tassa) => {
    if (P === null) { voce('dato', 'Quanto hai nel fondo?', 'Lo trovi nell\'area riservata o nell\'ultimo prospetto annuale.', 'posizione'); return; }
    const x = P * pct / 100;
    e.numeri.push(['Puoi chiedere al massimo', fmtEur(x), `il ${pct}% di ${fmtEur(P)}`]);
    e.numeri.push(['Tassa, al massimo', fmtEur(x * tassa / 100), `${fmtPct(tassa, 1)}; si paga solo su TFR e contributi dedotti, non sui rendimenti`]);
  };
  const passiFondo = () => e.passi.push(
    { titolo: 'Scarica il modulo del fondo', testo: 'Ogni fondo ha il suo, di solito nell\'area riservata. Allega i documenti che chiede.' },
    { titolo: 'Controlla gli anticipi già presi', testo: 'In tutto non puoi superare il 75% di versamenti e guadagni. Puoi anche rimettere i soldi nel fondo più avanti.' },
    { titolo: 'Se il fondo non risponde', testo: 'Scegli «Il fondo non risponde»: preparo il reclamo. Il fondo ha 45 giorni.' },
  );

  if (['sanitarie', 'casa', 'altro'].includes(m)) {
    usa('anticipazioni', 'prestazioni_tassa', 'intangibile');
    const A = R.anticipazioni, pct = A[m];
    if (m === 'sanitarie') {
      e.verdetto = { tono: 'si', titolo: 'Puoi chiedere fino al 75%, in qualsiasi momento', testo: 'Vale per terapie e interventi straordinari, per situazioni gravissime tue, del coniuge o dei figli, riconosciuti da una struttura pubblica.' };
      voce('forse', 'Serve il riconoscimento della struttura pubblica', 'Chiedilo all\'ASL prima di fare la domanda al fondo.');
      massimo(pct, tassaBassa);
    } else {
      const nome = m === 'casa' ? 'per comprare o ristrutturare la prima casa tua o dei figli' : 'per qualsiasi motivo, senza spiegarlo';
      if (af === null) { voce('dato', 'Da quanti anni sei iscritto a un fondo pensione?', 'Contano tutti i periodi in qualunque fondo, se non hai riscattato tutto.', 'anni_fondo'); e.verdetto = { tono: 'dato', titolo: `Dopo otto anni puoi chiedere fino al ${pct}%`, testo: `${m === 'casa' ? 'Per comprare o ristrutturare la prima casa' : 'Per qualsiasi motivo'}. Dimmi da quanti anni sei iscritto.` }; }
      else if (af >= A.anni) { e.verdetto = { tono: 'si', titolo: `Puoi chiedere fino al ${pct}%`, testo: `Sei iscritto da almeno otto anni: puoi avere un anticipo ${nome}. La tassa è del 23%.` }; massimo(pct, A.tassa); }
      else { e.verdetto = { tono: 'no', titolo: `Servono otto anni di iscrizione: ne hai ${quantiAnni(af).replace(/ ann[io]$/, '')}`, testo: `Dopo otto anni potrai chiedere fino al ${pct}% ${nome}. Prima c'è solo l'anticipo per spese sanitarie gravissime.` }; }
      if (m === 'casa') voce('forse', 'Cosa serve per la casa', 'Per l\'acquisto l\'atto notarile; per i lavori i documenti delle spese. Valgono manutenzione, restauro e ristrutturazione.');
      else voce('si', 'Niente da spiegare', 'Per le «ulteriori esigenze» non devi indicare il motivo, ma il limite è il 30%.');
    }
    passiFondo();
    return;
  }

  if (m === 'invalidita') {
    usa('riscatti', 'riscatti_tassa');
    e.verdetto = { tono: 'si', titolo: 'Puoi riscattare tutto', testo: 'Serve un\'invalidità permanente che riduce la capacità di lavoro a meno di un terzo.' };
    massimo(100, tassaBassa); passiFondo();
    e.rimandi.push({ titolo: 'Disabilità: permessi e agevolazioni', url: '../disabilita/', testo: 'Riconoscimento dell\'invalidità, permessi e aiuti.' });
    return;
  }
  if (m === 'cassa_integrazione') {
    usa('riscatti', 'riscatti_tassa');
    e.verdetto = { tono: 'si', titolo: 'Puoi riscattare metà della posizione', testo: 'Vale quando l\'azienda ricorre alla cassa integrazione, ordinaria o straordinaria, o alla mobilità. Il resto rimane investito.' };
    voce('forse', 'Chiedi al fondo quante ore servono', 'La legge non indica una durata minima della cassa integrazione: guarda il regolamento del fondo.');
    massimo(R.riscatti.parziale, tassaBassa); passiFondo();
    return;
  }
  if (m === 'cambio') {
    usa('riscatti', 'riscatti_tassa', 'trasferimento');
    e.verdetto = { tono: 'forse', titolo: 'Puoi trasferire, lasciare tutto lì o riscattare con la tassa del 23%', testo: 'Se il nuovo lavoro non ti fa più restare in quel fondo, hai tre strade. Se non scegli, la posizione resta investita.' };
    voce('si', 'Trasferire non costa tasse', 'Puoi portare tutto nel fondo del nuovo lavoro, anche prima di due anni, e conservi gli anni già maturati.');
    voce('forse', 'Riscattare costa di più', 'Il riscatto solo per perdita dei requisiti paga il 23%, invece del 15%-9%, e azzera gli anni di partecipazione.');
    massimo(100, R.riscatti_tassa.tassa); passiFondo();
    return;
  }

  const V = pos(r.anni_alla_vecchiaia), AC = pos(r.anni_contributi), T = R.rita;
  const fine = data(r.data_fine_lavoro), mesi = fine ? mesiPassati(fine, oggi) : null;
  const perRita = () => {
    usa('rita');
    if (V === null) { voce('dato', 'Quanti anni mancano alla pensione di vecchiaia?', 'Se non lo sai, usa lo strumento «Quando vado in pensione?».', 'anni_alla_vecchiaia'); return null; }
    const breve = V <= T.anni, lunga = V <= T.anni_inoccupato && mesi !== null && mesi > T.mesi_inoccupato;
    if (lunga) { voce('si', 'RITA: senza lavoro da più di 24 mesi', 'Ti mancano al massimo dieci anni alla pensione di vecchiaia: puoi chiedere la rendita fino a quell\'età.'); return true; }
    if (!breve) { voce('no', 'RITA: manca ancora tempo', `Serve essere a non più di cinque anni dalla pensione di vecchiaia, o a dieci se sei senza lavoro da più di 24 mesi. A te ne mancano ${new Intl.NumberFormat('it-IT').format(V)}.`); return false; }
    if (AC === null) { voce('dato', 'Quanti anni di contributi hai?', 'Per la RITA ne servono almeno 20.', 'anni_contributi'); return null; }
    if (AC < T.contributi) { voce('no', 'RITA: servono 20 anni di contributi', `Ne hai ${new Intl.NumberFormat('it-IT').format(AC)}.`); return false; }
    if (!fine && !vero(r.ha_smesso)) { voce('dato', 'Hai smesso di lavorare?', 'La RITA si può chiedere solo dopo la fine del lavoro.', 'data_fine_lavoro'); return null; }
    voce('si', 'RITA: i requisiti di legge ci sono', 'Hai smesso di lavorare, hai almeno 20 anni di contributi e ti mancano al massimo cinque anni. Chiedi al fondo se servono anche cinque anni di iscrizione.');
    return true;
  };
  if (m === 'pensione_vicina') {
    const ok = perRita();
    usa('prestazioni');
    e.rimandi.push({ titolo: 'Quando vado in pensione?', url: '../pensione/', testo: 'La data della pensione di vecchiaia e le altre strade.' });
    e.verdetto = ok ? { tono: 'si', titolo: 'Puoi chiedere la RITA', testo: 'È una rendita a rate fino all\'età della pensione di vecchiaia, con tutta la posizione o con una parte.' }
      : ok === false ? { tono: 'no', titolo: 'Per ora la RITA non si può chiedere', testo: 'Con i dati che hai scritto mancano i requisiti. Restano gli anticipi e, alla pensione, la prestazione del fondo.' }
        : { tono: 'dato', titolo: 'Vediamo se puoi chiedere la RITA', testo: 'È una rendita a rate che accompagna alla pensione di vecchiaia. Manca una risposta.' };
    if (ok && P !== null && V) {
      const lordo = P / (V * 12);
      e.numeri.push(['Rata al mese, all\'incirca', fmtEur(lordo), `lorda, se usi tutta la posizione per ${quantiAnni(V)}, senza contare i rendimenti`], ['Tassa, al massimo', fmtPct(tassaBassa, 1), 'solo su TFR e contributi dedotti']);
    } else if (ok && P === null) voce('dato', 'Quanto hai nel fondo?', 'Serve per stimare la rata.', 'posizione');
    passiFondo();
    return;
  }
  // senza lavoro
  usa('riscatti', 'riscatti_tassa');
  e.rimandi.push({ titolo: 'NASpI: quanto e per quanto', url: '../naspi/', testo: 'L\'indennità di disoccupazione: importo, durata e termine per chiederla.' });
  const Q = R.riscatti;
  if (mesi === null) {
    voce('dato', 'Quando è finito il lavoro?', 'I mesi senza lavoro decidono quanto puoi riscattare.', 'data_fine_lavoro');
    e.verdetto = { tono: 'dato', titolo: 'Dipende da quanto sei senza lavoro', testo: 'Da 12 a 48 mesi puoi riscattare metà; oltre 48 mesi tutto.' };
  } else {
    const d12 = aggiungiMesi(fine, Q.mesi_parziale), d48 = aggiungiMesi(fine, Q.mesi_totale);
    e.numeri.push(['Mesi senza lavoro', String(mesi), `dal ${lungo(fine)}`]);
    const oltre48 = oggi > d48;
    if (oltre48) { e.verdetto = { tono: 'si', titolo: 'Puoi riscattare tutta la posizione', testo: 'Sei senza lavoro da più di 48 mesi. Puoi anche lasciarla investita.' }; massimo(100, tassaBassa); }
    else if (mesi >= Q.mesi_parziale) { e.verdetto = { tono: 'si', titolo: 'Puoi riscattare metà della posizione', testo: `Sei senza lavoro da almeno 12 mesi. Tutto il resto potrai chiederlo dopo ${al(d48)}, se sarai ancora senza lavoro.` }; massimo(Q.parziale, tassaBassa); scad(aggiungiGiorni(d48, 1), 'Puoi riscattare tutto', 'Più di 48 mesi senza lavoro.'); }
    else {
      e.verdetto = { tono: 'no', titolo: `Per il riscatto di metà devi aspettare ${al(d12)}`, testo: 'Servono 12 mesi senza lavoro. Intanto la posizione resta nel fondo e continua a essere investita, senza che tu faccia niente.' };
      scad(d12, 'Puoi riscattare metà della posizione', '12 mesi senza lavoro.');
      voce('forse', 'Riscatto subito, con la tassa del 23%', 'Se perdendo il lavoro perdi anche i requisiti per stare in quel fondo, puoi chiedere tutto subito, ma la tassa è del 23% e gli anni di iscrizione si azzerano. Chiedi al fondo se è il tuo caso.');
    }
    voce('si', 'Restano anche gli anticipi', 'Dopo otto anni di iscrizione puoi chiedere il 30% senza spiegare il motivo, con la tassa del 23%.');
    usa('anticipazioni');
    if (V !== null) perRita();
  }
  if (af === null) voce('dato', 'Da quanti anni sei iscritto a un fondo pensione?', 'Dopo il quindicesimo anno la tassa scende.', 'anni_fondo');
  passiFondo();
}

function casoTrasferimento({ r, e, oggi, voce, scad, usa }) {
  usa('trasferimento', 'contributo_datore', 'prestazioni_tassa');
  const cambio = r.perche_trasferisci === 'cambio_lavoro';
  const ad = data(r.data_adesione), dr = data(r.data_richiesta), T = R.trasferimento;
  const dal = ad ? aggiungiMesi(ad, T.anni * 12) : null;
  const puo = cambio ? true : dal ? dal <= oggi : null;
  if (dr) {
    const entro = aggiungiMesi(dr, T.mesi);
    scad(entro, 'Il fondo deve aver chiuso il trasferimento', 'Sei mesi dalla richiesta: è il termine massimo di legge.');
    const tardi = entro < oggi;
    e.verdetto = tardi ? { tono: 'si', titolo: `Il fondo doveva finire entro ${al(entro)}`, testo: 'Sono passati più di sei mesi dalla richiesta: puoi mandare un reclamo scritto. Il fondo ha 45 giorni per rispondere.' } : { tono: 'forse', titolo: `Il fondo ha tempo fino ${al(entro).replace(/^il /, 'al ').replace(/^l'/, 'all\'')}`, testo: 'Sei mesi è il massimo: chiedi a che punto è la pratica. Intanto i soldi restano investiti.' };
    if (tardi) { usa('reclamo', 'esposto'); e.documento = { tipo: 'reclamo', motivo: 'trasferimento', termine: iso(entro) }; }
  } else if (puo === null) {
    voce('dato', 'Quando hai aderito al fondo?', 'Dopo due anni puoi trasferire senza dare spiegazioni.', 'data_adesione');
    e.verdetto = { tono: 'dato', titolo: 'Dopo due anni puoi cambiare fondo', testo: 'Porti con te tutta la posizione, senza tasse. Dimmi quando hai aderito.' };
    e.documento = { tipo: 'trasferimento', cambio };
  } else if (puo) {
    e.verdetto = { tono: 'si', titolo: 'Puoi trasferire tutta la posizione', testo: cambio ? 'Hai cambiato lavoro: se hai perso i requisiti per restare nel vecchio fondo puoi trasferire anche prima di due anni, senza tasse.' : `Sono passati due anni dall'adesione (${lungo(ad)}): puoi passare a un altro fondo, senza tasse e senza spiegare perché.` };
    e.documento = { tipo: 'trasferimento', cambio };
  } else {
    scad(dal, 'Puoi trasferire la posizione', 'Due anni dall\'adesione al fondo.');
    e.verdetto = { tono: 'no', titolo: `Potrai trasferire dal ${lungo(dal)}`, testo: 'Servono due anni nel fondo, salvo cambio di lavoro con perdita dei requisiti. Intanto puoi chiedere di cambiare linea di investimento.' };
  }
  voce('si', 'Niente tasse e anni salvi', 'Il trasferimento a un altro fondo pensione non è tassato e gli anni di partecipazione continuano a contare.');
  voce(cambio ? 'forse' : 'si', 'Il contributo del datore', cambio ? 'Con un nuovo lavoro conta il nuovo contratto: chiedi se prevede un contributo e verso quale fondo.' : 'Dal 31 ottobre 2026, quando trasferisci dopo due anni, hai diritto a far versare al nuovo fondo anche il contributo del datore, oltre al TFR.');
  voce('forse', 'Confronta costi e linee prima di firmare', 'Guarda l\'ISC dei due fondi nella scheda dei costi. Nei primi anni i costi di ingresso pesano di più. Se esci da una linea garantita puoi perdere la garanzia: leggi le condizioni.');
  e.passi.push(
    { titolo: 'Aderisci prima al nuovo fondo', testo: 'Il nuovo fondo ti dà il modulo di trasferimento o lo manda lui a quello vecchio.' },
    { titolo: 'Manda la richiesta al vecchio fondo', testo: 'Per PEC o raccomandata: dalla data di ricevimento partono i sei mesi.' },
    { titolo: 'Avvisa il datore', testo: 'Digli per iscritto dove versare TFR e contributi da ora in poi.' },
  );
}

export const PROBLEMI = [
  ['fondo_tace', 'Il fondo non risponde o risponde male'],
  ['fondo_ritardo', 'Il fondo è in ritardo con un pagamento, un anticipo o un trasferimento'],
  ['fondo_errore', 'C\'è un errore nella mia posizione (versamenti, costi, dati)'],
  ['datore_non_versa', 'Il datore non versa il TFR o i contributi al fondo'],
];

function casoProblema({ r, e, oggi, voce, scad, usa }) {
  const p = r.problema;
  if (!p) {
    voce('dato', 'Che problema hai?', 'Per il fondo si parte dal reclamo, per il datore da una richiesta scritta di pagamento.', 'problema');
    e.verdetto = { tono: 'dato', titolo: 'Dimmi che problema hai', testo: 'Con il fondo il primo passo è il reclamo scritto; poi c\'è l\'esposto alla COVIP.' };
    usa('reclamo', 'esposto');
    return;
  }
  if (p === 'datore_non_versa') {
    usa('omessi', 'esposto', 'decorrenza');
    e.verdetto = { tono: 'si', titolo: 'Chiedi al datore di versare, per iscritto', testo: 'Il TFR e i contributi trattenuti in busta paga devono arrivare al fondo. La COVIP non decide le liti con il datore: se non paga servono il sindacato o il giudice del lavoro.' };
    voce('forse', 'Confronta busta paga e fondo', 'Prendi le trattenute scritte in busta paga e i versamenti nell\'area riservata del fondo, mese per mese.');
    voce('si', 'Se l\'azienda è insolvente', 'Dopo la procedura concorsuale puoi chiedere al Fondo di garanzia dell\'INPS di versare al fondo i contributi mancanti.');
    e.documento = { tipo: 'sollecito_datore' };
    e.rimandi.push({ titolo: 'Lavoro: i tuoi diritti', url: '../lavoro/', testo: 'Ispettorato del lavoro, diffida e tutela se l\'azienda non paga.' });
    e.passi.push(
      { titolo: 'Raccogli le prove', testo: 'Buste paga, modulo di scelta del TFR, estratto dei versamenti del fondo.' },
      { titolo: 'Manda la lettera', testo: 'Per PEC o raccomandata, con copia al fondo.' },
      { titolo: 'Se non paga', testo: 'Rivolgiti a un sindacato, all\'Ispettorato del lavoro o a un avvocato.' },
    );
    return;
  }
  usa('reclamo', 'esposto');
  if (p === 'fondo_ritardo') { usa('trasferimento'); voce('forse', 'Il limite di legge è sei mesi', 'Trasferimenti e riscatti vanno chiusi entro sei mesi dalla richiesta. Lo statuto o il regolamento del fondo può fissare tempi più brevi, anche per gli anticipi.'); }
  const dr = data(r.data_reclamo);
  if (!dr) {
    e.verdetto = { tono: 'si', titolo: 'Il primo passo è il reclamo scritto al fondo', testo: 'Il fondo deve rispondere entro 45 giorni da quando lo riceve. La COVIP di solito interviene solo dopo.' };
    e.documento = { tipo: 'reclamo', motivo: p };
  } else {
    const entro = aggiungiGiorni(dr, R.reclamo.giorni), tardi = entro < oggi;
    scad(entro, 'Il fondo deve aver risposto al reclamo', '45 giorni dal ricevimento.');
    if (r.risposta === 'soddisfacente') e.verdetto = { tono: 'no', titolo: 'Il fondo ti ha dato ragione', testo: 'Controlla che faccia quello che ha promesso. Se non lo fa, manda un nuovo reclamo.' };
    else if (r.risposta === 'insoddisfacente' || tardi) { e.verdetto = { tono: 'si', titolo: 'Ora puoi scrivere alla COVIP', testo: r.risposta === 'insoddisfacente' ? 'La risposta non ti soddisfa: puoi mandare un esposto, con copia del reclamo e della risposta.' : `I 45 giorni sono finiti ${al(entro)} senza risposta: puoi mandare un esposto, con copia del reclamo.` }; e.documento = { tipo: 'esposto', motivo: p }; }
    else e.verdetto = { tono: 'forse', titolo: `Aspetta la risposta fino ${al(entro).replace(/^il /, 'al ').replace(/^l'/, 'all\'')}`, testo: 'Se non arriva, o non ti soddisfa, puoi scrivere alla COVIP.' };
  }
  voce('forse', 'Cosa fa la COVIP', 'Vigila sui fondi pensione e può chiedere spiegazioni al fondo. Non decide chi ha ragione e non ti fa avere un risarcimento: per quello servono mediazione, arbitrato se previsto, o il giudice.');
  e.passi.push(
    { titolo: 'Cerca l\'indirizzo per i reclami', testo: 'È nella nota informativa e sul sito del fondo, insieme al numero di iscrizione all\'Albo.' },
    { titolo: 'Manda il reclamo e tieni la ricevuta', testo: 'Dalla data di ricevimento partono i 45 giorni.' },
    { titolo: 'Se non basta, esposto alla COVIP', testo: `Per PEC a ${R.esposto.pec} o per posta: ${R.esposto.indirizzo}.` },
  );
}

// ---------- testo semplice ----------

/** L'esito in testo semplice (per il server MCP e per chi copia). */
export function testo(esito) {
  const e = esito, righe = [];
  if (e.verdetto) righe.push(`${e.verdetto.titolo}. ${e.verdetto.testo}`);
  for (const [a, b, c] of e.numeri || []) righe.push(`- ${a}: ${b}${c ? ` (${c})` : ''}`);
  if (e.confronto?.come) righe.push(`Rendimento usato: ${e.confronto.come}.`);
  if (e.linee?.length) {
    righe.push('', `Se si ripetessero i rendimenti medi ${COVIP.periodo} (COVIP, già al netto di costi e imposta sui rendimenti), solo TFR:`);
    for (const l of e.linee) righe.push(`- ${TIPI[l.tipo]}, ${l.nome.toLowerCase()}: ${fmtPct(l.r10)} l'anno, ${fmtEur(l.solo)} netti`);
    righe.push(`- TFR in azienda nello stesso periodo: ${fmtPct(COVIP.tfr.r10)} l'anno`);
  }
  if (e.voci?.length) {
    righe.push('', 'Controlli:');
    const segno = { si: '[sì]', no: '[no]', forse: '[da sapere]', dato: '[serve un dato]' };
    for (const v of e.voci) righe.push(`${segno[v.esito] || ''} ${v.titolo}${/[?.]$/.test(v.titolo) ? '' : ':'} ${v.spiegazione}`);
  }
  if (e.scadenze?.length) { righe.push('', 'Date:'); for (const s of e.scadenze) righe.push(`- ${s.data}: ${s.titolo}${s.scaduta ? ' (passata)' : ''}. ${s.testo}`); }
  if (e.passi?.length) { righe.push('', 'Passi:'); e.passi.forEach((p, i) => righe.push(`${i + 1}. ${p.titolo}. ${p.testo}`)); }
  for (const a of e.avvertenze || []) righe.push('', `Attenzione: ${a}`);
  if (!(e.avvertenze || []).includes(NON_CONSULENZA)) righe.push('', NON_CONSULENZA);
  if (e.fonti?.length) { righe.push('', `Fonti (verificate il ${VERIFICATO}):`); for (const f of e.fonti) righe.push(`- ${f.titolo}: ${f.url}`); }
  return righe.join('\n');
}
