// Regole di «Bollo, RC e revisione dell'auto»: quanto costa il bollo nella tua Regione (con superbollo,
// esenzioni e riduzioni), quando si paga e quando si prescrive; la classe di merito CU dell'RC auto
// (legge Bersani, malus, 15 giorni di tolleranza, niente tacito rinnovo); quando scade la revisione.
// Regole scritte come codice, con la norma accanto; niente DOM: le stesse funzioni servono al server MCP.
// Norme lette sui testi vigenti al 13/12/2026 su Normattiva, regolamento IVASS n. 58/2026 dal sito IVASS,
// tariffe regionali 2026 dai tariffari ACI e delle Regioni (elenco completo in auto/dati/fonti.json).
// Vale per le autovetture a uso privato o con taxi e noleggio con conducente per la revisione; moto,
// autocarri e camper hanno tariffe diverse e qui non si calcolano.

import TERRITORI, { BASE, LETTO_IL } from './dati/regioni.js';
import { data, iso, aggiungiGiorni, giorniTra, oggi as oggiDi } from './comune/date.js';

export const VERIFICATO = '2026-12-13';
export { TERRITORI, BASE, LETTO_IL };

const NA = 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:';
const VIG = '!vig=2026-12-13';

/** Le fonti: id → { titolo, url }. Ogni cifra del calcolo ne cita una. */
export const FONTI = {
  l296_321: { titolo: 'Legge 296/2006, art. 1, comma 321 e Tabella 2: tariffe nazionali del bollo per kW e classe Euro (fino a 100 kW e oltre)', url: `${NA}stato:legge:2006-12-27;296~art1-com321${VIG}` },
  dlgs147_20: { titolo: 'D.lgs. 147/2026, art. 20: le Euro 6 e successive pagano come le Euro 4 e 5', url: `${NA}stato:decreto.legislativo:2026-08-07;147~art20${VIG}` },
  dl98_23: { titolo: 'D.l. 98/2011, art. 23, comma 21: superbollo di 20 euro per ogni kW oltre 185', url: `${NA}stato:decreto.legge:2011-07-06;98~art23${VIG}` },
  dl201_16: { titolo: 'D.l. 201/2011, art. 16, comma 15-ter: superbollo al 60, 30 e 15% dopo 5, 10 e 15 anni dalla costruzione, niente dopo 20', url: `${NA}stato:decreto.legge:2011-12-06;201~art16${VIG}` },
  dlgs147_13: { titolo: 'D.lgs. 147/2026, art. 13, comma 2: dal 2027 le esenzioni regionali non tolgono il superbollo', url: `${NA}stato:decreto.legislativo:2026-08-07;147~art13${VIG}` },
  dl162_2: { titolo: 'D.l. 162/2026, art. 2 (convertito dalla legge 209/2026): esenzione dal bollo 2027 per un\'auto a benzina o gasolio fino a 80 kW', url: `${NA}stato:decreto.legge:2026-09-17;162~art2${VIG}` },
  dpr39_20: { titolo: 'DPR 39/1953 (testo unico delle tasse automobilistiche), art. 20: auto elettriche nuove esenti per cinque anni', url: `${NA}stato:decreto.presidente.repubblica:1953-02-05;39${VIG}` },
  l449_17: { titolo: 'Legge 449/1997, art. 17, comma 5: un quarto della tassa per le auto solo a GPL o metano e per le elettriche dopo i cinque anni', url: `${NA}stato:legge:1997-12-27;449~art17${VIG}` },
  l449_8: { titolo: 'Legge 449/1997, art. 8, comma 7: niente bollo per i veicoli delle persone con disabilità (commi 1 e 3)', url: `${NA}stato:legge:1997-12-27;449~art8${VIG}` },
  l342_63: { titolo: 'Legge 342/2000, art. 63: esenti dal trentesimo anno (tassa di circolazione forfettaria se circolano); comma 1-bis: metà bollo per le auto di 20-29 anni con certificato di rilevanza storica', url: `${NA}stato:legge:2000-11-21;342~art63${VIG}` },
  dm462: { titolo: 'DM 18 novembre 1998, n. 462, artt. 1 e 2: periodi fissi del bollo e primo pagamento delle auto nuove', url: `${NA}ministero.finanze:decreto:1998-11-18;462~art1${VIG}` },
  dl953_5: { titolo: 'D.l. 953/1982, art. 5: chi paga il bollo; prescrizione con il decorso del terzo anno successivo a quello in cui andava pagato', url: `${NA}stato:decreto.legge:1982-12-30;953~art5${VIG}` },
  dlgs147_15: { titolo: 'D.lgs. 147/2026, art. 15: dal 1° gennaio 2028 un pagamento l\'anno nel mese di immatricolazione per i veicoli nuovi', url: `${NA}stato:decreto.legislativo:2026-08-07;147~art15${VIG}` },
  dlgs147_16: { titolo: 'D.lgs. 147/2026, art. 16: dal 2027 nel noleggio a lungo termine paga l\'utilizzatore', url: `${NA}stato:decreto.legislativo:2026-08-07;147~art16${VIG}` },
  cap_134: { titolo: 'Codice delle assicurazioni (d.lgs. 209/2005), art. 134: attestato di rischio elettronico; comma 4-bis, legge Bersani e RC familiare (d.l. 124/2019, art. 55-bis)', url: `${NA}stato:decreto.legislativo:2005-09-07;209~art134${VIG}` },
  ivass58: { titolo: 'Regolamento IVASS n. 58 del 10 febbraio 2026, artt. 4, 5 (Tabella 1), 6 e 8: classe CU 14 di ingresso, evoluzione della classe, periodo di osservazione, validità dell\'attestato', url: 'https://www.ivass.it/normativa/nazionale/secondaria-ivass/regolamenti/2026/n58/index.html' },
  cap_170bis: { titolo: 'Codice delle assicurazioni, art. 170-bis: contratto annuale senza tacito rinnovo, avviso 30 giorni prima, garanzia fino a 15 giorni dopo la scadenza', url: `${NA}stato:decreto.legislativo:2005-09-07;209~art170bis${VIG}` },
  cap_132: { titolo: 'Codice delle assicurazioni, art. 132: obbligo a contrarre, anche per il rinnovo; reclami all\'IVASS con termini dimezzati (comma 3-bis)', url: `${NA}stato:decreto.legislativo:2005-09-07;209~art132${VIG}` },
  cap_136: { titolo: 'Codice delle assicurazioni, art. 136, comma 3-bis: il confronto pubblico delle tariffe RC auto (Preventivass)', url: `${NA}stato:decreto.legislativo:2005-09-07;209~art136${VIG}` },
  preventivass: { titolo: 'Preventivass, il servizio pubblico di IVASS e Ministero delle imprese per confrontare i preventivi RC auto', url: 'https://www.preventivass.it/' },
  cds_193: { titolo: 'Codice della strada, art. 193: circolare senza assicurazione, da 866 a 3.464 euro e veicolo rimosso', url: `${NA}stato:decreto.legislativo:1992-04-30;285~art193${VIG}` },
  cds_80: { titolo: 'Codice della strada, art. 80, commi 3, 4 e 14: revisione dopo 4 anni e poi ogni 2 (ogni anno per taxi e noleggio con conducente); sanzioni', url: `${NA}stato:decreto.legislativo:1992-04-30;285~art80${VIG}` },
  mit_revisione: { titolo: 'Ministero delle infrastrutture e dei trasporti, revisione periodica dei veicoli: entro il mese di rilascio della carta di circolazione, poi entro il mese dell\'ultima revisione', url: 'https://www.mit.gov.it/revisione-periodica-veicoli' },
  aci: { titolo: 'ACI, guida al bollo auto e tariffari 2026 delle Regioni convenzionate', url: 'https://aci.gov.it/approfondimento/guida-al-bollo-auto/' },
};

// ---------- costanti con la loro norma ----------
export const SUPERBOLLO = { soglia: 185, euroKw: 20 }; // d.l. 98/2011, art. 23, c. 21
const SUPERBOLLO_RIDUZIONI = [[20, 0], [15, 0.15], [10, 0.30], [5, 0.60]]; // d.l. 201/2011, art. 16, c. 15-ter
export const ESENZIONE_2027 = { anno: 2027, kwMax: 80 }; // d.l. 162/2026, art. 2
export const CU_INGRESSO = 14; // Reg. IVASS 58/2026, art. 4
const SALTI_CU = [2, 5, 8, 11]; // Reg. IVASS 58/2026, Tabella 1: 1, 2, 3, 4 o più sinistri
export const TOLLERANZA_RC = 15; // CAP, art. 170-bis
export const PREAVVISO_RC = 30; // CAP, art. 170-bis
export const SANZIONI = {
  revisione: [173, 694], revisioneSospeso: [1998, 7993], // CdS art. 80, c. 14
  assicurazione: [866, 3464], // CdS art. 193, c. 2
};

export const ALIMENTAZIONI = [
  ['benzina', 'Benzina'],
  ['gasolio', 'Gasolio (diesel)'],
  ['ibrida', 'Ibrida (benzina o gasolio con motore elettrico, anche plug-in)'],
  ['gpl_metano', 'Benzina e GPL o metano (doppia alimentazione)'],
  ['solo_gas', 'Solo GPL o solo metano'],
  ['elettrica', 'Elettrica'],
];
const TERMICHE = new Set(['benzina', 'gasolio', 'ibrida', 'gpl_metano']);

/** Elenco per le domande: [id, nome] in ordine alfabetico, le Province autonome in fondo. */
export const ELENCO_REGIONI = Object.entries(TERRITORI)
  .map(([id, t]) => [id, t.nome])
  .sort((a, b) => (a[1].startsWith('Provincia') - b[1].startsWith('Provincia')) || a[1].localeCompare(b[1], 'it'));

const NOMI_REGIONE = Object.fromEntries(Object.entries(TERRITORI).map(([id, t]) => [t.nome.toLowerCase(), id]));
/** Dal Comune ({ regione, sigla }) all'id del territorio: per il Trentino-Alto Adige conta la Provincia. */
export function regioneDaComune(c) {
  if (!c) return null;
  if (c.sigla === 'TN') return 'trento';
  if (c.sigla === 'BZ') return 'bolzano';
  return NOMI_REGIONE[String(c.regione || '').toLowerCase()] || null;
}

// ---------- utilità ----------
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
export const NOMI_MESI = MESI;
const cent = (n) => Math.round(n * 100) / 100;
const num = (x) => (x === undefined || x === null || x === '' || !Number.isFinite(Number(x)) ? null : Number(x));
const bool = (x) => (x === true || x === 'si' ? true : x === false || x === 'no' ? false : null);
export const lungo = (s) => (s ? data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
/** 1234.5 → «1.234,50 euro». */
export function euro(n) {
  const [int, dec] = Math.abs(n).toFixed(2).split('.');
  return `${n < 0 ? '-' : ''}${int.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}${dec === '00' ? '' : ',' + dec} euro`;
}
const virgola = (n) => String(n).replace('.', ',');
/** Ultimo giorno del mese (mese 1-12), in AAAA-MM-GG. */
export function fineMese(anno, mese) {
  const d = new Date(Date.UTC(anno, mese, 0, 12));
  return iso(d);
}
/** Mese e anno spostati di n mesi. */
function sposta(anno, mese, n) {
  const t = anno * 12 + (mese - 1) + n;
  return { anno: Math.floor(t / 12), mese: (t % 12) + 1 };
}
const nomeMese = ({ anno, mese }) => `${MESI[mese - 1]} ${anno}`;
/** Anni interi compiuti tra due date AAAA-MM-GG. */
function anniTra(da, a) {
  const x = data(da), y = data(a);
  let n = y.getUTCFullYear() - x.getUTCFullYear();
  if (y.getUTCMonth() < x.getUTCMonth() || (y.getUTCMonth() === x.getUTCMonth() && y.getUTCDate() < x.getUTCDate())) n -= 1;
  return n;
}

// ---------- bollo ----------

/** La tariffa in euro per kW: { a (fino a 100 kW), b (oltre), stato, fascia? }. Senza dati ufficiali, la base nazionale. */
export function tariffa(regione, classe, kw) {
  const t = TERRITORI[regione];
  const e = String(Math.min(6, Math.max(0, Math.round(num(classe) ?? 4))));
  if (!t) return null;
  if (t.fasce) {
    const f = t.fasce;
    if (kw <= 53) return { a: f.fino_53kW[e], b: null, stato: 'verificato', fascia: 'fino a 53 kW' };
    if (kw <= 100) return { a: f.da_54_a_100kW[e], b: null, stato: 'verificato', fascia: 'da 54 a 100 kW' };
    const [a, b] = kw <= 130 ? f.da_101_a_130kW[e] : f.oltre_130kW[e];
    return { a, b, stato: 'verificato', fascia: kw <= 130 ? 'da 101 a 130 kW' : 'oltre 130 kW' };
  }
  const [a, b] = (t.tariffe || BASE)[e];
  return { a, b, stato: t.tariffe ? 'verificato' : 'da_verificare' };
}

/** Il bollo annuo pieno di un'autovettura: kW × tariffa, con la tariffa più alta sui kW oltre 100 e l'importo minimo. */
export function bolloAnnuo(regione, kw, classe) {
  const k = num(kw);
  const tr = tariffa(regione, classe, k);
  if (!tr || !k || k <= 0) return null;
  let importo, conto;
  if (k <= 100 || tr.b === null) { importo = k * tr.a; conto = `${virgola(k)} kW × ${virgola(tr.a.toFixed(2))} euro`; }
  else { importo = 100 * tr.a + (k - 100) * tr.b; conto = `100 kW × ${virgola(tr.a.toFixed(2))} euro + ${virgola(cent(k - 100))} kW × ${virgola(tr.b.toFixed(2))} euro`; }
  importo = cent(importo);
  const minimo = TERRITORI[regione].minimo;
  if (minimo && importo < minimo) { conto += ` (sotto il minimo regionale di ${euro(minimo)})`; importo = minimo; }
  return { importo, conto: tr.fascia ? `${conto}, tariffa per le auto ${tr.fascia}` : conto, tariffa: tr };
}

/** Il superbollo annuo: 20 euro per ogni kW oltre 185, ridotto con gli anni dalla costruzione. */
export function superbollo(kw, anni) {
  const k = num(kw);
  if (!k || k <= SUPERBOLLO.soglia) return null;
  const pieno = cent((k - SUPERBOLLO.soglia) * SUPERBOLLO.euroKw);
  const r = anni === null || anni === undefined ? null : SUPERBOLLO_RIDUZIONI.find(([da]) => anni >= da);
  const quota = r ? r[1] : 1;
  return { pieno, quota, importo: cent(pieno * quota), testo: `${virgola(cent(k - SUPERBOLLO.soglia))} kW oltre 185 × 20 euro = ${euro(pieno)}${quota < 1 ? (quota === 0 ? ', non più dovuto dopo 20 anni dalla costruzione' : `, ridotto al ${Math.round(quota * 100)}% dopo ${r[0]} anni dalla costruzione`) : ''}` };
}

/**
 * Il primo periodo di un'auto nuova (DM 462/1998, art. 2): si paga nel mese di immatricolazione (o nel mese
 * dopo, se negli ultimi dieci giorni), per più di otto mesi fino alla scadenza di aprile, agosto o dicembre
 * (oltre 35 kW) o per più di sei mesi fino a gennaio o luglio (fino a 35 kW).
 */
export function primoPeriodo(immatricolazione, kw) {
  const d = data(immatricolazione);
  if (!d) return null;
  const anno = d.getUTCFullYear(), mese = d.getUTCMonth() + 1;
  const piccola = num(kw) !== null && num(kw) <= 35;
  const scadenze = piccola ? [1, 7] : [4, 8, 12];
  const minimo = piccola ? 6 : 8;
  let fine = null;
  for (let n = minimo; n < minimo + 13 && !fine; n++) { const p = sposta(anno, mese, n); if (scadenze.includes(p.mese)) fine = p; }
  const ultimiDieci = d.getUTCDate() > new Date(Date.UTC(anno, mese, 0)).getUTCDate() - 10;
  const pag = ultimiDieci ? sposta(anno, mese, 1) : { anno, mese };
  return { dal: { anno, mese }, scade: fine, mesi: (fine.anno * 12 + fine.mese) - (anno * 12 + mese) + 1, entro: fineMese(pag.anno, pag.mese) };
}

/**
 * La prossima scadenza del bollo. Con mese e anno di scadenza dell'ultimo bollo pagato: si paga entro la
 * fine del mese dopo, per altri dodici mesi (DM 462/1998, art. 1, c. 2: nel mese iniziale del periodo).
 * Senza: dal primo periodo dopo l'immatricolazione, anno dopo anno.
 * Restituisce { scade (fine del periodo da pagare), dal (inizio), entro (AAAA-MM-GG), calcolata, primo }.
 */
export function prossimoBollo({ mese, anno, immatricolazione, kw, oggi }) {
  const o = oggiDi(oggi);
  const ora = iso(o);
  const m = num(mese), a = num(anno);
  if (m >= 1 && m <= 12 && a > 1950) {
    // l'ultimo bollo pagato scade a fine m/a: il nuovo periodo parte il mese dopo e si paga entro la fine di quel mese
    let ultima = { anno: a, mese: m };
    let dal = sposta(ultima.anno, ultima.mese, 1);
    // se quel termine è già passato da più di un anno, il calcolo mostra comunque il primo non pagato
    return { dal, scade: sposta(dal.anno, dal.mese, 11), entro: fineMese(dal.anno, dal.mese), calcolata: false, primo: false, passata: fineMese(dal.anno, dal.mese) < ora };
  }
  const p = primoPeriodo(immatricolazione, kw);
  if (!p) return null;
  if (p.entro >= ora) return { dal: p.dal, scade: p.scade, entro: p.entro, calcolata: true, primo: true, mesi: p.mesi, passata: false };
  let dal = sposta(p.scade.anno, p.scade.mese, 1);
  while (fineMese(dal.anno, dal.mese) < ora) dal = sposta(dal.anno, dal.mese, 12);
  return { dal, scade: sposta(dal.anno, dal.mese, 11), entro: fineMese(dal.anno, dal.mese), calcolata: true, primo: false, passata: false };
}

/** Prescrizione del bollo: alla fine del terzo anno dopo quello in cui andava pagato (d.l. 953/1982, art. 5). */
export function prescrizioneBollo(annoDovuto) {
  const a = num(annoDovuto);
  if (!a) return null;
  return `${a + 3}-12-31`;
}

// ---------- RC auto ----------

/** La classe CU dell'anno dopo, dalla Tabella 1 del Regolamento IVASS 58/2026. */
export function classeCU(provenienza, sinistri = 0) {
  const c = Math.round(num(provenienza));
  const s = Math.max(0, Math.round(num(sinistri) || 0));
  if (!(c >= 1 && c <= 18)) return null;
  if (s === 0) return Math.max(1, c - 1);
  return Math.min(18, c + SALTI_CU[Math.min(s, 4) - 1]);
}

// ---------- revisione ----------

/**
 * Entro quando fare la revisione: la prima entro il mese di prima immatricolazione dopo 4 anni, poi entro il
 * mese dell'ultima dopo 2 anni; ogni anno per taxi e noleggio con conducente (CdS art. 80, c. 3 e 4).
 */
export function prossimaRevisione({ immatricolazione, ultima, uso = 'privato' }) {
  const ogni = uso === 'taxi_ncc' ? 1 : 2;
  const u = ultima && data(ultima);
  if (u) { const p = sposta(u.getUTCFullYear(), u.getUTCMonth() + 1, ogni * 12); return { entro: fineMese(p.anno, p.mese), prima: false, ogni }; }
  const i = immatricolazione && data(immatricolazione);
  if (!i) return null;
  const p = sposta(i.getUTCFullYear(), i.getUTCMonth() + 1, (uso === 'taxi_ncc' ? 1 : 4) * 12);
  return { entro: fineMese(p.anno, p.mese), prima: true, ogni };
}

// ---------- il calcolo completo ----------

/**
 * Bollo, RC e revisione di un'autovettura.
 * @param {object} o
 *   regione: id di TERRITORI (es. 'lombardia', 'trento');  kw: potenza in kW (carta di circolazione, riga P.2)
 *   euro: classe ambientale 0-6;  alimentazione: una chiave di ALIMENTAZIONI
 *   immatricolazione: 'AAAA-MM-GG' (prima immatricolazione);  uso: 'privato' | 'taxi_ncc'
 *   storica: true se ha il certificato di rilevanza storica annotato sulla carta di circolazione
 *   disabilita: true se l'auto è di una persona con disabilità (o di chi la ha a carico) con le agevolazioni
 *   intestatario: 'persona' | 'societa';  altra_auto: true se hai un'altra auto a benzina o gasolio fino a 80 kW con meno kW
 *   mese_bollo, anno_bollo: mese (1-12) e anno di scadenza dell'ultimo bollo pagato
 *   arretrato_anno: anno in cui andava pagato un bollo rimasto da pagare
 *   classe_cu: classe CU sull'attestato (1-18);  sinistri: sinistri con responsabilità principale nell'ultimo anno
 *   nuova_auto: true se assicuri un veicolo in più;  classe_familiare: classe CU migliore tua o di un familiare convivente
 *   sinistri_familiare: true se su quella polizza ci sono sinistri con colpa esclusiva, principale o paritaria negli ultimi 5 anni
 *   non_rinnova: true se la compagnia non vuole rinnovare;  scadenza_rc: 'AAAA-MM-GG'
 *   ultima_revisione: 'AAAA-MM-GG';  mai_revisionata: true se non ha mai fatto la revisione;  oggi: 'AAAA-MM-GG'
 */
export function valuta(o = {}) {
  const oggi = oggiDi(o.oggi);
  const ora = iso(oggi);
  const usate = new Set();
  const usa = (...id) => id.forEach((x) => usate.add(x));
  const scadenze = [];
  const avvertenze = [];
  const scad = (d, titolo, testo, fonte) => scadenze.push({ data: d, titolo, testo, fonte: fonte ? FONTI[fonte]?.titolo : undefined, scaduta: d < ora, giorniMancanti: giorniTra(oggi, data(d)) });

  const regione = TERRITORI[o.regione] ? o.regione : null;
  const T = regione ? TERRITORI[regione] : null;
  const kw = num(o.kw);
  const classe = num(o.euro);
  const alim = o.alimentazione || null;
  const imm = o.immatricolazione && data(o.immatricolazione) ? iso(data(o.immatricolazione)) : null;
  const storica = bool(o.storica), disab = bool(o.disabilita), altra = bool(o.altra_auto);

  // ======== BOLLO ========
  const b = { voci: [], importo: null, superbollo: null, totale: null, stato: 'dato', regione: T?.nome || null };
  const vb = (esito, titolo, spiegazione, dato = null) => b.voci.push({ esito, titolo, spiegazione, dato });
  const pb = prossimoBollo({ mese: o.mese_bollo, anno: o.anno_bollo, immatricolazione: imm, kw, oggi: ora });
  b.prossimo = pb;
  if (pb) usa('dm462');
  // l'età dell'auto all'inizio del periodo da pagare (o oggi)
  const inizio = pb ? `${pb.dal.anno}-${String(pb.dal.mese).padStart(2, '0')}-01` : ora;
  const anniAuto = imm ? anniTra(imm, inizio) : null;
  const anniCalendario = imm ? data(inizio).getUTCFullYear() - data(imm).getUTCFullYear() : null;

  if (!T) vb('dato', 'In che Regione abiti?', 'Il bollo va alla Regione (o Provincia autonoma) dove risiede chi lo paga, e le tariffe cambiano da una all\'altra.', 'regione');
  if (!kw) vb('dato', 'Quanti kW ha l\'auto?', 'La potenza in kW è sulla carta di circolazione, alla riga P.2.', 'kw');
  if (classe === null && alim !== 'elettrica') vb('dato', 'Che classe Euro è?', 'È sulla carta di circolazione (riga V.9 o nelle annotazioni): da Euro 0 a Euro 6.', 'euro');
  if (!alim) vb('dato', 'Che alimentazione ha?', 'Elettriche e auto solo a gas pagano meno o sono esenti.', 'alimentazione');

  if (T && kw && (classe !== null || alim === 'elettrica')) {
    usa('l296_321', 'dlgs147_20');
    const pieno = bolloAnnuo(regione, kw, alim === 'elettrica' ? 4 : classe);
    b.pieno = pieno.importo;
    b.conto = pieno.conto;
    let importo = pieno.importo;
    let motivo = '';
    let stato = T.stato === 'verificato' ? 'si' : 'forse';
    if (T.stato !== 'verificato') vb('forse', `Tariffe ${T.nome}: da verificare`, `Il sito della Regione non è leggibile dai programmi (robots.txt o protezioni) e l'ACI non pubblica il tariffario: il conto usa la tariffa base nazionale. La Regione può applicare fino al 10% in più: controlla con il calcolo del bollo sul sito della Regione o dell'ACI.`);
    else vb('si', `Tariffa ${T.nome} ${LETTO_IL.slice(0, 4)}`, `${pieno.conto} = ${euro(pieno.importo)} l'anno, se lo paghi tutto.`);

    // auto storiche (prima delle altre riduzioni: se esente, esente)
    if (anniCalendario !== null && anniCalendario >= 30 && o.uso !== 'taxi_ncc') {
      usa('l342_63');
      importo = 0; motivo = 'esente: ha più di 30 anni';
      vb('si', 'Auto ultratrentennale: niente bollo', `Dall'anno in cui compie 30 anni dalla costruzione (salvo uso professionale) il bollo non si paga.${T.circolazione ? ` Se circola su strada paghi una tassa di circolazione forfettaria di ${euro(T.circolazione)} l'anno.` : ' Se circola su strada paghi una tassa di circolazione forfettaria: l\'importo lo fissa la Regione.'}`);
      b.circolazione = T.circolazione;
    } else if (anniCalendario !== null && anniCalendario >= 20) {
      usa('l342_63');
      if (storica === true) {
        if (T.storiche20 === 'esente') { importo = 0; motivo = 'esente: auto storica con certificato'; vb('si', `Auto storica: in ${T.nome} niente bollo`, `Con il certificato di rilevanza storica annotato sulla carta di circolazione, la legge regionale esenta le auto di 20-29 anni (di solito se non a uso professionale e iscritte a un registro storico). ${T.note.storiche || ''}`.trim()); }
        else { const r = num(T.storiche20) || 50; importo = cent(importo * (1 - r / 100)); motivo = `ridotto del ${r}%: auto storica`; vb('si', `Auto storica: ${r}% in meno`, `Le auto di 20-29 anni con il certificato di rilevanza storica annotato sulla carta di circolazione pagano ${r === 50 ? 'metà bollo' : `il ${100 - r}% del bollo (50% statale più la riduzione regionale)`}.`); }
      } else if (storica === null) vb('dato', 'Ha il certificato di rilevanza storica?', `L'auto ha tra 20 e 29 anni: con il certificato annotato sulla carta di circolazione il bollo si riduce (di solito della metà)${T.storiche20 === 'esente' ? `; in ${T.nome} non si paga` : ''}.`, 'storica');
    }

    if (importo > 0 && alim === 'elettrica') {
      usa('dpr39_20', 'l449_17');
      const anniEsenzione = T.elettriche === null ? Infinity : (T.elettricheDal2019 && imm && imm >= '2019-01-01' ? T.elettricheDal2019 : T.elettriche);
      if (anniEsenzione === Infinity) { importo = 0; motivo = 'esente: auto elettrica'; vb('si', `Auto elettrica: in ${T.nome} niente bollo`, 'L\'esenzione regionale per le elettriche non ha scadenza.'); }
      else if (anniAuto === null) { stato = 'forse'; vb('dato', 'Quando è stata immatricolata?', `Le elettriche nuove non pagano per ${anniEsenzione} anni dal collaudo; dopo pagano un quarto.`, 'immatricolazione'); importo = cent(importo / 4); motivo = 'un quarto, dopo gli anni di esenzione'; }
      else if (anniAuto < anniEsenzione) { importo = 0; motivo = `esente: elettrica con meno di ${anniEsenzione} anni`; vb('si', `Auto elettrica: niente bollo per ${anniEsenzione} anni`, `Esente fino a ${lungo(iso(new Date(Date.UTC(data(imm).getUTCFullYear() + anniEsenzione, data(imm).getUTCMonth(), data(imm).getUTCDate(), 12))))} (il termine esatto è annotato sulla carta di circolazione), poi paga un quarto della tariffa.`); }
      else { importo = cent(importo / 4); motivo = 'un quarto: elettrica dopo gli anni di esenzione'; stato = 'forse'; vb('forse', 'Auto elettrica: un quarto del bollo', `Dopo ${anniEsenzione} anni dal collaudo l'elettrica paga un quarto della tassa; il conto usa la tariffa delle Euro 4-6 della tua Regione, ma alcune Regioni hanno una tariffa propria per le elettriche: controlla.`); }
    } else if (importo > 0 && alim === 'solo_gas') {
      usa('l449_17');
      if (T.soloGasEsente) { importo = 0; motivo = 'esente: solo GPL o metano'; vb('si', `Solo GPL o metano: in ${T.nome} niente bollo`, 'L\'esenzione regionale vale per le auto omologate per andare solo a gas.'); }
      else { importo = cent(importo / 4); motivo = 'un quarto: solo GPL o metano'; vb('si', 'Solo GPL o metano: un quarto del bollo', 'Per le auto omologate per andare solo a gas la tassa è ridotta a un quarto.'); }
    } else if (alim === 'gpl_metano') {
      vb('forse', 'Doppia alimentazione benzina e gas', 'Paghi il bollo intero. In diverse Regioni (per esempio Abruzzo, Campania, Emilia-Romagna, Lazio, Toscana, Lombardia) le auto a gas pagano la tariffa delle Euro 4-6 qualunque sia la classe: se la tua è più vecchia, controlla.');
      if (stato === 'si') stato = 'forse';
    } else if (alim === 'ibrida' && T.note.ibride) {
      vb('forse', 'Auto ibrida: guarda le agevolazioni regionali', T.note.ibride);
    }
    if (alim === 'gasolio' && classe === 0) vb('forse', 'Gasolio Euro 0', 'Per le auto diesel più vecchie può essere dovuta anche una soprattassa: controlla con il calcolo del bollo della Regione o dell\'ACI.');

    // disabilità: rimando allo strumento dedicato
    if (disab === true) {
      usa('l449_8');
      importo = 0; motivo = 'esente: veicolo per persona con disabilità'; stato = 'forse';
      vb('forse', 'Persona con disabilità: il bollo non si paga', 'Per un solo veicolo, intestato alla persona con disabilità o a chi la ha fiscalmente a carico: a benzina o ibrido fino a 2.000 cc, diesel o ibrido fino a 2.800 cc, elettrico fino a 150 kW. L\'esenzione va chiesta alla Regione con i documenti: i requisiti li controlla lo strumento Disabilità: permessi e agevolazioni.');
    }

    // esenzione 2027 per le auto fino a 80 kW
    if (pb && pb.entro.startsWith(String(ESENZIONE_2027.anno)) && importo > 0) {
      usa('dl162_2');
      const adatta = TERMICHE.has(alim) && kw <= ESENZIONE_2027.kwMax;
      if (adatta) {
        if (o.intestatario === 'societa') vb('no', 'Esenzione 2027: non per le società', 'Spetta solo alle persone fisiche.', 'intestatario');
        else if (altra === true) vb('no', 'Esenzione 2027: tocca all\'altra auto', 'Con più auto a benzina o gasolio fino a 80 kW l\'esenzione va a quella con meno kW (a parità, a quella con il bollo più basso).', 'altra_auto');
        else {
          const dubbi = [];
          if (o.intestatario !== 'persona') dubbi.push('l\'auto deve essere intestata a te come persona fisica');
          if (altra === null) dubbi.push('se hai un\'altra auto a benzina o gasolio fino a 80 kW con meno kW, l\'esenzione va a quella');
          if (T.speciale) dubbi.push(`in ${T.nome} serve l'accordo tra lo Stato e la Regione o Provincia autonoma`);
          b.esenzione2027 = { pieno: importo };
          importo = 0; motivo = 'esente nel 2027: auto fino a 80 kW';
          vb(dubbi.length ? 'forse' : 'si', `Esenzione 2027: il bollo da pagare entro il ${lungo(pb.entro)} non si paga`, `Vale per i bolli con scadenza ordinaria nel 2027, per una sola auto assicurata, a benzina o gasolio (anche ibrida o con il gas) fino a 80 kW, di una persona fisica.${dubbi.length ? ` Da controllare: ${dubbi.join('; ')}.` : ''} Lo Stato rimborsa la Regione: non devi fare domanda, salvo diverse istruzioni della tua Regione.`, dubbi.length ? (o.intestatario !== 'persona' ? 'intestatario' : altra === null ? 'altra_auto' : null) : null);
          if (dubbi.length && stato === 'si') stato = 'forse';
        }
      } else if (TERMICHE.has(alim) && kw > ESENZIONE_2027.kwMax) vb('no', 'Esenzione 2027: no, oltre 80 kW', `L'esenzione del 2027 vale solo per le auto fino a 80 kW: la tua ne ha ${virgola(kw)}.`);
    }

    b.importo = cent(importo);
    b.motivo = motivo;
    b.stato = stato;

    // superbollo (allo Stato, con F24, negli stessi termini del bollo)
    const sb = superbollo(kw, anniAuto);
    if (sb) {
      usa('dl98_23', 'dl201_16');
      const esenteStatale = (alim === 'elettrica' && anniAuto !== null && anniAuto < 5) || disab === true || (anniCalendario !== null && anniCalendario >= 30);
      const soloRegionale = importo === 0 && !esenteStatale && !b.esenzione2027;
      b.superbollo = { ...sb, importo: esenteStatale ? 0 : sb.importo };
      if (esenteStatale) vb('si', 'Superbollo: non dovuto', 'L\'esenzione dal bollo prevista dalla legge statale vale anche per il superbollo.');
      else {
        if (anniAuto === null) vb('dato', 'Superbollo: serve la data di immatricolazione', 'Si riduce dopo 5, 10 e 15 anni dalla costruzione e non si paga più dopo 20.', 'immatricolazione');
        vb('si', `Superbollo: ${euro(b.superbollo.importo)}`, `${sb.testo}. Va allo Stato con il modello F24, negli stessi termini del bollo.${soloRegionale ? ' Dal 2027 le esenzioni decise dalle Regioni non tolgono il superbollo: per i periodi precedenti chiedi alla Regione.' : ''}`);
        if (soloRegionale) usa('dlgs147_13');
      }
    }
    b.totale = cent(b.importo + (b.superbollo?.importo || 0));
    if (T.domiciliazione) vb('info', `Sconto del ${T.domiciliazione}% con l'addebito sul conto`, `In ${T.nome} chi paga il bollo con la domiciliazione bancaria ha uno sconto: si attiva sul sito della Regione o allo sportello.`);
  }

  // scadenza del bollo
  if (pb) {
    const periodo = `da ${nomeMese(pb.dal)} a ${nomeMese(pb.scade)}`;
    const quanto = b.totale !== null && b.totale !== undefined ? (b.totale > 0 ? ` Importo calcolato: ${euro(b.totale)}${b.superbollo?.importo ? ` (bollo ${euro(b.importo)} e superbollo ${euro(b.superbollo.importo)})` : ''}${pb.primo && pb.mesi ? ` per un anno; per i ${pb.mesi} mesi del primo periodo circa ${euro(cent(b.totale * pb.mesi / 12))} (il conto esatto lo fa la Regione)` : ''}.` : ' Con questi dati non paghi niente per questo periodo.') : '';
    b.scadenza = { entro: pb.entro, periodo, calcolata: pb.calcolata };
    if (pb.passata) vb('no', `Bollo ${periodo}: termine passato il ${lungo(pb.entro)}`, 'Se non l\'hai pagato, paga il prima possibile: con il ravvedimento la sanzione è più bassa. Il calcolo e il pagamento li trovi sul sito della Regione o con pagoPA.');
    else scad(pb.entro, b.totale === 0 ? `Bollo ${periodo}: niente da pagare` : `Bollo auto ${periodo}`, `${pb.primo ? 'Primo bollo dell\'auto nuova: entro il mese di immatricolazione (o il mese dopo, se immatricolata negli ultimi dieci giorni del mese).' : 'Si paga entro l\'ultimo giorno del mese dopo la scadenza.'}${quanto}${pb.calcolata ? ' Scadenza calcolata con le regole nazionali: controlla sull\'ultima ricevuta o sul sito della Regione.' : ''}`, 'dm462');
    if (b.totale === null && T) vb('dato', 'Mancano kW o classe Euro', 'Servono per l\'importo.', !kw ? 'kw' : 'euro');
  } else vb('dato', 'Quando scade il bollo?', 'Scrivi mese e anno di scadenza dell\'ultimo bollo pagato (sono sulla ricevuta) oppure la data di prima immatricolazione: calcolo la prossima scadenza.', 'mese_bollo');

  // prescrizione di un bollo non pagato
  if (num(o.arretrato_anno)) {
    usa('dl953_5');
    const p = prescrizioneBollo(o.arretrato_anno);
    b.prescrizione = { anno: num(o.arretrato_anno), data: p, passata: p < ora };
    if (p < ora) vb('forse', `Bollo del ${o.arretrato_anno}: prescritto dal ${lungo(iso(aggiungiGiorni(data(p), 1)))}, se nessuno te l'ha chiesto prima`, `La Regione può chiederlo fino alla fine del terzo anno dopo quello in cui andava pagato (${lungo(p)}). Se entro quella data ti hanno notificato un avviso di accertamento o una cartella, la prescrizione si interrompe e il conto riparte. Se ti arriva una richiesta dopo, Una cartella o un avviso da pagare ti aiuta a contestarla.`);
    else { vb('info', `Bollo del ${o.arretrato_anno}: si prescrive il ${lungo(p)}`, 'Fino a quel giorno la Regione può chiederlo, con sanzioni e interessi; un avviso notificato prima interrompe la prescrizione. Pagarlo subito con il ravvedimento costa meno.'); scad(p, `Prescrizione del bollo del ${o.arretrato_anno}`, 'Ultimo giorno in cui la Regione può notificarti la richiesta del bollo non pagato. Un avviso notificato prima fa ripartire il termine.', 'dl953_5'); }
  }
  if (b.voci.some((v) => v.esito === 'dato') && b.stato === 'si') b.stato = 'forse';

  // ======== RC AUTO ========
  usa('cap_170bis', 'cap_134');
  const rc = { voci: [], classe: null, prossima: null };
  const vr = (esito, titolo, spiegazione, dato = null) => rc.voci.push({ esito, titolo, spiegazione, dato });
  const cu = num(o.classe_cu);
  const sin = num(o.sinistri);
  if (bool(o.nuova_auto) === true) {
    usa('ivass58');
    const cf = num(o.classe_familiare);
    const sf = bool(o.sinistri_familiare);
    if (cf >= 1 && cf <= 18 && sf === false) { rc.classe = Math.round(cf); vr('si', `Veicolo in più: parti dalla classe ${rc.classe}, non dalla ${CU_INGRESSO}`, 'Con la legge Bersani e l\'RC familiare, per un\'auto o una moto in più (anche di tipo diverso) comprata da te o da un familiare stabilmente convivente, la compagnia non può darti una classe peggiore di quella dell\'ultimo attestato già maturato. Vale per i contratti nuovi e per i rinnovi.'); }
    else if (sf === true) { rc.classe = CU_INGRESSO; vr('no', `Veicolo in più: classe ${CU_INGRESSO}`, 'Con sinistri con responsabilità esclusiva, principale o paritaria negli ultimi cinque anni sulla polizza da cui prenderesti la classe, la compagnia può non applicare la legge Bersani: si parte dalla classe 14.', 'sinistri_familiare'); }
    else vr('dato', 'Veicolo in più: puoi avere la classe di un familiare', `Senza agevolazioni si parte dalla classe ${CU_INGRESSO}. Con la legge Bersani prendi la classe migliore tua o di un familiare convivente, se su quella polizza non ci sono sinistri con colpa negli ultimi cinque anni: scrivi la classe e rispondi sui sinistri.`, cf ? 'sinistri_familiare' : 'classe_familiare');
    vr('info', 'Se fai un incidente con il veicolo di tipo diverso', 'Se hai preso la classe da un veicolo di un altro tipo (per esempio da un\'auto per una moto) e causi un sinistro con più di 5.000 euro di danni, al rinnovo la compagnia può alzarti fino a cinque classi, solo su quel veicolo.');
  } else if (cu >= 1 && cu <= 18) {
    usa('ivass58');
    rc.classe = Math.round(cu);
    if (sin === null) {
      const zero = classeCU(cu, 0), uno = classeCU(cu, 1);
      vr('dato', `Classe CU ${rc.classe}: al rinnovo ${zero} senza sinistri, ${uno} con un sinistro`, 'Conta un sinistro solo se la colpa principale è tua (oltre il 50%), pagato nel periodo che termina 60 giorni prima della scadenza.', 'sinistri');
    } else {
      rc.prossima = classeCU(cu, sin);
      vr(sin > 0 ? 'no' : 'si', `Classe CU ${rc.classe} → ${rc.prossima} al rinnovo`, sin > 0 ? `Con ${sin === 1 ? 'un sinistro' : `${sin} sinistri`} con colpa principale sali di ${rc.prossima - rc.classe} classi (malus): per un sinistro sono 2, poi 5, 8 e 11.` : 'Un anno senza sinistri con colpa principale: scendi di una classe, fino alla 1.');
      if (sin > 0) vr('info', 'Puoi evitare il malus rimborsando il danno', 'Molte polizze permettono di rimborsare alla compagnia o alla CONSAP il sinistro pagato, per non salire di classe: conviene se il danno è piccolo. Chiedi l\'importo prima del rinnovo.');
    }
  } else vr('dato', 'Qual è la tua classe CU?', 'È scritta sull\'attestato di rischio (classe di conversione universale, da 1 a 18). Le auto nuove o appena comprate partono dalla 14, salvo legge Bersani.', 'classe_cu');

  vr('info', 'Attestato di rischio elettronico', 'Non è più di carta: la compagnia lo mette nella banca dati e nella tua area riservata. Puoi chiederlo in ogni momento e devono dartelo entro 15 giorni. Se non rinnovi perché non usi l\'auto, resta valido cinque anni.');
  if (o.scadenza_rc && data(o.scadenza_rc)) {
    const s = iso(data(o.scadenza_rc));
    const fine = iso(aggiungiGiorni(data(s), TOLLERANZA_RC));
    const prima = iso(aggiungiGiorni(data(s), -PREAVVISO_RC));
    rc.scadenza = s; rc.tolleranza = fine;
    usa('cap_136', 'preventivass', 'cds_193');
    vr(fine < ora ? 'no' : 'si', `Copertura fino al ${lungo(s)}, al massimo fino al ${lungo(fine)}`, `Non c'è tacito rinnovo: la polizza finisce alla scadenza e la garanzia resta per non più di 15 giorni, solo finché non parte quella nuova. Dopo il ${lungo(fine)} senza nuova polizza non puoi circolare: da ${euro(SANZIONI.assicurazione[0])} a ${euro(SANZIONI.assicurazione[1])} e l'auto viene rimossa.`, null);
    if (prima >= ora) scad(prima, 'RC auto: confronta i preventivi', 'Da oggi la compagnia deve averti avvisato della scadenza (almeno 30 giorni prima). Confronta i prezzi con Preventivass, il servizio pubblico di IVASS e Ministero, e porta la tua classe CU.', 'cap_170bis');
    scad(s, 'Scadenza dell\'RC auto', 'La polizza non si rinnova da sola: firma e paga la nuova prima di questo giorno.', 'cap_170bis');
    scad(fine, 'Fine dei 15 giorni di tolleranza dell\'RC auto', 'Ultimo giorno coperto dalla vecchia polizza. Dal giorno dopo, senza nuova polizza, l\'auto non può circolare.', 'cap_170bis');
  } else vr('dato', 'Quando scade l\'RC auto?', 'Con la data calcolo i 15 giorni di tolleranza e quando confrontare i preventivi.', 'scadenza_rc');
  if (bool(o.non_rinnova) === true) {
    usa('cap_132');
    vr('forse', 'La compagnia non vuole rinnovare', 'Le compagnie devono accettare le proposte di RC auto alle loro condizioni e tariffe, anche al rinnovo (obbligo a contrarre): possono rifiutare solo se i dati dell\'attestato o di chi assicura non sono corretti, e allora devono mandarti un nuovo preventivo. Chiedi il rifiuto per iscritto, fai reclamo alla compagnia e poi all\'IVASS: per questi casi i tempi dell\'IVASS sono dimezzati. Intanto chiedi preventivi ad altre compagnie con Preventivass.');
  }
  rc.stato = rc.voci.some((v) => v.esito === 'dato') ? 'forse' : 'si';

  // ======== REVISIONE ========
  usa('cds_80', 'mit_revisione');
  const rv = { voci: [] };
  const vv = (esito, titolo, spiegazione, dato = null) => rv.voci.push({ esito, titolo, spiegazione, dato });
  const pr = prossimaRevisione({ immatricolazione: imm, ultima: o.ultima_revisione, uso: o.uso });
  if (pr && pr.prima && pr.entro < ora && bool(o.mai_revisionata) !== true) {
    rv.primaEntro = pr.entro;
    vv('dato', 'Quando hai fatto l\'ultima revisione?', `La prima revisione andava fatta entro il ${lungo(pr.entro)}. Scrivi la data dell'ultima (è sul tagliando della carta di circolazione): da quella calcolo la prossima.`, 'ultima_revisione');
  } else if (pr) {
    rv.entro = pr.entro;
    rv.scaduta = pr.entro < ora;
    const regola = o.uso === 'taxi_ncc' ? 'Taxi e noleggio con conducente: ogni anno.' : pr.prima ? 'La prima va fatta entro il mese di prima immatricolazione, quattro anni dopo; poi ogni due anni.' : 'Ogni due anni, entro il mese dell\'ultima revisione.';
    if (rv.scaduta) vv('no', `Revisione scaduta il ${lungo(pr.entro)}`, `${regola} Senza revisione: da ${euro(SANZIONI.revisione[0])} a ${euro(SANZIONI.revisione[1])} (il doppio se l'hai saltata più volte) e l'auto è sospesa dalla circolazione fino alla revisione: puoi usarla solo per andare a farla. Se circoli lo stesso: da ${euro(SANZIONI.revisioneSospeso[0])} a ${euro(SANZIONI.revisioneSospeso[1])} e fermo dell'auto per 90 giorni.`);
    else {
      vv('si', `Revisione entro il ${lungo(pr.entro)}`, `${regola} Se la fai prima, la scadenza successiva si conta dal mese in cui la fai.`);
      scad(pr.entro, pr.prima ? 'Prima revisione dell\'auto' : 'Revisione dell\'auto', `Ultimo giorno per farla in Motorizzazione o in un centro autorizzato. Dopo: multa da ${euro(SANZIONI.revisione[0])} a ${euro(SANZIONI.revisione[1])} e auto sospesa dalla circolazione.`, 'cds_80');
    }
  } else vv('dato', 'Quando è stata fatta l\'ultima revisione?', 'Scrivi la data dell\'ultima revisione (è sul tagliando della carta di circolazione) o, se non l\'hai mai fatta, quella di prima immatricolazione.', 'ultima_revisione');
  rv.stato = rv.entro ? (rv.scaduta ? 'no' : 'si') : 'dato';

  // ======== AVVERTENZE ========
  if (ora < '2027-12-31') avvertenze.push({ titolo: 'Legge di bilancio 2027 in discussione', testo: 'Può cambiare l\'esenzione per le auto fino a 80 kW (secondo la stampa renderla stabile) e altre regole del bollo dal 1° gennaio 2027. Finché non è approvata valgono le regole qui sopra: ricontrolla a gennaio.' });
  usa('dlgs147_15', 'dlgs147_16');
  avvertenze.push({ titolo: 'Dal 2028 il bollo cambia calendario', testo: 'Per le auto immatricolate dal 1° gennaio 2028 si pagherà una volta l\'anno nel mese di immatricolazione (il primo entro la fine del mese dopo), e pagherà chi è proprietario il primo giorno del periodo. Per le auto già immatricolate restano le scadenze di oggi, salvo leggi regionali. Dal 2027, nel noleggio a lungo termine il bollo lo paga chi usa l\'auto.' });
  if (T?.note?.altro) avvertenze.push({ titolo: `In ${T.nome}`, testo: T.note.altro });
  if (T?.speciale) avvertenze.push({ titolo: 'Regione a statuto speciale o Provincia autonoma', testo: `${T.nome} ha regole proprie sul bollo: le tariffe sono quelle del suo tariffario 2026, e l'esenzione 2027 vale solo dopo un accordo con lo Stato.` });
  usa('aci');

  // ======== VERDETTO ========
  let titolo, testoV, tono;
  if (b.totale !== null && b.totale !== undefined && pb && !pb.passata) {
    titolo = b.totale > 0 ? `Bollo: ${euro(b.totale)} entro il ${lungo(pb.entro)}` : `Bollo: niente da pagare per il periodo che scade a ${nomeMese(pb.scade)}`;
    testoV = [b.motivo ? `Bollo ${b.motivo}.` : '', rv.entro ? (rv.scaduta ? `Revisione scaduta il ${lungo(rv.entro)}.` : `Revisione entro il ${lungo(rv.entro)}.`) : '', rc.tolleranza ? `RC auto coperta al massimo fino al ${lungo(rc.tolleranza)}.` : ''].filter(Boolean).join(' ');
    tono = rv.scaduta || (rc.tolleranza && rc.tolleranza < ora) ? 'no' : b.stato === 'si' ? 'si' : 'forse';
  } else if (b.totale !== null && b.totale !== undefined) {
    titolo = b.totale > 0 ? `Bollo: ${euro(b.totale)} l'anno` : 'Bollo: niente da pagare';
    testoV = pb?.passata ? `Il termine per l'ultimo periodo è passato il ${lungo(pb.entro)}.` : 'Scrivi quando scade il bollo per avere la data.';
    tono = 'forse';
  } else if (rv.scaduta) {
    titolo = `Revisione scaduta il ${lungo(rv.entro)}`;
    testoV = 'Fino alla revisione puoi usare l\'auto solo per andare a farla.';
    tono = 'no';
  } else if (scadenze.length) {
    titolo = 'Le tue prossime scadenze';
    testoV = 'Per l\'importo del bollo servono Regione, kW, classe Euro e alimentazione.';
    tono = 'forse';
  } else {
    titolo = 'Dimmi della tua auto';
    testoV = 'Regione, kW e classe Euro per il bollo; classe CU e scadenza per l\'RC auto; immatricolazione o ultima revisione per la revisione. Rispondi solo a quello che ti serve.';
    tono = 'neutro';
  }
  scadenze.sort((x, y) => x.data.localeCompare(y.data));
  return { verificato: VERIFICATO, verdetto: { tono, titolo, testo: testoV }, bollo: b, rc, revisione: rv, scadenze, avvertenze, fonti: [...usate].map((id) => ({ id, ...FONTI[id] })) };
}

const SEGNI = { si: 'sì', no: 'no', dato: 'serve un dato', forse: 'da verificare', info: 'da sapere' };

/** L'esito in testo semplice, per l'assistente e per il server MCP. */
export function testo(e) {
  if (!e?.verdetto) return '';
  const r = [e.verdetto.titolo, e.verdetto.testo].filter(Boolean);
  const parte = (nome, voci) => { if (voci?.length) r.push('', `${nome}:`, ...voci.map((v) => `- [${SEGNI[v.esito] || v.esito}] ${v.titolo}. ${v.spiegazione}`)); };
  parte(`Bollo${e.bollo.regione ? ` (${e.bollo.regione})` : ''}`, e.bollo.voci);
  parte('RC auto', e.rc.voci);
  parte('Revisione', e.revisione.voci);
  if (e.scadenze?.length) r.push('', 'Scadenze:', ...e.scadenze.map((s) => `- ${lungo(s.data)}${s.scaduta ? ' (passata)' : ''}: ${s.titolo}. ${s.testo}`));
  if (e.avvertenze?.length) r.push('', 'Da sapere:', ...e.avvertenze.map((a) => `- ${a.titolo}: ${a.testo}`));
  if (e.fonti?.length) r.push('', `Fonti verificate il ${lungo(e.verificato)}:`, ...e.fonti.map((f) => `- ${f.titolo}: ${f.url}`));
  r.push('', 'Informazioni sulle regole, non una consulenza: l\'importo esatto del bollo lo calcola la tua Regione (o l\'ACI per suo conto) con i dati della targa.');
  return r.join('\n');
}

/**
 * Il riquadro per «Per te» (gruppo «soldi»): il bollo di un'auto tipo nella Regione del Comune.
 * comune = { istat, nome, sigla, regione } come in per-te/dati/comuni.json.
 */
export function riquadroPerTe(comune, oggi) {
  const id = regioneDaComune(comune);
  const T = id && TERRITORI[id];
  if (!T) return null;
  const tipo = bolloAnnuo(id, 70, 6);
  const ora = iso(oggiDi(oggi));
  const testo2027 = ora < '2028-01-01' ? ` Nel 2027 i bolli in scadenza per un'auto a benzina o gasolio fino a 80 kW di una persona non si pagano (una sola auto${T.speciale ? `; in ${T.nome} serve l'accordo con lo Stato` : ''}).` : '';
  return {
    id: 'auto', gruppo: 'soldi', etichetta: 'Bollo auto',
    titolo: `Un'auto Euro 6 da 70 kW: ${euro(tipo.importo)} l'anno${T.stato === 'verificato' ? '' : ' (tariffa base, da verificare)'}`,
    testo: `Tariffa ${T.nome}: ${tipo.conto}.${testo2027} Superbollo oltre 185 kW, esenzioni per elettriche e auto storiche, RC auto e revisione: calcola le tue scadenze.`,
    tono: null,
    azioni: [{ strumento: 'auto', ancora: `regione=${id}`, testo: 'Bollo, RC e revisione' }],
    fonte: T.stato === 'verificato' ? `Tariffario ${T.nome} ${LETTO_IL.slice(0, 4)}; d.l. 162/2026, art. 2` : 'Legge 296/2006, art. 1, c. 321 (tariffa base); d.l. 162/2026, art. 2',
  };
}
