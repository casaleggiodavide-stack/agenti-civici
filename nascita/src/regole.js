// Regole di «Aspetto un bambino: congedi e aiuti». Funzioni pure, senza DOM: le usano la pagina,
// i test, lo sportello e il server MCP. Ogni numero e ogni testo viene da nascita/dati/fonti.json
// (d.lgs. 151/2001 vigente letto su Normattiva il 13/12/2026, leggi di bilancio 2022-2026, circolare
// INPS 47/2026 e schede INPS; vedi scripts/nascita-dati.py).
//
//   valutaNascita(situazione, { oggi })   calendario personale: congedi, indennità stimate, tutele, aiuti, domande, scadenze, fonti
//   testo(esito)                          l'esito in testo semplice
//   periodoMaternita, finestraPaternita, giornataDipendente, aggiungiMesi, giorniLavorativi   i calcoli

import FONTI from './dati/fonti.js';
import { data, iso, aggiungiGiorni, giorniTra, festivo, oggi as oggiDi } from './comune/date.js';

export const VERIFICATO = FONTI.verificato;
export { FONTI };
const R = FONTI.regole;
const V = FONTI.valori;
const N = FONTI.numeri;

export const EVENTI = [
  ['parto', 'Aspetto un bambino (o è appena nato)'],
  ['adozione_nazionale', 'Adozione nazionale'],
  ['adozione_internazionale', 'Adozione internazionale'],
  ['affidamento', 'Affidamento (anche preadottivo)'],
];

export const LAVORI_MADRE = [
  ['dipendente_privata', 'Dipendente di un datore privato (anche a termine, apprendista, part-time)'],
  ['dipendente_pubblica', 'Dipendente pubblica'],
  ['colf', 'Colf, badante o baby sitter (lavoro domestico)'],
  ['autonoma', 'Artigiana o commerciante iscritta all\'INPS'],
  ['agricola', 'Coltivatrice diretta o imprenditrice agricola'],
  ['gestione_separata', 'Collaboratrice o professionista iscritta solo alla Gestione separata INPS'],
  ['professionista', 'Libera professionista con una cassa (avvocata, medica, architetta…)'],
  ['disoccupata', 'Senza lavoro, anche in NASpI'],
  ['nessuno', 'Non lavoro (casa, studio)'],
];

export const LAVORI_ALTRO = [
  ['dipendente_privata', 'Dipendente di un datore privato'],
  ['dipendente_pubblica', 'Dipendente pubblico'],
  ['colf', 'Lavoro domestico (colf, badante, baby sitter)'],
  ['autonoma', 'Artigiano o commerciante'],
  ['agricola', 'Coltivatore diretto o imprenditore agricolo'],
  ['gestione_separata', 'Iscritto solo alla Gestione separata INPS'],
  ['professionista', 'Libero professionista con una cassa'],
  ['disoccupata', 'Senza lavoro, anche in NASpI'],
  ['nessuno', 'Non lavora'],
  ['solo', 'Non c\'è: il bambino ha un solo genitore (o affidamento esclusivo)'],
];

export const OPZIONI = [
  ['2+3', 'Due mesi prima del parto e tre dopo (la regola)'],
  ['1+4', 'Un mese prima e quattro dopo (flessibilità)'],
  ['0+5', 'Lavoro fino al parto e prendo tutti e cinque i mesi dopo'],
];

const DIP = ['dipendente_privata', 'dipendente_pubblica'];
const PRE = { '2+3': 2, '1+4': 1, '0+5': 0 };
/** Opzioni di flessibilità possibili per ogni lavoro (art. 16, c. 1.1 e art. 20; art. 62 per il lavoro domestico richiama solo l'art. 16). */
export const OPZIONI_PER = {
  dipendente_privata: ['2+3', '1+4', '0+5'],
  dipendente_pubblica: ['2+3', '1+4', '0+5'],
  disoccupata: ['2+3', '1+4', '0+5'],
  gestione_separata: ['2+3', '1+4', '0+5'],
  colf: ['2+3', '0+5'],
};

// ---------- utilità ----------

const fonte = (id) => (R[id] ? { id, titolo: R[id].norma.titolo, url: R[id].norma.url } : null);
const unici = (lista) => [...new Map(lista.filter((f) => f?.url).map((f) => [f.titolo + f.url, f])).values()];
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
/** «3 marzo 2027» da 'AAAA-MM-GG'. */
export function lungo(s) {
  if (!s) return '';
  const [a, m, g] = String(s).split('-').map(Number);
  return `${g === 1 ? '1°' : g} ${MESI[m - 1]} ${a}`;
}
/** «1.234,56 €». */
export function euro(n) {
  const [interi, cent] = Math.abs(Number(n)).toFixed(2).split('.');
  return `${Number(n) < 0 ? '-' : ''}${interi.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${cent} €`;
}
const tondo = (n) => Math.round(n * 100) / 100;
const si = (x) => x === true || x === 'si';
const no = (x) => x === false || x === 'no';
const piu = (d, n) => iso(aggiungiGiorni(data(d), n));
const valida = (d) => (d && data(d) && /^\d{4}-\d{2}-\d{2}$/.test(String(d)) ? String(d) : null);

/** Numero da stringa o numero; accetta la virgola decimale e i punti delle migliaia. null se manca. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  const n = Number(String(x).replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

/** Aggiunge mesi «di calendario»: 31 gennaio + 1 mese = 28 (o 29) febbraio. Accetta mesi negativi. */
export function aggiungiMesi(d, n) {
  const x = data(d);
  const anno = x.getUTCFullYear(), mese = x.getUTCMonth() + n, giorno = x.getUTCDate();
  const ultimo = new Date(Date.UTC(anno, mese + 1, 0, 12)).getUTCDate();
  return iso(new Date(Date.UTC(anno, mese, Math.min(giorno, ultimo), 12)));
}
/** Il giorno prima del compimento di `anni` anni (o dell'anniversario dell'ingresso in famiglia). */
const primaDi = (d, anni) => piu(aggiungiMesi(d, anni * 12), -1);

/** Giorni lavorativi dal lunedì al venerdì, festivi esclusi, tra due date comprese. */
export function giorniLavorativi(dal, al) {
  if (!valida(dal) || !valida(al) || al < dal) return 0;
  let n = 0;
  for (let d = data(dal); iso(d) <= al; d = aggiungiGiorni(d, 1)) {
    const g = d.getUTCDay();
    if (g !== 0 && g !== 6 && !festivo(d)) n += 1;
  }
  return n;
}

// ---------- i calcoli ----------

/**
 * Periodo del congedo di maternità per il parto (art. 16, c. 1 e 1.1; art. 20).
 * `parto` è la data effettiva, se c'è, altrimenti quella presunta. Con il parto prima della data
 * presunta i giorni non goduti prima si aggiungono dopo (lettera d); con il parto dopo, i giorni in
 * più sono già dentro il periodo (lettera b). Per autonome e professioniste il periodo è fisso:
 * due mesi prima e tre dopo la data del parto (artt. 68 e 70).
 */
export function periodoMaternita({ presunta, parto = null, opzione = '2+3', fisso = false } = {}) {
  if (!valida(presunta)) return null;
  const p = valida(parto) || presunta;
  if (fisso) {
    const dal = aggiungiMesi(p, -2), al = aggiungiMesi(p, 3);
    return { dal, al, giorni: giorniTra(data(dal), data(al)) + 1, nonGoduti: 0, opzione: '2+3' };
  }
  const pre = PRE[opzione] ?? 2;
  if (pre === 0) {
    const al = aggiungiMesi(p, 5);
    return { dal: p, al, giorni: giorniTra(data(p), data(al)) + 1, nonGoduti: 0, opzione };
  }
  const previsto = aggiungiMesi(presunta, -pre);
  const dal = p < previsto ? p : previsto;
  const nonGoduti = p < presunta ? giorniTra(data(p > previsto ? p : previsto), data(presunta)) : 0;
  const al = piu(aggiungiMesi(p, 5 - pre), nonGoduti);
  return { dal, al, giorni: giorniTra(data(dal), data(al)) + 1, nonGoduti, opzione };
}

/** Finestra del congedo di paternità obbligatorio (art. 27-bis, c. 1 e 4). */
export function finestraPaternita({ presunta = null, parto = null, ingresso = null } = {}) {
  if (valida(ingresso)) return { dal: ingresso, al: piu(aggiungiMesi(ingresso, N.paternita_mesi_dopo), -1) };
  if (!valida(presunta)) return null;
  const p = valida(parto) || presunta;
  return { dal: aggiungiMesi(presunta, -N.paternita_mesi_prima), al: piu(aggiungiMesi(p, N.paternita_mesi_dopo), -1) };
}

/**
 * Retribuzione media globale giornaliera di un dipendente (art. 23, c. 1, 2 e 4): lo stipendio
 * lordo del mese prima diviso per 30, più il rateo giornaliero delle mensilità aggiuntive
 * (stimato come importo annuo diviso 365).
 */
export function giornataDipendente(lordoMensile, mensilita = 13) {
  const l = num(lordoMensile);
  if (l === null || l <= 0) return null;
  const m = Math.max(12, Math.min(16, num(mensilita) || 13));
  return { base: tondo(l / 30), ratei: tondo((l * (m - 12)) / 365), giornata: tondo(l / 30 + (l * (m - 12)) / 365), mensilita: m };
}

// ---------- la valutazione ----------

const minuscola = (x) => x.charAt(0).toLowerCase() + x.slice(1);
const voce = (esito, titolo, spiegazione, extra = {}) => ({ esito, titolo, spiegazione, ...extra });

function scad(titolo, d, testoS, oggiIso, extra = {}) {
  return { titolo, data: d, testo: testoS, tipo: 'termine', scaduta: d < oggiIso, giorniMancanti: giorniTra(data(oggiIso), data(d)), ...extra };
}

/** La valutazione completa. `s` sono le risposte del questionario (vedi src/domande.js). */
export function valutaNascita(s = {}, opz = {}) {
  const oggiIso = iso(oggiDi(opz.oggi));
  const e = {
    verificato: VERIFICATO, verdetto: null, evento: null, riferimento: null, stimata: false,
    maternita: null, paternita: null, parentale: [], riposi: null, tutele: [], aiuti: [], domande: [],
    voci: [], scadenze: [], fonti: [], avvertenze: [...FONTI.avvertenze], rimandi: [], bilancio2027: FONTI.bilancio_2027,
  };
  const fonti = [];
  const ev = s.evento || (valida(s.data_presunta) || valida(s.data_parto) ? 'parto' : null);
  if (!ev) {
    e.verdetto = { tono: 'neutro', titolo: 'Inizia da qui', testo: 'Dimmi la data presunta del parto (o il giorno di ingresso in famiglia, per adozione e affidamento) e che lavoro fate tu e l\'altro genitore: costruisco il calendario dei congedi, delle indennità e delle domande.' };
    return e;
  }
  e.evento = ev;
  const parto = ev === 'parto';
  const presunta = parto ? valida(s.data_presunta) : null;
  const effettivo = parto && !no(s.nato) ? valida(s.data_parto) : null;
  const ingresso = parto ? null : valida(s.data_ingresso);
  const rif = parto ? (effettivo || presunta) : ingresso;
  e.riferimento = rif;
  e.stimata = parto && !effettivo;
  const gemelli = parto && si(s.gemelli);
  const madre = s.lavoro_madre || null;
  const altro = s.lavoro_altro || null;
  const sola = altro === 'solo';

  if (!rif) {
    e.verdetto = { tono: 'forse', titolo: parto ? 'Serve la data presunta del parto' : 'Serve il giorno di ingresso in famiglia', testo: parto ? 'La trovi nel certificato di gravidanza. Da quella data partono tutti i congedi e le scadenze.' : 'È il giorno in cui il bambino entra nella tua famiglia (in Italia, per l\'adozione internazionale): da lì partono congedi e scadenze.' };
    e.voci.push(voce('dato', parto ? 'Data presunta del parto' : 'Giorno di ingresso in famiglia', 'Senza la data non posso calcolare il calendario.', { dato: parto ? 'data_presunta' : 'data_ingresso' }));
    return e;
  }
  if (parto && !presunta && effettivo) {
    // nato senza data presunta: si usa la data del parto anche come presunta (da controllare)
    e.voci.push(voce('dato', 'Data presunta del parto', 'Hai indicato solo la data di nascita: uso quella anche come data presunta. Se il parto è arrivato prima o dopo, i giorni del congedo cambiano.', { dato: 'data_presunta' }));
  }
  const pres = presunta || effettivo;
  const nascitaTesto = parto ? (effettivo ? `nato il ${lungo(effettivo)}` : `data presunta del parto ${lungo(presunta)}`) : `in famiglia dal ${lungo(ingresso)}`;

  // ----- congedo di maternità -----
  maternita(s, e, { ev, parto, pres, effettivo, ingresso, rif, madre, oggiIso, fonti });

  // ----- congedo di paternità obbligatorio -----
  paternita(s, e, { parto, pres, effettivo, ingresso, gemelli, altro, madre, oggiIso, fonti });

  // ----- congedo parentale -----
  parentale(s, e, { parto, rif, ingresso, madre, altro, sola, oggiIso, fonti });

  // ----- riposi giornalieri -----
  riposi(s, e, { rif, gemelli, madre, altro, oggiIso, fonti });

  // ----- licenziamento, dimissioni, rientro -----
  tutele(s, e, { parto, rif, madre, altro, oggiIso, fonti });

  // ----- dichiarazione di nascita, assegno unico, bonus -----
  aiuti(s, e, { parto, rif, effettivo, madre, oggiIso, fonti });

  // ----- il verdetto -----
  const m = e.maternita;
  const pezzi = [];
  if (m?.dal && m.spetta !== 'no') pezzi.push(`congedo di maternità dal ${lungo(m.dal)} al ${lungo(m.al)}`);
  if (e.paternita?.spetta === 'si') pezzi.push(`${e.paternita.giorni} giorni di paternità entro il ${lungo(e.paternita.al)}`);
  const prossima = e.scadenze.filter((x) => !x.scaduta && x.tipo === 'termine').sort((a, b) => (a.data < b.data ? -1 : 1))[0];
  const datoV = e.voci.filter((x) => x.esito === 'dato');
  if (pezzi.length) {
    e.verdetto = {
      tono: datoV.length ? 'forse' : 'si',
      titolo: `${pezzi[0].charAt(0).toUpperCase()}${pezzi[0].slice(1)}${pezzi[1] ? `, ${pezzi[1]}` : ''}`,
      testo: `Calendario costruito sulla ${nascitaTesto}${e.stimata ? ' (le date dopo la nascita sono stimate: ricalcolale quando nasce)' : ''}.${prossima ? ` Prima scadenza: ${minuscola(prossima.titolo)}, entro il ${lungo(prossima.data)}.` : ''}${datoV.length ? ` Manca ancora: ${datoV.map((x) => minuscola(x.titolo)).join('; ')}.` : ''}`,
    };
  } else {
    e.verdetto = {
      tono: madre ? 'info' : 'forse',
      titolo: madre ? 'Il tuo calendario: tutele, aiuti e scadenze' : 'Serve il lavoro dei genitori',
      testo: madre ? `Calendario costruito sulla ${nascitaTesto}.${prossima ? ` Prima scadenza: ${minuscola(prossima.titolo)}, entro il ${lungo(prossima.data)}.` : ''}` : 'I congedi e le indennità cambiano molto tra dipendenti, autonome, Gestione separata e lavoro domestico: dimmi che lavoro fate.',
    };
  }

  for (const r of FONTI.rimandi) e.rimandi.push(r);
  e.rimandi.unshift({ titolo: 'Mi spetta: quanto prendi di Assegno unico e gli altri aiuti per la famiglia', url: '../mi-spetta/' });
  if ([madre, altro].some((x) => DIP.includes(x))) e.rimandi.push({ titolo: 'Lavoro: i tuoi diritti, se ti licenziano o vuoi dimetterti', url: '../lavoro/' });
  if (madre === 'disoccupata' || altro === 'disoccupata') e.rimandi.push({ titolo: 'NASpI: quanto e per quanto', url: '../naspi/' });
  e.fonti = unici(fonti);
  e.scadenze.sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));
  return e;
}

function maternita(s, e, c) {
  const { ev, parto, pres, effettivo, ingresso, rif, madre, oggiIso, fonti } = c;
  if (!madre) {
    e.voci.push(voce('dato', 'Il lavoro della madre', 'Il congedo di maternità e l\'indennità cambiano con il tipo di lavoro.', { dato: 'lavoro_madre' }));
    return;
  }
  const m = { lavoro: madre, spetta: 'si', righe: [], note: [], chi: '' };
  e.maternita = m;
  if (madre === 'nessuno') {
    m.spetta = 'no';
    m.titolo = 'Niente congedo di maternità pagato dal lavoro';
    m.testo = R.assegni_maternita.testo;
    fonti.push(fonte('assegni_maternita'));
    return;
  }
  const fisso = ['autonoma', 'agricola', 'professionista'].includes(madre);
  // il periodo
  if (parto) {
    const ammesse = OPZIONI_PER[madre] || ['2+3'];
    const opzione = ammesse.includes(s.opzione) ? s.opzione : '2+3';
    Object.assign(m, periodoMaternita({ presunta: pres, parto: effettivo, opzione, fisso }));
    fonti.push(fonte(fisso ? (madre === 'professionista' ? 'professioniste' : 'autonome') : 'maternita_periodo'));
    if (opzione === '1+4') fonti.push(fonte('flessibilita'));
    if (s.opzione && !ammesse.includes(s.opzione)) m.note.push(fisso ? 'Per il tuo lavoro l\'indennità copre sempre i due mesi prima e i tre dopo il parto: la flessibilità non serve.' : 'Per il lavoro domestico la legge prevede solo i due mesi prima e i tre dopo, oppure tutti e cinque dopo il parto.');
    if (['1+4', '0+5'].includes(opzione) && madre !== 'gestione_separata') m.note.push('Per lavorare oltre i due mesi prima del parto servono le attestazioni del ginecologo del Servizio sanitario (o convenzionato) e del medico competente del lavoro: chiedile nel settimo mese.');
    if (opzione !== '2+3' && madre === 'gestione_separata') m.note.push('Nella Gestione separata non servono certificati: indichi l\'opzione nella domanda all\'INPS.');
    if (m.nonGoduti) m.note.push(`Il parto è arrivato ${m.nonGoduti} giorni prima della data presunta: quei giorni si aggiungono dopo (art. 16, lettera d).`);
    if (effettivo && pres && effettivo > pres && !fisso && opzione !== '0+5') m.note.push('Il parto è arrivato dopo la data presunta: i giorni in più sono già compresi nel congedo (art. 16, lettera b).');
    if (!fisso) m.note.push(`${R.interdizione.testo}`);
    if (!fisso) m.note.push(R.ricovero.testo);
  } else if (ev === 'affidamento') {
    const finestra = piu(aggiungiMesi(ingresso, N.affidamento_mesi_finestra), -1);
    Object.assign(m, { dal: ingresso, al: piu(aggiungiMesi(ingresso, N.affidamento_mesi), -1), finestra, opzione: null });
    m.giorni = giorniTra(data(m.dal), data(m.al)) + 1;
    m.note.push(`Per l'affidamento sono tre mesi, da prendere entro il ${lungo(finestra)}: qui li conto dal giorno dell'ingresso.`);
    fonti.push(fonte('adozione_maternita'));
  } else {
    Object.assign(m, { dal: ingresso, al: piu(aggiungiMesi(ingresso, N.maternita_mesi), -1), opzione: null });
    m.giorni = giorniTra(data(m.dal), data(m.al)) + 1;
    if (ev === 'adozione_internazionale') m.note.push('Per l\'adozione internazionale puoi iniziare il congedo anche prima, durante il soggiorno all\'estero; i cinque mesi vanno comunque presi entro cinque mesi dall\'ingresso in Italia.');
    fonti.push(fonte('adozione_maternita'));
  }
  m.titolo = `Congedo di maternità dal ${lungo(m.dal)} al ${lungo(m.al)}`;

  // chi ha diritto e quanto
  const gior = giornataDipendente(s.lordo_mensile_madre, s.mensilita_madre);
  const stimaDip = () => {
    if (!gior) { e.voci.push(voce('dato', 'Lo stipendio lordo della madre', 'Serve per stimare l\'indennità: l\'80% dello stipendio del mese prima del congedo.', { dato: 'lordo_mensile_madre' })); return; }
    const g80 = tondo(gior.giornata * N.maternita_percento);
    m.indennita = { giornaliera: g80, totale: tondo(g80 * m.giorni), percento: 80 };
    m.righe.push(`Retribuzione giornaliera: ${euro(num(s.lordo_mensile_madre))} / 30 = ${euro(gior.base)}${gior.ratei ? `, più ${euro(gior.ratei)} di ratei per ${gior.mensilita} mensilità = ${euro(gior.giornata)}` : ''}`);
    m.righe.push(`80% al giorno: ${euro(g80)}`);
    m.righe.push(`Per ${m.giorni} giorni di congedo: circa ${euro(m.indennita.totale)} lordi in tutto (circa ${euro(tondo(g80 * 30))} al mese)`);
  };
  if (DIP.includes(madre)) {
    m.chi = madre === 'dipendente_pubblica' ? 'La paga la tua amministrazione, secondo il contratto del tuo comparto.' : 'La anticipa il datore in busta paga; l\'INPS gliela rimborsa.';
    stimaDip();
    fonti.push(fonte('indennita_dipendenti'));
    if (madre === 'dipendente_pubblica') m.note.push('Nel pubblico impiego il trattamento economico del congedo lo fissa il contratto collettivo del tuo comparto: chiedi all\'ufficio del personale. La stima qui usa l\'80% della legge.');
  } else if (madre === 'disoccupata') {
    fonti.push(fonte('disoccupate'));
    const fine = valida(s.data_fine_lavoro);
    if (!fine) { m.spetta = 'dato'; e.voci.push(voce('dato', 'L\'ultimo giorno di lavoro', R.disoccupate.testo, { dato: 'data_fine_lavoro' })); }
    else {
      const distanza = giorniTra(data(fine), data(m.dal));
      if (distanza <= N.disoccupata_giorni) e.voci.push(voce('si', `Il congedo inizia ${Math.max(0, distanza)} giorni dopo la fine del lavoro`, `Entro i ${N.disoccupata_giorni} giorni l'indennità di maternità ti spetta. ${R.disoccupate.testo}`));
      else if (si(s.naspi)) e.voci.push(voce('si', 'Prendi la NASpI: al suo posto avrai l\'indennità di maternità', R.disoccupate.testo));
      else if (no(s.naspi)) {
        m.spetta = 'no';
        e.voci.push(voce('no', `Il congedo inizia ${distanza} giorni dopo la fine del lavoro`, `Oltre i ${N.disoccupata_giorni} giorni e senza NASpI l'indennità di maternità di solito non spetta. C'è un'eccezione fino a 180 giorni per chi ha lavorato in settori senza assicurazione contro la disoccupazione, con 26 contributi settimanali negli ultimi due anni (art. 24, comma 5): chiedi a un patronato.`, { dato: 'data_fine_lavoro' }));
      } else { m.spetta = 'dato'; e.voci.push(voce('dato', 'Se prendi la NASpI', `Il congedo inizia oltre ${N.disoccupata_giorni} giorni dopo la fine del lavoro: l'indennità spetta se prendi la NASpI.`, { dato: 'naspi' })); }
    }
    m.chi = 'La paga direttamente l\'INPS.';
    if (m.spetta !== 'no') stimaDip();
  } else if (madre === 'colf') {
    fonti.push(fonte('colf'));
    m.chi = 'La paga direttamente l\'INPS.';
    if (si(s.contributi_colf)) e.voci.push(voce('si', 'Contributi del lavoro domestico sufficienti', R.colf.testo));
    else if (no(s.contributi_colf)) { m.spetta = 'no'; e.voci.push(voce('no', 'Mancano i contributi per l\'indennità', R.colf.testo, { dato: 'contributi_colf' })); }
    else { m.spetta = 'dato'; e.voci.push(voce('dato', 'I contributi del lavoro domestico', `${R.colf.testo} Li vedi nell'estratto conto su MyINPS.`, { dato: 'contributi_colf' })); }
    const [[s1, c1], [s2, c2], [, c3]] = V.colf_convenzionali;
    m.righe.push(`L'importo lo calcola l'INPS sulla retribuzione convenzionale oraria del ${V.anno}: ${euro(c1)} se la paga oraria è fino a ${euro(s1)}, ${euro(c2)} fino a ${euro(s2)}, ${euro(c3)} oltre; ${euro(V.colf_convenzionale_oltre_24_ore)} sopra 24 ore alla settimana. Qui non lo stimo.`);
  } else if (madre === 'gestione_separata') {
    fonti.push(fonte('gestione_separata'));
    m.chi = 'La paga direttamente l\'INPS, anche se continui a lavorare.';
    if (si(s.mensilita_gs)) e.voci.push(voce('si', 'Almeno un mese di contributi pieni nei 12 mesi prima', R.gestione_separata.testo));
    else if (no(s.mensilita_gs)) { m.spetta = 'no'; e.voci.push(voce('no', 'Nessun mese di contributi pieni nei 12 mesi prima', R.gestione_separata.testo, { dato: 'mensilita_gs' })); }
    else { m.spetta = 'dato'; e.voci.push(voce('dato', 'I contributi alla Gestione separata', R.gestione_separata.testo, { dato: 'mensilita_gs' })); }
    const red = num(s.reddito_gs);
    if (red === null) e.voci.push(voce('dato', 'I compensi degli ultimi 12 mesi', 'Servono per stimare l\'indennità: l\'80% di 1/365 per ogni giorno.', { dato: 'reddito_gs' }));
    else {
      const usato = Math.min(red, V.massimale_gestione_separata);
      const g = tondo((usato / 365) * N.maternita_percento);
      m.indennita = { giornaliera: g, totale: tondo(g * m.giorni), percento: 80 };
      m.righe.push(`Reddito degli ultimi 12 mesi: ${euro(usato)}${red > usato ? ` (il massimale ${V.anno})` : ''} / 365 × 80% = ${euro(g)} al giorno`);
      m.righe.push(`Per ${m.giorni} giorni: circa ${euro(m.indennita.totale)} lordi`);
    }
  } else if (madre === 'autonoma' || madre === 'agricola') {
    fonti.push(fonte('autonome'));
    m.chi = 'La paga direttamente l\'INPS, con la domanda dopo il parto.';
    const base = madre === 'agricola' ? V.retribuzione_agricole_autonome : V.retribuzione_artigiane_commercianti;
    const g = tondo(base * N.maternita_percento);
    m.indennita = { giornaliera: g, totale: tondo(g * m.giorni), percento: 80 };
    m.righe.push(`80% di ${euro(base)} (valore ${V.anno}) = ${euro(g)} al giorno`);
    m.righe.push(`Per ${m.giorni} giorni: circa ${euro(m.indennita.totale)} lordi`);
    e.voci.push(voce('forse', 'Iscritta alla gestione INPS e in regola con i contributi', 'L\'indennità spetta se sei in regola con i contributi nei mesi della maternità.'));
  } else if (madre === 'professionista') {
    fonti.push(fonte('professioniste'));
    m.chi = 'La paga la tua cassa di previdenza.';
    const red = num(s.reddito_professionale);
    if (red === null) e.voci.push(voce('dato', 'Il reddito professionale di due anni prima', 'Serve per stimare l\'indennità: l\'80% di cinque dodicesimi.', { dato: 'reddito_professionale' }));
    else {
      const tot = tondo(red * (5 / 12) * N.maternita_percento);
      m.indennita = { giornaliera: null, totale: tot, percento: 80 };
      m.righe.push(`80% di 5/12 di ${euro(red)} = circa ${euro(tot)} in tutto, prima del minimo e del massimo della tua cassa`);
    }
  }

  // tre mesi in più per Gestione separata, autonome e professioniste (legge 234/2021, c. 239)
  if (['gestione_separata', 'autonoma', 'agricola', 'professionista'].includes(madre) && m.spetta !== 'no') {
    fonti.push(fonte('tre_mesi_in_piu'));
    const red = num(s.reddito_anno_prima);
    if (red === null) e.voci.push(voce('dato', 'Il reddito dichiarato l\'anno prima', `${R.tre_mesi_in_piu.testo}`, { dato: 'reddito_anno_prima' }));
    else if (red < V.soglia_tre_mesi_in_piu) {
      const dal = piu(m.al, 1), al = aggiungiMesi(m.al, N.tre_mesi_in_piu);
      const giorni = giorniTra(data(dal), data(al)) + 1;
      m.tre = { dal, al, giorni, totale: m.indennita?.giornaliera ? tondo(m.indennita.giornaliera * giorni) : null };
      e.voci.push(voce('si', `Altri tre mesi di indennità, fino al ${lungo(al)}`, `Il tuo reddito dell'anno prima (${euro(red)}) è sotto ${euro(V.soglia_tre_mesi_in_piu)}. ${R.tre_mesi_in_piu.testo}`));
      if (m.tre.totale) m.righe.push(`Tre mesi in più (${giorni} giorni): circa ${euro(m.tre.totale)} lordi`);
    } else e.voci.push(voce('no', 'Niente tre mesi in più', `Il reddito dell'anno prima (${euro(red)}) non è sotto ${euro(V.soglia_tre_mesi_in_piu)}.`));
  }

  // scadenze e domande
  if (m.spetta === 'no') return;
  const prescr = aggiungiMesi(m.al, 12 * N.prescrizione_anni);
  if (parto) e.scadenze.push(scad('Inizio del congedo di maternità', m.dal, `${m.opzione ? OPZIONI.find(([k]) => k === m.opzione)[1] : 'Due mesi prima e tre dopo il parto'}.`, oggiIso, { tipo: 'info', fonte: 'maternita_periodo' }));
  else e.scadenze.push(scad('Inizio del congedo di maternità', m.dal, 'Dal giorno dell\'ingresso in famiglia.', oggiIso, { tipo: 'info', fonte: 'adozione_maternita' }));
  e.scadenze.push(scad('Fine del congedo di maternità', m.al, `${m.giorni} giorni in tutto${e.stimata ? ', se il parto arriva nella data presunta' : ''}.`, oggiIso, { tipo: 'info', stimata: e.stimata }));
  if (m.tre) e.scadenze.push(scad('Fine dei tre mesi in più di indennità', m.tre.al, 'Reddito dell\'anno prima sotto la soglia: legge 234/2021, art. 1, comma 239.', oggiIso, { tipo: 'info' }));

  if (DIP.includes(madre) && madre === 'dipendente_pubblica') {
    e.domande.push({ titolo: 'Congedo di maternità', chi: 'Alla tua amministrazione (ufficio del personale)', quando: `Prima dell'inizio del congedo, entro il ${lungo(m.dal)}`, data: m.dal, fonte: 'domanda_maternita' });
  } else if (['dipendente_privata', 'colf', 'disoccupata'].includes(madre)) {
    const entro = parto ? piu(aggiungiMesi(pres, -2), -1) : m.dal;
    e.domande.push({ titolo: 'Domanda di indennità di maternità', chi: 'All\'INPS online (SPID, CIE o CNS), con il Contact center 803 164 o con un patronato; le dipendenti la consegnano anche al datore', quando: parto ? `Prima dei due mesi che precedono la data presunta: entro il ${lungo(entro)}` : `Prima dell'inizio del congedo, entro il ${lungo(entro)}`, data: entro, fonte: 'domanda_maternita' });
    e.scadenze.push(scad('Domanda di maternità all\'INPS', entro >= oggiIso ? entro : prescr, entro >= oggiIso ? 'Online, con un patronato o con il Contact center. Il certificato di gravidanza lo invia il medico.' : `Se non l'hai ancora fatta, il diritto si prescrive un anno dopo la fine del congedo: entro il ${lungo(prescr)}.`, oggiIso, { fonte: 'domanda_maternita' }));
  } else if (madre === 'gestione_separata') {
    const entro = parto ? piu(aggiungiMesi(pres, -2), -1) : m.dal;
    e.domande.push({ titolo: 'Domanda di indennità di maternità (Gestione separata)', chi: 'All\'INPS online o con un patronato; indichi qui anche la flessibilità', quando: `Prima dell'inizio del periodo, entro il ${lungo(entro)}; mai oltre un anno dalla fine (${lungo(prescr)})`, data: entro, fonte: 'gestione_separata' });
    e.scadenze.push(scad('Domanda di maternità all\'INPS (Gestione separata)', entro >= oggiIso ? entro : prescr, 'Il certificato di gravidanza lo invia il medico.', oggiIso, { fonte: 'gestione_separata' }));
  } else if (madre === 'autonoma' || madre === 'agricola') {
    e.domande.push({ titolo: 'Domanda di indennità di maternità (autonome)', chi: 'All\'INPS online o con un patronato', quando: `Dopo il parto, e non oltre un anno dalla fine del periodo: entro il ${lungo(prescr)}`, data: prescr, fonte: 'autonome' });
    e.scadenze.push(scad('Ultimo giorno per la domanda di maternità (autonome)', prescr, 'La domanda si fa dopo il parto; dopo un anno dalla fine del periodo il diritto si prescrive.', oggiIso, { fonte: 'autonome', stimata: e.stimata }));
  } else if (madre === 'professionista') {
    const dal6 = parto ? aggiungiMesi(pres, -3) : null;
    const entro = parto ? piu(rif, N.professioniste_giorni_domanda) : null;
    e.domande.push({ titolo: 'Domanda di indennità di maternità alla cassa', chi: 'Alla tua cassa di previdenza, con il certificato medico e l\'autocertificazione', quando: parto ? `Dal sesto mese di gravidanza (circa dal ${lungo(dal6)}) ed entro 180 giorni dal parto: entro il ${lungo(entro)}` : 'Secondo le regole della tua cassa', data: entro, fonte: 'professioniste' });
    if (entro) e.scadenze.push(scad('Ultimo giorno per la domanda di maternità alla cassa', entro, '180 giorni dal parto: è un termine perentorio (art. 71).', oggiIso, { fonte: 'professioniste', stimata: e.stimata }));
  }
  if (parto && ['dipendente_privata', 'dipendente_pubblica', 'colf', 'disoccupata', 'gestione_separata'].includes(madre)) {
    fonti.push(fonte('documentazione'));
    e.domande.push({ titolo: 'Certificato di gravidanza', chi: 'Lo invia online all\'INPS il medico del Servizio sanitario (o convenzionato): chiedilo alla visita', quando: `Prima dell'inizio del congedo (${lungo(m.dal)})`, data: m.dal, fonte: 'documentazione' });
    const nascita30 = piu(rif, N.comunicazione_nascita_giorni);
    e.domande.push({ titolo: 'Comunicazione della data di nascita', chi: madre === 'dipendente_pubblica' ? 'All\'amministrazione' : 'All\'INPS, nella domanda online (e al datore)', quando: `Entro 30 giorni dal parto: entro il ${lungo(nascita30)}${e.stimata ? ' (stimato)' : ''}`, data: nascita30, fonte: 'documentazione' });
    e.scadenze.push(scad('Comunica la data di nascita', nascita30, `Entro 30 giorni dal parto${madre === 'dipendente_pubblica' ? ', alla tua amministrazione' : ', all\'INPS e al datore'} (art. 21, comma 2).`, oggiIso, { fonte: 'documentazione', stimata: e.stimata }));
  }
}

function paternita(s, e, c) {
  const { parto, pres, effettivo, ingresso, gemelli, altro, madre, oggiIso, fonti } = c;
  if (!altro) { e.voci.push(voce('dato', 'Il lavoro dell\'altro genitore', 'Serve per il congedo di paternità e per dividere il congedo parentale.', { dato: 'lavoro_altro' })); return; }
  if (altro === 'solo') {
    if (madre && madre !== 'nessuno') {
      fonti.push(fonte('paternita_alternativo'));
      e.voci.push(voce('info', 'Genitore solo', 'Il congedo parentale arriva a undici mesi, nove pagati. Se è il padre a crescere da solo il bambino (morte, grave malattia o abbandono della madre, affidamento esclusivo), può prendere il congedo di maternità: art. 28.'));
    }
    return;
  }
  const f = finestraPaternita({ presunta: parto ? pres : null, parto: effettivo, ingresso });
  if (!f) return;
  const giorni = gemelli ? N.paternita_giorni_plurimo : N.paternita_giorni;
  const p = { lavoro: altro, dal: f.dal, al: f.al, giorni, spetta: 'si' };
  e.paternita = p;
  fonti.push(fonte('paternita'), fonte('domanda_paternita'));
  if (['autonoma', 'agricola', 'gestione_separata', 'professionista'].includes(altro)) {
    p.spetta = 'no';
    p.testo = 'Il congedo di paternità obbligatorio è per i padri dipendenti: autonomi e iscritti alla Gestione separata sono esclusi. Il padre autonomo o professionista ha l\'indennità al posto della madre solo se lei muore, è gravemente malata o abbandona il figlio, o con l\'affidamento esclusivo.';
    fonti.push(fonte('paternita_alternativo'));
    return;
  }
  if (altro === 'nessuno') { p.spetta = 'no'; p.testo = 'Il congedo di paternità è per chi lavora come dipendente.'; return; }
  if (altro === 'disoccupata') {
    p.spetta = 'forse';
    p.testo = 'Il congedo di paternità è per il padre lavoratore. Per i disoccupati l\'INPS lo paga direttamente solo in alcuni casi: chiedi a un patronato prima della nascita.';
    return;
  }
  p.testo = `${giorni} giorni lavorativi${gemelli ? ' (gemelli)' : ''}, anche non di seguito ma non a ore, dal ${lungo(f.dal)} al ${lungo(f.al)}, pagati al 100%. Si possono prendere anche durante il congedo di maternità della madre.${e.stimata ? ' La fine è stimata sulla data presunta: si sposta con la nascita.' : ''}`;
  p.chi = altro === 'colf' ? 'Nel lavoro domestico la domanda va all\'INPS, che paga direttamente.' : altro === 'dipendente_pubblica' ? 'Si chiede alla propria amministrazione.' : 'Basta la comunicazione scritta al datore: nessuna domanda all\'INPS. Il datore anticipa l\'indennità in busta paga.';
  p.note = ['Vale anche per la madre intenzionale in una coppia di donne iscritte come genitori nei registri dello stato civile (Corte costituzionale 115/2025).'];
  e.scadenze.push(scad('Primo giorno utile per il congedo di paternità', f.dal, `${giorni} giorni lavorativi da usare entro il ${lungo(f.al)}.`, oggiIso, { tipo: 'info', fonte: 'paternita' }));
  e.scadenze.push(scad('Ultimo giorno per il congedo di paternità', f.al, `I ${giorni} giorni non presi entro questa data si perdono.`, oggiIso, { fonte: 'paternita', stimata: e.stimata }));
  const dal = valida(s.paternita_dal);
  const al = valida(s.paternita_al) || dal;
  if (dal) {
    const preavviso = piu(dal, -N.preavviso_giorni);
    p.scelti = { dal, al, lavorativi: giorniLavorativi(dal, al), preavviso };
    if (dal < f.dal || al > f.al) e.voci.push(voce('no', 'I giorni scelti sono fuori dalla finestra', `Il congedo di paternità va preso tra il ${lungo(f.dal)} e il ${lungo(f.al)}.`, { dato: 'paternita_dal' }));
    else if (p.scelti.lavorativi > giorni) e.voci.push(voce('forse', `Dal ${lungo(dal)} al ${lungo(al)} ci sono ${p.scelti.lavorativi} giorni lavorativi`, `Il congedo è di ${giorni} giorni: gli altri giorni servono ferie o congedo parentale. Conto dal lunedì al venerdì: controlla con il tuo orario.`));
    e.scadenze.push(scad('Consegna al datore la comunicazione del congedo di paternità', preavviso, `Almeno ${N.preavviso_giorni} giorni prima del primo giorno (${lungo(dal)}), per iscritto o con il sistema aziendale delle assenze.`, oggiIso, { fonte: 'paternita' }));
  }
  if (altro === 'colf') e.domande.push({ titolo: 'Congedo di paternità (lavoro domestico)', chi: 'All\'INPS online, con il Contact center o con un patronato', quando: `Prima dei giorni di congedo, tra il ${lungo(f.dal)} e il ${lungo(f.al)}`, data: f.dal, fonte: 'domanda_paternita' });
  else e.domande.push({ titolo: 'Congedo di paternità obbligatorio', chi: altro === 'dipendente_pubblica' ? 'All\'amministrazione' : 'Comunicazione scritta al datore (niente domanda all\'INPS)', quando: `Almeno ${N.preavviso_giorni} giorni prima del primo giorno; i giorni vanno presi tra il ${lungo(f.dal)} e il ${lungo(f.al)}`, data: p.scelti?.preavviso || null, fonte: 'paternita' });
}

/** Cosa spetta a un genitore di congedo parentale, secondo il lavoro. */
function parentaleDi(chi, lavoro, s, c) {
  const { rif, ingresso, sola } = c;
  const nome = chi === 'madre' ? 'La madre' : 'L\'altro genitore';
  const lordo = chi === 'madre' ? s.lordo_mensile_madre : s.lordo_mensile_altro;
  const mens = chi === 'madre' ? s.mensilita_madre : s.mensilita_altro;
  if (DIP.includes(lavoro)) {
    const mesi = sola ? N.parentale_mesi_solo : chi === 'altro' ? N.parentale_mesi_genitore : N.parentale_mesi_genitore;
    const g = giornataDipendente(lordo, mens);
    const x = {
      chi, nome, lavoro, regime: 'dipendente', mesi, fino: primaDi(rif, N.parentale_anni), fino80: primaDi(rif, N.parentale_anni_80),
      testo: sola
        ? `${nome}: fino a ${N.parentale_mesi_solo} mesi entro i ${N.parentale_anni} anni${ingresso ? ' dall\'ingresso' : ' del bambino'}; nove sono pagati al 30%, e tre di questi all'80% entro i ${N.parentale_anni_80} anni.`
        : `${nome}: fino a ${N.parentale_mesi_genitore} mesi${chi === 'altro' ? ` (${N.parentale_mesi_padre_con_3} se il padre ne prende almeno 3)` : ''} entro i ${N.parentale_anni} anni${ingresso ? ' dall\'ingresso' : ' del bambino'}. Tre mesi sono solo suoi e pagati al 30%.`,
      fonte: 'parentale',
    };
    if (g) {
      x.mese80 = tondo(g.giornata * 30 * N.parentale_percento_80);
      x.mese30 = tondo(g.giornata * 30 * N.parentale_percento);
    }
    return x;
  }
  if (lavoro === 'gestione_separata') {
    const red = num(chi === 'madre' ? s.reddito_gs : s.reddito_gs_altro);
    return {
      chi, nome, lavoro, regime: 'gestione_separata', mesi: N.parentale_mesi_gs_genitore, fino: primaDi(rif, N.parentale_anni_gestione_separata),
      testo: `${nome}: ${N.parentale_mesi_gs_genitore} mesi pagati al 30% del reddito, più 3 in alternativa con l'altro genitore (al massimo ${N.parentale_mesi_gs_coppia} in tutto), entro i ${N.parentale_anni_gestione_separata} anni. Servono 3 mesi di contributi nei 12 mesi prima (nel primo anno basta avere diritto alla maternità o paternità).`,
      mese30: red !== null ? tondo((Math.min(red, V.massimale_gestione_separata) / 365) * 30 * N.parentale_percento) : null,
      fonte: 'gs_parentale',
    };
  }
  if (lavoro === 'autonoma' || lavoro === 'agricola') {
    const base = lavoro === 'agricola' ? V.retribuzione_agricole_autonome : V.retribuzione_artigiane_commercianti;
    return {
      chi, nome, lavoro, regime: 'autonoma', mesi: N.parentale_mesi_autonome, fino: primaDi(rif, 1),
      testo: `${nome}: ${N.parentale_mesi_autonome} mesi entro il primo anno${ingresso ? ' dall\'ingresso' : ' del bambino'}, pagati al 30% di ${euro(base)} al giorno (${euro(tondo(base * N.parentale_percento))}).`,
      mese30: tondo(base * N.parentale_percento * 30),
      fonte: 'autonome_parentale',
    };
  }
  const motivi = {
    colf: 'nel lavoro domestico il congedo parentale pagato non c\'è (art. 62 e scheda INPS)',
    professionista: 'la legge non prevede un congedo parentale pagato per i liberi professionisti con cassa: chiedi alla tua cassa',
    disoccupata: 'il congedo parentale è per chi ha un rapporto di lavoro in corso',
    nessuno: 'il congedo parentale è per chi lavora',
  };
  return motivi[lavoro] ? { chi, nome, lavoro, regime: null, mesi: 0, testo: `${nome}: niente congedo parentale pagato: ${motivi[lavoro]}.`, fonte: lavoro === 'colf' ? 'colf' : 'parentale' } : null;
}

function parentale(s, e, c) {
  const { rif, madre, altro, oggiIso, fonti } = c;
  const lista = [];
  if (madre) lista.push(parentaleDi('madre', madre, s, c));
  if (altro && altro !== 'solo') lista.push(parentaleDi('altro', altro, s, c));
  e.parentale = lista.filter(Boolean);
  if (!e.parentale.length) return;
  for (const x of e.parentale) fonti.push(fonte(x.fonte));
  const dip = e.parentale.filter((x) => x.regime === 'dipendente');
  if (dip.length) {
    fonti.push(fonte('parentale_indennita'), fonte('domanda_parentale'));
    if (e.evento !== 'parto') fonti.push(fonte('parentale_adozione'));
    const coppia = dip.length === 2;
    e.parentaleCoppia = {
      testo: c.sola ? R.parentale_indennita.testo
        : coppia ? `Insieme al massimo ${N.parentale_mesi_coppia} mesi (${N.parentale_mesi_coppia_padre_3} se il padre ne prende almeno 3). Pagati: ${N.parentale_mesi_indennizzati} mesi in tutto, cioè 3 a testa più 3 in alternativa. Di questi, ${N.parentale_mesi_80} mesi in tutto sono all'80% se li prendete entro i ${N.parentale_anni_80} anni.`
          : `Solo un genitore ha il congedo parentale da dipendente: può usare i suoi 3 mesi e anche i 3 in alternativa, pagati al 30%, e i ${N.parentale_mesi_80} mesi all'80% entro i ${N.parentale_anni_80} anni (art. 32, comma 4).`,
      reddito: `Oltre i mesi pagati, il 30% spetta solo con un reddito individuale sotto ${euro(V.reddito_parentale_oltre_9_mesi)} (valore provvisorio ${V.anno}, circolare INPS 47/2026).`,
    };
    const x = dip[0];
    e.scadenze.push(scad(`Ultimo giorno per i mesi di congedo parentale all'80%`, x.fino80, `Tre mesi in tutto tra i genitori, entro i ${N.parentale_anni_80} anni${e.evento === 'parto' ? ' del bambino' : ' dall\'ingresso'}.`, oggiIso, { tipo: 'info', fonte: 'parentale_indennita', stimata: e.stimata }));
    e.scadenze.push(scad('Ultimo giorno per il congedo parentale', x.fino, `Entro i ${N.parentale_anni} anni${e.evento === 'parto' ? ' del bambino' : ' dall\'ingresso (e prima dei 18 anni)'} (legge 199/2025: prima erano 12).`, oggiIso, { tipo: 'info', fonte: 'parentale', stimata: e.stimata }));
    e.domande.push({ titolo: 'Congedo parentale', chi: dip.every((d) => d.lavoro === 'dipendente_pubblica') ? 'All\'amministrazione' : 'Domanda all\'INPS online (o con un patronato) e preavviso scritto al datore', quando: `Prima dell'inizio di ogni periodo: almeno ${N.preavviso_giorni} giorni prima al datore (${N.preavviso_giorni_orario} se a ore); la domanda all'INPS prima dell'inizio, se no si pagano solo i giorni dopo la domanda`, data: null, fonte: 'domanda_parentale' });
  }
  const gs = e.parentale.filter((x) => x.regime === 'gestione_separata');
  if (gs.length) e.domande.push({ titolo: 'Congedo parentale (Gestione separata)', chi: 'All\'INPS online o con un patronato', quando: 'Prima dell\'inizio del periodo: se arriva dopo, sono pagati solo i giorni dopo la domanda', data: null, fonte: 'gs_parentale' });
  const aut = e.parentale.filter((x) => x.regime === 'autonoma');
  if (aut.length) e.scadenze.push(scad('Ultimo giorno per il congedo parentale da autonomi', aut[0].fino, `${N.parentale_mesi_autonome} mesi entro il primo anno (art. 69).`, oggiIso, { tipo: 'info', fonte: 'autonome_parentale', stimata: e.stimata }));

  // mesi che pensate di prendere: un controllo dei limiti
  const mm = num(s.parentale_mesi_madre), ma = num(s.parentale_mesi_altro);
  if (dip.length && (mm !== null || ma !== null)) {
    const m1 = mm || 0, m2 = ma || 0;
    const limiteAltro = m2 >= 3 ? N.parentale_mesi_padre_con_3 : N.parentale_mesi_genitore;
    const limiteCoppia = c.sola ? N.parentale_mesi_solo : m2 >= 3 ? N.parentale_mesi_coppia_padre_3 : N.parentale_mesi_coppia;
    const problemi = [];
    if (!c.sola && m1 > N.parentale_mesi_genitore) problemi.push(`la madre può prendere al massimo ${N.parentale_mesi_genitore} mesi`);
    if (!c.sola && m2 > limiteAltro) problemi.push(`l'altro genitore al massimo ${limiteAltro} mesi`);
    if (m1 + m2 > limiteCoppia) problemi.push(`insieme al massimo ${limiteCoppia} mesi`);
    const pagati = Math.min(m1 + m2, N.parentale_mesi_indennizzati);
    e.voci.push(voce(problemi.length ? 'no' : 'si', `${m1 + m2} mesi di congedo parentale in tutto`, problemi.length ? `Troppi: ${problemi.join('; ')}.` : `Nei limiti. Pagati: ${pagati} mesi (di cui al massimo ${Math.min(pagati, N.parentale_mesi_80)} all'80% entro i ${N.parentale_anni_80} anni)${m1 + m2 > pagati ? `; gli altri ${m1 + m2 - pagati} al 30% solo con un reddito basso` : ''}.`, { dato: problemi.length ? 'parentale_mesi_madre' : undefined }));
  }

  // il periodo scelto per la lettera
  const dal = valida(s.parentale_dal);
  if (dal && dip.length) {
    const preavviso = piu(dal, -(si(s.parentale_ore) ? N.preavviso_giorni_orario : N.preavviso_giorni));
    e.parentaleScelto = { dal, al: valida(s.parentale_al), preavviso, chi: s.parentale_chi || dip[0].chi };
    e.scadenze.push(scad('Consegna al datore la richiesta di congedo parentale', preavviso, `Almeno ${si(s.parentale_ore) ? N.preavviso_giorni_orario : N.preavviso_giorni} giorni prima dell'inizio (${lungo(dal)}). Fai anche la domanda all'INPS prima di quel giorno.`, oggiIso, { fonte: 'parentale' }));
    const chiP = e.parentale.find((x) => x.chi === e.parentaleScelto.chi);
    if (chiP && chiP.fino && dal > chiP.fino) e.voci.push(voce('no', 'Il congedo parentale scelto è oltre il limite di età', `Va preso entro il ${lungo(chiP.fino)}.`, { dato: 'parentale_dal' }));
    if (e.evento === 'parto' && e.parentaleScelto.chi === 'madre' && e.maternita?.al && dal <= e.maternita.al) e.voci.push(voce('no', 'La madre inizia il congedo parentale prima della fine della maternità', `Il congedo parentale della madre parte dopo il congedo di maternità (dal ${lungo(piu(e.maternita.al, 1))}).`, { dato: 'parentale_dal' }));
  }
}

function riposi(s, e, c) {
  const { rif, gemelli, madre, altro, oggiIso, fonti } = c;
  const fino = primaDi(rif, N.riposi_anni);
  const ore = (no(s.orario6_madre) ? N.riposi_ore_sotto_6 : N.riposi_ore) * (gemelli ? 2 : 1);
  if (DIP.includes(madre)) {
    e.riposi = { chi: 'madre', ore, fino, testo: `${ore} ${ore === 1 ? 'ora' : 'ore'} di riposo al giorno fino al ${lungo(fino)}, pagate come ore di lavoro${gemelli ? ' (raddoppiate per i gemelli: le ore in più può usarle anche il padre)' : ''}. Si chiedono al datore di lavoro.` };
    if (s.orario6_madre === undefined || s.orario6_madre === null) e.voci.push(voce('dato', 'Quante ore lavora la madre', 'Con almeno sei ore al giorno i riposi sono due ore, sotto le sei ore una.', { dato: 'orario6_madre' }));
  } else if (DIP.includes(altro) && madre && madre !== 'colf') {
    e.riposi = { chi: 'altro', ore: N.riposi_ore * (gemelli ? 2 : 1), fino, testo: `La madre non è dipendente: i riposi giornalieri (fino a ${N.riposi_ore * (gemelli ? 2 : 1)} ore al giorno, secondo l'orario) può averli il padre dipendente fino al ${lungo(fino)} (art. 40, lettera c).` };
  } else return;
  fonti.push(fonte('riposi'));
  e.scadenze.push(scad('Fine dei riposi giornalieri per l\'allattamento', fino, e.evento === 'parto' ? 'Valgono nel primo anno del bambino.' : 'Valgono nel primo anno dall\'ingresso in famiglia.', oggiIso, { tipo: 'info', fonte: 'riposi', stimata: e.stimata }));
}

function tutele(s, e, c) {
  const { parto, rif, madre, altro, oggiIso, fonti } = c;
  const anno1 = primaDi(rif, N.licenziamento_anni);
  const anni3 = primaDi(rif, N.convalida_anni);
  const dipMadre = DIP.includes(madre), dipAltro = DIP.includes(altro);
  if (dipMadre) {
    e.tutele.push({ titolo: `Non possono licenziarti fino al ${lungo(anno1)}`, testo: `${parto ? 'Dall\'inizio della gravidanza' : 'Dall\'ingresso in famiglia'} fino al primo anno${parto ? ' del bambino' : ''}. ${R.licenziamento.testo}`, fino: anno1, fonte: 'licenziamento' });
    e.tutele.push({ titolo: 'Torni nella stessa sede e alle stesse mansioni', testo: R.rientro.testo, fino: anno1, fonte: 'rientro' });
    fonti.push(fonte('licenziamento'), fonte('rientro'));
  }
  if (dipAltro && e.paternita?.spetta === 'si') {
    e.tutele.push({ titolo: `Il padre che prende la paternità non può essere licenziato fino al ${lungo(anno1)}`, testo: 'Dal congedo di paternità fino al primo anno del bambino (art. 54, comma 7).', fino: anno1, fonte: 'licenziamento' });
    fonti.push(fonte('licenziamento'));
  }
  if (dipMadre || dipAltro) {
    e.tutele.push({ titolo: `Dimissioni solo con la convalida dell'Ispettorato fino al ${lungo(anni3)}`, testo: R.dimissioni.testo, fino: anni3, fonte: 'dimissioni' });
    fonti.push(fonte('dimissioni'));
    e.scadenze.push(scad('Fine del divieto di licenziamento', anno1, 'Fino al primo anno: il licenziamento è nullo salvo le eccezioni dell\'art. 54. Dimettendoti entro questa data non devi il preavviso e puoi chiedere la NASpI.', oggiIso, { tipo: 'info', fonte: 'licenziamento', stimata: e.stimata }));
    e.scadenze.push(scad('Fine dell\'obbligo di convalida delle dimissioni', anni3, 'Fino ai tre anni, dimissioni e risoluzioni consensuali valgono solo se convalidate dall\'Ispettorato territoriale del lavoro.', oggiIso, { tipo: 'info', fonte: 'dimissioni', stimata: e.stimata }));
  }
  if (madre === 'colf') e.tutele.push({ titolo: 'Lavoro domestico: tutele del contratto collettivo', testo: 'Per il lavoro domestico la legge (art. 62) non richiama il divieto di licenziamento dell\'art. 54: le tutele sono nel contratto collettivo del lavoro domestico. Chiedi a un sindacato o a un patronato.', fino: null, fonte: 'colf' });
}

function aiuti(s, e, c) {
  const { parto, rif, effettivo, oggiIso, fonti } = c;
  const g120 = piu(rif, N.domande_bonus_giorni);
  if (parto) {
    fonti.push(fonte('dichiarazione_nascita'));
    const osp = piu(rif, N.dichiarazione_ospedale_giorni), com = piu(rif, N.dichiarazione_nascita_giorni);
    e.aiuti.push({ titolo: 'Dichiarazione di nascita', testo: R.dichiarazione_nascita.testo, scadenza: com, fonte: 'dichiarazione_nascita' });
    e.scadenze.push(scad('Dichiarazione di nascita in ospedale', osp, 'Entro tre giorni, alla direzione sanitaria dell\'ospedale o della clinica.', oggiIso, { fonte: 'dichiarazione_nascita', stimata: !effettivo }));
    e.scadenze.push(scad('Dichiarazione di nascita al Comune', com, 'Se non l\'hai fatta in ospedale: entro dieci giorni, al Comune di nascita o di residenza.', oggiIso, { fonte: 'dichiarazione_nascita', stimata: !effettivo }));
  }
  fonti.push(fonte('auu'));
  e.aiuti.push({ titolo: 'Assegno unico per i figli', testo: `${R.auu.testo} Quanto ti spetta dipende dall'ISEE: lo calcoli con Mi spetta.`, scadenza: g120, link: '../mi-spetta/', fonte: 'auu' });
  e.domande.push({ titolo: 'Assegno unico: domanda o aggiunta del nuovo figlio', chi: 'All\'INPS online, con il Contact center o con un patronato', quando: `Entro 120 giorni ${parto ? 'dalla nascita' : 'dall\'ingresso'}: entro il ${lungo(g120)}${e.stimata ? ' (stimato)' : ''}`, data: g120, fonte: 'auu' });
  e.scadenze.push(scad('Assegno unico: comunica il nuovo figlio all\'INPS', g120, 'Entro 120 giorni l\'assegno è riconosciuto dal settimo mese di gravidanza (d.lgs. 230/2021, art. 6, comma 3). Se è il primo figlio, fai la domanda appena nasce.', oggiIso, { fonte: 'auu', stimata: e.stimata }));

  fonti.push(fonte('nuovi_nati'));
  if (rif >= '2025-01-01') {
    e.aiuti.push({ titolo: `Bonus nuovi nati: ${euro(V.bonus_nuovi_nati)}`, testo: R.nuovi_nati.testo, scadenza: g120, fonte: 'nuovi_nati' });
    e.domande.push({ titolo: 'Bonus nuovi nati', chi: 'All\'INPS online, con il Contact center o con un patronato; una domanda per ogni figlio', quando: `Entro 120 giorni, a pena di decadenza: entro il ${lungo(g120)}${e.stimata ? ' (stimato)' : ''}`, data: g120, fonte: 'nuovi_nati' });
    e.scadenze.push(scad('Ultimo giorno per il bonus nuovi nati', g120, `${euro(V.bonus_nuovi_nati)} con ISEE fino a ${euro(V.isee_bonus_nuovi_nati)}. Dopo 120 giorni si perde.`, oggiIso, { fonte: 'nuovi_nati', stimata: e.stimata }));
  } else e.aiuti.push({ titolo: 'Bonus nuovi nati', testo: 'Vale per i figli nati, adottati o in affido preadottivo dal 1° gennaio 2025.', fonte: 'nuovi_nati' });

  fonti.push(fonte('nido'));
  const tre = e.evento === 'parto' ? primaDi(rif, N.nido_anni) : null;
  e.aiuti.push({ titolo: `Bonus asilo nido: fino a ${euro(V.nido_massimo)} l'anno`, testo: `${R.nido.testo}${tre ? ` Vale fino al ${lungo(tre)}, il giorno prima dei tre anni.` : ' Vale finché il bambino ha meno di tre anni.'} La domanda si fa all'INPS quando il bambino inizia il nido.`, fonte: 'nido' });

  const madre = e.maternita;
  if (!madre || madre.spetta === 'no' || ['autonoma', 'agricola', 'colf', 'disoccupata', 'gestione_separata'].includes(madre.lavoro)) {
    fonti.push(fonte('assegni_maternita'));
    e.aiuti.push({ titolo: 'Assegno di maternità del Comune o dello Stato', testo: `${R.assegni_maternita.testo} Requisiti e termini in Mi spetta.`, link: '../mi-spetta/', fonte: 'assegni_maternita' });
  }
}

// ---------- testo semplice ----------

const SEGNO = { si: 'sì', no: 'no', dato: 'serve un dato', forse: 'da verificare', info: 'da sapere' };

/** L'esito in testo semplice, per il server MCP e per chi copia. */
export function testo(esito) {
  if (!esito?.verdetto) return '';
  const r = [];
  r.push(`${esito.verdetto.titolo}.`.replace(/\.\.$/, '.'));
  if (esito.verdetto.testo) r.push(esito.verdetto.testo);
  const m = esito.maternita;
  if (m) {
    r.push('', 'Congedo di maternità:');
    if (m.dal) r.push(`- Dal ${lungo(m.dal)} al ${lungo(m.al)} (${m.giorni} giorni)${m.spetta === 'no' ? ': senza indennità' : ''}`);
    else if (m.titolo) r.push(`- ${m.titolo}`);
    if (m.chi) r.push(`- ${m.chi}`);
    for (const x of m.righe || []) r.push(`- ${x}`);
    for (const x of m.note || []) r.push(`- ${x}`);
  }
  const p = esito.paternita;
  if (p) r.push('', 'Congedo di paternità obbligatorio:', `- ${p.testo}`, ...(p.chi ? [`- ${p.chi}`] : []));
  if (esito.parentale?.length) {
    r.push('', 'Congedo parentale:');
    for (const x of esito.parentale) r.push(`- ${x.testo}${x.mese80 ? ` Circa ${euro(x.mese80)} lordi al mese all'80%, ${euro(x.mese30)} al 30%.` : x.mese30 ? ` Circa ${euro(x.mese30)} lordi al mese.` : ''}`);
    if (esito.parentaleCoppia) r.push(`- ${esito.parentaleCoppia.testo}`, `- ${esito.parentaleCoppia.reddito}`);
  }
  if (esito.riposi) r.push('', 'Riposi giornalieri:', `- ${esito.riposi.testo}`);
  if (esito.tutele?.length) {
    r.push('', 'Tutele sul lavoro:');
    for (const t of esito.tutele) r.push(`- ${t.titolo}. ${t.testo}`);
  }
  if (esito.voci?.length) {
    r.push('', 'Controlli:');
    for (const v of esito.voci) r.push(`- ${v.titolo}: ${SEGNO[v.esito] || v.esito}. ${v.spiegazione}`);
  }
  if (esito.aiuti?.length) {
    r.push('', 'Aiuti:');
    for (const a of esito.aiuti) r.push(`- ${a.titolo}. ${a.testo}`);
  }
  if (esito.domande?.length) {
    r.push('', 'Le domande da fare:');
    esito.domande.forEach((d, i) => r.push(`${i + 1}. ${d.titolo}: ${d.chi}. ${d.quando}.`));
  }
  if (esito.scadenze?.length) {
    r.push('', 'Calendario:');
    for (const s of esito.scadenze) r.push(`- ${lungo(s.data)}: ${s.titolo}${s.scaduta ? ' (passata)' : ''}${s.stimata ? ' (stimata)' : ''}. ${s.testo}`);
  }
  if (esito.fonti?.length) {
    r.push('', `Fonti (verificate il ${lungo(esito.verificato)}):`);
    for (const f of esito.fonti) r.push(`- ${f.titolo}: ${f.url}`);
  }
  if (esito.avvertenze?.length && esito.evento) {
    r.push('', 'Avvertenze:');
    for (const a of esito.avvertenze) r.push(`- ${a}`);
  }
  return r.join('\n');
}

