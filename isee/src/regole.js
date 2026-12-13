// Regole di «Il mio ISEE: stima e cosa cambia». Funzioni pure, senza DOM: le usano la pagina,
// i test e il server MCP. Ogni soglia, franchigia e parametro viene da isee/dati/fonti.json
// (norme lette su Normattiva e sul sito dell'INPS il 13/12/2026, vedi scripts/isee-dati.py).
//
//   valutaIsee(risposte, { oggi })   la stima passo per passo (ISR, ISP, ISE, scala, ISEE) nelle tre
//                                    versioni (ordinario, per prestazioni familiari, senza Assegno unico),
//                                    l'ISEE corrente, le scadenze, le difformità, gli aiuti con soglia
//   testo(esito)                     l'esito in testo semplice
//   scala, franchigiaMobiliare, sogliaCasa, valoreImu, calcola, iseeCorrente, riquadroPerTe
//
// Non sostituisce la DSU: l'ISEE vero lo calcola l'INPS dai dati della dichiarazione.

import FONTI from './dati/fonti.js';
import CAPOLUOGHI from './dati/capoluoghi.js';
import { aiutiDaSoglie } from './soglie.js';

export const VERIFICATO = FONTI.verificato;
export { FONTI, CAPOLUOGHI };
const R = FONTI.regole;
const N = (id) => R[id].numeri;

export const ANNI = [
  ['2027', 'Nel 2027: redditi del 2025, patrimonio al 31 dicembre 2025'],
  ['2026', 'Nel 2026: redditi del 2024, patrimonio al 31 dicembre 2024'],
];

export const TIPI = {
  ordinario: 'ISEE ordinario',
  familiari: 'ISEE per prestazioni familiari e inclusione',
  senza_auu: 'ISEE per bonus nido e nuovi nati (senza Assegno unico)',
};

// ---------- utilità ----------

/** Numero da stringa o numero; accetta la virgola decimale e i punti delle migliaia. null se manca. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  const n = Number(String(x).replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
const z = (x) => Math.max(0, num(x) ?? 0);
const cent = (x) => Math.round(x * 100) / 100;
const si = (x) => x === true || x === 'si';
const no = (x) => x === false || x === 'no';
const fmtEur = (n) => `${new Intl.NumberFormat('it-IT', { minimumFractionDigits: Number.isInteger(cent(n)) ? 0 : 2, maximumFractionDigits: 2, useGrouping: 'always' }).format(cent(n))} €`;
const fmtNum = (n, d = 2) => new Intl.NumberFormat('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
const fmtPct = (x) => `${new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1 }).format(x * 100)}%`;
export const euro = fmtEur;
const fonte = (id) => (R[id] ? { id, titolo: R[id].norma.titolo, url: R[id].norma.url } : null);
const unici = (lista) => [...new Map(lista.filter((f) => f?.url).map((f) => [f.titolo + f.url, f])).values()];
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const lungo = (s) => { const [a, m, g] = s.split('-').map(Number); return `${g === 1 ? '1°' : g} ${MESI[m - 1]} ${a}`; };
const isoDi = (d) => d.toISOString().slice(0, 10);
const oggiIso = (o) => (typeof o === 'string' ? o.slice(0, 10) : isoDi(new Date(Date.UTC((o || new Date()).getFullYear(), (o || new Date()).getMonth(), (o || new Date()).getDate(), 12))));
const giorni = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
/** Aggiunge n mesi a una data ISO (31 gennaio + 1 mese = ultimo giorno di febbraio). */
export function piuMesi(s, n) {
  const [a, m, g] = s.split('-').map(Number);
  const ultimo = new Date(Date.UTC(a, m - 1 + n + 1, 0)).getUTCDate();
  return isoDi(new Date(Date.UTC(a, m - 1 + n, Math.min(g, ultimo), 12)));
}

/** Il nucleo dalle risposte, con i controlli di coerenza. */
export function nucleo(r = {}) {
  const componenti = num(r.componenti);
  const figli = z(r.figli);
  const minori = Math.min(figli, z(r.figli_minori));
  const sotto3 = Math.min(minori, z(r.figli_sotto3));
  const disabili = z(r.disabili);
  const problemi = [];
  if (componenti !== null && figli >= componenti) problemi.push('I figli sono più delle persone del nucleo, o tante quante: nel nucleo c\'è almeno un genitore.');
  if (componenti !== null && disabili > componenti) problemi.push('Le persone con disabilità sono più dei componenti del nucleo.');
  return { componenti, figli, minori, sotto3, disabili, problemi };
}

// ---------- scala di equivalenza ----------

/** Parametro base per numero di componenti (allegato 1 del DPCM 159/2013). */
export function parametroBase(n) {
  const s = N('scala');
  if (!n || n < 1) return null;
  return n <= 5 ? s.base[n - 1] : cent(s.base[4] + s.oltre_cinque * (n - 5));
}

/** La maggiorazione per i figli (lettera a dell'allegato 1, o legge 199/2025 per le prestazioni familiari). */
export function maggiorazioneFigli(figli, tipo = 'ordinario') {
  const t = tipo === 'ordinario' ? N('scala').figli : N('familiari_2026').figli;
  const k = Math.min(5, figli);
  return t[String(k)] || 0;
}

/**
 * La maggiorazione per i nuclei con figli minorenni (lettere b e c dell'allegato 1).
 * Restituisce { valore, motivo, dato } dove dato è l'id della risposta che manca (se manca).
 */
export function maggiorazioneLavoro(r = {}) {
  const { componenti, minori, sotto3 } = nucleo(r);
  const s = N('scala');
  if (!minori) return { valore: 0, motivo: 'Nessun figlio minorenne nel nucleo.' };
  const v = sotto3 > 0 ? s.lavoro_sotto3 : s.lavoro;
  if (!r.genitori) return { valore: null, motivo: 'Serve sapere se nel nucleo ci sono uno o due genitori.', dato: 'genitori' };
  if (r.genitori === 'due') {
    if (!r.lavoro_due) return { valore: null, motivo: 'Serve sapere chi ha lavorato almeno sei mesi.', dato: 'lavoro_due' };
    return r.lavoro_due === 'entrambi'
      ? { valore: v, motivo: `Tutti e due i genitori hanno lavorato almeno sei mesi${sotto3 ? ', con un figlio sotto i tre anni' : ''}.` }
      : { valore: 0, motivo: 'La maggiorazione serve quando tutti e due i genitori hanno lavorato almeno sei mesi nell\'anno dei redditi.' };
  }
  if (si(r.lavoro_solo)) return { valore: v, motivo: `L'unico genitore presente ha lavorato almeno sei mesi${sotto3 ? ', con un figlio sotto i tre anni' : ''}.` };
  if (r.lavoro_solo === undefined || r.lavoro_solo === null || r.lavoro_solo === 'non_so') return { valore: null, motivo: 'Serve sapere se il genitore ha lavorato almeno sei mesi.', dato: 'lavoro_solo' };
  // genitore solo che non ha lavorato: lettera c), solo se il nucleo è fatto del genitore e dei figli minorenni
  const soloMinori = componenti !== null && componenti === 1 + minori && z(r.figli) === minori;
  if (!soloMinori) return { valore: 0, motivo: 'Per il genitore solo che non lavora la maggiorazione vale solo se nel nucleo ci sono soltanto lui e figli minorenni.' };
  if (!r.altro_genitore) return { valore: null, motivo: 'Serve sapere se l\'altro genitore ha riconosciuto i figli.', dato: 'altro_genitore' };
  if (r.altro_genitore === 'presente') return { valore: 0, motivo: 'L\'altro genitore che ha riconosciuto i figli conta per questa verifica: la maggiorazione per il genitore solo non si applica (allegato 1, lettera c). Da controllare con il CAF.' };
  return { valore: v, motivo: 'Genitore solo con figli minorenni (allegato 1, lettera c).' };
}

/**
 * Il parametro della scala: base + maggiorazioni.
 * @param {object} r risposte; @param {'ordinario'|'familiari'} tipo
 */
export function scala(r = {}, tipo = 'ordinario') {
  const { componenti, figli, disabili } = nucleo(r);
  const base = parametroBase(componenti);
  if (base === null) return { totale: null, righe: [], dato: 'componenti' };
  const mf = maggiorazioneFigli(figli, tipo === 'ordinario' ? 'ordinario' : 'familiari');
  const ml = maggiorazioneLavoro(r);
  const md = disabili * N('scala').disabile;
  const righe = [[`${componenti} ${componenti === 1 ? 'persona' : 'persone'} nel nucleo`, base]];
  if (mf) righe.push([`${figli} figli`, mf]);
  if (ml.valore) righe.push([ml.valore === N('scala').lavoro_sotto3 ? 'Figli minorenni, uno sotto i 3 anni, genitori che lavorano' : 'Figli minorenni e genitori che lavorano', ml.valore]);
  if (md) righe.push([`${disabili} ${disabili === 1 ? 'persona' : 'persone'} con disabilità`, md]);
  return { totale: cent(base + mf + (ml.valore || 0) + md), base, figli: mf, lavoro: ml, disabili: md, righe, dato: ml.dato || null };
}

// ---------- patrimonio ----------

/** Franchigia sul patrimonio mobiliare (art. 5, comma 6). */
export function franchigiaMobiliare(componenti, figli = 0) {
  const f = N('franchigia_mobiliare');
  return Math.min(f.base + f.per_componente * Math.max(0, (componenti || 1) - 1), f.tetto) + f.per_figlio_oltre_secondo * Math.max(0, figli - 2);
}

/** Soglia sotto cui la casa di abitazione non conta (art. 5, comma 2; legge 199/2025, comma 208). */
export function sogliaCasa(tipo, figli = 0, capoluogo = false) {
  if (tipo === 'ordinario') {
    const c = N('casa');
    return c.soglia + c.per_figlio * Math.max(0, figli - c.figli_esclusi);
  }
  const f = N('familiari_2026');
  return (capoluogo ? f.soglia_capoluogo : f.soglia) + f.per_figlio * Math.max(0, figli - f.figli_esclusi);
}

/** Valore IMU di un fabbricato abitativo dalla rendita (legge 160/2019, art. 1, comma 745). */
export function valoreImu(rendita) {
  const i = N('imu_valore');
  return cent(z(rendita) * i.rivalutazione * i.moltiplicatore_abitazioni);
}

/** Il capoluogo di città metropolitana per codice ISTAT, o null. */
export const capoluogo = (istat) => CAPOLUOGHI.find(([c]) => c === istat) || null;

/** Tasso del reddito figurativo per l'anno della DSU: { tasso, provvisorio }. */
export function tassoFigurativo(anno) {
  const n = N('reddito_figurativo');
  return { tasso: n.tasso_2026, provvisorio: String(anno) !== '2026' };
}

// ---------- il calcolo ----------

const DIP = ['dip_1', 'dip_2', 'dip_3', 'dip_4'];
const PENS = ['pens_1', 'pens_2'];

/**
 * Calcola l'ISEE in una delle tre versioni.
 * @param {object} r risposte del questionario
 * @param {'ordinario'|'familiari'|'senza_auu'} tipo
 * @returns {{ isr, isp, ise, scala, isee, mancano }}
 */
export function calcola(r = {}, tipo = 'ordinario') {
  const nu = nucleo(r);
  const mancano = [];
  if (nu.componenti === null || nu.componenti < 1) mancano.push('componenti');
  if (!r.casa) mancano.push('casa');
  const sc = scala(r, tipo === 'ordinario' ? 'ordinario' : 'familiari');
  if (sc.dato) mancano.push(sc.dato);

  // ISR: redditi
  const d3 = N('detrazioni_reddito');
  const isr = [];
  let lordo = 0;
  const riga = (t, v, f, segno = 1) => { if (v) { isr.push({ voce: t, valore: cent(segno * v), fonte: f }); lordo += segno * v; } };
  DIP.forEach((k, i) => {
    const v = z(r[k]);
    if (!v) return;
    riga(`Lavoro dipendente, ${i + 1}ª persona`, v, 'redditi');
    riga(`Meno il 20% (al massimo ${fmtEur(d3.tetto_lavoro)})`, Math.min(v * d3.quota_lavoro, d3.tetto_lavoro), 'detrazioni_reddito', -1);
  });
  PENS.forEach((k, i) => {
    const v = z(r[k]);
    if (!v) return;
    riga(`Pensione, ${i + 1}ª persona`, v, 'redditi');
    riga(`Meno il 20% (al massimo ${fmtEur(d3.tetto_pensione)})`, Math.min(v * d3.quota_pensione, d3.tetto_pensione), 'detrazioni_reddito', -1);
  });
  riga('Lavoro autonomo o impresa', z(r.autonomo), 'redditi');
  riga('Redditi a imposta sostitutiva (forfettario, cedolare secca)', z(r.forfettari), 'redditi');
  riga('Altri redditi della dichiarazione', z(r.altri_irpef), 'redditi');
  if (tipo !== 'senza_auu') riga('Assegno unico ricevuto', z(r.auu), 'redditi');
  riga('Altri sostegni pubblici non tassati', z(r.trattamenti), 'redditi');
  riga('Assegni per i figli ricevuti', z(r.mantenimento_ricevuto), 'redditi');
  riga('Case non affittate: rendita + 5%', z(r.rendite_libere) * N('redditi').rivalutazione_rendita, 'redditi');
  const { tasso, provvisorio } = tassoFigurativo(r.anno);
  const tit = N('titoli_stato');
  const baseFig = z(r.altri_investimenti) + Math.max(0, z(r.titoli_stato) - tit.tetto);
  riga(`Reddito figurativo: ${fmtPct(tasso)} di titoli e investimenti${provvisorio ? ' (tasso provvisorio)' : ''}`, baseFig * tasso, 'reddito_figurativo');
  riga('Meno gli assegni versati al coniuge o per i figli', z(r.mantenimento_versato), 'detrazioni_reddito', -1);
  riga(`Meno le spese per la disabilità (al massimo ${fmtEur(d3.tetto_spese_disabili)} a persona)`, Math.min(z(r.spese_disabili), d3.tetto_spese_disabili * Math.max(1, nu.disabili)), 'detrazioni_reddito', -1);
  const isrLordo = Math.max(0, lordo);
  let affitto = 0;
  if (r.casa === 'affitto') {
    const a = N('affitto');
    affitto = Math.min(z(r.canone), a.tetto + a.per_figlio_oltre_secondo * Math.max(0, nu.figli - 2));
    if (affitto) isr.push({ voce: `Meno l'affitto (al massimo ${fmtEur(a.tetto + a.per_figlio_oltre_secondo * Math.max(0, nu.figli - 2))})`, valore: -cent(affitto), fonte: 'affitto' });
  }
  const isrTot = cent(Math.max(0, isrLordo - affitto));

  // ISP: patrimonio
  const isp = [];
  const conti = Math.max(z(r.conti_saldo), z(r.conti_giacenza));
  const titoliContano = Math.max(0, z(r.titoli_stato) - tit.tetto);
  const mobLordo = conti + titoliContano + z(r.altri_investimenti);
  const franch = franchigiaMobiliare(nu.componenti, nu.figli);
  const mob = Math.max(0, mobLordo - franch);
  if (conti) isp.push({ voce: 'Conti e depositi (il più alto tra saldo e giacenza media)', valore: cent(conti), fonte: 'mobiliare' });
  if (z(r.titoli_stato)) isp.push({ voce: `Titoli di Stato e risparmio postale: esclusi fino a ${fmtEur(tit.tetto)}`, valore: cent(titoliContano), fonte: 'titoli_stato' });
  if (z(r.altri_investimenti)) isp.push({ voce: 'Altri investimenti', valore: cent(z(r.altri_investimenti)), fonte: 'mobiliare' });
  if (mobLordo) isp.push({ voce: `Meno la franchigia sul patrimonio mobiliare (${fmtEur(franch)})`, valore: -cent(Math.min(franch, mobLordo)), fonte: 'franchigia_mobiliare' });

  let casaConta = 0, casaValore = 0, soglia = null;
  if (r.casa === 'proprieta') {
    const quota = num(r.casa_quota) === null ? 1 : Math.min(100, Math.max(0, num(r.casa_quota))) / 100;
    casaValore = valoreImu(r.casa_rendita) * quota;
    const netto = Math.max(0, casaValore - z(r.casa_mutuo));
    const cap = Boolean(capoluogo(r.comune_casa));
    soglia = sogliaCasa(tipo === 'ordinario' ? 'ordinario' : 'familiari', nu.figli, cap);
    casaConta = netto <= soglia ? 0 : (netto - soglia) * N('casa').quota_eccedente;
    if (casaValore) {
      isp.push({ voce: `Casa in cui vivi: valore IMU (rendita × 1,05 × 160${quota < 1 ? `, quota ${fmtPct(quota)}` : ''})`, valore: cent(casaValore), fonte: 'imu_valore' });
      if (z(r.casa_mutuo)) isp.push({ voce: 'Meno il mutuo residuo', valore: -cent(Math.min(z(r.casa_mutuo), casaValore)), fonte: 'casa' });
      isp.push({ voce: netto <= soglia ? `Sotto la soglia di ${fmtEur(soglia)}: non conta` : `Conta per due terzi della parte sopra ${fmtEur(soglia)}`, valore: -cent(netto - casaConta), fonte: tipo === 'ordinario' ? 'casa' : 'familiari_2026' });
    }
  }
  const altriValore = valoreImu(r.altri_rendita) + z(r.altri_valore);
  const altriNetto = Math.max(0, altriValore - z(r.altri_mutuo));
  if (altriValore) isp.push({ voce: 'Altri immobili e terreni (valore IMU)', valore: cent(altriValore), fonte: 'imu_valore' });
  if (altriValore && z(r.altri_mutuo)) isp.push({ voce: 'Meno il mutuo residuo sugli altri immobili', valore: -cent(Math.min(altriValore, z(r.altri_mutuo))), fonte: 'casa' });
  const ispTot = cent(mob + casaConta + altriNetto);

  const ise = cent(isrTot + N('isee_formula').quota_patrimonio * ispTot);
  const isee = sc.totale && !mancano.length ? cent(ise / sc.totale) : null;
  return {
    tipo, titolo: TIPI[tipo],
    isr: { righe: isr, lordo: cent(isrLordo), affitto: cent(affitto), totale: isrTot },
    isp: { righe: isp, mobiliare: cent(mob), casa: cent(casaConta), casaValore: cent(casaValore), sogliaCasa: soglia, altri: cent(altriNetto), totale: ispTot },
    ise, scala: sc, isee, mancano: [...new Set(mancano)],
  };
}

// ---------- ISEE corrente ----------

const EVENTI = {
  lavoro_indeterminato: 'Un dipendente a tempo indeterminato ha perso il lavoro, è stato sospeso o lavora meno',
  termine: 'Un contratto a termine o flessibile è finito e ora non lavora',
  autonomo: 'Un lavoratore autonomo ha chiuso l\'attività',
  trattamenti: 'È finito un sostegno pubblico (NASpI, cassa integrazione, Assegno di inclusione…)',
  calo: 'Nessuno di questi, ma i redditi sono scesi molto',
};
export const OPZIONI_EVENTO = [['nessuno', 'No, niente di importante'], ...Object.entries(EVENTI)];

function contributo(tipo, x) {
  const d = N('detrazioni_reddito');
  if (tipo === 'dipendente') return x - Math.min(x * d.quota_lavoro, d.tetto_lavoro);
  if (tipo === 'pensione') return x - Math.min(x * d.quota_pensione, d.tetto_pensione);
  return x;
}

/**
 * Se si può chiedere l'ISEE corrente e quanto vale (art. 9 del DPCM 159/2013).
 * @returns {{ evento, condizione, possibile, motivo, isr, variazione, isee, conviene, validita, patrimonio, dato }}
 */
export function iseeCorrente(r = {}, base, opz = {}) {
  const oggi = oggiIso(opz.oggi);
  const c = N('corrente');
  const out = { evento: r.evento || null, possibile: null, motivi: [], dato: null };
  if (!r.evento || r.evento === 'nessuno') return { ...out, possibile: false, motivi: ['Non hai indicato cambiamenti: l\'ISEE corrente serve quando il lavoro o i redditi sono cambiati.'] };
  const annoRedditi = Number(r.anno || 2027) - 2;
  const dal = `${annoRedditi}-01-01`;
  // condizione a) o c): l'evento
  let evento = null;
  if (['lavoro_indeterminato', 'termine', 'autonomo', 'trattamenti'].includes(r.evento)) {
    if (!r.data_evento) { evento = null; out.dato = 'data_evento'; out.motivi.push('Serve la data del cambiamento: deve essere dopo il 1° gennaio dell\'anno dei redditi.'); }
    else if (r.data_evento < dal) { evento = false; out.motivi.push(`Il cambiamento è del ${lungo(r.data_evento)}: per l'ISEE corrente deve essere dopo il ${lungo(dal)} (anno dei redditi della DSU). Resta la strada della variazione oltre il 25%.`); }
    else if (r.evento === 'termine' && !si(r.giorni_120)) { evento = no(r.giorni_120) ? false : null; if (evento === null) out.dato = 'giorni_120'; out.motivi.push(evento === false ? `Per i contratti a termine servono almeno ${c.giorni_flessibili} giorni di lavoro nei 12 mesi prima della fine.` : `Serve sapere se ha lavorato almeno ${c.giorni_flessibili} giorni nei 12 mesi prima della fine.`); }
    else if (r.evento === 'autonomo' && !si(r.mesi_12)) { evento = no(r.mesi_12) ? false : null; if (evento === null) out.dato = 'mesi_12'; out.motivi.push(evento === false ? `Per gli autonomi l'attività doveva durare almeno ${c.mesi_autonomo} mesi di fila.` : `Serve sapere se l'attività è durata almeno ${c.mesi_autonomo} mesi di fila.`); }
    else { evento = true; out.motivi.push(`${EVENTI[r.evento]}: è uno dei casi dell'art. 9, comma 2, del DPCM 159/2013.`); }
  }
  // il calcolo
  const prima = num(r.reddito_prima), ora = num(r.reddito_ora);
  let isr = null, variazione = null, isee = null;
  if (base && base.isee !== null && prima !== null && ora !== null && r.tipo_cambiato) {
    const delta = contributo(r.tipo_cambiato, ora) - contributo(r.tipo_cambiato, prima);
    isr = cent(Math.max(0, Math.max(0, base.isr.lordo + delta) - base.isr.affitto));
    variazione = base.isr.totale > 0 ? (isr - base.isr.totale) / base.isr.totale : (isr > 0 ? 1 : 0);
    isee = cent((isr + N('isee_formula').quota_patrimonio * base.isp.totale) / base.scala.totale);
  } else if (!out.dato) {
    out.dato = !r.tipo_cambiato ? 'tipo_cambiato' : prima === null ? 'reddito_prima' : 'reddito_ora';
  }
  const oltre = variazione !== null && Math.abs(variazione) > c.variazione;
  if (variazione !== null) out.motivi.push(`L'indicatore dei redditi passerebbe da ${fmtEur(base.isr.totale)} a ${fmtEur(isr)}: ${variazione < 0 ? 'meno' : 'più'} ${fmtPct(Math.abs(variazione))}${oltre ? ', oltre il 25%' : ', entro il 25%'}.`);
  const conEvento = ['lavoro_indeterminato', 'termine', 'autonomo', 'trattamenti'].includes(r.evento);
  let possibile;
  if (evento === true || oltre) possibile = true;
  else if (variazione === null || (conEvento && evento === null)) possibile = null;
  else possibile = false;
  const conviene = possibile === true && isee !== null && base?.isee !== null ? isee < base.isee : null;
  const presentato = r.data_corrente || oggi;
  // patrimonio corrente (comma 10): dal 1° aprile, variazione oltre il 20%
  let patrimonio = null;
  if (si(r.patrimonio_cambiato) && base?.isee !== null) {
    const tit = N('titoli_stato');
    const mobPrec = Math.max(0, z(r.conti_prec) + Math.max(0, z(r.titoli_prec) - tit.tetto) + z(r.altri_prec) - franchigiaMobiliare(nucleo(r).componenti, nucleo(r).figli));
    const ispPrec = cent(mobPrec + base.isp.casa + base.isp.altri);
    const v = base.isp.totale > 0 ? (ispPrec - base.isp.totale) / base.isp.totale : (ispPrec > 0 ? 1 : 0);
    const daAprile = `${r.anno || 2027}-04-01`;
    patrimonio = {
      isp: ispPrec, variazione: v, possibile: Math.abs(v) > N('corrente_validita').variazione_patrimonio,
      dal: daAprile, giaAperto: oggi >= daAprile,
      isee: cent(((isr ?? base.isr.totale) + N('isee_formula').quota_patrimonio * ispPrec) / base.scala.totale),
    };
  }
  const soloRedditi = !(patrimonio?.possibile);
  return {
    ...out, condizione: evento, possibile, isr, variazione, isee, conviene, patrimonio,
    validita: possibile ? (soloRedditi ? { fino: piuMesi(presentato, N('corrente_validita').mesi), testo: 'sei mesi dalla presentazione del modulo' } : { fino: `${presentato.slice(0, 4)}-12-31`, testo: 'fino al 31 dicembre, perché aggiorni anche il patrimonio' }) : null,
    dueMesi: ['lavoro_indeterminato', 'trattamenti'].includes(r.evento),
  };
}

// ---------- validità e scadenze ----------

export function scadenze(r = {}, opz = {}) {
  const oggi = oggiIso(opz.oggi);
  const anno = Number(r.anno || 2027);
  const out = [];
  const fineDsu = r.data_dsu ? `${r.data_dsu.slice(0, 4)}-12-31` : `${anno}-12-31`;
  out.push({ data: fineDsu, titolo: 'Scade l\'ISEE', testo: r.data_dsu ? `La DSU presentata il ${lungo(r.data_dsu)} vale fino al 31 dicembre: dal giorno dopo ne serve una nuova.` : `Una DSU presentata nel ${anno} vale fino al 31 dicembre ${anno}.`, fonte: 'validita' });
  if (z(r.figli) > 0) {
    const finefeb = isoDi(new Date(Date.UTC(anno, 2, 0, 12)));
    out.push({ data: finefeb, titolo: 'Assegno unico: ISEE nuovo entro febbraio', testo: 'Da marzo, senza un ISEE valido, l\'Assegno unico scende all\'importo minimo (regola INPS del 2026, da confermare per gli anni dopo).', fonte: 'auu_rinnovo' });
    out.push({ data: `${anno}-06-30`, titolo: 'Assegno unico: ultimo giorno per gli arretrati', testo: 'Con la DSU presentata entro il 30 giugno l\'INPS ricalcola gli importi da marzo e paga gli arretrati.', fonte: 'auu_rinnovo' });
  }
  return out
    .map((s) => ({ ...s, giorniMancanti: giorni(oggi, s.data), scaduta: s.data < oggi }))
    .filter((s) => !s.scaduta || s.fonte === 'validita')
    .sort((a, b) => a.data.localeCompare(b.data));
}

// ---------- difformità ----------

export function difformita(r = {}) {
  if (r.difformita !== 'si') return null;
  const passi = [];
  if (r.tipo_difformita === 'archivi') {
    passi.push({ titolo: 'Controlla i dati presi dagli archivi', testo: 'Confronta redditi, trattamenti e saldi dell\'attestazione con la dichiarazione dei redditi, la Certificazione Unica e gli estratti conto.', fonte: 'osservazioni' });
    passi.push({ titolo: `Manda le osservazioni entro ${N('osservazioni').giorni_osservazioni} giorni`, testo: 'Dalla comunicazione dell\'INPS puoi mandare osservazioni scritte con i documenti, oppure compilare il modulo integrativo con i valori giusti (anche tramite CAF).', fonte: 'osservazioni' });
  } else {
    passi.push({ titolo: 'Trova cosa non torna', testo: 'L\'attestazione elenca le voci: di solito un conto o una carta dimenticati, un saldo o una giacenza diversi, un veicolo, un immobile.', fonte: 'difformita' });
    passi.push({ titolo: 'Presenta una DSU corretta', testo: 'Una nuova DSU con i dati giusti cancella il problema. Con la precompilata i dati delle banche arrivano già dagli archivi.', fonte: 'difformita' });
  }
  passi.push({ titolo: 'Oppure usa l\'attestazione così com\'è', testo: 'Vale per chiedere la prestazione, ma l\'ente può chiederti i documenti che dimostrano che i tuoi dati sono giusti.', fonte: 'difformita' });
  return { passi, fonti: unici([fonte('difformita'), fonte('osservazioni')]) };
}

// ---------- l'esito ----------

/**
 * Valuta tutto: la stima nelle tre versioni, l'ISEE corrente, le scadenze, gli aiuti con soglia.
 * @param {object} r risposte del questionario (vedi domande.js)
 * @param {{ oggi?: string|Date, aiuti?: boolean }} opz
 */
export function valutaIsee(r = {}, opz = {}) {
  const oggi = oggiIso(opz.oggi);
  const nu = nucleo(r);
  const ord = calcola(r, 'ordinario');
  const fam = calcola(r, 'familiari');
  const sen = calcola(r, 'senza_auu');
  const avvertenze = [...nu.problemi];
  const fonti = [fonte('isee_formula'), fonte('redditi'), fonte('detrazioni_reddito'), fonte('mobiliare'), fonte('titoli_stato'), fonte('franchigia_mobiliare'), fonte('casa'), fonte('imu_valore'), fonte('scala'), fonte('familiari_2026'), fonte('anni_riferimento')];
  const esito = { oggi, anno: r.anno || null, varianti: { ordinario: ord, familiari: fam, senza_auu: sen }, mancano: ord.mancano, corrente: null, scadenze: [], difformita: null, aiuti: null, passi: [], avvertenze, fonti: [] };

  if (ord.isee === null) {
    esito.verdetto = { tono: 'dato', titolo: 'Servono ancora alcune risposte', testo: `Per la stima mancano: ${ord.mancano.map((m) => ({ componenti: 'le persone nel nucleo', casa: 'la casa in cui vivete', genitori: 'quanti genitori ci sono', lavoro_due: 'chi ha lavorato', lavoro_solo: 'se il genitore ha lavorato', altro_genitore: 'l\'altro genitore' }[m] || m)).join(', ')}. I campi in euro lasciati vuoti contano zero.` };
  } else {
    const diverso = fam.isee !== ord.isee;
    esito.verdetto = {
      tono: 'si',
      titolo: `ISEE stimato: ${fmtEur(ord.isee)}`,
      testo: `È una stima con le regole in vigore a dicembre 2026${diverso ? `. Per Assegno unico, Assegno di inclusione, Supporto formazione e lavoro, bonus nido e bonus nuovi nati conta l'ISEE per prestazioni familiari: ${fmtEur(fam.isee)}` : ''}${sen.isee !== fam.isee ? `; per bonus nido e nuovi nati, senza l'Assegno unico, ${fmtEur(sen.isee)}` : ''}. Il valore vero lo calcola l'INPS dalla DSU.`,
    };
  }
  if (r.anno && String(r.anno) !== '2026') avvertenze.push('Il tasso del reddito figurativo per le DSU del 2027 dipende dal tasso di interesse legale del 2027, non ancora pubblicato il 13/12/2026: la stima usa quello del 2026 (2,6%).');
  if (z(r.figli) > 0 && nu.minori < z(r.figli)) avvertenze.push('Se i genitori non sono sposati e non vivono insieme, per le prestazioni rivolte ai figli minorenni l\'ISEE può includere l\'altro genitore (art. 7 del DPCM 159/2013): questa stima non lo calcola.');
  else if (r.genitori === 'uno') avvertenze.push('Se i genitori non sono sposati e non vivono insieme, per le prestazioni rivolte ai figli minorenni l\'ISEE può includere l\'altro genitore (art. 7 del DPCM 159/2013): questa stima non lo calcola.');
  avvertenze.push('Non sono calcolati: l\'ISEE sociosanitario (art. 6), l\'ISEE per l\'università (art. 8), i redditi esteri e degli iscritti all\'AIRE, chi vive in una struttura o in convivenza anagrafica, le imprese agricole.');
  avvertenze.push('La legge di bilancio 2027 è in discussione in Parlamento e dal 1° gennaio 2027 entrano in vigore i nuovi testi unici fiscali: le regole dell\'ISEE possono cambiare, ricontrolla a gennaio.');

  esito.corrente = iseeCorrente(r, ord, { oggi });
  if (esito.corrente.possibile !== false || r.evento) fonti.push(fonte('corrente'), fonte('corrente_validita'));
  esito.scadenze = scadenze(r, { oggi });
  fonti.push(fonte('validita'));
  if (z(r.figli) > 0) fonti.push(fonte('auu_rinnovo'), fonte('auu_escluso'));
  esito.difformita = difformita(r);
  if (esito.difformita) fonti.push(...esito.difformita.fonti);

  esito.passi = [
    { titolo: 'Prova la DSU precompilata', testo: 'Sul Portale unico ISEE dell\'INPS, con SPID, CIE o CNS, o dall\'app INPS Mobile: i redditi e i saldi arrivano dagli archivi e ci sono meno errori. Ogni maggiorenne del nucleo deve dare il consenso, oppure indicare alcuni dati di controllo.', fonte: 'precompilata' },
    { titolo: 'Oppure vai a un CAF', testo: 'L\'assistenza dei CAF convenzionati con l\'INPS per la DSU è gratuita. Porta i documenti dell\'elenco qui sotto.', fonte: 'presentazione' },
    { titolo: 'Aspetta l\'attestazione', testo: 'Arriva in genere entro dieci giorni lavorativi. Se stai per perdere una scadenza, puoi fare domanda con la sola ricevuta della DSU.', fonte: 'scadenza_imminente' },
    { titolo: 'Controlla le difformità', testo: 'Se l\'attestazione segnala omissioni o difformità, correggi con una nuova DSU o tieni pronti i documenti per l\'ente.', fonte: 'difformita' },
  ];
  fonti.push(fonte('precompilata'), fonte('presentazione'), fonte('scadenza_imminente'), fonte('difformita'));
  if (r.casa === 'affitto') fonti.push(fonte('affitto'));
  if (z(r.altri_investimenti) || z(r.titoli_stato) > N('titoli_stato').tetto) fonti.push(fonte('reddito_figurativo'));

  if (ord.isee !== null && opz.aiuti !== false) {
    try {
      esito.aiuti = aiutiDaSoglie(r, { ordinario: ord.isee, familiari: fam.isee, senza_auu: sen.isee }, { oggi });
    } catch {
      esito.aiuti = null;
    }
  }
  esito.fonti = unici(fonti);
  esito.rimandi = Object.values(FONTI.rimandi);
  return esito;
}

/** L'esito in testo semplice (per il server MCP, la copia e la stampa). */
export function testo(esito) {
  if (!esito) return '';
  const righe = [];
  const v = esito.verdetto;
  if (v) righe.push(`${v.titolo}.`, v.testo);
  const o = esito.varianti?.ordinario;
  if (o && o.isee !== null) {
    righe.push('Il calcolo (ISEE ordinario):');
    for (const x of o.isr.righe) righe.push(`- ${x.voce}: ${fmtEur(x.valore)}`);
    righe.push(`ISR, indicatore dei redditi: ${fmtEur(o.isr.totale)}`);
    for (const x of o.isp.righe) righe.push(`- ${x.voce}: ${fmtEur(x.valore)}`);
    righe.push(`ISP, indicatore del patrimonio: ${fmtEur(o.isp.totale)}`);
    righe.push(`ISE = ISR + 20% dell'ISP = ${fmtEur(o.ise)}`);
    righe.push(`Scala di equivalenza: ${o.scala.righe.map(([t, x]) => `${t} ${fmtNum(x)}`).join(' + ')} = ${fmtNum(o.scala.totale)}`);
    righe.push(`ISEE = ISE / scala = ${fmtEur(o.isee)}`);
    for (const k of ['familiari', 'senza_auu']) {
      const x = esito.varianti[k];
      if (x.isee !== null && x.isee !== o.isee) righe.push(`${x.titolo}: ${fmtEur(x.isee)} (scala ${fmtNum(x.scala.totale)}, patrimonio ${fmtEur(x.isp.totale)}).`);
    }
  }
  const c = esito.corrente;
  if (c && c.evento && c.evento !== 'nessuno') {
    righe.push('ISEE corrente:');
    for (const m of c.motivi) righe.push(`- ${m}`);
    if (c.possibile && c.isee !== null) righe.push(`- ISEE corrente stimato: ${fmtEur(c.isee)}${c.conviene ? ' (più basso: conviene)' : ' (non più basso)'}; vale ${c.validita?.testo || ''}.`);
    if (c.patrimonio) righe.push(`- Patrimonio dell'anno scorso: ${fmtEur(c.patrimonio.isp)} (${c.patrimonio.variazione < 0 ? 'meno' : 'più'} ${fmtPct(Math.abs(c.patrimonio.variazione))}): ${c.patrimonio.possibile ? `si può aggiornare dal ${lungo(c.patrimonio.dal)}` : 'non supera il 20%'}.`);
  }
  if (esito.aiuti?.voci?.length) {
    righe.push('Aiuti con una soglia ISEE (regole di Mi spetta):');
    for (const a of esito.aiuti.voci) righe.push(`- ${a.nome}: ${a.soglia}; con ${fmtEur(a.valore)} (${TIPI[a.variante]}) ${a.dentro ? 'sei dentro' : 'sei fuori'}${a.altriNo ? ', ma un altro requisito non torna' : ''}.`);
  }
  if (esito.scadenze?.length) {
    righe.push('Scadenze:');
    for (const s of esito.scadenze) righe.push(`- ${lungo(s.data)}: ${s.titolo}${s.scaduta ? ' (passata)' : ''}. ${s.testo}`);
  }
  if (esito.difformita) {
    righe.push('Omissioni o difformità:');
    esito.difformita.passi.forEach((p, i) => righe.push(`${i + 1}. ${p.titolo}. ${p.testo}`));
  }
  if (esito.passi?.length) {
    righe.push('Come ottenere l\'ISEE vero:');
    esito.passi.forEach((p, i) => righe.push(`${i + 1}. ${p.titolo}. ${p.testo}`));
  }
  for (const a of esito.avvertenze || []) righe.push(`Attenzione: ${a}`);
  if (esito.fonti?.length) {
    righe.push(`Fonti (verificate il ${lungo(VERIFICATO)}):`);
    for (const f of esito.fonti) righe.push(`- ${f.titolo}: ${f.url}`);
  }
  righe.push('È una stima informativa: non sostituisce la DSU né l\'attestazione dell\'INPS.');
  return righe.join('\n');
}

/**
 * Riquadro per «Per te»: la soglia della casa nell'ISEE per prestazioni familiari secondo il Comune.
 * @param {{ istat: string, nome?: string }} comune
 */
export function riquadroPerTe(comune) {
  if (!comune?.istat) return null;
  const cap = capoluogo(comune.istat);
  const f = N('familiari_2026');
  const soglia = cap ? f.soglia_capoluogo : f.soglia;
  return {
    id: 'isee', gruppo: 'famiglia', etichetta: 'ISEE',
    titolo: `La casa conta nell'ISEE solo sopra ${fmtEur(soglia)}`,
    testo: `Per Assegno unico, Assegno di inclusione, bonus nido e bonus nuovi nati la casa in cui vivi non conta fino a ${fmtEur(soglia)}${cap ? `, perché ${cap[1]} è capoluogo di città metropolitana` : ''}, più ${fmtEur(f.per_figlio)} per ogni figlio dopo il primo. Per l'ISEE ordinario la soglia resta ${fmtEur(N('casa').soglia)}.`,
    tono: null,
    azioni: [{ strumento: 'isee', ancora: `istat=${comune.istat}`, testo: 'Stima il tuo ISEE' }],
    fonte: R.familiari_2026.norma.titolo,
  };
}
