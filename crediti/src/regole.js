// Regole di «Mi devono dei soldi». Funzioni pure, senza DOM: le usano la pagina, i test,
// lo sportello e il server MCP. Tassi, soglie, termini e testi vengono da crediti/dati/fonti.json
// (norme lette su Normattiva, tassi in Gazzetta Ufficiale e BCE il 19/12/2026, vedi
// scripts/crediti-dati.py). Se cambia un tasso si corregge fonti.json e si rilancia lo script.
//
//   prescrizione(s, {oggi})    se il credito è ancora vivo e fino a quando
//   interessi(s, {oggi})       interessi legali o di mora, anno per anno, più i 40 euro forfettari
//   giudice(valore)            giudice di pace o tribunale, e se si può stare da soli
//   costiDecreto(capitale, valore)   contributo unificato, anticipazione, compenso medio dell'avvocato
//   primaDellaCausa(s, valore) negoziazione assistita, mediazione o niente
//   valutaCredito(s, {oggi})   l'esito completo
//   testo(esito)               l'esito in testo semplice (server MCP)

import FONTI from './dati/fonti.js';
import { data, iso, aggiungiGiorni, festivo, giorniTra, scadenza, oggi as oggiDi } from './comune/date.js';

export const VERIFICATO = FONTI.verificato;
export { FONTI };
const R = FONTI.regole;
const C = FONTI.costi;

export const TIPI = [
  ['prestito', 'Ho prestato dei soldi'],
  ['fattura', 'Una fattura o una parcella non pagata'],
  ['occasionale', 'Un lavoro occasionale, senza partita IVA'],
  ['vendita', 'Ho venduto qualcosa da privato'],
  ['caparra', 'Una caparra o un acconto da restituire'],
  ['deposito', 'Un deposito o una cauzione (non di casa in affitto)'],
  ['danno', 'Il risarcimento di un danno'],
  ['sentenza', 'Ho già vinto: sentenza o decreto definitivo'],
  ['stipendio', 'Stipendio o TFR da dipendente'],
  ['affitto', 'Affitto non pagato o cauzione della casa'],
  ['condominio', 'Spese di condominio'],
  ['altro', 'Altro'],
];
/** I crediti che hanno già uno strumento dedicato. */
export const RIMANDO_TIPO = { stipendio: 'lavoro', affitto: 'affitto', condominio: 'condominio' };
export const DEBITORI = [
  ['privato', 'Una persona, per cose sue private'],
  ['impresa', 'Un\'impresa, un negozio o un professionista'],
  ['pa', 'Un ente pubblico (Comune, scuola, ASL, ministero)'],
];
export const NATURE = [
  ['professione', 'Opera di un professionista (avvocato, geometra, medico, psicologo…)'],
  ['lezioni', 'Lezioni o ripetizioni'],
  ['beni', 'Merce venduta'],
  ['servizio', 'Un altro lavoro o servizio (artigiano, grafico, pulizie…)'],
  ['periodico', 'Un canone o una somma che si paga ogni mese o ogni anno'],
  ['trasporto', 'Un trasporto o una spedizione'],
  ['mediazione', 'Una provvigione da mediatore (per esempio immobiliare)'],
];
export const PROVE = [
  ['firmato', 'Un contratto o un foglio firmato da chi mi deve i soldi'],
  ['fattura', 'Una fattura elettronica inviata'],
  ['titolo', 'Una cambiale, un assegno o un atto del notaio'],
  ['messaggi', 'Messaggi o email in cui ammette il debito'],
  ['bonifico', 'Solo il bonifico o la ricevuta'],
  ['testimoni', 'Solo testimoni'],
  ['niente', 'Niente'],
];
export const ATTI = [
  ['nessuno', 'Non ho ancora chiesto niente per iscritto'],
  ['parole', 'Ho chiesto solo a voce o per telefono'],
  ['messaggio', 'Ho chiesto con un messaggio o un\'email semplice'],
  ['mora', 'Ho mandato una richiesta con raccomandata o PEC'],
  ['riconoscimento', 'Ha riconosciuto il debito o pagato una parte'],
  ['causa', 'Ho notificato una causa, un decreto o un precetto'],
];

// ---------- utilità ----------

const cent = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
export const fmtEur = (n) => Number(n).toLocaleString('it-IT', { style: 'currency', currency: 'EUR', useGrouping: 'always', minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2 });
export const lungo = (d) => data(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/^1 /, '1° ');
export const fmtTasso = (t) => `${Number(t).toLocaleString('it-IT', { maximumFractionDigits: 2 })}%`;
const unici = (lista) => [...new Map(lista.filter((f) => f?.url).map((f) => [f.titolo, f])).values()];

/** Numero da stringa o numero; accetta la virgola decimale e i punti delle migliaia. null se manca. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  const n = Number(String(x).replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
const pos = (x) => { const n = num(x); return n !== null && n > 0 ? n : null; };
const fonte = (id) => (R[id] ? { id, ...R[id].norma } : null);

/** La stessa data n mesi dopo; se il giorno non esiste vale l'ultimo del mese (art. 2963 c.c.). */
export function piuMesi(d, n) {
  const x = data(d);
  const primo = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + n, 1, 12));
  const ultimo = new Date(Date.UTC(primo.getUTCFullYear(), primo.getUTCMonth() + 1, 0, 12)).getUTCDate();
  primo.setUTCDate(Math.min(x.getUTCDate(), ultimo));
  return primo;
}
/** Se il termine scade in un giorno festivo passa al primo non festivo (art. 2963 c.c.). */
const nonFestivo = (d) => { let x = d; while (festivo(x)) x = aggiungiGiorni(x, 1); return x; };

// ---------- chi è chi ----------

/** Il creditore agisce come impresa o professionista? Il lavoratore occasionale è un autonomo. */
const creditoreImpresa = (s) => s.tipo === 'fattura' || (['caparra', 'deposito', 'altro'].includes(s.tipo) && s.io === 'impresa');
/**
 * Valgono gli interessi di mora e i 40 euro del d.lgs. 231/2002?
 * Sì tra imprese e professionisti, o verso un ente pubblico, per il prezzo di merci o servizi; la legge 81/2017
 * li estende agli autonomi, anche occasionali. Mai se il debitore è un consumatore o per un risarcimento.
 */
export function transazioneCommerciale(s = {}) {
  return ['fattura', 'occasionale'].includes(s.tipo) && ['impresa', 'pa'].includes(s.debitore);
}
/** Contratto tra un professionista o impresa e un consumatore. */
function conConsumatore(s) {
  if (s.tipo === 'danno' || s.tipo === 'sentenza') return false;
  return (creditoreImpresa(s) && s.debitore === 'privato') || (!creditoreImpresa(s) && s.debitore === 'impresa' && ['caparra', 'deposito', 'altro'].includes(s.tipo));
}

/** Il giorno entro cui andava pagato: { giorno, certo, perche }. certo false = non c'era un termine fissato. */
export function scadenzaPagamento(s = {}) {
  if (s.tipo === 'sentenza') return data(s.data_titolo) ? { giorno: s.data_titolo, certo: true, perche: 'data della decisione' } : null;
  if (s.tipo === 'danno') return data(s.data_inizio) ? { giorno: s.data_inizio, certo: true, perche: 'giorno del fatto' } : null;
  if (s.termine === true) return data(s.data_scadenza) ? { giorno: s.data_scadenza, certo: true, perche: 'scadenza concordata' } : null;
  if (!data(s.data_inizio)) return null;
  if (transazioneCommerciale(s)) {
    const g = R.termine_30.giorni * (s.debitore === 'pa' && s.sanita === true ? 2 : 1);
    return { giorno: iso(aggiungiGiorni(data(s.data_inizio), g)), certo: true, perche: `${g} giorni dal ricevimento della fattura o dal lavoro finito` };
  }
  return { giorno: s.data_inizio, certo: false, perche: 'nessun termine fissato' };
}

// ---------- 1. è ancora vivo? ----------

/** La regola di prescrizione per questo credito: { id, mesi, presuntiva: { id, mesi } | null, incerta }. */
export function regolaPrescrizione(s = {}) {
  const r = (id, altro = {}) => ({ id, mesi: R[id].mesi, presuntiva: null, incerta: false, ...altro });
  const pres = (id) => ({ id, mesi: R[id].mesi });
  if (s.tipo === 'sentenza') return r('presc_giudicato');
  if (s.tipo === 'danno') return r('presc_danno');
  if (['fattura', 'occasionale'].includes(s.tipo)) {
    if (s.natura === 'trasporto') return r('presc_trasporto');
    if (s.natura === 'mediazione') return r('presc_mediatore');
    if (s.natura === 'periodico') return r('presc_periodica');
    if (s.natura === 'professione') return r('presc_ordinaria', { presuntiva: pres('pres_professionisti') });
    if (s.natura === 'lezioni') return r('presc_ordinaria', { presuntiva: pres('pres_lezioni') });
    if (s.natura === 'beni' && s.tipo === 'fattura' && s.debitore === 'privato') return r('presc_ordinaria', { presuntiva: pres('pres_commercianti') });
    return r('presc_ordinaria', { incerta: !s.natura });
  }
  return r('presc_ordinaria', { incerta: s.tipo === 'altro' });
}

/**
 * La prescrizione, con le interruzioni indicate.
 * @returns {{ stato: 'viva'|'vicina'|'scaduta'|'ferma'|'dato', scade, dal, mesi, giorni, regola, presuntiva, note, fonti }}
 */
export function prescrizione(s = {}, opz = {}) {
  const oggi = oggiDi(opz.oggi);
  const regola = regolaPrescrizione(s);
  const fonti = [regola.id, 'presc_decorrenza'];
  const note = [];
  const sc = scadenzaPagamento(s);
  if (!sc) return { stato: 'dato', scade: null, dal: null, mesi: regola.mesi, giorni: null, regola, presuntiva: null, note, fonti };
  const conta = (dal, mesi) => nonFestivo(piuMesi(dal, mesi));
  let dal = data(sc.giorno), scade = conta(dal, regola.mesi), persa = null;
  let fermata = false, rinuncia = false, incerto = null;

  const atti = [];
  if (data(s.data_atto_prima)) atti.push({ tipo: 'mora', giorno: data(s.data_atto_prima) });
  if (['mora', 'riconoscimento', 'causa'].includes(s.ultimo_atto) && data(s.data_atto)) atti.push({ tipo: s.ultimo_atto, giorno: data(s.data_atto) });
  atti.sort((a, b) => a.giorno - b.giorno);
  for (const a of atti) {
    if (a.giorno > oggi || a.giorno < dal) continue;
    if (a.giorno > scade) {
      if (a.tipo === 'riconoscimento') { rinuncia = true; dal = a.giorno; scade = conta(dal, regola.mesi); persa = null; } else persa = a;
      continue;
    }
    dal = a.giorno; scade = conta(dal, regola.mesi);
    fermata = a.tipo === 'causa';
  }
  const interrotta = iso(dal) !== sc.giorno;
  if (interrotta) fonti.push(dal && atti.some((a) => a.tipo === 'riconoscimento' && +a.giorno === +dal) ? 'riconoscimento' : 'interruzione', 'nuovo_periodo');
  if (persa) { note.push(`L'atto del ${lungo(persa.giorno)} è arrivato dopo la fine del termine (${lungo(scade)}): non lo riapre, a meno che prima ce ne sia stato un altro.`); }
  if (rinuncia) { note.push('Chi riconosce per iscritto un debito già prescritto può avere rinunciato a far valere la prescrizione: fallo valutare da un avvocato.'); fonti.push('rinuncia'); incerto = true; }
  if (s.ultimo_atto === 'messaggio') note.push('Un messaggio o un\'email semplice possono bastare a interrompere la prescrizione, se provi che li ha ricevuti e che chiedevi di pagare. Per prudenza qui non li contiamo.');
  if (s.ultimo_atto === 'parole') note.push('Una richiesta a voce non interrompe la prescrizione: serve una richiesta scritta.');
  if (!sc.certo) note.push('Non c\'era un giorno fissato: per prudenza contiamo dal giorno in cui è nato il credito.');
  if (s.ultimo_atto === 'causa' && s.tipo !== 'sentenza') note.push('Se la causa è ancora aperta, la prescrizione resta ferma fino alla sentenza definitiva. Se il processo si è estinto, si riparte dal giorno della notifica.');
  if (s.tipo === 'danno') { note.push('Per i danni da incidente stradale il termine è di due anni. Se il fatto è anche un reato può essere più lungo.'); }

  const ferma = ['coniuge', 'convivente'].includes(s.legame) && s.debitore === 'privato' && ['prestito', 'vendita', 'altro'].includes(s.tipo);
  if (ferma) fonti.push('sospensione_coppia');
  const giorni = giorniTra(oggi, scade);
  const stato = ferma ? 'ferma' : giorni < 0 ? 'scaduta' : giorni <= 365 ? 'vicina' : 'viva';

  let presuntiva = null;
  if (regola.presuntiva) {
    const p = conta(dal, regola.presuntiva.mesi);
    presuntiva = { ...regola.presuntiva, scade: iso(p), passata: p < oggi };
    fonti.push(regola.presuntiva.id, 'presuntiva_effetto');
  }
  if (stato === 'scaduta') fonti.push('eccezione', 'pagata_prescritta');
  return { stato, scade: iso(scade), dal: iso(dal), interrotta, fermata, incerto, mesi: regola.mesi, giorni, regola, presuntiva, note, fonti: [...new Set(fonti)] };
}

// ---------- 2. quanto vale oggi? ----------

const tabella = (mora) => (mora ? FONTI.tassi_mora.map((t) => ({ dal: t.dal, tasso: cent(t.bce + FONTI.maggiorazione_mora), provvisorio: t.provvisorio === true })) : FONTI.tassi_legali.map((t) => ({ dal: t.dal, tasso: t.tasso })));

/** Interessi semplici da un giorno (escluso) a un altro (compreso), divisi per periodo di tasso. Anno di 365 giorni. */
export function contaInteressi(capitale, daEscluso, a, mora = false) {
  const t = tabella(mora);
  const fine = data(mora ? FONTI.tassi_mora_fino : FONTI.tassi_legali_fino);
  const primo = data(t[0].dal);
  let inizio = aggiungiGiorni(data(daEscluso), 1);
  const tagliatoPrima = inizio < primo;
  if (tagliatoPrima) inizio = primo;
  const ultimo = data(a) > fine ? fine : data(a);
  const righe = [];
  for (let i = 0; i < t.length; i += 1) {
    const da = data(t[i].dal) > inizio ? data(t[i].dal) : inizio;
    const prossimo = t[i + 1] ? aggiungiGiorni(data(t[i + 1].dal), -1) : fine;
    const al = prossimo < ultimo ? prossimo : ultimo;
    if (al < da) continue;
    const giorni = giorniTra(da, al) + 1;
    const grezzo = (capitale * t[i].tasso * giorni) / 36500;
    const p = righe[righe.length - 1];
    if (p && p.tasso === t[i].tasso && !t[i].provvisorio) { p.al = iso(al); p.giorni += giorni; p.grezzo += grezzo; } else righe.push({ dal: iso(da), al: iso(al), giorni, tasso: t[i].tasso, provvisorio: t[i].provvisorio || false, grezzo });
  }
  for (const r of righe) { r.importo = cent(r.grezzo); delete r.grezzo; }
  // il totale è la somma delle righe arrotondate: nelle lettere il conto deve tornare
  const totale = cent(righe.reduce((a, r) => a + r.importo, 0));
  return { totale, righe, tagliatoPrima, tagliatoDopo: data(a) > fine, primo: iso(primo), fine: iso(fine) };
}

/**
 * Gli interessi maturati fino a oggi.
 * Transazioni commerciali: tasso BCE del semestre più otto punti dal giorno dopo la scadenza, e 40 euro.
 * Altri crediti: interessi legali dal giorno dopo la scadenza; senza scadenza, dalla richiesta scritta.
 */
export function interessi(s = {}, opz = {}) {
  const oggi = oggiDi(opz.oggi);
  const capitale = capitaleDi(s);
  const mora = transazioneCommerciale(s);
  const fonti = mora ? ['mora_commerciale', 'mora_tasso', 'mora_40', 'termine_30'] : ['tasso_legale', 'mora_legale'];
  if (mora && s.tipo === 'occasionale') fonti.push('autonomi_231');
  const sc = scadenzaPagamento(s);
  const base = { regime: mora ? 'mora' : 'legali', capitale, dal: null, al: iso(oggi), righe: [], totale: 0, forfait: 0, note: [], fonti };
  if (capitale === null) return { ...base, totale: null, manca: 'importo' };
  if (!sc) return { ...base, totale: null, manca: s.tipo === 'sentenza' ? 'data_titolo' : s.tipo === 'danno' ? 'data_inizio' : s.termine === undefined ? 'termine' : s.termine ? 'data_scadenza' : 'data_inizio' };
  let dal = sc.giorno;
  if (!sc.certo) {
    if (['mora', 'causa'].includes(s.ultimo_atto) && data(s.data_atto)) {
      dal = data(s.data_atto_prima) && data(s.data_atto_prima) < data(s.data_atto) ? s.data_atto_prima : s.data_atto;
      base.note.push('Non c\'era una scadenza: contiamo gli interessi dalla tua prima richiesta scritta.');
    } else {
      base.note.push('Non c\'era una scadenza e non hai ancora mandato una richiesta scritta: gli interessi partono dal giorno in cui riceve la messa in mora.');
      return base;
    }
  }
  if (data(dal) >= oggi) { base.note.push(`Il termine per pagare è il ${lungo(dal)}: prima di allora non maturano interessi di ritardo.`); return { ...base, dal }; }
  const c = contaInteressi(capitale, dal, oggi, mora);
  if (c.tagliatoPrima) base.note.push(`Contiamo dal ${lungo(c.primo)}, la prima data della nostra tabella dei tassi: prima c'è altro da aggiungere.`);
  if (c.tagliatoDopo) base.note.push(`Il conto si ferma al ${lungo(c.fine)}: il tasso successivo non è ancora nella nostra tabella.`);
  if (c.righe.some((r) => r.provvisorio)) base.note.push('Il tasso del primo semestre 2027 è ricavato dal tasso della BCE in vigore dal 23 dicembre 2026: il Ministero lo comunica a gennaio.');
  if (mora) base.note.push('Se nel contratto avete scritto un tasso o un termine diverso vale quello, purché non sia gravemente iniquo.');
  else if (s.tipo === 'sentenza') base.note.push('Controlla la decisione: se indica un altro tasso o un altro giorno di partenza, vale quello che c\'è scritto.');
  else base.note.push('Se avete scritto un tasso diverso vale quello, se non è usurario. Dal giorno in cui inizia una causa il tasso sale a quello delle transazioni commerciali.');
  if (!mora && s.tipo !== 'sentenza') fonti.push('tasso_da_causa');
  return { ...base, dal, righe: c.righe, totale: c.totale, forfait: mora ? R.mora_40.euro : 0 };
}

/** Il capitale: per una caparra confirmatoria persa per colpa dell'altro è il doppio (art. 1385 c.c.). */
export function capitaleDi(s = {}) {
  const i = pos(s.importo);
  return i !== null && s.tipo === 'caparra' && s.caparra_doppio === true ? cent(i * 2) : i;
}

// ---------- 3. quale giudice, quanto costa ----------

/** Giudice competente per valore (capitale più interessi già scaduti, art. 10 c.p.c.) e difesa personale. */
export function giudice(valore) {
  const v = pos(valore);
  if (v === null) return null;
  const pace = v <= R.gdp_valore.euro;
  return { chi: pace ? 'giudice_pace' : 'tribunale', nome: pace ? 'giudice di pace' : 'tribunale', daSolo: pace && v <= R.gdp_da_soli.euro, valore: v, fonti: ['gdp_valore', 'valore_causa', 'gdp_da_soli', 'contributo'] };
}

const scaglione = (tab, v) => tab.find(([fino]) => fino === null || v <= fino)[1];
/** Il contributo unificato di una causa ordinaria per quel valore (senza interessi, art. 14 c. 2). */
export const contributoUnificato = (capitale) => scaglione(C.contributo, capitale);

/**
 * Le spese vive per chiedere un decreto ingiuntivo e il compenso medio dell'avvocato.
 * Il contributo è la metà di quello ordinario; fino a 1.033 euro davanti al giudice di pace non si paga altro.
 */
export function costiDecreto(capitale, valore = capitale) {
  const c = pos(capitale);
  if (c === null) return null;
  const contributo = cent(contributoUnificato(c) / 2);
  const esente = valore <= R.gdp_1033.euro;
  const anticipazione = esente ? 0 : C.anticipazione;
  const g = giudice(valore);
  const onorario = scaglione(C.avvocato_decreto, c);
  return { contributo, anticipazione, esente, vive: cent(contributo + anticipazione), avvocatoServe: !g.daSolo, onorario, conSpese: onorario === null ? null : cent(onorario * (1 + C.spese_generali / 100)), fonti: ['contributo', 'contributo_meta', 'anticipazione', 'gdp_1033', 'parametri'] };
}

/** Le spese vive e il compenso medio per precetto e pignoramento presso terzi (stipendio, conto). */
export function costiEsecuzione(capitale) {
  const c = pos(capitale);
  if (c === null) return null;
  const contributo = c < C.esecuzione_soglia ? C.esecuzione_piccola : C.esecuzione_mobiliare;
  return { contributo, anticipazione: C.anticipazione, vive: cent(contributo + C.anticipazione), precetto: scaglione(C.avvocato_precetto, c), fonti: ['contributo_esecuzione', 'anticipazione', 'parametri'] };
}

/**
 * Cosa serve prima di una causa ordinaria (non per il decreto ingiuntivo).
 * @returns {{ serve: 'niente'|'negoziazione'|'mediazione'|'verificare', testo, fonti }}
 */
export function primaDellaCausa(s = {}, valore = capitaleDi(s)) {
  const g = giudice(valore);
  const opera = ['fattura', 'occasionale'].includes(s.tipo) && ['professione', 'lezioni', 'servizio'].includes(s.natura);
  if (opera) {
    const certo = s.tipo === 'occasionale' && s.natura === 'servizio';
    return { serve: certo ? 'mediazione' : 'verificare', testo: certo ? 'Il lavoro fatto di persona per un compenso è un contratto d\'opera: prima della causa la legge vuole il tentativo di mediazione, con un avvocato.' : 'Se il lavoro è stato svolto soprattutto di persona può essere un contratto d\'opera, e allora prima della causa serve la mediazione. Se è un appalto di impresa no. Fattelo confermare da un avvocato.', fonti: ['mediazione_materie', 'contratto_opera', 'mediazione_avvocato'] };
  }
  if (g?.daSolo) return { serve: 'niente', testo: `Fino a ${fmtEur(R.gdp_da_soli.euro)} puoi stare in giudizio da solo e la negoziazione assistita non è obbligatoria.`, fonti: ['negoziazione_esclusioni', 'gdp_da_soli'] };
  if (conConsumatore(s)) return { serve: 'niente', testo: 'La negoziazione assistita non è obbligatoria per i contratti tra un professionista o un\'impresa e un consumatore.', fonti: ['negoziazione'] };
  if (g && g.valore > R.negoziazione.euro) return { serve: 'niente', testo: `Sopra ${fmtEur(R.negoziazione.euro)} la negoziazione assistita non è obbligatoria.`, fonti: ['negoziazione'] };
  return { serve: 'negoziazione', testo: `Prima di una causa per soldi fino a ${fmtEur(R.negoziazione.euro)} il tuo avvocato deve invitare l'altra parte a una negoziazione assistita. Se non risponde entro ${R.negoziazione_30.giorni} giorni, puoi fare causa.`, fonti: ['negoziazione', 'negoziazione_30'] };
}

// ---------- 4. le prove ----------

/** Quanto è solida la prova e se basta per un decreto ingiuntivo. */
export function valutaProva(s = {}) {
  const f = (...x) => x;
  switch (s.prova) {
    case 'titolo': return { livello: 'forte', decreto: 'si', titolo: 'La prova più forte', testo: 'Un assegno o una cambiale regolari e un atto del notaio possono valere già come titolo per il precetto. In ogni caso, con questi documenti il giudice può rendere il decreto subito esecutivo. Attento ai termini brevi di assegni e cambiali.', fonti: f('titolo_esecutivo', 'esecuzione_provvisoria') };
    case 'firmato': return { livello: 'forte', decreto: 'si', titolo: 'Un documento firmato basta per il decreto', testo: `${R.prova_scritta.testo} Se il documento firmato prova il credito, puoi chiedere che il decreto sia subito esecutivo.`, fonti: f('prova_scritta', 'scrittura_privata', 'esecuzione_provvisoria') };
    case 'fattura': return { livello: 'forte', decreto: 'si', titolo: 'La fattura elettronica basta per il decreto', testo: 'Le fatture elettroniche passate dal Sistema di interscambio sono una prova scritta idonea per il decreto ingiuntivo. Se l\'altro si oppone dovrai provare anche il lavoro o la consegna: tieni ordini, bolle, email.', fonti: f('prova_fattura') };
    case 'messaggi': return { livello: 'media', decreto: 'forse', titolo: 'I messaggi aiutano, se ammettono il debito', testo: 'Un messaggio in cui l\'altro scrive «ti ridò i 500 euro» può valere come riconoscimento del debito: allora tocca a lui provare di non dovere niente. Può però contestare che i messaggi siano veri. Salva la chat intera, con data e numero, non solo una foto dello schermo.', fonti: f('riproduzioni', 'promessa') };
    case 'bonifico': return { livello: 'media', decreto: 'forse', titolo: 'Il bonifico prova che hai dato i soldi, non perché', testo: 'Se l\'altro dice che era un regalo o il pagamento di altro, devi provare tu che c\'era l\'accordo di restituirli. Conta molto la causale. Prima di andare dal giudice prova a farti scrivere o firmare il riconoscimento del debito.', fonti: f('onere_prova', 'mutuo') };
    case 'testimoni': return { livello: 'debole', decreto: 'no', titolo: 'Con i soli testimoni il decreto non si può chiedere', testo: 'Serve una prova scritta. In una causa ordinaria i testimoni sui contratti hanno limiti di valore molto bassi, che il giudice può superare; sono ammessi se c\'è almeno un principio di prova scritta, come un messaggio.', fonti: f('testimoni', 'testimoni_eccezioni') };
    case 'niente': return { livello: 'debole', decreto: 'no', titolo: 'Prima di tutto serve una prova', testo: 'Chi chiede soldi deve provare il suo credito. Scrivi un messaggio cortese in cui ricordi cifra, data e motivo: la risposta può essere la prova che manca. Meglio ancora un riconoscimento di debito firmato.', fonti: f('onere_prova', 'promessa') };
    default: return null;
  }
}

// ---------- 5. esito ----------

const LINK = {
  lavoro: { href: '../lavoro/', titolo: 'Lavoro: i tuoi diritti', testo: 'stipendi, TFR e crediti verso il datore di lavoro hanno regole proprie.' },
  affitto: { href: '../affitto/', titolo: 'Affitto: i tuoi diritti', testo: 'canoni non pagati, sfratto e deposito cauzionale della casa.' },
  condominio: { href: '../condominio/', titolo: 'Condominio: i tuoi diritti', testo: 'spese condominiali e condòmini che non pagano.' },
  pignoramento: { href: '../pignoramento/', titolo: 'Cosa possono pignorarmi', testo: 'i limiti del pignoramento: quanto puoi prendere da stipendio, pensione e conto.' },
  debiti: { href: '../debiti/', titolo: 'Troppi debiti', testo: 'se i debiti li hai tu, o se chi ti deve i soldi apre una procedura di sovraindebitamento.' },
  patrocinio: { href: '../patrocinio/', titolo: 'L\'avvocato pagato dallo Stato', testo: 'se il tuo reddito è basso puoi avere un avvocato senza pagarlo.' },
  incidente: { href: '../incidente/', titolo: 'Ho avuto un incidente', testo: 'per i danni di un incidente stradale si scrive all\'assicurazione.' },
  garanzia: { href: '../garanzia/', titolo: 'Si è rotto o ci ho ripensato', testo: 'se i soldi te li deve un negozio per un reso o un prodotto difettoso.' },
};

function esitoVuoto(s) {
  return { tipo: s.tipo || null, verdetto: null, prescrizione: null, interessi: null, totale: null, valore: null, giudice: null, prova: null, strada: [], costi: null, conviene: null, prima: null, voci: [], scadenze: [], passi: [], documento: null, rimandi: [], fonti: [], avvertenze: [] };
}

function strada(s, e) {
  const g = e.giudice, p = e.prova, c = e.costi, ha = s.tipo === 'sentenza';
  const avv = c?.onorario ? `circa ${fmtEur(c.conSpese)} più cassa forense e IVA, secondo i valori medi ministeriali` : 'da chiedere con un preventivo scritto';
  const out = [];
  if (!ha) {
    out.push({ id: 'sollecito', titolo: 'Sollecito', costo: 'Niente', avvocato: 'No', testo: 'Un messaggio o un\'email cortese con cifra, motivo e data. A volte basta, e la risposta può diventare una prova.' });
    out.push({ id: 'mora', titolo: 'Messa in mora', costo: 'Il prezzo della raccomandata, niente con la PEC', avvocato: 'No', testo: 'Interrompe la prescrizione e fa partire gli interessi, se non correvano già.' });
    const adatto = p?.decreto;
    if (s.estero !== 'ue') out.push({ id: 'decreto', titolo: 'Decreto ingiuntivo', costo: c ? `${fmtEur(c.vive)} di spese vive, più la notifica${c.esente ? '' : ' e l\'imposta di registro se dovuta'}` : 'Dipende dalla somma', avvocato: g ? (g.daSolo ? 'No, puoi stare da solo' : `Sì: ${avv}`) : 'Sì, sopra 1.100 €', consigliato: adatto === 'si' && e.prescrizione?.stato !== 'scaduta' && s.estero !== 'fuori', escluso: adatto === 'no', testo: `${adatto === 'no' ? 'Non adatto finché non hai una prova scritta. ' : ''}Il giudice ordina di pagare senza sentire prima l'altro, che ha ${R.decreto_40.giorni} giorni per opporsi. Se non si oppone, il decreto diventa definitivo.` });
    else out.push({ id: 'europeo', titolo: 'Procedure europee', costo: 'Le spese del giudice competente', avvocato: 'No per avviarle', consigliato: true, testo: `${R.modesta_entita.testo} ${R.ingiunzione_europea.testo}` });
    if (e.prima) {
      const serve = { negoziazione: 'negoziazione assistita', mediazione: 'mediazione', verificare: 'mediazione (da verificare)', niente: null }[e.prima.serve];
      out.push({ id: 'causa', titolo: `Causa${serve ? ` dopo la ${serve}` : ''}`, costo: s.importo && capitaleDi(s) ? `${fmtEur(contributoUnificato(capitaleDi(s)))} di contributo${c?.esente ? '' : ` e ${fmtEur(C.anticipazione)} di anticipazione`}${serve ? `, più ${e.prima.serve === 'negoziazione' ? 'l\'avvocato' : 'l\'organismo e l\'avvocato'}` : ''}` : 'Dipende dalla somma', avvocato: g?.daSolo && !serve ? 'No, puoi stare da solo' : 'Sì', consigliato: p?.decreto === 'no' && s.prova !== 'niente', testo: `${e.prima.testo}${g?.daSolo ? ' Dal giudice di pace puoi fare la domanda anche a voce, e il cancelliere la scrive.' : ''}` });
    }
  }
  const x = costiEsecuzione(capitaleDi(s));
  out.push({ id: 'esecuzione', titolo: 'Precetto e pignoramento', costo: x ? `${fmtEur(x.vive)} di spese vive, più notifiche e custodia` : 'Dipende dalla somma', avvocato: 'Di regola sì', consigliato: ha, testo: 'Serve un titolo: decreto definitivo, sentenza, cambiale o assegno. L\'ufficiale giudiziario può cercare stipendio, conti e altri beni nelle banche dati pubbliche.' });
  return out;
}

function conviene(s, e) {
  const cap = capitaleDi(s);
  if (cap === null || !e.giudice) return null;
  const tot = e.totale, c = e.costi, x = costiEsecuzione(cap), ha = s.tipo === 'sentenza';
  const vive = cent((ha ? 0 : c.vive) + x.vive);
  const avvocato = cent((ha || e.giudice.daSolo ? 0 : c.conSpese || 0) + (x.precetto ? x.precetto * (1 + C.spese_generali / 100) : 0));
  const senza = ha ? null : c.vive;
  const righe = [];
  if (!ha) righe.push(`decreto ingiuntivo: contributo ${fmtEur(c.contributo)}${c.anticipazione ? ` + anticipazione ${fmtEur(c.anticipazione)}` : ''} = ${fmtEur(c.vive)}`);
  if (!ha && !e.giudice.daSolo && c.conSpese) righe.push(`avvocato per il decreto, valore medio: ${fmtEur(c.onorario)} + ${C.spese_generali}% di spese generali = ${fmtEur(c.conSpese)}, più cassa forense e IVA`);
  righe.push(`se poi non paga, pignoramento: contributo ${fmtEur(x.contributo)} + anticipazione ${fmtEur(x.anticipazione)} = ${fmtEur(x.vive)}${x.precetto ? `, più almeno ${fmtEur(x.precetto)} di compenso medio per il solo precetto` : ''}`);
  const anticipo = cent(vive + avvocato), quota = Math.round((anticipo / tot) * 100);
  let tono, titolo, testo;
  if (e.prescrizione?.stato === 'scaduta') { tono = 'no'; titolo = 'Oggi non conviene spendere'; testo = 'Se l\'altro fa valere la prescrizione, perdi e rischi di pagare anche le sue spese. Puoi ancora chiedere con cortesia: se paga di sua volontà, i soldi restano tuoi.'; }
  else if (s.beni === false && s.debitore !== 'pa') { tono = 'no'; titolo = 'Vincere non basta se non c\'è niente da prendere'; testo = `Anticiperesti fino a circa ${fmtEur(anticipo)} con poche speranze di recuperarli. Può avere senso interrompere la prescrizione con una lettera e aspettare che la situazione cambi.`; }
  else if (e.prova?.livello === 'debole') { tono = 'forse'; titolo = 'Prima la prova, poi le spese'; testo = 'Senza una prova scritta rischi di perdere e di pagare anche l\'avvocato dell\'altro. Comincia dal sollecito e dal riconoscimento di debito, che non costano niente.'; }
  else if (ha) { tono = quota > 60 ? 'forse' : 'si'; titolo = 'Hai già il titolo: resta da trovare i beni'; testo = `Per ${fmtEur(tot)} anticipi circa ${fmtEur(anticipo)} per precetto e pignoramento, di solito a carico del debitore se c'è qualcosa da prendere.`; }
  else if (e.giudice.daSolo) { tono = 'si'; titolo = `Il primo passo davanti al giudice costa ${fmtEur(senza)}`; testo = `Per ${fmtEur(tot)} puoi chiedere il decreto da solo. Se poi devi pignorare con un avvocato, anticipi in tutto circa ${fmtEur(anticipo)}. Le spese che il giudice ti riconosce non possono superare la somma che chiedi.`; }
  else if (quota > 60) { tono = 'forse'; titolo = 'I costi si mangiano buona parte della somma'; testo = `Fino al pignoramento anticiperesti circa ${fmtEur(anticipo)} (${quota}% di ${fmtEur(tot)}), più cassa forense, IVA e notifiche. Chi perde di regola rimborsa le spese, ma solo se paga. Un accordo a rate può valere di più.`; }
  else { tono = s.beni === true || s.debitore === 'pa' ? 'si' : 'forse'; titolo = 'Le spese sono proporzionate alla somma'; testo = `Fino al pignoramento anticiperesti circa ${fmtEur(anticipo)} (${quota}% di ${fmtEur(tot)}), più cassa forense, IVA e notifiche. Chi perde di regola rimborsa le spese.${s.beni === true || s.debitore === 'pa' ? '' : ' Prima di partire, però, informati su che cosa possiede.'}`; }
  return { tono, titolo, testo, righe, vive, avvocato, anticipo, quota };
}

/**
 * L'esito completo.
 * @param {object} s le risposte di src/domande.js
 * @param {{ oggi?: string }} opz
 */
export function valutaCredito(s = {}, opz = {}) {
  const oggi = oggiDi(opz.oggi ? `${opz.oggi}T12:00:00` : undefined);
  const giorno = { oggi: new Date(oggi) };
  const e = esitoVuoto(s);
  const ids = [];
  const F = (...x) => ids.push(...x);
  const dato = (id, titolo, spiegazione) => e.voci.push({ esito: 'dato', titolo, spiegazione, dato: id });
  const chiudi = () => { e.fonti = unici(ids.map(fonte)); e.scadenze.sort((a, b) => a.data.localeCompare(b.data)); e.avvertenze = FONTI.avvertenze.slice(); return e; };

  if (!TIPI.some(([k]) => k === s.tipo)) {
    e.verdetto = { tono: 'dato', titolo: 'Perché ti devono dei soldi?', testo: 'Prestito, fattura, caparra, danno: il tempo per chiedere, gli interessi e la strada cambiano secondo il motivo.' };
    return chiudi();
  }
  const altrove = RIMANDO_TIPO[s.tipo];
  if (altrove) {
    e.verdetto = { tono: 'si', titolo: `Per questo c'è uno strumento apposta`, testo: `Apri «${LINK[altrove].titolo}»: ${LINK[altrove].testo}` };
    e.rimandi.push(LINK[altrove]);
    return chiudi();
  }

  // prescrizione
  const p = prescrizione(s, giorno); e.prescrizione = p; F(...p.fonti);
  const anni = p.mesi >= 12 ? `${p.mesi / 12} ann${p.mesi === 12 ? 'o' : 'i'}` : `${p.mesi} mesi`;
  const g0 = scadenzaPagamento(s);
  if (p.stato === 'dato') {
    const id = s.tipo === 'sentenza' ? 'data_titolo' : s.tipo === 'danno' ? 'data_inizio' : s.termine === undefined ? 'termine' : s.termine ? 'data_scadenza' : 'data_inizio';
    dato(id, 'Serve una data', `Il tempo per chiedere i soldi qui è di ${anni}: per sapere se è passato serve la data.`);
  } else if (p.stato === 'ferma') e.voci.push({ esito: 'si', titolo: 'Tra voi il tempo è fermo', spiegazione: `${R.sospensione_coppia.testo} Se la convivenza o il matrimonio finisce, il conto riparte.` });
  else if (p.stato === 'scaduta') e.voci.push({ esito: 'no', titolo: `Il termine di ${anni} sembra passato il ${lungo(p.scade)}`, spiegazione: `${R.eccezione.testo} ${R.pagata_prescritta.testo}` });
  else e.voci.push({ esito: p.stato === 'vicina' ? 'forse' : 'si', titolo: `Il credito è ancora vivo: il termine scade il ${lungo(p.scade)}`, spiegazione: `${R[p.regola.id].testo}${p.interrotta ? ` Il conto è ripartito il ${lungo(p.dal)}.` : ''}` });
  if (p.presuntiva && p.stato !== 'scaduta') e.voci.push({ esito: p.presuntiva.passata ? 'forse' : 'si', titolo: p.presuntiva.passata ? `Dal ${lungo(p.presuntiva.scade)} può dire di averti già pagato` : `Fino al ${lungo(p.presuntiva.scade)} sei più protetto`, spiegazione: `${R[p.presuntiva.id].testo} ${R.presuntiva_effetto.testo}` });
  for (const n of p.note) e.voci.push({ esito: 'forse', titolo: 'Sul conto del tempo', spiegazione: n });
  if (p.scade && !['scaduta', 'ferma'].includes(p.stato)) e.scadenze.push({ data: p.scade, titolo: 'Ultimo giorno prima della prescrizione', testo: 'Prima di questa data deve ricevere una richiesta scritta di pagamento. Non aspettare l\'ultimo giorno.', scaduta: false, giorniMancanti: p.giorni, fonte: p.regola.id });

  // quanto vale oggi
  const i = interessi(s, giorno); e.interessi = i; F(...i.fonti);
  const cap = capitaleDi(s);
  if (cap === null) dato('importo', 'Quanto ti devono?', 'Con la somma calcoliamo gli interessi, il giudice e le spese.');
  else {
    e.totale = cent(cap + (i.totale || 0) + i.forfait);
    e.valore = e.totale;
    if (s.tipo === 'caparra') F('caparra');
    if (s.tipo === 'caparra' && s.caparra_doppio === true) e.voci.push({ esito: 'si', titolo: `Puoi chiedere il doppio: ${fmtEur(cap)}`, spiegazione: R.caparra.testo });
  }
  if (i.totale > 0 && i.regime === 'mora') e.voci.push({ esito: 'si', titolo: 'Interessi di mora e 40 euro', spiegazione: `${R.mora_commerciale.testo} ${R.mora_40.testo}` });
  if (i.totale > 0 && i.regime === 'legali') e.voci.push({ esito: 'si', titolo: 'Interessi legali', spiegazione: R.tasso_legale.testo });

  // prove, giudice, costi
  e.prova = s.tipo === 'sentenza' ? null : valutaProva(s);
  if (e.prova) { F(...e.prova.fonti); e.voci.push({ esito: { forte: 'si', media: 'forse', debole: 'no' }[e.prova.livello], titolo: e.prova.titolo, spiegazione: e.prova.testo }); }
  else if (s.tipo !== 'sentenza') dato('prova', 'Che prove hai?', 'Dalla prova dipende se puoi chiedere subito un decreto ingiuntivo.');
  if (s.tipo === 'danno') e.prova = { ...(e.prova || { livello: 'media', titolo: '', testo: '', fonti: [] }), decreto: 'no' };
  if (cap !== null) {
    e.giudice = giudice(e.valore); e.costi = costiDecreto(cap, e.valore);
    if (s.tipo !== 'sentenza') { F(...e.giudice.fonti, ...e.costi.fonti); e.prima = primaDellaCausa(s, e.valore); F(...e.prima.fonti); }
  }
  if (s.tipo === 'danno') e.voci.push({ esito: 'forse', titolo: 'Per un danno ancora da quantificare il decreto non va bene', spiegazione: 'Il decreto ingiuntivo vale per somme già certe nell\'importo. Se l\'altro non riconosce il danno per iscritto, serve una causa.' });
  if (cap !== null && s.tipo !== 'sentenza') {
    const foro = creditoreImpresa(s) && s.debitore === 'privato';
    e.voci.push({ esito: 'si', titolo: `Decide il ${e.giudice.nome}`, spiegazione: `${R.gdp_valore.testo} ${e.giudice.daSolo ? R.gdp_da_soli.testo : `Per questa somma serve un avvocato${e.giudice.chi === 'giudice_pace' ? ', salvo che il giudice di pace ti autorizzi a stare da solo' : ''}.`} ${foro ? R.foro_consumatore.testo : R.foro.testo}` });
    F(foro ? 'foro_consumatore' : 'foro');
    if (!e.giudice.daSolo && cap <= R.gdp_da_soli.euro) e.voci.push({ esito: 'forse', titolo: 'Sei appena sopra la soglia per stare da solo', spiegazione: `Contano anche interessi e spese già maturati. Se chiedi in tutto non più di ${fmtEur(R.gdp_da_soli.euro)}, rinunciando al resto, puoi andare dal giudice di pace senza avvocato.` });
  }
  if (s.tipo === 'caparra' && s.debitore === 'impresa') e.rimandi.push(LINK.garanzia);
  if (s.tipo === 'danno') e.rimandi.push(LINK.incidente);

  // ente pubblico
  if (s.debitore === 'pa') {
    F('pa_termini', 'certificazione', 'pa_120');
    e.voci.push({ esito: 'si', titolo: `L'ente deve pagare entro ${s.sanita === true ? 60 : 30} giorni`, spiegazione: R.pa_termini.testo });
    if (['fattura', 'occasionale'].includes(s.tipo)) e.voci.push({ esito: 'si', titolo: 'Puoi chiedere la certificazione del credito', spiegazione: R.certificazione.testo });
    e.voci.push({ esito: 'forse', titolo: 'Per pignorare un ente si aspetta di più', spiegazione: R.pa_120.testo });
  }
  if (s.estero === 'ue') F('modesta_entita', 'ingiunzione_europea');
  if (s.estero === 'fuori') e.voci.push({ esito: 'forse', titolo: 'Fuori dall\'Unione europea è più difficile', spiegazione: 'Le procedure europee non valgono. Anche con una decisione italiana, per pignorare beni all\'estero servono le regole di quel Paese: chiedi a un avvocato prima di spendere.' });

  e.strada = strada(s, e);
  e.conviene = conviene(s, e);
  if (e.conviene) F('spese_chi_perde', ...(cap !== null ? ['contributo_esecuzione'] : []));

  passi(s, e, F, oggi);

  // documento
  const automatico = s.tipo === 'sentenza' ? 'mora' : p.stato === 'scaduta' ? 'sollecito' : e.prova?.livello === 'debole' ? 'riconoscimento' : ['nessuno', 'parole', undefined].includes(s.ultimo_atto) && p.stato !== 'vicina' ? 'sollecito' : 'mora';
  const tipo = s.documento || automatico;
  if (tipo === 'ricorso') {
    const no = s.tipo === 'sentenza' ? 'Hai già un titolo: non serve un altro decreto. Il passo giusto è il precetto.'
      : s.estero === 'ue' ? 'Se chi ti deve i soldi vive in un altro Paese dell\'Unione, usa i moduli europei.'
        : s.tipo === 'danno' ? 'Il decreto vale per somme già certe: per un danno da quantificare serve una causa.' : cap === null ? 'Scrivi quanto ti devono: la traccia vale solo fino a 1.100 euro.'
          : !e.giudice.daSolo ? `Con ${fmtEur(e.valore)} serve un avvocato: la traccia è solo per le cause fino a ${fmtEur(R.gdp_da_soli.euro)}, interessi compresi.`
            : e.prova?.decreto === 'no' || !e.prova ? 'Senza una prova scritta del credito il giudice respinge la richiesta.'
              : p.stato === 'scaduta' ? 'Il termine sembra passato: prima di chiedere un decreto parlane con un avvocato.' : null;
    e.documento = no ? { tipo, bloccato: no } : { tipo };
  } else if (tipo !== 'nessuno') e.documento = { tipo };

  e.verdetto = verdetto(s, e, p, i, cap, g0);
  if (s.tipo !== 'sentenza' && e.giudice && !e.giudice.daSolo) e.rimandi.push(LINK.patrocinio);
  e.rimandi.push(LINK.pignoramento, LINK.debiti);
  return chiudi();
}

function verdetto(s, e, p, i, cap, sc) {
  if (cap === null || p.stato === 'dato') return { tono: 'dato', titolo: cap === null ? 'Quanto ti devono, e da quando?' : 'Da quando ti devono i soldi?', testo: 'Con la somma e la data ti diciamo se sei ancora in tempo, quanto vale oggi il credito e qual è la strada che costa meno.' };
  if (p.stato === 'scaduta') return { tono: 'no', titolo: 'Il credito sembra prescritto', testo: `Il termine è finito il ${lungo(p.scade)}. Non è cancellato in automatico: deve farlo valere chi ti deve i soldi. Controlla se prima di quella data c'è stata una richiesta scritta o un pagamento parziale.` };
  const quanto = i.totale > 0 || i.forfait ? `Oggi vale ${fmtEur(e.totale)}` : `Ti devono ${fmtEur(e.totale)}`;
  const tempo = p.stato === 'ferma' ? 'Tra voi la prescrizione è ferma.' : `Sei in tempo fino al ${lungo(p.scade)}${p.stato === 'vicina' ? ': manda subito una richiesta scritta' : ''}.`;
  if (sc && sc.certo && e.interessi.dal && data(sc.giorno) >= data(i.al) && s.tipo !== 'sentenza') return { tono: 'forse', titolo: 'Il termine per pagare non è ancora passato', testo: `C'è tempo fino al ${lungo(sc.giorno)} (${sc.perche}). Prima puoi solo ricordarglielo.` };
  let via;
  if (s.tipo === 'sentenza') via = 'Hai già un titolo: il passo è il precetto, poi il pignoramento.';
  else if (s.estero === 'ue') via = `Dopo la messa in mora puoi usare l'ingiunzione europea${e.valore <= R.modesta_entita.euro ? ' o il procedimento per le controversie di modesta entità' : ''}.`;
  else if (e.prova?.decreto === 'si') via = `${s.ultimo_atto === 'mora' ? 'La richiesta scritta c\'è già: il passo dopo è il decreto ingiuntivo' : 'La strada è la messa in mora, poi il decreto ingiuntivo'} dal ${e.giudice.nome}${e.giudice.daSolo ? ', anche senza avvocato' : ', con un avvocato'}.`;
  else if (e.prova?.decreto === 'forse') via = 'Prima rafforza la prova con un riconoscimento firmato, poi la messa in mora e il decreto ingiuntivo.';
  else if (s.tipo === 'danno') via = 'Comincia dalla richiesta scritta di risarcimento: se non c\'è accordo serve una causa.';
  else if (e.prova) via = 'Comincia dalla prova: fatti scrivere o firmare che il debito esiste.';
  else via = 'Dicci che prove hai e ti diciamo la strada.';
  return { tono: p.stato === 'vicina' || e.prova?.livello === 'debole' || s.beni === false ? 'forse' : 'si', titolo: quanto, testo: `${tempo} ${via}` };
}

function passi(s, e, F, oggi) {
  const P = (titolo, testo) => e.passi.push({ titolo, testo });
  const S = (d, titolo, testo, f) => e.scadenze.push({ data: iso(d), titolo, testo, scaduta: d < oggi, giorniMancanti: Math.max(0, giorniTra(oggi, d)), fonte: f });
  if (s.tipo === 'sentenza') {
    F('titolo_esecutivo', 'precetto', 'precetto_90', 'ricerca_beni');
    P('Copia del titolo', 'Chiedi alla cancelleria la copia conforme della sentenza o del decreto esecutivo.');
    P('Precetto', R.precetto.testo);
    P('Ricerca dei beni', R.ricerca_beni.testo);
    P('Pignoramento', `${R.precetto_90.testo} Di solito si parte da stipendio, pensione o conto.`);
    if (data(s.data_precetto)) {
      S(scadenza(s.data_precetto, R.precetto.giorni), 'Finiscono i giorni per pagare dopo il precetto', 'Da qui in poi può iniziare il pignoramento.', 'precetto');
      S(scadenza(s.data_precetto, R.precetto_90.giorni), 'Il precetto perde efficacia', 'Se entro questo giorno non inizia il pignoramento serve un nuovo precetto. La ricerca telematica dei beni sospende il termine.', 'precetto_90');
    }
    return;
  }
  F('interruzione', 'messa_in_mora');
  P('Metti in ordine le carte', 'Contratto, bonifici, fatture, messaggi. Scrivi su un foglio chi, quanto, quando e perché.');
  if (!['mora', 'causa'].includes(s.ultimo_atto)) P('Sollecita con cortesia', 'Un messaggio breve con la cifra e una data. Se risponde «hai ragione, ti pago», conservalo.');
  if (e.prova?.livello !== 'forte') { P('Proponi un riconoscimento di debito', `${R.promessa.testo} Nello stesso foglio potete scrivere le rate.`); F('promessa'); }
  if (!['mora', 'causa'].includes(s.ultimo_atto)) P('Manda la messa in mora', `${R.messa_in_mora.testo} Usa la PEC o la raccomandata con ricevuta di ritorno, e conserva la prova che l'ha ricevuta.`);
  if (s.estero === 'ue') { P('Usa i moduli europei', 'Sono sul portale europeo della giustizia elettronica, in tutte le lingue: il modulo A avvia la procedura.'); return; }
  if (e.prova?.decreto === 'no') { P('Se non paga, valuta la causa', e.prima ? e.prima.testo : 'Prima chiedi a un avvocato se la prova basta.'); return; }
  P('Chiedi il decreto ingiuntivo', `${R.decreto.testo} ${R.decreto_40.testo}`);
  P(`Notifica il decreto entro ${R.decreto_60.giorni} giorni`, R.decreto_60.testo);
  P('Se non si oppone', R.decreto_esecutivo.testo);
  P('Precetto e pignoramento', `${R.precetto.testo} ${R.ricerca_beni.testo}`);
  F('decreto', 'decreto_40', 'decreto_60', 'decreto_esecutivo', 'precetto', 'ricerca_beni');
}

// ---------- testo semplice ----------

const SEGNO = { si: 'Sì', forse: 'Attenzione', no: 'No', dato: 'Serve un dato' };

/** L'esito di valutaCredito in testo semplice, per il server MCP e lo sportello. */
export function testo(e) {
  if (!e?.verdetto) return '';
  const r = [`${e.verdetto.titolo}${/[.?!]$/.test(e.verdetto.titolo) ? '' : '.'}`, e.verdetto.testo];
  if (e.interessi?.capitale && e.totale) {
    r.push(`Conto: ${fmtEur(e.interessi.capitale)} di capitale${e.interessi.totale ? ` + ${fmtEur(e.interessi.totale)} di interessi ${e.interessi.regime === 'mora' ? 'di mora' : 'legali'}` : ''}${e.interessi.forfait ? ` + ${fmtEur(e.interessi.forfait)} di spese forfettarie` : ''} = ${fmtEur(e.totale)}.`);
    for (const x of e.interessi.righe) r.push(`- dal ${lungo(x.dal)} al ${lungo(x.al)}: ${x.giorni} giorni, tasso ${fmtTasso(x.tasso)}${x.provvisorio ? ' (provvisorio)' : ''} = ${fmtEur(x.importo)}`);
    for (const n of e.interessi.note) r.push(`- ${n}`);
  }
  for (const v of e.voci) r.push(`- ${SEGNO[v.esito] || ''}: ${v.titolo}. ${v.spiegazione}`);
  if (e.strada.length) { r.push('La strada e i costi:'); for (const x of e.strada) r.push(`- ${x.titolo}${x.consigliato ? ' (consigliato)' : ''}. Costo: ${x.costo}. Avvocato: ${x.avvocato}. ${x.testo}`); }
  if (e.conviene) r.push(`Conviene? ${e.conviene.titolo}. ${e.conviene.testo}`);
  for (const s of e.scadenze) r.push(`- Scadenza ${lungo(s.data)}: ${s.titolo}${s.scaduta ? ' (passata)' : ''}. ${s.testo}`);
  e.passi.forEach((p, i) => r.push(`${i + 1}. ${p.titolo}. ${p.testo}`));
  if (e.rimandi.length) r.push('Vedi anche: ' + e.rimandi.map((x) => `${x.titolo} (${x.href})`).join(', ') + '.');
  if (e.fonti.length) r.push(`Fonti (verificate il ${lungo(VERIFICATO)}): ` + e.fonti.map((f) => f.titolo).join('; ') + '.');
  for (const a of e.avvertenze) r.push(`Attenzione: ${a}`);
  r.push('Informazioni sulle regole, non un parere legale.');
  return r.join('\n');
}
