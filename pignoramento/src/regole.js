// Regole di «Cosa possono pignorarmi». Funzioni pure, senza DOM: le usano la pagina, i test,
// lo sportello e il server MCP. Ogni soglia, frazione e termine viene da pignoramento/dati/fonti.json
// (norme lette su Normattiva il 13/12/2026, assegno sociale 2026 dalla scheda INPS; vedi
// scripts/pignoramento-dati.py). Nessuna regola è scritta a memoria: se cambia una norma si
// corregge fonti.json e si rilancia lo script.
//
//   minimoVitale()                    la parte di pensione che non si tocca (art. 545 c. 7)
//   sogliaConto()                     la parte di stipendio o pensione già sul conto che non si tocca (art. 545 c. 8)
//   quotaStipendio(s) / quotaPensione(s)   quanto si può trattenere ogni mese e quanto resta
//   sommeSulConto(s)                  quanto la banca può bloccare
//   bloccoMassimo(debito)             il tetto del blocco presso il terzo (art. 546 c. 1)
//   valutaPignoramento(situazione)    l'esito completo: calcolo, controlli, scadenze, passi, lettera, fonti
//   testo(esito)                      l'esito in testo semplice (server MCP)

import FONTI from './dati/fonti.js';
import { data, iso, scadenza, oggi as oggiDi, giorniTra, aggiungiGiorni } from './comune/date.js';

export const VERIFICATO = FONTI.verificato;
export { FONTI };
const R = FONTI.regole;
export const ASSEGNO_SOCIALE = FONTI.assegno_sociale.mensile;
export const ANNO_ASSEGNO = FONTI.assegno_sociale.anno;
export const RIMANDI = FONTI.rimandi;

export const CREDITORI = [
  ['privato', 'Un privato, una banca, una finanziaria, un fornitore o il condominio'],
  ['ader', 'Agenzia delle entrate-Riscossione (cartelle di tasse, multe, contributi)'],
  ['alimenti', 'Chi deve ricevere da te il mantenimento o gli alimenti'],
];
export const OGGETTI = [
  ['stipendio', 'Lo stipendio (anche NASpI o cassa integrazione)'],
  ['pensione', 'La pensione'],
  ['conto', 'Il conto corrente o il libretto'],
  ['casa', 'La casa o un altro immobile'],
  ['auto', 'L\'auto, la moto o il furgone'],
  ['beni', 'I mobili e le cose in casa'],
];
export const FASI = [
  ['nessuno', 'Non è ancora arrivato niente: voglio sapere cosa rischio'],
  ['precetto', 'È arrivato l\'atto di precetto'],
  ['cartella', 'È arrivata una cartella o un avviso da pagare'],
  ['intimazione', 'È arrivata un\'intimazione di pagamento'],
  ['preavviso', 'È arrivato un preavviso di fermo o di ipoteca'],
  ['pignoramento', 'È arrivato l\'atto di pignoramento'],
];

// ---------- utilità ----------

const cent = (n) => Math.round(n * 100) / 100;
const giu = (n) => Math.floor(n * 100 + 1e-6) / 100;
const fmtEur = (n) => Number(n).toLocaleString('it-IT', { style: 'currency', currency: 'EUR', useGrouping: 'always', minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2 });
const lungo = (d) => d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const NOMI_FRAZIONE = { 2: 'la metà', 5: 'un quinto', 6: 'un sesto', 7: 'un settimo', 10: 'un decimo' };
const fr = ([a, b]) => (a === 1 && NOMI_FRAZIONE[b]) || `${a}/${b}`;
const di = ([a, b], x) => giu((x * a) / b);
const unici = (lista) => [...new Map(lista.filter((f) => f?.url).map((f) => [f.titolo + f.url, f])).values()];

/** Numero da stringa o numero; accetta la virgola decimale e i punti delle migliaia. null se manca. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  const n = Number(String(x).replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
const pos = (x) => { const n = num(x); return n !== null && n >= 0 ? n : null; };

/** La fonte di una regola. Dal 1° gennaio 2027 le norme del d.P.R. 602/1973 hanno il numero del testo unico. */
function fonte(id, oggi) {
  const r = R[id];
  if (!r) return null;
  const dal2027 = r.dal2027 && oggi && iso(oggi) >= '2027-01-01';
  return dal2027 ? { id, titolo: r.dal2027.titolo, url: r.dal2027.url } : { id, titolo: r.norma.titolo, url: r.norma.url };
}

// ---------- le soglie ----------

/** La parte di pensione che non si pignora: il doppio dell'assegno sociale, almeno 1.000 euro (art. 545 c. 7). */
export function minimoVitale(assegno = ASSEGNO_SOCIALE) {
  return cent(Math.max(R.pensione_minimo.multiplo_assegno * assegno, R.pensione_minimo.minimo_euro));
}

/** Stipendio o pensione già accreditati prima del pignoramento: protetti fino al triplo dell'assegno sociale (art. 545 c. 8). */
export function sogliaConto(assegno = ASSEGNO_SOCIALE) {
  return cent(R.conto_prima.multiplo_assegno * assegno);
}

/** La frazione che l'Agenzia delle entrate-Riscossione può prendere da uno stipendio netto (art. 72-ter). */
export function frazioneRiscossione(netto) {
  const n = pos(netto);
  if (n === null) return null;
  for (const [fino, f] of R.ader_fasce.scaglioni) if (fino === null || n <= fino) return f;
  return R.stipendio_quinto.frazione;
}

/** Il massimo che il terzo (banca, datore di lavoro) tiene bloccato: credito del precetto più l'aumento (art. 546 c. 1). */
export function bloccoMassimo(debito) {
  const d = pos(debito);
  if (d === null) return null;
  for (const [fino, piu, meta] of R.blocco_terzo.scaglioni) {
    if (fino === null || d <= fino) return cent(d + (piu ?? d * meta));
  }
  return null;
}

// ---------- stipendio e pensione ----------

/**
 * Quanto si può trattenere da una somma mensile (stipendio o parte di pensione sopra il minimo).
 * @param {object} p { creditore, base, netto, altri, gia_trattenuto, cessione, quota_giudice, frazione }
 */
function trattenuta(p) {
  const righe = [];
  const meta = di(R.cumulo_meta.frazione, p.base);
  let quota;
  if (p.creditore === 'alimenti') {
    quota = pos(p.quota_giudice);
    if (quota === null) return { pignorabile: null, righe: ['la misura per alimenti la decide il presidente del tribunale con un decreto'], meta };
    quota = Math.min(quota, p.base);
    righe.push(`misura decisa dal giudice: ${fmtEur(quota)}`);
  } else {
    quota = di(p.frazione, p.base);
    righe.push(`${fr(p.frazione)} di ${fmtEur(p.base)} = ${fmtEur(quota)}`);
  }
  const gia = pos(p.gia_trattenuto) || 0;
  let massimo = quota;
  if (p.altri === 'stessa' && gia > 0) {
    massimo = cent(Math.max(0, quota - gia));
    righe.push(`c'è già un pignoramento dello stesso tipo da ${fmtEur(gia)}: di solito il nuovo creditore si mette in fila nello stesso limite, restano ${fmtEur(massimo)}`);
  } else if (p.altri === 'diversa' && gia > 0) {
    massimo = cent(Math.max(0, Math.min(quota, meta - gia)));
    righe.push(`c'è già un pignoramento per un'altra causa da ${fmtEur(gia)}: insieme non si supera la metà (${fmtEur(meta)}), quindi al massimo ${fmtEur(massimo)}`);
  }
  const ces = pos(p.cessione) || 0;
  if (ces > 0) {
    const occupato = ces + (p.altri && p.altri !== 'no' ? gia : 0);
    const spazio = cent(Math.max(0, meta - occupato));
    if (spazio < massimo) {
      massimo = spazio;
      righe.push(`con la cessione del quinto da ${fmtEur(ces)} il pignoramento può prendere solo la differenza fino alla metà: ${fmtEur(massimo)}`);
    } else righe.push(`la cessione del quinto da ${fmtEur(ces)} non riduce il limite: la metà (${fmtEur(meta)}) non è superata`);
  }
  return { pignorabile: massimo, quota, meta, righe };
}

/**
 * Pignoramento dello stipendio (o di NASpI, cassa integrazione: circolare INPS 130/2025).
 * @param {object} s { creditore, netto, altri: 'no'|'stessa'|'diversa', gia_trattenuto, cessione, quota_giudice }
 * @returns {{ pignorabile, resta, frazione, righe, fonti }} pignorabile null = serve un dato
 */
export function quotaStipendio(s = {}) {
  const netto = pos(s.netto);
  const fonti = ['stipendio_quinto', 'cumulo_meta'];
  if (netto === null) return { pignorabile: null, resta: null, righe: [], fonti, manca: 'netto' };
  const frazione = s.creditore === 'ader' ? frazioneRiscossione(netto) : R.stipendio_quinto.frazione;
  if (s.creditore === 'ader') fonti.unshift('ader_fasce');
  if (s.creditore === 'alimenti') fonti.unshift('stipendio_alimenti');
  if (pos(s.cessione)) fonti.push('cessione_quinto');
  const t = trattenuta({ ...s, base: netto, frazione });
  if (t.pignorabile === null) return { pignorabile: null, resta: null, righe: t.righe, fonti, manca: 'quota_giudice', frazione: null };
  const occupato = (pos(s.cessione) || 0) + (s.altri && s.altri !== 'no' ? pos(s.gia_trattenuto) || 0 : 0);
  return { pignorabile: t.pignorabile, resta: cent(Math.max(0, netto - occupato - t.pignorabile)), frazione: s.creditore === 'alimenti' ? null : frazione, netto, righe: [`stipendio netto: ${fmtEur(netto)}`, ...t.righe], fonti };
}

/**
 * Pignoramento della pensione: il minimo vitale non si tocca; sul resto i limiti dello stipendio.
 * Per l'Agenzia delle entrate-Riscossione il massimo è un quinto della parte sopra il minimo;
 * «conFasce» è il conto con le fasce dell'art. 72-ter, che l'INPS indica per l'agente della riscossione.
 */
export function quotaPensione(s = {}) {
  const netto = pos(s.netto);
  const fonti = ['pensione_minimo', 'stipendio_quinto', 'cumulo_meta'];
  const minimo = minimoVitale();
  if (netto === null) return { pignorabile: null, resta: null, minimo, righe: [], fonti, manca: 'netto' };
  const sopra = cent(Math.max(0, netto - minimo));
  const righe = [`pensione netta: ${fmtEur(netto)}`, `minimo che non si tocca: ${fmtEur(minimo)} (il doppio dell'assegno sociale ${ANNO_ASSEGNO}, ${fmtEur(ASSEGNO_SOCIALE)}; almeno 1.000 €)`, `parte pignorabile: ${fmtEur(sopra)}`];
  if (s.creditore === 'alimenti') fonti.unshift('stipendio_alimenti');
  if (s.creditore === 'ader') fonti.push('ader_pensione');
  if (sopra === 0) return { pignorabile: 0, resta: netto, minimo, sopra, righe: [...righe, 'la pensione non supera il minimo: non si può pignorare niente'], fonti };
  const t = trattenuta({ ...s, cessione: null, base: sopra, frazione: R.stipendio_quinto.frazione });
  if (t.pignorabile === null) return { pignorabile: null, resta: null, minimo, sopra, righe: [...righe, ...t.righe], fonti, manca: 'quota_giudice' };
  let conFasce = null;
  if (s.creditore === 'ader') {
    const f = frazioneRiscossione(netto);
    const alt = trattenuta({ ...s, cessione: null, base: sopra, frazione: f });
    if (alt.pignorabile < t.pignorabile) conFasce = { frazione: f, pignorabile: alt.pignorabile };
  }
  const gia = s.altri && s.altri !== 'no' ? pos(s.gia_trattenuto) || 0 : 0;
  return { pignorabile: t.pignorabile, resta: cent(Math.max(0, netto - gia - t.pignorabile)), minimo, sopra, conFasce, netto, righe: [...righe, ...t.righe], fonti };
}

// ---------- conto corrente ----------

/**
 * Le somme sul conto. accredito: 'stipendio' | 'pensione' | 'misti' | 'altro'.
 * saldo: quanto c'era il giorno del pignoramento; saldo_lavoro: la parte arrivata da stipendio o pensione (se misti).
 */
export function sommeSulConto(s = {}) {
  const saldo = pos(s.saldo);
  const fonti = ['conto_prima', 'inefficacia'];
  if (saldo === null) return { bloccabile: null, righe: [], fonti, manca: 'saldo' };
  const tipo = s.accredito;
  if (!tipo) return { bloccabile: null, righe: [], fonti, manca: 'accredito' };
  let lavoro = tipo === 'altro' ? 0 : tipo === 'misti' ? pos(s.saldo_lavoro) : saldo;
  if (lavoro === null) return { bloccabile: null, righe: [], fonti, manca: 'saldo_lavoro' };
  lavoro = Math.min(lavoro, saldo);
  const righe = [`sul conto il giorno del pignoramento: ${fmtEur(saldo)}`];
  let protetto = 0;
  if (lavoro > 0) {
    protetto = sogliaConto();
    righe.push(`di cui da ${tipo === 'pensione' ? 'pensione' : tipo === 'stipendio' ? 'stipendio' : 'stipendio o pensione'}: ${fmtEur(lavoro)}; protetto il triplo dell'assegno sociale: ${fmtEur(protetto)}`);
    const ultimo = pos(s.ultimo_accredito);
    if (s.creditore === 'ader' && tipo !== 'pensione' && ultimo !== null && ultimo > protetto) {
      protetto = ultimo;
      fonti.push('ader_ultimo_stipendio');
      righe.push(`con l'Agenzia delle entrate-Riscossione l'ultimo stipendio accreditato (${fmtEur(ultimo)}) resta comunque libero`);
    }
  }
  const altri = cent(saldo - lavoro);
  if (altri > 0) righe.push(`somme di altra provenienza, pignorabili per intero: ${fmtEur(altri)}`);
  const pignorabile = cent(altri + Math.max(0, lavoro - protetto));
  righe.push(`pignorabile sul saldo: ${fmtEur(pignorabile)}`);
  let bloccabile = pignorabile, tetto = null;
  const debito = pos(s.debito);
  if (debito !== null) {
    tetto = s.creditore === 'ader' ? debito : bloccoMassimo(debito);
    if (s.creditore !== 'ader') fonti.push('blocco_terzo');
    if (tetto < bloccabile) { bloccabile = tetto; righe.push(`la banca non blocca più di ${fmtEur(tetto)} (${s.creditore === 'ader' ? 'il debito' : 'il debito più l\'aumento di legge'})`); }
  }
  return { bloccabile: cent(bloccabile), pignorabile, protetto: cent(Math.min(lavoro, protetto)), libero: cent(saldo - bloccabile), tetto, righe, fonti };
}

// ---------- termini ----------

const SLITTA = { slitta: true, sabato: true };
/** Opposizione agli atti esecutivi: 20 giorni, senza contare la pausa di agosto (per prudenza), con slittamento (art. 155 c.p.c.). */
export function termineAtti(dal) {
  return data(dal) ? iso(scadenza(dal, R.opposizione_atti.giorni, SLITTA)) : null;
}

// ---------- esito ----------

function nuovoEsito(s) {
  return { creditore: s.creditore || null, oggetto: s.oggetto || null, verdetto: null, calcolo: null, voci: [], scadenze: [], passi: [], fonti: [], documento: null, rimandi: [] };
}

function scadenziere(e, oggi) {
  return (d, titolo, testo, fonteId) => {
    if (!d) return;
    const x = data(d);
    e.scadenze.push({ data: iso(x), titolo, testo, scaduta: x < oggi, giorniMancanti: Math.max(0, giorniTra(oggi, x)), fonte: fonteId });
  };
}

const NOME_CREDITORE = { privato: 'un creditore privato', ader: 'l\'Agenzia delle entrate-Riscossione', alimenti: 'chi deve ricevere il mantenimento' };

function stipendioPensione(s, e, F) {
  const pensione = s.oggetto === 'pensione';
  const q = pensione ? quotaPensione(s) : quotaStipendio(s);
  F(...q.fonti);
  if (q.manca === 'netto') {
    e.verdetto = { tono: 'dato', titolo: `Quanto ti arriva al mese, netto?`, testo: pensione ? `La pensione non si pignora fino a ${fmtEur(minimoVitale())} al mese (il doppio dell'assegno sociale ${ANNO_ASSEGNO}). Sulla parte sopra, al massimo un quinto.` : `Il limite si calcola sullo stipendio netto in busta paga. ${s.creditore === 'ader' ? R.ader_fasce.testo : R.stipendio_quinto.testo}` };
    e.voci.push({ esito: 'dato', titolo: 'Serve l\'importo netto', spiegazione: pensione ? 'Lo trovi nel cedolino della pensione (MyINPS).' : 'È il netto in busta paga, dopo tasse e contributi.', dato: 'netto' });
    return;
  }
  if (q.manca === 'quota_giudice') {
    e.verdetto = { tono: 'dato', titolo: 'La misura la decide il giudice', testo: `${R.stipendio_alimenti.testo}${pensione ? ` Resta comunque esclusa la parte di pensione fino a ${fmtEur(q.minimo)}.` : ''}` };
    e.voci.push({ esito: 'dato', titolo: 'Quanto ha stabilito il giudice?', spiegazione: 'Lo trovi nel decreto o nell\'ordinanza: scrivi la somma mensile.', dato: 'quota_giudice' });
    e.calcolo = { righe: q.righe };
    return;
  }
  const deb = pos(s.debito);
  const mesi = deb !== null && q.pignorabile > 0 ? Math.ceil(deb / q.pignorabile) : null;
  if (mesi !== null) q.righe.push(`debito di ${fmtEur(deb)} / ${fmtEur(q.pignorabile)} al mese = circa ${mesi} mesi di trattenute, prima di interessi e spese`);
  e.calcolo = { pignorabile: q.pignorabile, resta: q.resta, netto: q.netto, minimo: q.minimo, conFasce: q.conFasce || null, mesi, righe: q.righe };
  if (q.pignorabile === 0) {
    e.verdetto = { tono: 'si', titolo: 'Non possono pignorare niente', testo: pensione ? `La tua pensione non supera ${fmtEur(q.minimo)}, la parte che la legge protegge sempre. Se ti trattengono qualcosa, il pignoramento è inefficace per quella parte.` : 'Con le trattenute che hai già, il limite della legge è raggiunto: un nuovo pignoramento non può prendere altro adesso.' };
  } else {
    e.verdetto = { tono: 'si', titolo: `Al massimo ${fmtEur(q.pignorabile)} al mese: te ne restano ${fmtEur(q.resta)}`, testo: pensione ? `${fmtEur(q.minimo)} della pensione non si toccano mai. Sulla parte sopra, ${NOME_CREDITORE[s.creditore] || 'il creditore'} può prendere al massimo questa somma ogni mese, finché il debito non è pagato.` : `È il limite che ${s.creditore === 'ader' ? `l'Agenzia delle entrate-Riscossione può applicare (${fr(q.frazione)} del netto)` : s.creditore === 'alimenti' ? 'il giudice ha fissato' : 'un creditore privato può applicare (un quinto del netto)'}, ogni mese finché il debito non è pagato.` };
  }
  if (q.conFasce) e.voci.push({ esito: 'forse', titolo: `Con le fasce dell'agente della riscossione: ${fmtEur(q.conFasce.pignorabile)} al mese`, spiegazione: `${R.ader_pensione.testo} Con ${fr(q.conFasce.frazione)} la trattenuta sarebbe di ${fmtEur(q.conFasce.pignorabile)}.` });
  if (s.creditore === 'ader' && !pensione) e.voci.push({ esito: 'si', titolo: 'Le fasce dell\'Agenzia delle entrate-Riscossione', spiegazione: R.ader_fasce.testo });
  if (pensione && s.creditore === 'ader') e.voci.push({ esito: 'si', titolo: 'Per la pensione serve il giudice', spiegazione: R.ader_terzi.testo });
  if (!pos(s.cessione) && !pensione) e.voci.push({ esito: 'dato', titolo: 'Hai una cessione del quinto?', spiegazione: 'Se sì, scrivi la rata: con la cessione il totale delle trattenute non può superare la metà del netto.', dato: 'cessione' });
  if (!s.altri) e.voci.push({ esito: 'dato', titolo: 'Ci sono altri pignoramenti?', spiegazione: R.cumulo_meta.testo, dato: 'altri' });
  e.voci.push({ esito: 'si', titolo: 'Oltre il limite il pignoramento non vale', spiegazione: R.inefficacia.testo });
  F('inefficacia');
  if (!pensione) { e.voci.push({ esito: 'si', titolo: 'NASpI e cassa integrazione come lo stipendio', spiegazione: R.inps_prestazioni.testo }); F('inps_prestazioni'); }
  e.documento = e.documento || { tipo: 'limiti' };
}

function conto(s, e, F) {
  const c = sommeSulConto(s);
  F(...c.fonti, 'piu_terzi');
  if (c.manca) {
    const testi = { saldo: ['Quanto c\'era sul conto il giorno del pignoramento?', 'Lo vedi nell\'estratto conto o chiedendolo alla banca.'], accredito: ['Da dove arrivano i soldi sul conto?', 'Stipendio e pensione sono protetti in parte; gli altri soldi no.'], saldo_lavoro: ['Quanto viene da stipendio o pensione?', 'La parte del saldo arrivata da stipendio o pensione.'] }[c.manca];
    e.verdetto = { tono: 'dato', titolo: testi[0], testo: `${R.conto_prima.testo} La soglia ${ANNO_ASSEGNO} è ${fmtEur(sogliaConto())}.` };
    e.voci.push({ esito: 'dato', titolo: testi[0], spiegazione: testi[1], dato: c.manca });
  } else {
    e.calcolo = { bloccabile: c.bloccabile, libero: c.libero, protetto: c.protetto, righe: c.righe };
    e.verdetto = c.bloccabile === 0
      ? { tono: 'si', titolo: 'Sul saldo non possono bloccare niente', testo: `Le somme arrivate da stipendio o pensione prima del pignoramento sono protette fino a ${fmtEur(sogliaConto())}. Se la banca le blocca, chiedile il dettaglio e fai presente il limite.` }
      : { tono: 'forse', titolo: `La banca può bloccare al massimo ${fmtEur(c.bloccabile)}`, testo: `Ti restano liberi ${fmtEur(c.libero)} del saldo. ${s.accredito === 'altro' ? 'I soldi che non vengono da stipendio o pensione non hanno una protezione.' : `Le somme da stipendio o pensione già sul conto sono protette fino a ${fmtEur(sogliaConto())}.`}` };
  }
  if (['stipendio', 'pensione'].includes(s.accredito) && pos(s.netto) !== null) {
    const q = s.accredito === 'pensione' ? quotaPensione(s) : quotaStipendio(s);
    if (q.pignorabile !== null) {
      e.voci.push({ esito: 'si', titolo: `Dagli accrediti futuri: al massimo ${fmtEur(q.pignorabile)} al mese`, spiegazione: `Gli accrediti dal giorno del pignoramento in poi seguono i limiti ${s.accredito === 'pensione' ? 'della pensione' : 'dello stipendio'}: ti restano ${fmtEur(q.resta)}.` });
      F(...q.fonti);
    }
  } else if (['stipendio', 'pensione'].includes(s.accredito)) e.voci.push({ esito: 'dato', titolo: 'E gli accrediti dei prossimi mesi?', spiegazione: 'Scrivi quanto ti arriva al mese, netto: calcolo quanto si può trattenere.', dato: 'netto' });
  if (s.creditore === 'ader') { e.voci.push({ esito: 'si', titolo: 'Con l\'Agenzia delle entrate-Riscossione', spiegazione: `${R.ader_ultimo_stipendio.testo} ${R.ader_terzi.testo.split('. ')[0]}.` }); F('ader_ultimo_stipendio', 'ader_terzi'); }
  if (pos(s.debito) === null && s.creditore !== 'ader') e.voci.push({ esito: 'dato', titolo: 'Quanto chiede il creditore?', spiegazione: R.blocco_terzo.testo, dato: 'debito' });
  e.voci.push({ esito: 'forse', titolo: 'Più conti pignorati insieme', spiegazione: R.piu_terzi.testo });
  e.documento = { tipo: 'banca' };
}

function casa(s, e, F, oggi) {
  const debito = pos(s.debito);
  if (s.creditore === 'ader') {
    F('ader_prima_casa', 'ader_ipoteca');
    const protetta = s.unico_immobile === true && s.residenza === true;
    if (protetta && s.lusso === false) {
      e.verdetto = { tono: 'si', titolo: 'Non possono metterla all\'asta', testo: `È la tua unica casa, ci abiti e hai lì la residenza: l'Agenzia delle entrate-Riscossione non può procedere all'espropriazione. ${debito !== null && debito >= R.ader_ipoteca.euro ? `Può però iscrivere ipoteca, perché il debito è almeno ${fmtEur(R.ader_ipoteca.euro)}.` : `Può iscrivere ipoteca solo se il debito arriva a ${fmtEur(R.ader_ipoteca.euro)}.`}` };
    } else if (protetta && s.lusso !== true) {
      e.verdetto = { tono: 'dato', titolo: 'È di lusso o di categoria A/8 o A/9?', testo: R.ader_prima_casa.testo };
      e.voci.push({ esito: 'dato', titolo: 'La categoria catastale', spiegazione: 'La trovi nella visura catastale. A/8 sono le ville, A/9 i castelli e i palazzi di pregio.', dato: 'lusso' });
    } else if (s.unico_immobile === undefined || (s.unico_immobile === true && s.residenza === undefined)) {
      e.verdetto = { tono: 'dato', titolo: 'È la tua unica casa e ci hai la residenza?', testo: R.ader_prima_casa.testo };
      e.voci.push({ esito: 'dato', titolo: 'Unica casa e residenza', spiegazione: 'Contano tutti gli immobili di cui sei proprietario, anche in parte.', dato: s.unico_immobile === undefined ? 'unico_immobile' : 'residenza' });
    } else if (debito === null) {
      e.verdetto = { tono: 'dato', titolo: 'Quanto è il debito con l\'Agenzia delle entrate-Riscossione?', testo: R.ader_prima_casa.testo };
      e.voci.push({ esito: 'dato', titolo: 'Il debito totale', spiegazione: 'La somma di tutte le cartelle per cui procede. Lo vedi nell\'area riservata del sito dell\'Agenzia.', dato: 'debito' });
    } else if (debito > R.ader_prima_casa.euro) {
      e.verdetto = { tono: 'no', titolo: 'Possono arrivare all\'asta, dopo l\'ipoteca', testo: `Il debito supera ${fmtEur(R.ader_prima_casa.euro)}: l'Agenzia può vendere l'immobile, ma solo dopo aver iscritto ipoteca e trascorsi almeno sei mesi senza che il debito sia pagato.` };
    } else {
      e.verdetto = { tono: 'si', titolo: 'Non possono metterla all\'asta per questo debito', testo: `Il debito non supera ${fmtEur(R.ader_prima_casa.euro)}: l'Agenzia non può procedere all'espropriazione immobiliare. ${debito >= R.ader_ipoteca.euro ? 'Può però iscrivere ipoteca.' : `Sotto ${fmtEur(R.ader_ipoteca.euro)} non può nemmeno iscrivere ipoteca.`}` };
    }
    e.voci.push({ esito: 'si', titolo: `Ipoteca solo da ${fmtEur(R.ader_ipoteca.euro)}`, spiegazione: R.ader_ipoteca.testo });
  } else {
    F('casa_resti', 'conversione');
    e.verdetto = { tono: 'no', titolo: 'Un creditore privato può pignorare anche la prima casa', testo: `Per i privati la legge non protegge la casa dove abiti. ${R.casa_resti.testo}` };
    e.voci.push({ esito: 'si', titolo: 'Resti in casa fino alla vendita', spiegazione: R.casa_resti.testo });
    e.voci.push({ esito: 'forse', titolo: 'Puoi fermare la vendita pagando a rate', spiegazione: R.conversione.testo });
  }
}

function auto(s, e, F, oggi) {
  if (s.creditore === 'ader') {
    F('ader_fermo');
    e.verdetto = s.strumentale === true
      ? { tono: 'si', titolo: 'Se ti serve per lavorare, il fermo non si fa', testo: `${R.ader_fermo.testo} Manda le prove entro i 30 giorni dal preavviso: iscrizione alla Camera di commercio o all'albo, libro dei beni, fatture.` }
      : { tono: 'forse', titolo: 'Prima del fermo arriva un preavviso: hai 30 giorni', testo: R.ader_fermo.testo };
    if (s.strumentale === undefined) e.voci.push({ esito: 'dato', titolo: 'Ti serve per la tua impresa o professione?', spiegazione: 'Se il veicolo è strumentale all\'attività il fermo non si iscrive, ma devi dimostrarlo nei 30 giorni.', dato: 'strumentale' });
    e.voci.push({ esito: 'forse', titolo: 'Le rate e il fermo', spiegazione: `Il fermo si cancella quando il debito è pagato. ${R.ader_rate.testo.split('. ')[0]}.` });
    F('ader_rate');
  } else {
    F('auto_privato', 'impignorabili_relativi');
    e.verdetto = { tono: 'no', titolo: 'L\'auto si può pignorare', testo: R.auto_privato.testo };
    if (s.strumentale === true) e.voci.push({ esito: 'forse', titolo: 'Se è indispensabile per il tuo lavoro', spiegazione: R.impignorabili_relativi.testo });
    e.voci.push({ esito: 'forse', titolo: 'Puoi chiedere la conversione', spiegazione: R.conversione.testo });
    F('conversione');
  }
}

function beni(s, e, F) {
  F('impignorabili_assoluti', 'impignorabili_relativi', 'impignorabili_tempo');
  e.verdetto = { tono: 'si', titolo: 'Molte cose di casa non si possono pignorare', testo: R.impignorabili_assoluti.testo };
  e.voci.push({ esito: 'si', titolo: 'Gli attrezzi del lavoro', spiegazione: R.impignorabili_relativi.testo });
  e.voci.push({ esito: 'si', titolo: 'Raccolti e bachi da seta', spiegazione: R.impignorabili_tempo.testo });
  if (s.beni_altri === true) {
    F('opposizione_terzo', 'prova_terzo');
    e.voci.push({ esito: 'forse', titolo: 'Se pignorano cose di un familiare o di un coinquilino', spiegazione: `${R.opposizione_terzo.testo} ${s.creditore === 'ader' ? R.ader_terzo_casa.testo : R.prova_terzo.testo}` });
    if (s.creditore === 'ader') F('ader_terzo_casa');
  } else if (s.beni_altri === undefined) e.voci.push({ esito: 'dato', titolo: 'In casa ci sono cose di altre persone?', spiegazione: 'Il coniuge, i figli o chi abita con te possono difendere i loro beni, ma servono documenti.', dato: 'beni_altri' });
  if (s.creditore !== 'ader') { e.voci.push({ esito: 'forse', titolo: 'Puoi chiedere la conversione', spiegazione: R.conversione.testo }); F('conversione'); }
}

function procedura(s, e, F, oggi) {
  const scad = scadenziere(e, oggi);
  const d = data(s.data_atto);
  const ader = s.creditore === 'ader';
  const fase = s.fase;
  const pressoTerzi = ['stipendio', 'pensione', 'conto'].includes(s.oggetto);
  if (!fase || fase === 'nessuno') {
    e.passi.push(ader
      ? { titolo: 'Prima arriva la cartella', testo: R.ader_inizio.testo }
      : { titolo: 'Prima arriva il precetto', testo: `Serve un titolo (una sentenza, un decreto ingiuntivo, un assegno o una cambiale) e poi il precetto. ${R.precetto.testo}` });
    F(ader ? 'ader_inizio' : 'precetto');
  }
  if (fase === 'precetto' && !ader) {
    F('precetto', 'precetto_90', 'opposizione_atti', 'opposizione_esecuzione', 'termini_computo');
    if (d) {
      scad(scadenza(d, R.opposizione_atti.giorni, SLITTA), 'Ultimo giorno per l\'opposizione agli atti contro il precetto', 'Solo per errori di forma del precetto o della notifica (art. 617 c.p.c.). Serve un avvocato.', 'opposizione_atti');
      scad(aggiungiGiorni(d, R.precetto.giorni), 'Fino a questo giorno non possono pignorare', 'Dal giorno dopo il creditore può iniziare il pignoramento, se non hai pagato.', 'precetto');
      scad(aggiungiGiorni(d, R.precetto_90.giorni), 'Il precetto perde efficacia se non hanno pignorato', 'Se entro questa data non inizia il pignoramento, ne serve uno nuovo.', 'precetto_90');
    } else e.voci.push({ esito: 'dato', titolo: 'Quando ti è stato notificato il precetto?', spiegazione: 'Dalla data partono i 10 giorni per pagare e i 20 per l\'opposizione agli atti.', dato: 'data_atto' });
    e.passi.push({ titolo: 'Controlla il precetto', testo: 'Chi è il creditore, quale titolo cita (sentenza, decreto ingiuntivo, assegno), quanto chiede e per cosa: capitale, interessi, spese. Confronta con quello che hai già pagato.' });
    e.passi.push({ titolo: 'Se il debito non è dovuto', testo: `${R.opposizione_esecuzione.testo} Il giudice può sospendere il titolo se ci sono gravi motivi.` });
    e.passi.push({ titolo: 'Se è dovuto ma non riesci a pagare tutto', testo: 'Scrivi subito al creditore o al suo avvocato e proponi un piano di rate: conviene a tutti evitare le spese del pignoramento.' });
  }
  if (ader && ['cartella', 'intimazione', 'preavviso'].includes(fase)) {
    F('ader_inizio');
    if (d) {
      if (fase === 'cartella') scad(aggiungiGiorni(d, R.ader_inizio.giorni), 'Finiscono i 60 giorni della cartella', 'Dopo, se non paghi e non chiedi le rate, l\'Agenzia può iniziare il recupero. Per contestare la cartella guarda lo strumento sulle cartelle.', 'ader_inizio');
      if (fase === 'intimazione') scad(aggiungiGiorni(d, R.ader_inizio.giorni_intimazione), 'Finiscono i 5 giorni dell\'intimazione', 'Dopo l\'Agenzia può pignorare senza altri avvisi, per un anno.', 'ader_inizio');
      if (fase === 'preavviso') { F('ader_fermo', 'ader_ipoteca'); scad(aggiungiGiorni(d, R.ader_fermo.giorni), s.oggetto === 'casa' ? 'Finiscono i 30 giorni prima dell\'ipoteca' : 'Finiscono i 30 giorni prima del fermo', s.oggetto === 'casa' ? 'Dopo l\'Agenzia può iscrivere ipoteca (se il debito è almeno 20.000 euro).' : 'Entro questa data paga, chiedi le rate o dimostra che il veicolo serve al tuo lavoro.', s.oggetto === 'casa' ? 'ader_ipoteca' : 'ader_fermo'); }
    } else e.voci.push({ esito: 'dato', titolo: 'Quando ti è stato notificato?', spiegazione: 'Dalla data calcolo i giorni che hai.', dato: 'data_atto' });
  }
  if (fase === 'pignoramento') {
    F('opposizione_atti', 'opposizione_esecuzione', 'opposizione_terzo', 'termini_computo', 'feriale');
    if (ader) F('ader_opposizioni');
    if (d) {
      scad(scadenza(d, R.opposizione_atti.giorni, SLITTA), 'Ultimo giorno per l\'opposizione agli atti', 'Per errori di forma dell\'atto di pignoramento o della notifica (art. 617 c.p.c.), con ricorso al giudice dell\'esecuzione. Serve un avvocato.', 'opposizione_atti');
      if (ader && ['stipendio', 'conto'].includes(s.oggetto)) { scad(aggiungiGiorni(d, R.ader_terzi.giorni), 'Il datore di lavoro o la banca pagano all\'Agenzia', 'Per le somme già maturate: entro questa data, salvo rateizzazione o sospensione. Se hai una domanda di rate da fare, falla prima.', 'ader_terzi'); F('ader_terzi'); }
      if (!ader && !pressoTerzi) { scad(aggiungiGiorni(d, R.pignoramento_45.giorni), 'Il creditore deve chiedere la vendita', 'Se entro questa data non chiede la vendita o l\'assegnazione, il pignoramento perde efficacia (art. 497 c.p.c.).', 'pignoramento_45'); F('pignoramento_45'); }
    } else e.voci.push({ esito: 'dato', titolo: 'Quando ti è stato notificato il pignoramento?', spiegazione: 'Dalla data partono i 20 giorni per l\'opposizione agli atti.', dato: 'data_atto' });
    if (!ader && pressoTerzi) { e.passi.push({ titolo: 'Segna l\'udienza', testo: `${R.presso_terzi.testo} All'udienza il giudice assegna al creditore le somme: è il momento di far valere i limiti.` }); F('presso_terzi'); }
    e.passi.push({ titolo: 'Se il debito non è dovuto o il bene non si può pignorare', testo: ader ? `${R.ader_opposizioni.testo} ${R.opposizione_esecuzione.testo.split('. ').slice(1).join('. ')}` : R.opposizione_esecuzione.testo });
    if (['casa', 'auto', 'beni'].includes(s.oggetto)) e.passi.push({ titolo: 'Se il bene è di un\'altra persona', testo: ader ? R.ader_terzo_casa.testo : R.opposizione_terzo.testo });
    if (!ader) {
      F('conversione');
      const deb = pos(s.debito);
      const sesto = deb !== null ? cent(Math.ceil((deb * R.conversione.frazione[0] * 100) / R.conversione.frazione[1]) / 100) : null;
      e.passi.push({ titolo: 'La conversione del pignoramento', testo: `${R.conversione.testo}${sesto !== null ? ` Sul debito di ${fmtEur(deb)} il sesto da depositare è almeno ${fmtEur(sesto)}, più quanto dovuto agli altri creditori intervenuti${['casa', 'auto', 'beni'].includes(s.oggetto) ? `; il resto, in 48 rate, sarebbe circa ${fmtEur(cent((deb - sesto) / R.conversione.mesi))} al mese prima di interessi e spese` : ''}.` : ''}` });
      if (sesto !== null) e.calcolo = { ...(e.calcolo || {}), conversione: { sesto, rate: R.conversione.mesi } };
    }
  }
  if (ader) {
    F('ader_rate');
    e.passi.push({ titolo: 'Chiedi le rate all\'Agenzia', testo: `La rateizzazione si chiede online, allo sportello o per PEC. ${R.ader_rate.testo} Quante rate puoi avere lo calcola lo strumento sulle cartelle.` });
    e.rimandi.push({ href: RIMANDI.cartelle, titolo: 'Una cartella o un avviso da pagare', testo: 'controlla la cartella, la prescrizione e quante rate puoi chiedere' });
  }
  e.rimandi.push({ href: RIMANDI.debiti, titolo: 'Troppi debiti', testo: 'se i debiti sono più di quanto puoi pagare: accordi, piano del consumatore, esdebitazione' });
  e.rimandi.push({ href: RIMANDI.patrocinio, titolo: 'L\'avvocato gratis', testo: 'per l\'opposizione serve un avvocato: con redditi bassi lo paga lo Stato' });
  e.passi.push({ titolo: 'Fatti aiutare', testo: 'Per le opposizioni serve un avvocato. Associazioni dei consumatori, sportelli per il sovraindebitamento e patronati danno una prima consulenza.' });
}

/**
 * Cosa possono pignorarti.
 * @param {object} s { creditore, oggetto, fase, data_atto, debito, netto, altri, gia_trattenuto, cessione, quota_giudice,
 *                    accredito, saldo, saldo_lavoro, ultimo_accredito, unico_immobile, residenza, lusso, strumentale, beni_altri, lettera }
 * @param {object} opz { oggi: 'AAAA-MM-GG' }
 * @returns {{creditore, oggetto, verdetto:{tono,titolo,testo}, calcolo, voci, scadenze, passi, fonti, documento, rimandi, avvertenze}}
 */
export function valutaPignoramento(s = {}, opz = {}) {
  const oggi = oggiDi(opz.oggi);
  const e = nuovoEsito(s);
  const ids = [];
  const F = (...x) => ids.push(...x);
  if (!CREDITORI.some(([k]) => k === s.creditore) || !OGGETTI.some(([k]) => k === s.oggetto)) {
    e.verdetto = { tono: 'dato', titolo: !s.creditore ? 'Chi è il creditore?' : 'Cosa vogliono pignorare?', testo: 'Le regole cambiano tra creditori privati, Agenzia delle entrate-Riscossione e debiti di mantenimento, e tra stipendio, pensione, conto, casa, auto e beni di casa.' };
    if (!s.creditore) e.voci.push({ esito: 'dato', titolo: 'Chi è il creditore?', spiegazione: 'Lo trovi in testa all\'atto che ti è arrivato.', dato: 'creditore' });
    if (!s.oggetto) e.voci.push({ esito: 'dato', titolo: 'Cosa vogliono pignorare?', spiegazione: 'Se non lo sai ancora, scegli quello che ti preoccupa di più.', dato: 'oggetto' });
    return e;
  }
  if (s.creditore === 'alimenti' && s.oggetto !== 'stipendio' && s.oggetto !== 'pensione') F('alimentari_impignorabili');
  ({ stipendio: stipendioPensione, pensione: stipendioPensione, conto, casa, auto, beni })[s.oggetto](s, e, F, oggi);
  procedura(s, e, F, oggi);
  if (s.lettera === 'rate') e.documento = { tipo: 'rate' };
  else if (s.lettera === 'banca') e.documento = { tipo: 'banca' };
  else if (s.lettera === 'limiti' && ['stipendio', 'pensione', 'conto'].includes(s.oggetto)) e.documento = { tipo: 'limiti' };
  else if (s.lettera === 'nessuna') e.documento = null;
  else if (!e.documento) e.documento = { tipo: 'rate' };
  if (e.voci.some((v) => v.esito === 'dato') && e.verdetto?.tono === 'si' && e.calcolo?.pignorabile === undefined) e.verdetto = { ...e.verdetto, tono: 'dato' };
  e.fonti = unici(ids.map((id) => fonte(id, oggi)));
  if (['stipendio', 'pensione', 'conto'].includes(s.oggetto)) e.fonti.push({ id: 'assegno_sociale', titolo: FONTI.assegno_sociale.norma.titolo, url: FONTI.assegno_sociale.norma.url });
  e.scadenze.sort((a, b) => a.data.localeCompare(b.data));
  e.avvertenze = FONTI.avvertenze.slice();
  return e;
}

// ---------- testo semplice ----------

/** L'esito di valutaPignoramento in testo semplice, per il server MCP e lo sportello. */
export function testo(esito) {
  if (!esito) return '';
  const righe = [];
  const v = esito.verdetto;
  if (v) righe.push(`${v.titolo}.`, v.testo);
  for (const r of esito.calcolo?.righe || []) righe.push(`Calcolo: ${r}`);
  for (const x of esito.voci || []) righe.push(`- ${x.titolo}: ${x.spiegazione}`);
  if (esito.scadenze?.length) {
    righe.push('Scadenze:');
    for (const s of esito.scadenze) righe.push(`- ${lungo(data(s.data))}: ${s.titolo}${s.scaduta ? ' (passata)' : ''}. ${s.testo}`);
  }
  if (esito.passi?.length) {
    righe.push('Passi:');
    esito.passi.forEach((p, i) => righe.push(`${i + 1}. ${p.titolo}. ${p.testo}`));
  }
  for (const r of esito.rimandi || []) righe.push(`Vedi anche: ${r.titolo} (${r.href}): ${r.testo}.`);
  if (esito.fonti?.length) {
    righe.push(`Fonti (verificate il ${lungo(data(VERIFICATO))}):`);
    for (const f of esito.fonti) righe.push(`- ${f.titolo}: ${f.url}`);
  }
  for (const a of esito.avvertenze || []) righe.push(`Attenzione: ${a}`);
  righe.push('Informazioni sulle regole, non un parere legale: per un\'opposizione serve un avvocato.');
  return righe.join('\n');
}
