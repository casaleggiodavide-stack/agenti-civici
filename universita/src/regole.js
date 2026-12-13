// Regole di «Università: tasse e borse di studio». Funzioni pure, senza DOM: le usano la pagina,
// i test e il server MCP. Soglie, importi e termini vengono da universita/dati/fonti.json
// (norme lette il 13/12/2026 su Normattiva e sul sito del Ministero dell'università e della ricerca);
// gli enti regionali e i loro bandi 2026/27 da universita/dati/enti.json (letti il 13/12/2026,
// robots.txt rispettati). Moduli generati da scripts/universita-dati.py.
//
//   valutaUniversita(situazione, { oggi })   tasse, borsa, esito della borsa o detrazioni:
//                                            verdetto, controlli, calcolo, scadenze, passi, lettera, fonti
//   contributoMassimo(p)                     il contributo massimo di legge in un'università statale
//   requisitoCrediti(corso, anno)            i crediti chiesti per la borsa negli anni dopo il primo
//   bonusDisponibile(p)                      il bonus di crediti ancora utilizzabile
//   importoBorsa(p)                          l'importo minimo della borsa 2026/27
//   tassaRegionale(ente, isee)               la tassa regionale dalle fasce lette nel bando
//   entiDi(area), enteDi(breve), areaDa(regione, sigla)
//   testo(esito)                             l'esito in testo semplice
//   riquadroPerTe({ regione, sigla })        il riquadro per «Per te»

import FONTI from './dati/fonti.js';
import ENTI from './dati/enti.js';
import { data, iso, aggiungiGiorni, oggi as oggiDi, giorniTra, scadenza } from './comune/date.js';

export const VERIFICATO = FONTI.verificato;
export { FONTI, ENTI };
const R = FONTI.regole;
const V = FONTI.valori;
export const ANNO = V.anno_accademico;

export const CASI = [
  ['tasse', 'Quanto pago di tasse universitarie'],
  ['borsa', 'Posso avere la borsa di studio e di quanto'],
  ['esito', 'Mi hanno escluso dalla borsa, me l\'hanno revocata o ridotta'],
  ['detrazioni', 'Cosa detraggo nella dichiarazione dei redditi (tasse e affitto da fuori sede)'],
];
export const CORSI = [
  ['laurea', 'Laurea triennale'],
  ['magistrale', 'Laurea magistrale (biennale)'],
  ['ciclo5', 'Magistrale a ciclo unico di 5 anni'],
  ['ciclo6', 'Magistrale a ciclo unico di 6 anni (Medicina)'],
];
const DURATA = { laurea: 3, magistrale: 2, ciclo5: 5, ciclo6: 6 };
export const ABITAZIONI = [
  ['fuori_sede', 'Fuori sede: prendo una casa in affitto vicino all\'università'],
  ['pendolare', 'Pendolare: vado e torno ogni giorno'],
  ['in_sede', 'In sede: abito nella città dell\'università'],
];
export const ESITI = [
  ['escluso', 'Sono escluso dalla graduatoria'],
  ['idoneo', 'Sono idoneo ma la borsa non mi arriva (idoneo non beneficiario)'],
  ['revoca', 'Mi hanno revocato la borsa del primo anno e chiedono di restituirla'],
  ['importo', 'L\'importo o la mia condizione (fuori sede, pendolare) sono sbagliati'],
];
export const MOTIVI = [
  ['merito', 'Crediti non sufficienti'],
  ['isee', 'ISEE o ISPE sopra la soglia'],
  ['documenti', 'Documenti mancanti o domanda incompleta'],
  ['scadenza', 'Domanda fuori tempo'],
  ['altro', 'Altro o non lo so'],
];
export const AREE = ENTI.aree.map((a) => [a.id, a.nome]);

// ---------- utilità ----------

const fonte = (id) => (R[id] ? { id, titolo: R[id].norma.titolo, url: R[id].norma.url } : null);
const unici = (lista) => [...new Map(lista.filter((f) => f?.url).map((f) => [f.titolo + f.url, f])).values()];
const lungo = (d) => d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const euroInteri = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: 'always' });
const euroCent = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' });
/** Euro all'italiana, come comune/interfaccia.js: 1.200 €, 121,10 €. */
export const fmtEur = (n) => (Math.abs(n - Math.round(n)) < 0.005 ? euroInteri : euroCent).format(n);
const cent = (n) => Math.round(n * 100) / 100;

/** Numero da stringa o numero; accetta la virgola decimale e i punti delle migliaia. null se manca. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  const n = Number(String(x).replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
const pos = (x) => { const n = num(x); return n !== null && n >= 0 ? n : null; };
const intero = (x) => { const n = num(x); return n !== null && n >= 1 ? Math.floor(n) : null; };
const vero = (x) => x === true || x === 'si';
const falso = (x) => x === false || x === 'no';

// ---------- enti ----------

export const entiDi = (area) => ENTI.enti.filter((e) => e.area === area);
export const enteDi = (breve) => ENTI.enti.find((e) => e.breve === breve) || null;
export const areaDi = (id) => ENTI.aree.find((a) => a.id === id) || null;
export const etichettaEnte = (e) => `${areaDi(e.area)?.nome}: ${e.breve}${e.sedi?.length ? ` (${e.sedi.slice(0, 4).join(', ')})` : ''}`;
export const OPZIONI_ENTI = ENTI.enti.map((e) => [e.breve, etichettaEnte(e)]);

const normale = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '');
/** L'area (Regione o Provincia autonoma) dal nome della Regione e dalla sigla della provincia. */
export function areaDa(regione, sigla) {
  const n = normale(regione);
  if (!n) return null;
  if (n.startsWith('trentino') || n === 'altoadige' || n === 'sudtirol') return sigla === 'BZ' ? 'bolzano' : sigla === 'TN' ? 'trento' : null;
  if (n.includes('bolzano')) return 'bolzano';
  if (n.includes('trento')) return 'trento';
  const a = ENTI.aree.find((x) => normale(x.nome) === n || normale(x.nome).startsWith(n) || n.startsWith(normale(x.nome)));
  return a ? a.id : null;
}

/** L'ente scelto: quello indicato, se è dell'area; altrimenti l'unico dell'area. */
function enteScelto(s) {
  const e = enteDi(s.ente);
  if (e && (!s.area || e.area === s.area)) return e;
  const lista = entiDi(s.area);
  return lista.length === 1 ? lista[0] : null;
}

/** La tassa regionale dalle fasce lette nel bando: { euro } oppure null se il dato non c'è. */
export function tassaRegionale(ente, isee) {
  const t = ente?.tassa;
  if (!t) return null;
  if (t.unica) return { euro: t.unica, fonte: t.fonte };
  const i = pos(isee);
  if (i === null) return null;
  const f = t.fasce.find(([max]) => max === null || i <= max);
  return f ? { euro: f[1], fonte: t.fonte } : null;
}

// ---------- tasse universitarie (legge 232/2016 e D.M. 1014/2021) ----------

/** Riduzione del D.M. 1014/2021 per ISEE tra 22.000 e 30.000 euro (percentuale). */
export function riduzioneDm1014(isee) {
  if (isee <= V.no_tax || isee > V.isee_tetto) return 0;
  return V.riduzioni_dm1014.find(([max]) => isee <= max)[1];
}

/**
 * Il contributo onnicomprensivo massimo di legge in un'università statale.
 * @param {{ isee:number, corso:string, anno:number, cfu?:number }} p  anno = anni accademici di iscrizione, compreso quello in corso;
 *   cfu = crediti dei dodici mesi prima del 10 agosto (al secondo anno: quelli del primo anno entro il 10 agosto)
 * @returns {{ stato:'esonero'|'tetto'|'tetto_fuori_corso'|'libero'|'dato', massimo:number|null, mancante?:string, righe:string[], regole:string[] }}
 */
export function contributoMassimo({ isee, corso, anno, cfu }) {
  const I = pos(isee), A = intero(anno), C = pos(cfu);
  if (I === null) return { stato: 'dato', massimo: null, mancante: 'isee', righe: [], regole: [] };
  if (A === null || !DURATA[corso]) return { stato: 'dato', massimo: null, mancante: A === null ? 'anno' : 'corso', righe: [], regole: [] };
  const inTempo = A <= DURATA[corso] + 1;
  const sogliaCfu = A === 1 ? 0 : A === 2 ? 10 : 25;
  if (A > 1 && C === null) return { stato: 'dato', massimo: null, mancante: 'cfu_anno', righe: [], regole: [] };
  const crediti = A === 1 || C >= sogliaCfu;
  const righe = [`ISEE ${fmtEur(I)}; iscritto da ${A} ${A === 1 ? 'anno' : 'anni'} a un corso di ${DURATA[corso]} (limite ${DURATA[corso] + 1})${A > 1 ? `; ${C} crediti, ne servono ${sogliaCfu}` : ''}`];
  const base = Math.max(0, I - V.isee_base_257) * V.percento_257 / 100;
  if (I > V.isee_tetto || (I === V.isee_tetto && !inTempo) || !crediti) {
    righe.push(I > V.isee_tetto ? 'sopra 30.000 euro la legge non fissa un tetto: decide il regolamento dell\'ateneo' : 'senza i crediti richiesti la legge non fissa un tetto: decide il regolamento dell\'ateneo');
    return { stato: 'libero', massimo: null, righe, regole: ['no_tax_legge', 'ateneo'] };
  }
  if (inTempo) {
    if (I <= V.no_tax) {
      righe.push(`ISEE fino a ${fmtEur(V.no_tax)}: esonero totale`);
      return { stato: 'esonero', massimo: 0, righe, regole: ['no_tax', 'no_tax_legge'] };
    }
    const rid = riduzioneDm1014(I);
    const massimo = cent(base * (100 - rid) / 100);
    righe.push(`7% di (${fmtEur(I)} − 13.000 €) = ${fmtEur(cent(base))}`, `meno il ${rid}% del D.M. 1014/2021 = ${fmtEur(massimo)} al massimo`);
    return { stato: 'tetto', massimo, righe, regole: ['tetto_257', 'no_tax'] };
  }
  const massimo = cent(Math.max(V.minimo_258, base * (100 + V.aumento_258) / 100));
  righe.push(`oltre la durata del corso più un anno: ${I <= V.isee_base_257 ? '0 €' : `7% di (${fmtEur(I)} − 13.000 €) = ${fmtEur(cent(base))}`} più il 50%, con un minimo di 200 € = ${fmtEur(massimo)} al massimo`);
  return { stato: 'tetto_fuori_corso', massimo, righe, regole: ['tetto_258', 'tetto_257'] };
}

// ---------- borsa di studio (d.lgs. 68/2012, D.M. 1320/2021, d.d. 175 e 176/2026) ----------

const REQUISITI = {
  laurea: { 2: 25, 3: 80, 4: 135 },
  magistrale: { 2: 30, 3: 80 },
  ciclo5: { 2: 25, 3: 80, 4: 135, 5: 190, 6: 245 },
  ciclo6: { 2: 25, 3: 80, 4: 135, 5: 190, 6: 245, 7: 300 },
};
/** I crediti chiesti entro il 10 agosto per la borsa dell'anno indicato (null al primo anno o fuori durata). */
export const requisitoCrediti = (corso, anno) => REQUISITI[corso]?.[anno] ?? null;

/** Anni (anche il mezzo anno finale) in cui spetta la borsa: semestri = durata × 2 + 1 (+ 2 con disabilità). */
export function anniBorsa(corso, disabile = false) {
  const semestri = DURATA[corso] * 2 + 1 + (disabile ? 2 : 0);
  return { semestri, anni: Math.ceil(semestri / 2) };
}

/** Il bonus ancora utilizzabile: 5 crediti per il secondo anno, 12 per il terzo, 15 dopo, meno quelli già usati. */
export function bonusDisponibile({ corso, anno, usato = 0, residuo = null }) {
  if (corso === 'magistrale') return Math.max(0, pos(residuo) ?? 0);
  const A = intero(anno);
  if (!A || A < 2) return 0;
  const maturato = A === 2 ? 5 : A === 3 ? 12 : 15;
  return Math.max(0, maturato - (pos(usato) ?? 0));
}

/**
 * L'importo minimo della borsa 2026/27 (d.d. 175/2026) con gli aumenti nazionali.
 * @param {{ abitazione:string, isee?:number, stem?:boolean, ultimoSemestre?:boolean }} p
 * @returns {{ base, aumenti:[{titolo, euro}], totale, intera:boolean, righe:string[] }|null}
 */
export function importoBorsa({ abitazione, isee, stem, ultimoSemestre }) {
  const base = { fuori_sede: V.borsa_fuori_sede, pendolare: V.borsa_pendolare, in_sede: V.borsa_in_sede }[abitazione];
  if (!base) return null;
  const I = pos(isee);
  const meta = V.isee_borsa / 2, dueTerzi = cent(V.isee_borsa * 2 / 3);
  const aumenti = [];
  if (I !== null && I <= meta) aumenti.push({ titolo: `ISEE fino a ${fmtEur(cent(meta))} (metà del limite nazionale): +15%`, euro: cent(base * 0.15), regola: 'borsa_15' });
  if (vero(stem)) aumenti.push({ titolo: 'Studentessa di un corso STEM: +20%', euro: cent(base * 0.20), regola: 'borsa_stem' });
  const nome = { fuori_sede: 'fuori sede', pendolare: 'pendolare', in_sede: 'in sede' }[abitazione];
  const righe = [`importo minimo ${ANNO} per chi è ${nome}: ${fmtEur(base)}`, ...aumenti.map((a) => `${a.titolo}: ${fmtEur(a.euro)}`)];
  // con due aumenti la somma non è scritta nel decreto: si conta il più alto, e si dice quanto sarebbe sommandoli
  let totale = cent(base + Math.max(0, ...aumenti.map((a) => a.euro)));
  if (aumenti.length > 1) righe.push(`se il bando somma i due aumenti: ${fmtEur(cent(base + aumenti.reduce((t, a) => t + a.euro, 0)))}; qui conto solo il più alto`);
  if (ultimoSemestre) { totale = cent(totale / 2); righe.push(`ultimo semestre: metà = ${fmtEur(totale)}`); }
  else righe.push(`totale: ${fmtEur(totale)} l'anno`);
  const intera = I === null ? null : I <= dueTerzi;
  if (intera === false) righe.push(`con ISEE sopra ${fmtEur(dueTerzi)} il bando può ridurre la borsa, fino alla metà dell'importo minimo`);
  return { base, aumenti, totale, intera, righe };
}

// ---------- esito ----------

function nuovoEsito(caso) {
  return { caso, verdetto: null, voci: [], scadenze: [], passi: [], fonti: [], documento: null, calcolo: null, rimandi: [], ente: null, misure: [] };
}

function strumenti(e, oggi) {
  const voce = (esito, titolo, spiegazione, dato) => e.voci.push(dato ? { esito, titolo, spiegazione, dato } : { esito, titolo, spiegazione });
  const scad = (d, titolo, testo) => d && !e.scadenze.some((x) => x.titolo === titolo) && e.scadenze.push({ data: iso(d), titolo, testo, scaduta: d < oggi, giorniMancanti: Math.max(0, giorniTra(oggi, d)) });
  const usa = (...ids) => e.fonti.push(...ids.map(fonte));
  return { voce, scad, usa };
}

/** Il 10 agosto da cui si contano i crediti per l'anno accademico che inizia dopo «oggi». */
const dieciAgosto = (oggi) => { const a = oggi.getUTCFullYear(); const d = new Date(Date.UTC(a, 7, 10, 12)); return d < oggi ? new Date(Date.UTC(a + 1, 7, 10, 12)) : d; };

function promemoria(s, e, oggi, { borsa = false } = {}) {
  const { scad } = strumenti(e, oggi);
  const fineAnno = new Date(Date.UTC(oggi.getUTCFullYear(), 11, 31, 12));
  scad(fineAnno, 'Scade la DSU per l\'ISEE di quest\'anno', `${R.isee_validita.testo} Per il bando dell'anno prossimo rifalla da gennaio.`);
  const decreti = new Date(Date.UTC(oggi.getUTCMonth() >= 2 ? oggi.getUTCFullYear() + 1 : oggi.getUTCFullYear(), 1, 28, 12));
  scad(decreti, 'Escono le soglie ISEE e gli importi delle borse del prossimo anno', 'Il Ministero aggiorna ogni anno, entro il 28 febbraio, i limiti ISEE e ISPE e gli importi minimi delle borse (D.M. 1320/2021, art. 3, comma 10, e art. 4, comma 3). Poi le Regioni pubblicano i bandi, di solito tra giugno e settembre.');
  scad(dieciAgosto(oggi), 'Data dei crediti per il prossimo anno', 'I crediti per la borsa e per la no tax area del prossimo anno accademico si contano fino al 10 agosto: registra gli esami entro quella data.');
  if (borsa && intero(s.anno) === 1) {
    const a = oggi.getUTCMonth() >= 8 ? oggi.getUTCFullYear() + 1 : oggi.getUTCFullYear();
    scad(new Date(Date.UTC(a, 10, 30, 12)), 'Almeno 20 crediti per non perdere la borsa del primo anno', R.revoca.testo);
  }
  const ente = e.ente;
  if (ente?.scadenza && data(ente.scadenza) >= oggi) scad(data(ente.scadenza), `Domanda di borsa ${ANNO}: ${ente.breve}`, `Scadenza del bando ${ANNO} letta sul sito dell'ente. ${ente.scadenze_note || ''}`.trim());
}

function schedaEnte(e, ente, area) {
  if (ente) {
    const passata = ente.scadenza ? ` La domanda ${ANNO} si chiudeva il ${lungo(data(ente.scadenza))}.` : '';
    e.ente = { ...ente, regione: areaDi(ente.area)?.nome, testo: `${ente.ente}.${passata}${ente.nota ? ` ${ente.nota}` : ''}` };
  } else if (area) {
    const lista = entiDi(area);
    e.ente = { breve: null, regione: areaDi(area)?.nome, nota: areaDi(area)?.nota, scelta: lista.map((x) => x.breve), testo: `In ${areaDi(area)?.nome} ${lista.length === 1 ? 'c\'è un ente' : `ci sono ${lista.length} enti o atenei`}: ${lista.map((x) => x.breve).join(', ')}. Scegli quello della tua università.` };
  }
}

// ---------- 1. tasse ----------

function tasse(s, e, oggi) {
  const { voce, usa } = strumenti(e, oggi);
  const ente = enteScelto(s);
  schedaEnte(e, ente, s.area);
  usa('contributo', 'no_tax', 'no_tax_legge', 'tetto_257', 'tetto_258', 'ateneo', 'esonero_idonei', 'tassa_regionale');
  const righe = [];

  if (falso(s.statale)) {
    usa('esclusi');
    e.verdetto = { tono: 'forse', titolo: 'Per le università non statali decide l\'ateneo', testo: `${R.esclusi.testo} Restano la tassa regionale e l'esonero per chi è idoneo alla borsa, nei limiti dei fondi riservati dall'ateneo.` };
    tassaRegionaleVoce(s, e, ente, voce, righe);
    e.calcolo = righe.length ? { righe } : null;
    promemoria(s, e, oggi);
    return;
  }
  if (s.statale === undefined || s.statale === null || s.statale === '' || s.statale === 'non_so') voce('dato', 'L\'università è statale?', 'I tetti di legge valgono solo per le università statali: qui li applico come se lo fosse.', 'statale');
  if (s.area === 'trento') {
    usa('esclusi');
    voce('forse', 'L\'Università di Trento ha regole sue', 'I commi da 252 a 267 della legge 232/2016 non valgono per l\'Università di Trento: guarda il regolamento dell\'ateneo e il bando dell\'Opera Universitaria.');
  }
  if (vero(s.disabilita)) {
    voce('si', 'Handicap o invalidità almeno del 66%: esonero totale', R.esonero_idonei.testo);
    e.verdetto = { tono: 'si', titolo: 'Non paghi tasse né contributi universitari', testo: 'Con handicap riconosciuto (legge 104/1992, art. 3, comma 1) o invalidità almeno del 66% l\'università ti esonera del tutto. Per la tassa regionale guarda il bando della tua Regione.' };
    tassaRegionaleVoce(s, e, ente, voce, righe);
    e.calcolo = righe.length ? { righe } : null;
    promemoria(s, e, oggi);
    return;
  }
  const c = contributoMassimo({ isee: s.isee, corso: s.corso, anno: s.anno, cfu: s.cfu_anno });
  if (c.stato === 'dato') {
    const nomi = { isee: ['Qual è il tuo ISEE?', 'Serve l\'ISEE per le prestazioni universitarie: la soglia della no tax area è 22.000 euro.'], anno: ['Da quanti anni sei iscritto?', 'Conta gli anni accademici dall\'immatricolazione a questo corso, compreso il 2026/27.'], corso: ['Che corso frequenti?', 'La durata del corso decide fino a quando valgono i tetti di legge.'], cfu_anno: ['Quanti crediti hai fatto nell\'ultimo anno?', 'Per il secondo anno servono 10 crediti entro il 10 agosto del primo; per gli anni dopo 25 crediti nei dodici mesi prima del 10 agosto.'] };
    const [t, sp] = nomi[c.mancante];
    voce('dato', t, sp, c.mancante);
    e.verdetto = { tono: 'dato', titolo: 'Serve un dato per fare il conto', testo: `${t} ${sp}` };
  } else {
    righe.push(...c.righe);
    usa(...c.regole);
    if (c.stato === 'esonero') {
      voce('si', 'Sei nella no tax area', R.no_tax.testo);
      e.verdetto = { tono: 'si', titolo: 'Per legge non paghi il contributo universitario', testo: `Con ISEE fino a 22.000 euro, nei tempi del corso e con i crediti, l'università statale ti esonera del tutto. Paghi solo l'imposta di bollo e la tassa regionale, se non sei idoneo alla borsa.` };
    } else if (c.stato === 'tetto' || c.stato === 'tetto_fuori_corso') {
      voce('si', `Il contributo non può superare ${fmtEur(c.massimo)}`, c.stato === 'tetto' ? R.tetto_257.testo : R.tetto_258.testo);
      e.verdetto = { tono: 'si', titolo: `Al massimo ${fmtEur(c.massimo)} di contributo per il ${ANNO}`, testo: `È il tetto di legge per un'università statale: il tuo ateneo può chiedere meno, non di più. In più ci sono l'imposta di bollo e la tassa regionale.` };
      if (c.stato === 'tetto_fuori_corso') voce('forse', 'Sei oltre la durata del corso più un anno', 'Il tetto cresce del 50%, con un minimo di 200 euro, ma vale finché hai i crediti dell\'anno.');
    } else {
      voce('forse', 'La legge non fissa un tetto per te', pos(s.isee) > V.isee_tetto ? 'Sopra 30.000 euro di ISEE il contributo lo decide l\'ateneo con il suo regolamento.' : 'Senza i crediti richiesti (10 per il secondo anno, 25 dopo) il tetto di legge non vale: decide il regolamento dell\'ateneo, che può comunque prevedere riduzioni.');
      e.verdetto = { tono: 'forse', titolo: 'Decide il regolamento del tuo ateneo', testo: R.ateneo.testo };
    }
  }
  const soglia = ente?.soglie?.isee || V.isee_borsa;
  if (pos(s.isee) !== null && pos(s.isee) <= soglia) voce('forse', 'Se chiedi la borsa e sei idoneo non paghi niente', `${R.esonero_idonei.testo} La soglia ISEE della borsa${ente?.soglie?.isee ? ` nel bando ${ente.breve}` : ' (limite nazionale)'} è ${fmtEur(soglia)}.`);
  tassaRegionaleVoce(s, e, ente, voce, righe);
  e.calcolo = righe.length ? { righe } : null;
  e.passi.push(
    { titolo: 'Fai l\'ISEE per le prestazioni universitarie', testo: 'Con la DSU all\'INPS o al CAF, prima della scadenza della rata indicata dall\'ateneo: senza ISEE paghi l\'importo pieno.' },
    { titolo: 'Leggi il regolamento sulla contribuzione del tuo ateneo', testo: 'Lì trovi le fasce, le rate e gli esoneri in più: molti atenei vanno oltre i minimi di legge.' },
    { titolo: 'Se ti chiedono più del tetto', testo: 'Scrivi alla segreteria studenti chiedendo il ricalcolo con la legge 232/2016, art. 1, commi 255-258, e il D.M. 1014/2021.' },
  );
  promemoria(s, e, oggi);
}

function tassaRegionaleVoce(s, e, ente, voce, righe) {
  const dove = !ente ? (s.area ? 'ente' : 'area') : undefined;
  const t = tassaRegionale(ente, s.isee);
  if (t) {
    righe.push(`tassa regionale ${ente.breve}: ${fmtEur(t.euro)} (${t.fonte})`);
    voce('si', `Tassa regionale: ${fmtEur(t.euro)}`, `${R.tassa_regionale.testo} Importo letto: ${t.fonte}.`);
  } else {
    voce(ente?.tassa_testo ? 'forse' : 'dato', 'Tassa regionale: da 120 a 200 euro', `${R.tassa_regionale.testo}${ente?.tassa_testo ? ` Nel bando ${ente.breve}: ${ente.tassa_testo}` : ''}`, dove);
  }
}

// ---------- 2. borsa ----------

function borsaControlli(s, e, oggi, { voce, usa }) {
  const ente = enteScelto(s);
  const sogliaIsee = ente?.soglie?.isee || V.isee_borsa;
  const sogliaIspe = ente?.soglie?.ispe || V.ispe_borsa;
  const daBando = Boolean(ente?.soglie?.isee);
  const ostacoli = [], dati = [];
  const I = pos(s.isee), P = pos(s.ispe);
  usa('borsa_soglie');
  if (I === null) dati.push(['isee', 'Qual è il tuo ISEE?', `Serve l'ISEE per le prestazioni universitarie: il limite ${daBando ? `del bando ${ente.breve}` : 'nazionale'} è ${fmtEur(sogliaIsee)}.`]);
  else if (I <= sogliaIsee) voce('si', `ISEE entro la soglia (${fmtEur(sogliaIsee)})`, `${daBando ? `Soglia del bando ${ente.breve} ${ANNO}.` : 'Limite nazionale: il bando della tua Regione può essere più basso, fino al 30% in meno.'}`);
  else ostacoli.push([`ISEE sopra la soglia di ${fmtEur(sogliaIsee)}`, daBando ? `È la soglia del bando ${ente.breve} ${ANNO}.` : R.borsa_soglie.testo]);
  if (P === null) dati.push(['ispe', 'Qual è il tuo ISPE?', `Lo trovi nell'attestazione ISEE: il limite ${daBando ? `del bando ${ente.breve}` : 'nazionale'} è ${fmtEur(sogliaIspe)}.`]);
  else if (P <= sogliaIspe) voce('si', `ISPE entro la soglia (${fmtEur(sogliaIspe)})`, 'L\'indicatore del patrimonio: va rispettato insieme all\'ISEE.');
  else ostacoli.push([`ISPE sopra la soglia di ${fmtEur(sogliaIspe)}`, 'Basta superare uno dei due indicatori per restare fuori.']);
  if (vero(s.gia_titolo)) ostacoli.push(['Hai già un titolo dello stesso livello', 'La borsa spetta solo per conseguire per la prima volta un titolo di quel livello (D.M. 1320/2021, art. 2, comma 1).']);

  const A = intero(s.anno), corso = s.corso, dis = vero(s.disabilita);
  let ultimoSemestre = false;
  if (!DURATA[corso]) dati.push(['corso', 'Che corso frequenti?', 'Durata e crediti richiesti cambiano tra triennale, magistrale e ciclo unico.']);
  else if (A === null) dati.push(['anno', 'A quale anno ti iscrivi?', 'Conta gli anni dall\'immatricolazione a questo corso, compreso il 2026/27.']);
  else {
    usa('borsa_durata');
    const { semestri, anni } = anniBorsa(corso, dis);
    if (A > anni) ostacoli.push([`Oltre la durata della borsa (${semestri} semestri)`, `${R.borsa_durata.testo}${dis ? ' Con disabilità la durata è più lunga, ed è già contata.' : ''}`]);
    else {
      ultimoSemestre = A === anni;
      if (ultimoSemestre) voce('forse', 'È l\'ultimo semestre di borsa', 'Per l\'ultimo semestre la borsa è la metà dell\'importo annuale.');
      if (A === 1) {
        usa('merito_primo_anno', 'revoca');
        voce('si', 'Al primo anno conta solo la condizione economica', R.merito_primo_anno.testo);
      } else {
        const chiesti = requisitoCrediti(corso, A);
        const id = corso === 'laurea' ? 'merito_laurea' : corso === 'magistrale' ? 'merito_magistrale' : 'merito_ciclo';
        usa(id, 'bonus');
        const C = pos(s.cfu_totali);
        if (chiesti === null) voce('dato', 'I crediti per quest\'anno li fissa il bando', 'Per gli anni in più degli studenti con disabilità i requisiti sono individuali.');
        else if (C === null) dati.push(['cfu_totali', `Quanti crediti hai in tutto al 10 agosto?`, `Per il ${A}° anno ne servono ${chiesti}${dis ? ' (con disabilità il bando può chiederne fino al 40% in meno)' : ''}, più il bonus se ti manca qualcosa.`]);
        else {
          const bonus = bonusDisponibile({ corso, anno: A, usato: s.bonus_usato, residuo: s.bonus_residuo });
          const minimo = dis ? Math.ceil(chiesti * 0.6) : chiesti;
          if (C >= chiesti) voce('si', `Crediti sufficienti: ${C} su ${chiesti}`, R[id].testo);
          else if (C + bonus >= chiesti) voce('si', `Crediti sufficienti con il bonus: ${C} + ${chiesti - C} di bonus`, `${R.bonus.testo} Te ne restano ${bonus - (chiesti - C)} per gli anni dopo.`);
          else if (dis && C + bonus >= minimo) voce('forse', `Crediti sotto i ${chiesti} standard, ma con disabilità il bando può chiederne meno`, R.borsa_disabili.testo);
          else ostacoli.push([`Crediti non sufficienti: ${C}${bonus ? ` più ${bonus} di bonus` : ''} su ${chiesti}`, R[id].testo]);
        }
      }
    }
  }
  return { ente, ostacoli, dati, ultimoSemestre, sogliaIsee };
}

function borsa(s, e, oggi) {
  const { voce, usa } = strumenti(e, oggi);
  const k = borsaControlli(s, e, oggi, { voce, usa });
  schedaEnte(e, k.ente, s.area);
  if (vero(s.disabilita)) usa('borsa_disabili');
  for (const [t, sp] of k.ostacoli) voce('no', t, sp);
  for (const [id, t, sp] of k.dati) voce('dato', t, sp, id);
  if (!s.area && !k.ente) voce('dato', 'Dove studi?', 'La borsa la chiedi all\'ente per il diritto allo studio della Regione dell\'università: soglie, scadenze e importi sono nel suo bando.', 'area');

  const imp = importoBorsa({ abitazione: s.abitazione, isee: s.isee, stem: s.stem, ultimoSemestre: k.ultimoSemestre });
  usa('borsa_importi', 'fuori_sede', 'borsa_riduzione');
  if (imp) {
    e.calcolo = { righe: imp.righe };
    for (const a of imp.aumenti) usa(a.regola);
    if (vero(s.disabilita)) e.calcolo.righe.push('con disabilità il bando può aumentare la borsa fino al 40%');
  } else voce('dato', 'Sei fuori sede, pendolare o in sede?', `L'importo minimo cambia: ${fmtEur(V.borsa_fuori_sede)} fuori sede, ${fmtEur(V.borsa_pendolare)} pendolare, ${fmtEur(V.borsa_in_sede)} in sede.`, 'abitazione');

  if (k.ostacoli.length) {
    e.verdetto = { tono: 'no', titolo: 'Con questi dati la borsa non spetta', testo: `${k.ostacoli.map((o) => o[0]).join('; ')}. Controlla gli altri aiuti qui sotto: alloggio, mensa, contributo per l'affitto e le riduzioni del tuo ateneo.` };
  } else if (k.dati.length) {
    e.verdetto = { tono: 'dato', titolo: 'Serve un dato per finire il controllo', testo: k.dati.map((d) => d[1]).join(' ') };
  } else {
    e.verdetto = { tono: 'si', titolo: imp ? `Hai i requisiti: borsa di almeno ${fmtEur(imp.totale)}` : 'Hai i requisiti per la borsa', testo: `Decide l'ente con la graduatoria, nei limiti dei fondi. Da idoneo non paghi tasse universitarie né tassa regionale, anche se la borsa non arriva.${k.ente ? '' : ' Soglie e importi sono quelli nazionali: il bando della tua Regione può avere soglie più basse e importi più alti.'}` };
    usa('esonero_idonei', 'tassa_regionale');
  }
  e.passi.push(
    { titolo: 'Fai l\'ISEE per le prestazioni universitarie', testo: 'La DSU vale fino al 31 dicembre: per un bando del 2027 va rifatta nel 2027.' },
    { titolo: 'Fai la domanda all\'ente della tua Regione entro la scadenza del bando', testo: 'Di solito tra luglio e settembre, anche prima di iscriverti. Il bando va pubblicato almeno 45 giorni prima della scadenza.', link: k.ente?.bando || k.ente?.sito || null },
    { titolo: 'Se sei fuori sede, registra il contratto d\'affitto', testo: 'Per la borsa da fuori sede serve un alloggio a pagamento vicino all\'università per almeno dieci mesi: i termini per consegnare il contratto sono nel bando.' },
  );
  usa('bando_45');
  misure(s, e);
  promemoria(s, e, oggi, { borsa: true });
}

function misure(s, e) {
  e.misure.push(
    { titolo: 'Alloggio', testo: 'Gli enti per il diritto allo studio danno posti nelle residenze ai borsisti fuori sede, con un bando che spesso scade prima di quello della borsa. Se il posto è gratis, alla borsa tolgono fino a 1.500 euro l\'anno.', fonte: fonte('borsa_servizi') },
    { titolo: 'Mensa', testo: 'Ai borsisti l\'ente dà pasti gratis o a prezzo ridotto; per ogni pasto gratuito al giorno alla borsa tolgono fino a 600 euro l\'anno. Con ISEE fino a due terzi del limite nazionale la borsa resta intera.', fonte: fonte('borsa_servizi') },
    { titolo: 'Contributo per l\'affitto', testo: R.contributo_affitto.testo, fonte: fonte('contributo_affitto') },
    { titolo: 'Erasmus e studio all\'estero', testo: R.mobilita.testo, fonte: fonte('mobilita') },
    { titolo: 'Studente indipendente', testo: R.indipendente.testo, fonte: fonte('indipendente') },
    { titolo: 'Medico nella città dell\'università', testo: R.sanita.testo, fonte: fonte('sanita') },
    { titolo: 'Laurea nei tempi', testo: 'Chi si laurea entro la durata del corso riceve in più metà della borsa dell\'ultimo anno.', fonte: fonte('borsa_durata') },
  );
  e.rimandi.push({ titolo: 'Mi spetta', url: '../mi-spetta/', testo: 'Bonus e prestazioni pubbliche per la famiglia, anche regionali.' });
}

// ---------- 3. esito della borsa ----------

function esito(s, e, oggi) {
  const { voce, scad, usa } = strumenti(e, oggi);
  const ente = enteScelto(s);
  schedaEnte(e, ente, s.area);
  usa('tar', 'straordinario');
  const tipo = s.esito_tipo;
  const de = data(s.data_esito);
  let segnale = false;

  if (!tipo) {
    voce('dato', 'Cosa ti hanno comunicato?', 'Esclusione, idoneità senza borsa, revoca o importo sbagliato: i passi sono diversi.', 'esito_tipo');
    e.verdetto = { tono: 'dato', titolo: 'Dimmi cosa ti hanno comunicato', testo: 'Esclusione, idoneità senza borsa, revoca del primo anno o importo sbagliato.' };
    return;
  }
  if (tipo === 'idoneo') {
    usa('esonero_idonei', 'tassa_regionale');
    voce('si', 'Da idoneo non paghi tasse universitarie né tassa regionale', `${R.esonero_idonei.testo} ${R.tassa_regionale.testo}`);
    voce('forse', 'La borsa può arrivare con lo scorrimento della graduatoria', 'Dipende dai fondi della Regione. Per il 2026 il fondo statale per le borse è stato aumentato di 288 milioni di euro (d.l. 162/2026, art. 5): controlla gli avvisi dell\'ente.');
    e.verdetto = { tono: 'si', titolo: 'Da idoneo hai già l\'esonero dalle tasse', testo: 'Se hai pagato la prima rata, l\'università te la deve rimborsare. La borsa arriva se si liberano fondi: segui gli avvisi dell\'ente.' };
    e.passi.push({ titolo: 'Chiedi all\'università il rimborso della prima rata', testo: 'Le università rimborsano agli idonei la prima rata pagata (d.lgs. 68/2012, art. 9, comma 8).' });
  }
  if (tipo === 'revoca') {
    usa('revoca', 'merito_primo_anno');
    const c = pos(s.cfu_30nov);
    if (c === null) voce('dato', 'Quanti crediti avevi al 30 novembre?', 'La revoca del primo anno scatta se al 30 novembre dell\'anno dopo l\'iscrizione hai meno di 20 crediti.', 'cfu_30nov');
    else if (c >= 20) { segnale = true; voce('no', `Segnale: risultano ${c} crediti, la soglia è 20`, 'Con almeno 20 crediti riconosciuti entro il 30 novembre la revoca per merito non dovrebbe scattare: chiedi il riesame allegando il libretto.'); }
    else voce('forse', `Hai ${c} crediti su 20`, 'L\'ente in casi eccezionali può spostare il termine di non oltre 90 giorni (D.M. 1320/2021, art. 5, comma 4): spiega il motivo. Se la revoca resta, puoi chiedere di restituire a rate.');
    e.verdetto = segnale
      ? { tono: 'si', titolo: 'Chiedi il riesame: i crediti ci sono', testo: 'Allega il libretto con le date degli esami. Intanto non pagare la restituzione senza una risposta scritta.' }
      : { tono: 'forse', titolo: 'Chiedi una proroga o la restituzione a rate', testo: R.revoca.testo };
  }
  if (tipo === 'escluso' || tipo === 'importo') {
    const k = borsaControlli(s, e, oggi, { voce: () => {}, usa });
    if (tipo === 'escluso') {
      const m = s.motivo;
      if (m === 'merito' && k.dati.every((d) => d[0] !== 'cfu_totali') && intero(s.anno) > 1 && !k.ostacoli.some((o) => /Crediti/.test(o[0]))) { segnale = true; voce('no', 'Segnale: con i tuoi numeri i crediti bastano', `Con ${s.cfu_totali} crediti${s.bonus_usato || s.bonus_residuo ? ' e il bonus' : ''} raggiungi il requisito del ${s.anno}° anno. Controlla che l'ente abbia contato gli esami registrati entro il 10 agosto.`); }
      if (m === 'isee' && pos(s.isee) !== null && pos(s.isee) <= k.sogliaIsee && (pos(s.ispe) === null || !k.ostacoli.some((o) => /ISPE/.test(o[0])))) { segnale = true; voce('no', 'Segnale: l\'ISEE che hai indicato è entro la soglia', 'Controlla che l\'ente abbia usato l\'ISEE per le prestazioni universitarie giusto (stesso nucleo, DSU senza omissioni o difformità).'); }
      if (m === 'documenti' || m === 'scadenza') voce('forse', m === 'documenti' ? 'Esclusione per documenti' : 'Esclusione per domanda fuori tempo', 'Se l\'errore è dell\'ente o del sistema (ricevuta, PEC, blocco del portale) allegalo alla richiesta di riesame. Le scadenze del bando sono di norma perentorie.');
      for (const [t, sp] of k.ostacoli) voce('forse', `Dal controllo: ${t.charAt(0).toLowerCase()}${t.slice(1)}`, sp);
      if (!m) voce('dato', 'Per quale motivo?', 'Il motivo è scritto nella graduatoria o nella comunicazione dell\'ente.', 'motivo');
      e.verdetto = segnale
        ? { tono: 'si', titolo: 'Chiedi il riesame all\'ente: c\'è un segnale di errore', testo: 'Usa la lettera qui sotto entro il termine del bando. Il riesame è gratuito; se non basta, restano il TAR o il ricorso straordinario.' }
        : { tono: 'forse', titolo: 'Controlla il motivo e, se serve, chiedi il riesame', testo: 'Leggi il motivo nella graduatoria. Se trovi un errore, la richiesta di riesame va fatta entro il termine del bando, spesso pochi giorni.' };
    } else {
      usa('fuori_sede', 'borsa_importi');
      voce('forse', 'Fuori sede vuol dire alloggio a pagamento per almeno dieci mesi', R.fuori_sede.testo);
      const imp = importoBorsa({ abitazione: s.abitazione, isee: s.isee, stem: s.stem, ultimoSemestre: k.ultimoSemestre });
      if (imp) e.calcolo = { righe: imp.righe };
      e.verdetto = { tono: 'forse', titolo: 'Chiedi la correzione con il contratto in mano', testo: 'Allega il contratto registrato e le ricevute dell\'affitto, o il documento che prova la tua condizione. Il bando dice entro quando.' };
    }
  }
  if (tipo !== 'idoneo') {
    e.documento = { tipo: tipo === 'revoca' && !segnale ? 'proroga' : 'riesame', segnale };
    const g = intero(s.giorni_ente);
    if (de && g) scad(aggiungiGiorni(de, g), 'Ultimo giorno per l\'istanza all\'ente', `Il termine che hai letto nel bando: ${g} giorni dalla comunicazione. Controlla se il bando conta i giorni in modo diverso (lavorativi, dalla pubblicazione).`);
    else if (!g) voce('dato', 'Entro quanti giorni puoi chiedere il riesame all\'ente?', 'Lo scrive il bando o la graduatoria: spesso pochi giorni dalla pubblicazione.', 'giorni_ente');
    if (de) {
      scad(scadenza(de, R.tar.giorni, { feriale: true, slitta: true }), 'Ultimo giorno per il ricorso al TAR', `${R.tar.testo} Conteggio dalla data della comunicazione, agosto escluso.`);
      scad(scadenza(de, R.straordinario.giorni, { slitta: true }), 'Ultimo giorno per il ricorso straordinario al Presidente della Repubblica', R.straordinario.testo);
    } else voce('dato', 'Quando ti è arrivata la comunicazione?', 'Da quella data partono i termini per il riesame e per i ricorsi.', 'data_esito');
    e.passi.push(
      { titolo: 'Chiedi il riesame all\'ente', testo: 'Con la lettera qui sotto, per PEC o dal portale dell\'ente, entro il termine del bando. Allega libretto, ISEE, contratto o ricevute.', link: ente?.sito || null },
      { titolo: 'Chiedi di vedere gli atti', testo: 'Se non capisci come hanno calcolato crediti o ISEE, chiedi gli atti della tua pratica.' },
      { titolo: 'Se il riesame non basta', testo: 'Ricorso al TAR entro 60 giorni (con un avvocato) o ricorso straordinario al Presidente della Repubblica entro 120 giorni. Associazioni studentesche e sindacati degli studenti spesso aiutano gratis.' },
    );
    e.rimandi.push({ titolo: 'Chiedo gli atti', url: '../chiedo-gli-atti/', testo: 'Per vedere la tua pratica: come hanno contato crediti, ISEE e documenti.' });
  }
  promemoria(s, e, oggi, { borsa: true });
}

// ---------- 4. detrazioni ----------

function detrazioni(s, e, oggi) {
  const { voce, usa } = strumenti(e, oggi);
  usa('detrazione_tasse', 'detrazione_affitto', 'detrazione_limiti', 'nuovo_testo_unico');
  const righe = [];
  let totale = 0;
  if (falso(s.tracciabile)) {
    voce('no', 'Pagamenti in contanti', 'La detrazione del 19% spetta solo se paghi con bonifico, carta, bollettino o altri mezzi tracciabili.');
    e.verdetto = { tono: 'no', titolo: 'Senza pagamenti tracciabili niente detrazione', testo: R.detrazione_limiti.testo };
    return;
  }
  const T = pos(s.tasse_pagate);
  if (T === null) voce('dato', 'Quanto hai pagato di tasse universitarie nell\'anno?', 'Conta quello pagato tra gennaio e dicembre, anche se riguarda due anni accademici.', 'tasse_pagate');
  else if (falso(s.statale)) { voce('forse', 'Università non statale: detrazione entro un limite', 'Il Ministero fissa ogni anno l\'importo massimo detraibile per area di studi e Regione (per le spese 2025: D.M. 1126 del 31/12/2025).'); righe.push(`tasse ${fmtEur(T)}: detraibili entro il limite del decreto ministeriale`); }
  else { const d = cent(T * 0.19); totale += d; righe.push(`19% di ${fmtEur(T)} di tasse = ${fmtEur(d)}`); voce('si', `Tasse universitarie: ${fmtEur(d)} di detrazione`, R.detrazione_tasse.testo); }

  const A = pos(s.affitto);
  if (A !== null && A > 0) {
    const cond = [[s.distanza, 'almeno 100 km dal Comune di residenza', 'distanza'], [s.provincia_diversa, 'in un\'altra provincia', 'provincia_diversa'], [s.contratto, 'con un contratto regolare (legge 431/1998) o con un ente, un collegio o una residenza', 'contratto']];
    const no = cond.filter(([v]) => falso(v));
    const manca = cond.filter(([v]) => v === undefined || v === null || v === '' || v === 'non_so');
    if (no.length) voce('no', 'Affitto: la detrazione non spetta', `Serve un alloggio ${no.map((c) => c[1]).join(' e ')}. ${R.detrazione_affitto.testo}`);
    else if (manca.length) for (const [, t, id] of manca) voce('dato', `L'università è ${t}?`, R.detrazione_affitto.testo, id);
    else { const base = Math.min(A, V.affitto_tetto); const d = cent(base * 0.19); totale += d; righe.push(`19% di ${fmtEur(base)} di affitto${A > V.affitto_tetto ? ` (tetto ${fmtEur(V.affitto_tetto)})` : ''} = ${fmtEur(d)}`); voce('si', `Affitto da fuori sede: ${fmtEur(d)} di detrazione`, R.detrazione_affitto.testo); }
  }
  const red = pos(s.reddito);
  if (red !== null && red > 120000 && totale) {
    const k = Math.max(0, (240000 - red) / 120000);
    const ridotta = cent(totale * k);
    righe.push(`reddito oltre 120.000 €: (240.000 − ${fmtEur(red)}) / 120.000 = ${(k * 100).toFixed(1).replace('.', ',')}% → ${fmtEur(ridotta)}`);
    totale = ridotta;
  }
  if (red !== null && red > 75000) voce('forse', 'Reddito oltre 75.000 euro: c\'è un tetto alle spese detraibili', 'Il tetto vale per tutte le detrazioni insieme e cresce con i figli a carico (d.P.R. 917/1986, art. 16-ter).');
  if (totale) righe.push(`detrazione totale: ${fmtEur(totale)}`);
  e.calcolo = righe.length ? { righe } : null;
  voce('forse', 'Chi detrae', 'La detrazione la prende chi paga: anche il genitore che ha lo studente a carico. Le ricevute vanno intestate allo studente, con il pagamento fatto dal genitore.');
  e.verdetto = totale
    ? { tono: 'si', titolo: `Detrazione di ${fmtEur(totale)}`, testo: 'Si indica nel modello 730 o Redditi (quadro degli oneri detraibili al 19%) dell\'anno dopo il pagamento. Conserva ricevute e contratto.' }
    : { tono: e.voci.some((v) => v.esito === 'no') ? 'no' : 'dato', titolo: e.voci.some((v) => v.esito === 'no') ? 'Con questi dati non c\'è detrazione' : 'Servono gli importi pagati', testo: 'Le tasse di un\'università statale si detraggono per intero al 19%; l\'affitto da fuori sede fino a 2.633 euro.' };
  e.passi.push(
    { titolo: 'Scarica le ricevute dal portale dell\'ateneo', testo: 'Spesso sono già nella dichiarazione precompilata: controllale.' },
    { titolo: 'Dal 1° gennaio 2027 cambia il numero dell\'articolo, non la regola', testo: R.nuovo_testo_unico.testo },
  );
}

// ---------- valutazione ----------

/**
 * Valuta una situazione universitaria.
 * @param {object} situazione  situazione.caso in CASI; le altre chiavi sono le risposte (vedi src/domande.js).
 *   tasse:       area, ente, statale, corso, anno, cfu_anno, isee, disabilita
 *   borsa:       area, ente, corso, anno, cfu_totali, bonus_usato, bonus_residuo, isee, ispe, abitazione, stem, disabilita, gia_titolo
 *   esito:       esito_tipo (ESITI), motivo (MOTIVI), data_esito, giorni_ente, cfu_30nov e le risposte della borsa
 *   detrazioni:  statale, tasse_pagate, affitto, distanza, provincia_diversa, contratto, tracciabile, reddito
 * @param {{ oggi?: string }} opz  data di riferimento 'AAAA-MM-GG' (di default oggi)
 * @returns {{ caso, verdetto:{tono,titolo,testo}, voci, calcolo, scadenze, passi, fonti, documento, rimandi, ente, misure }}
 */
export function valutaUniversita(situazione = {}, opz = {}) {
  const s = situazione || {};
  const oggi = oggiDi(opz.oggi);
  const e = nuovoEsito(s.caso || null);
  const casi = { tasse, borsa, esito, detrazioni };
  if (!casi[s.caso]) {
    e.verdetto = { tono: 'dato', titolo: 'Scegli cosa ti serve', testo: 'Tasse universitarie, borsa di studio, un\'esclusione o una revoca, le detrazioni nella dichiarazione dei redditi.' };
    return e;
  }
  casi[s.caso](s, e, oggi);
  e.fonti = unici(e.fonti);
  e.scadenze.sort((a, b) => a.data.localeCompare(b.data));
  return e;
}

// ---------- testo semplice ----------

/** L'esito di valutaUniversita in testo semplice, per il server MCP e per chi copia. */
export function testo(esito) {
  if (!esito) return '';
  const righe = [];
  const v = esito.verdetto;
  if (v) righe.push(`${v.titolo}.`, v.testo);
  if (esito.calcolo?.righe?.length) righe.push(...esito.calcolo.righe.map((r) => `Calcolo: ${r}`));
  for (const x of esito.voci || []) righe.push(`- ${x.titolo}: ${x.spiegazione}`);
  if (esito.ente) righe.push(`Ente: ${esito.ente.testo}${esito.ente.bando ? ` Bando: ${esito.ente.bando}` : esito.ente.sito ? ` Sito: ${esito.ente.sito}` : ''}`);
  for (const m of esito.misure || []) righe.push(`${m.titolo}: ${m.testo}`);
  for (const r of esito.rimandi || []) if (r.url.startsWith('..')) righe.push(`Vedi «${r.titolo}»: ${r.testo}`);
  if (esito.scadenze?.length) {
    righe.push('Scadenze:');
    for (const s of esito.scadenze) righe.push(`- ${lungo(data(s.data))}: ${s.titolo}${s.scaduta ? ' (passata)' : ''}. ${s.testo}`);
  }
  if (esito.passi?.length) {
    righe.push('Passi:');
    esito.passi.forEach((p, i) => righe.push(`${i + 1}. ${p.titolo}. ${p.testo}`));
  }
  if (esito.fonti?.length) {
    righe.push(`Fonti (verificate il ${lungo(data(VERIFICATO))}):`);
    for (const f of esito.fonti) righe.push(`- ${f.titolo}: ${f.url}`);
  }
  righe.push(`Soglie e importi valgono per l'anno accademico ${ANNO}: quelli del 2027/2028 li fissa il Ministero entro febbraio 2027 e i bandi regionali escono tra la primavera e l'estate. Informazioni sulle regole, non un parere legale: decidono l'università, l'ente per il diritto allo studio o il giudice.`);
  return righe.join('\n');
}

// ---------- «Per te» ----------

/** Il riquadro per «Per te» (gruppo «diritti»): l'ente per il diritto allo studio della Regione di residenza. */
export function riquadroPerTe({ regione, sigla } = {}) {
  const area = areaDa(regione, sigla);
  const lista = area ? entiDi(area) : [];
  if (!lista.length) return null;
  const a = areaDi(area);
  const uno = lista.length === 1 ? lista[0] : null;
  const soglie = uno?.soglie?.isee ? `nel bando ${ANNO} ISEE fino a ${fmtEur(uno.soglie.isee)}` : `ISEE fino a ${fmtEur(V.isee_borsa)} (limite nazionale ${ANNO})`;
  return {
    id: 'universita', gruppo: 'diritti', etichetta: 'Università',
    titolo: uno ? `Borse di studio: ${uno.breve}` : `Borse di studio in ${a.nome}: ${lista.length} enti o atenei`,
    testo: [`Borsa da ${fmtEur(V.borsa_fuori_sede)} per chi è fuori sede, con ${soglie}. Fino a 22.000 euro di ISEE niente contributo nelle università statali, se sei in pari con gli esami.`, a.nota || uno?.nota || '', 'Se studi in un\'altra Regione, la borsa la chiedi all\'ente di quella Regione.'].filter(Boolean).join(' '),
    tono: null,
    azioni: [{ strumento: 'universita', ancora: `area=${area}`, testo: 'Tasse e borse di studio' }, uno ? { href: uno.sito, testo: 'Il sito dell\'ente' } : null].filter(Boolean),
    fonte: `D.d. MUR 175 e 176/2026; legge 232/2016; D.M. 1014/2021; siti degli enti per il diritto allo studio (letti il 13/12/2026)`,
  };
}
