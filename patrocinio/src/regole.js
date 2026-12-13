// Regole di «L'avvocato pagato dallo Stato» (patrocinio a spese dello Stato, d.P.R. 115/2002,
// artt. 74-145). Funzioni pure, senza DOM: le usano la pagina, i test, lo sportello e il server MCP.
// Ogni soglia, termine e testo viene da patrocinio/dati/fonti.json (norme lette sul testo vigente
// di Normattiva e decreto della soglia letto sulla Gazzetta Ufficiale il 13/12/2026, vedi
// scripts/patrocinio-dati.py); il tribunale di ogni Comune viene dalla Giustizia Map del Ministero
// della Giustizia, il Consiglio dell'ordine dal CNF e da IndicePA (src/dati/tribunali.js).
//
//   valutaPatrocinio(situazione, { oggi })  ammissione sì/no/forse, soglia e reddito, dove, cosa copre, passi, allegati, revoca, fonti
//   sogliaPer(tipo, conviventi, soloProprio)  la soglia di reddito che vale per quella causa
//   annoRedditi(oggi)                       l'anno dei redditi dell'«ultima dichiarazione»
//   tribunaleDi(istat), ordineDi(istat)     il tribunale e il Consiglio dell'ordine degli avvocati di un Comune
//   testo(esito)                            l'esito in testo semplice
//   riquadroPerTe(istat)                    il riquadro per «Per te»
//
// Tool MCP proposto: patrocinio_spese_stato({ tipo, fase, fase_penale, ruolo, reato, condanna, piu_difensori,
//   cessione_crediti, cittadinanza, conviventi, conflitto, reddito_tuo, redditi_esenti_tuoi, reddito_familiari,
//   istat, data_istanza, data_rigetto, oggi }) → testo(valutaPatrocinio(argomenti, { oggi })), più il
//   documento scelto con documento(tipo, argomenti, esito) per tipo tra esito.lettere.

import DATI from './dati/fonti.js';
import TRIB from './dati/tribunali.js';
import { data, iso, oggi as oggiDi, giorniTra, aggiungiGiorni } from './comune/date.js';

export const VERIFICATO = DATI.verificato_il;
const R = DATI.regole;
const N = DATI.importi;

/** Le fonti: id → { titolo, url, testo }. */
export const FONTI = Object.fromEntries(Object.entries(R).map(([id, r]) => [id, { titolo: r.norma.titolo, url: r.norma.url, testo: r.testo }]));
export const SOGLIA = N.soglia;
export const MAGGIORAZIONE = N.maggiorazione_familiare;
export const DECRETO = N.decreto;
export const GIUSTIZIA_MAP = TRIB.url;
export const CNF_RICERCA = TRIB.url_cnf;
export const GIUSTIZIA_AMMINISTRATIVA = 'https://www.giustizia-amministrativa.it';

export const TIPI = {
  civile: 'Causa civile: soldi, contratti, casa, danni, condominio',
  lavoro: 'Lavoro, pensione, previdenza o assistenza',
  separazione: 'Separazione, divorzio, figli e mantenimento',
  volontaria: 'Volontaria giurisdizione: tutela, autorizzazioni del giudice, rettifiche',
  penale_indagato: 'Processo penale: sono indagato o imputato',
  penale_offeso: 'Processo penale: ho subito un reato',
  amministrativo: 'Ricorso al TAR contro un atto della pubblica amministrazione',
  tributario: 'Ricorso contro tasse, avvisi di accertamento o cartelle',
};

/** I reati per cui la persona offesa può essere ammessa anche sopra la soglia (art. 76, commi 4-ter e 4-quater). */
export const REATI = {
  maltrattamenti: ['Maltrattamenti in famiglia', 'art. 572 c.p.'],
  violenza_sessuale: ['Violenza sessuale, anche di gruppo, o atti sessuali con minorenni', 'artt. 609-bis, 609-quater e 609-octies c.p.'],
  stalking: ['Atti persecutori (stalking)', 'art. 612-bis c.p.'],
  tentato_omicidio: ['Tentato omicidio da parte del partner, dell\'ex partner o di un familiare, o tentato femminicidio', 'artt. 575 e 577, primo comma, n. 1, c.p., e art. 577-bis c.p., nella forma tentata'],
  mgf: ['Mutilazioni genitali femminili', 'art. 583-bis c.p.'],
  minori: ['Reati contro un minore: schiavitù, prostituzione o pornografia minorile, turismo sessuale, tratta, corruzione di minorenne, adescamento', 'artt. 600, 600-bis, 600-ter, 600-quinquies, 601, 602, 609-quinquies e 609-undecies c.p., se commessi contro minori'],
  caporalato: ['Sfruttamento del lavoro (caporalato): sono un lavoratore straniero e aiuto a far emergere il reato', 'art. 603-bis c.p.'],
  orfano: ['Sono figlio di un genitore ucciso dal partner o dall\'ex partner', 'art. 76, comma 4-quater (legge 4/2018)'],
  altro: ['Un altro reato (furto, truffa, lesioni, diffamazione…)', ''],
};

export const CITTADINANZE = {
  italiana: 'Italiana',
  ue: 'Di un altro Paese dell\'Unione europea',
  permesso: 'Di un Paese fuori dall\'Unione europea, con permesso di soggiorno',
  senza: 'Di un Paese fuori dall\'Unione europea, senza permesso di soggiorno',
  apolide: 'Apolide',
};

// ---------- utilità ----------

const num = (x) => {
  if (x === undefined || x === null || x === '') return null;
  const n = typeof x === 'number' ? x : Number(String(x).replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};
const tondo = (n) => Math.round(n * 100) / 100;
/** 1234.5 → «1.234,50 euro» (sempre con il punto delle migliaia, come nei decreti). */
export function euro(n) {
  const [i, d] = Math.abs(Number(n)).toFixed(2).split('.');
  return `${Number(n) < 0 ? '-' : ''}${i.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${d} euro`;
}
export const penale = (tipo) => tipo === 'penale_indagato' || tipo === 'penale_offeso';
const fonte = (...ids) => ids.map((id) => FONTI[id]).filter(Boolean);
const voce = (esito, titolo, spiegazione, idFonte, dato) => ({ esito, titolo, spiegazione, ...(idFonte ? { fonte: FONTI[idFonte] } : {}), ...(dato ? { dato } : {}) });
const nonEUR = (c) => c === 'permesso' || c === 'senza';
const giorno = (d) => (d ? data(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');

/** Aggiunge anni «secondo il calendario comune» (29 febbraio + 1 anno = 28 febbraio). */
function aggiungiAnni(d, n) {
  const x = data(d);
  if (!x) return null;
  const anno = x.getUTCFullYear() + n, mese = x.getUTCMonth(), g = x.getUTCDate();
  const ultimo = new Date(Date.UTC(anno, mese + 1, 0, 12)).getUTCDate();
  return new Date(Date.UTC(anno, mese, Math.min(g, ultimo), 12));
}

// ---------- tribunale e ordine ----------

/**
 * Il tribunale ordinario del Comune (dalla Giustizia Map).
 * @param {string} istat codice ISTAT del Comune (6 cifre)
 */
export function tribunaleDi(istat) {
  const k = String(istat || '').padStart(6, '0');
  const i = TRIB.comuni[k];
  if (i === undefined) return null;
  const t = TRIB.tribunali[Array.isArray(i) ? i[0] : i];
  return t ? { ...t, fonte: TRIB.fonte, url: TRIB.url, letto: TRIB.letto } : null;
}

/** Il Consiglio dell'ordine degli avvocati del circondario del tribunale di quel Comune. */
export function ordineDi(istat) {
  const t = tribunaleDi(istat);
  if (!t || t.coa === null || t.coa === undefined) return null;
  const c = TRIB.coa[t.coa];
  return c ? { ...c, tribunale: t.nome, fonte: TRIB.fonte_coa, url_cnf: TRIB.url_cnf, letto: TRIB.letto_coa } : null;
}

/** Quanti Comuni hanno tribunale e ordine nei dati preparati. */
export const COMUNI_CON_TRIBUNALE = Object.keys(TRIB.comuni).length;
export const ORDINI = TRIB.coa.length;

// ---------- soglia e reddito ----------

/**
 * L'anno dei redditi dell'«ultima dichiarazione» (art. 76, comma 1). Il 730 si presenta entro il
 * 30 settembre, il modello Redditi entro il 31 ottobre: da novembre l'ultima dichiarazione è
 * quella dei redditi dell'anno prima; prima di allora può essere ancora quella di due anni prima.
 */
export function annoRedditi(oggiRif) {
  const o = oggiRif ? data(oggiRif) : oggiDi();
  const y = o.getUTCFullYear();
  if (o.getUTCMonth() >= 10) return { anno: y - 1, certo: true, testo: `i redditi del ${y - 1}, dichiarati nel ${y}` };
  return { anno: y - 1, certo: false, testo: `i redditi del ${y - 1} se hai già fatto la dichiarazione nel ${y}, altrimenti quelli del ${y - 2}` };
}

/**
 * La soglia che vale: 13.659,64 euro (art. 76, c. 1, decreto 22/4/2025); nel penale sale di
 * 1.032,91 euro per ogni familiare convivente (art. 92), quando i redditi si sommano.
 */
export function sogliaPer(tipo, conviventi = 0, soloProprio = false) {
  const n = Math.max(0, Math.floor(num(conviventi) || 0));
  const piu = penale(tipo) && !soloProprio ? n : 0;
  return { base: N.soglia, familiari: piu, maggiorazione: tondo(piu * N.maggiorazione_familiare), totale: tondo(N.soglia + piu * N.maggiorazione_familiare) };
}

/** Conta solo il reddito personale? (art. 76, c. 4: diritti della personalità o conflitto con i conviventi). */
export function soloProprio(s) {
  const n = num(s.conviventi);
  if (n === 0) return { si: true, motivo: 'vivi da solo' };
  if (s.conflitto === true) return { si: true, motivo: 'la causa è contro un familiare convivente o riguarda diritti della personalità' };
  if (s.tipo === 'penale_offeso' && s.autore_convivente === true) return { si: true, motivo: 'chi ti ha fatto del male vive con te' };
  return { si: false, motivo: '' };
}

/**
 * Il reddito che conta: il tuo (imponibile + esenti o tassati alla fonte) più, se si sommano, quello dei familiari conviventi.
 * @returns {{ completo: boolean, manca: string[], proprio: number|null, familiari: number|null, totale: number|null, soloProprio: boolean, motivo: string }}
 */
export function redditoContato(s) {
  const sp = soloProprio(s);
  const manca = [];
  if (num(s.conviventi) === null) manca.push('conviventi');
  const tuo = num(s.reddito_tuo), esenti = num(s.redditi_esenti_tuoi), fam = num(s.reddito_familiari);
  if (tuo === null) manca.push('reddito_tuo');
  if (esenti === null) manca.push('redditi_esenti_tuoi');
  const sommaFamiliari = !sp.si && num(s.conviventi) > 0;
  if (sommaFamiliari && fam === null) manca.push('reddito_familiari');
  const proprio = tuo !== null && esenti !== null ? tondo(Math.max(0, tuo) + Math.max(0, esenti)) : null;
  const familiari = sommaFamiliari ? (fam === null ? null : tondo(Math.max(0, fam))) : 0;
  const totale = manca.length ? null : tondo(proprio + familiari);
  return { completo: !manca.length, manca, proprio, familiari, totale, soloProprio: sp.si, motivo: sp.motivo };
}

// ---------- dove si presenta ----------

/** Dove si presenta l'istanza, per tipo di causa e fase (artt. 93, 124, 138-139; c.p.a., all. 2, art. 14). */
export function dovePresentare(s) {
  const istat = s.istat || s.comune?.istat;
  const trib = istat ? tribunaleDi(istat) : null;
  const ordine = istat ? ordineDi(istat) : null;
  const tipo = s.tipo;
  if (!tipo) return null;
  if (penale(tipo)) {
    const fase = s.fase_penale;
    const ufficio = fase === 'indagini' ? 'alla cancelleria del giudice per le indagini preliminari (GIP)'
      : fase === 'cassazione' ? 'alla cancelleria del giudice che ha emesso la sentenza impugnata'
        : fase === 'esecuzione' ? 'alla cancelleria del giudice dell\'esecuzione o del tribunale di sorveglianza, con una richiesta nuova'
          : 'alla cancelleria del giudice davanti al quale si svolge il processo';
    return {
      chi: 'giudice', titolo: 'Al giudice del processo penale',
      testo: `Presentala ${ufficio}${trib && fase !== 'cassazione' ? `; per il Comune che hai indicato è il ${trib.nome}` : ''}. Puoi consegnarla di persona, farla consegnare al tuo avvocato o mandarla con raccomandata. Se sei detenuto o agli arresti, la consegni al direttore dell'istituto o alla polizia giudiziaria.`,
      tribunale: fase === 'cassazione' ? null : trib, ordine, fonti: fonte('presentazione_penale', 'ministero_penale'),
    };
  }
  if (tipo === 'amministrativo') {
    return { chi: 'commissione_tar', titolo: 'Alla commissione per il patrocinio presso il TAR', testo: 'Nei ricorsi al TAR l\'ammissione la decide la commissione per il patrocinio a spese dello Stato del TAR competente (o della sua sezione staccata; in appello, del Consiglio di Stato o, in Sicilia, del Consiglio di giustizia amministrativa). Moduli e indirizzi sono sul sito della giustizia amministrativa.', link: GIUSTIZIA_AMMINISTRATIVA, tribunale: null, ordine, fonti: fonte('tar') };
  }
  if (tipo === 'tributario') {
    return { chi: 'commissione_cgt', titolo: 'Alla commissione per il patrocinio presso la Corte di giustizia tributaria', testo: 'Nel processo tributario decide solo la commissione del patrocinio a spese dello Stato presso la Corte di giustizia tributaria a cui va il ricorso (in primo grado, quella nella cui circoscrizione ha sede l\'ufficio che ha emesso l\'atto). Se la commissione la respinge, l\'istanza non si può riproporre al giudice.', tribunale: null, ordine: null, fonti: fonte('tributario') };
  }
  if (s.fase === 'impugnazione') {
    return { chi: 'coa', titolo: 'Al Consiglio dell\'ordine del giudice dell\'appello', testo: 'Per impugnare serve un\'istanza nuova, al Consiglio dell\'ordine degli avvocati del luogo dove ha sede il giudice dell\'impugnazione (per le sentenze del tribunale, la corte d\'appello; per quelle del giudice di pace, il tribunale).', tribunale: null, ordine: null, fonti: fonte('coa', 'impugnazione') };
  }
  return {
    chi: 'coa', titolo: ordine ? ordine.nome : 'Al Consiglio dell\'ordine degli avvocati',
    testo: `Presentala al Consiglio dell'ordine degli avvocati del luogo dove ha sede il giudice della causa${s.fase === 'prima' || !s.fase ? ' (o il giudice competente, se la causa non è ancora iniziata)' : ''}: di persona, tramite l'avvocato che autentica la tua firma, o con raccomandata con ricevuta di ritorno. Molti ordini ricevono le istanze anche online o via PEC: guarda sul loro sito.`,
    tribunale: trib, ordine, fonti: fonte('coa', 'ministero_civile'),
  };
}

// ---------- la valutazione ----------

/**
 * Valuta l'ammissione al patrocinio a spese dello Stato.
 * @param {object} s situazione: { tipo, fase, fase_penale, ruolo, reato, autore_convivente, condanna, piu_difensori,
 *   cessione_crediti, cittadinanza, conviventi, conflitto, reddito_tuo, redditi_esenti_tuoi, reddito_familiari,
 *   istat | comune: { istat }, data_istanza, data_rigetto }
 * @param {{ oggi?: string }} opz
 */
export function valutaPatrocinio(s = {}, opz = {}) {
  const o = opz.oggi ? data(opz.oggi) : oggiDi();
  const tipo = TIPI[s.tipo] ? s.tipo : null;
  const pen = penale(tipo);
  const voci = [], avvisi = [], scadenze = [];
  const anno = annoRedditi(opz.oggi);
  const red = redditoContato(s);
  const sg = sogliaPer(tipo, s.conviventi, red.soloProprio);
  const ids = new Set(['istituzione', 'soglia', 'decreto_soglia', 'familiari', 'esenti']);
  const usa = (...x) => x.forEach((i) => ids.add(i));

  const esito = {
    tipo, etichetta: tipo ? TIPI[tipo] : '', verificato: VERIFICATO, anno,
    soglia: { ...sg, decreto: DECRETO },
    reddito: red, differenza: null, deroga: false,
    voci, copre: [], non_copre: [], dove: dovePresentare({ ...s, tipo }), passi: [], allegati: [], revoca: [], scadenze, avvisi, collegamenti: [], fonti: [], lettere: [],
  };

  if (!tipo) {
    esito.verdetto = { tono: 'dato', titolo: 'Dimmi che causa è', testo: `Ti dico se lo Stato può pagarti l'avvocato: la soglia oggi è ${euro(N.soglia)} di reddito all'anno, nel penale un po' di più se vivi con familiari.` };
    voci.push(voce('dato', 'Che tipo di causa', 'Le regole cambiano tra penale, civile, TAR e tributario.', null, 'tipo'));
    esito.fonti = fonte(...ids);
    return esito;
  }

  // ---------- esclusioni ----------
  let escluso = null, dubbio = null;
  if (tipo === 'civile' && s.cessione_crediti === true) {
    escluso = { titolo: 'Per questa causa il patrocinio è escluso', testo: 'Nelle cause per crediti o diritti che ti sono stati ceduti da altri lo Stato non paga l\'avvocato, salvo che la cessione sia servita a pagarti un debito che c\'era già.' };
    usa('cessione_crediti');
  }
  if (pen && s.condanna === 'evasione') {
    escluso = { titolo: 'Con una condanna definitiva per evasione fiscale il patrocinio è escluso', testo: 'La legge esclude chi è già stato condannato con sentenza definitiva per reati di evasione delle imposte sui redditi o dell\'IVA.' };
    usa('esclusione_penale');
  }
  if (pen && s.piu_difensori === true) {
    voci.push(voce('no', 'Con più di un avvocato di fiducia non sei ammesso', 'Nel penale il patrocinio è escluso se hai più di un difensore; se ne nomini un secondo, gli effetti cessano. Se tieni un solo avvocato, puoi chiederlo.', 'esclusione_penale', 'piu_difensori'));
    usa('esclusione_penale');
    dubbio = dubbio || { titolo: 'Puoi chiederlo con un solo avvocato', testo: 'Nel penale chi ha più di un avvocato di fiducia non è ammesso.' };
  }
  if (pen && s.condanna === 'mafia') {
    voci.push(voce('forse', 'Il tuo reddito si presume sopra la soglia', 'Per chi ha una condanna definitiva per associazione mafiosa, contrabbando organizzato di tabacchi o traffico di droga non lieve la legge presume un reddito sopra la soglia. Puoi però dimostrare il contrario, con documenti.', 'presunzione', 'condanna'));
    usa('presunzione');
    dubbio = dubbio || { titolo: 'Dovrai dimostrare il tuo reddito', testo: 'La legge presume che tu superi la soglia, ma ammette la prova contraria.' };
  }
  // cittadinanza
  if (s.cittadinanza === 'senza') {
    if (pen) {
      voci.push(voce('forse', 'Senza permesso di soggiorno: da verificare', 'Nel penale la legge parla di straniero «residente in Italia». Chiedi alla cancelleria o all\'avvocato come si applica al tuo caso.', 'straniero_penale', 'cittadinanza'));
      usa('straniero_penale');
    } else {
      voci.push(voce('forse', 'Senza permesso di soggiorno: solo se lo avevi prima', 'Nelle cause non penali il patrocinio spetta allo straniero che era regolarmente soggiornante quando è nato il rapporto o è successo il fatto della causa.', 'straniero_civile', 'cittadinanza'));
      usa('straniero_civile');
    }
    dubbio = dubbio || { titolo: 'Dipende dal permesso di soggiorno', testo: 'Per gli stranieri senza permesso le regole sono più strette.' };
  } else if (s.cittadinanza && s.cittadinanza !== 'italiana') {
    voci.push(voce('si', 'Anche per chi non è italiano', pen ? 'Nel penale vale anche per lo straniero e l\'apolide residenti in Italia.' : 'Vale anche per lo straniero regolarmente soggiornante e per l\'apolide.', pen ? 'straniero_penale' : 'straniero_civile'));
    usa(pen ? 'straniero_penale' : 'straniero_civile');
  }
  if (nonEUR(s.cittadinanza)) {
    voci.push(voce('forse', 'Per i redditi prodotti all\'estero serve il consolato', 'Allega un certificato del consolato del tuo Paese che confermi i redditi esteri dichiarati; se non riesci ad averlo, una dichiarazione sostitutiva.', 'contenuto'));
    usa('contenuto', 'consolato');
  }

  // ---------- deroga per le vittime ----------
  const deroga = tipo === 'penale_offeso' && s.reato && s.reato !== 'altro' && REATI[s.reato];
  if (deroga) {
    esito.deroga = true;
    const id = s.reato === 'orfano' ? 'orfani' : 'vittime';
    usa(id);
    voci.push(voce('si', 'Il reddito non conta', `Per ${REATI[s.reato][0].toLowerCase()} (${REATI[s.reato][1]}) la persona offesa può essere ammessa anche se supera la soglia di reddito.`, id));
  } else if (tipo === 'penale_offeso' && !s.reato) {
    voci.push(voce('dato', 'Quale reato hai subito', 'Per alcuni reati (violenza in famiglia, violenza sessuale, stalking, reati contro minori) il reddito non conta.', null, 'reato'));
  }

  // ---------- reddito ----------
  if (!deroga) {
    usa('familiari', 'esenti');
    if (pen) usa('elevazione');
    if (red.soloProprio && num(s.conviventi) > 0) { voci.push(voce('si', 'Conta solo il tuo reddito', `Non si sommano i redditi dei familiari: ${red.motivo}.`, 'solo_proprio')); usa('solo_proprio'); }
    if (tipo === 'separazione') { voci.push(voce('si', 'Il reddito del coniuge non si somma', 'In una separazione o in un divorzio i tuoi interessi sono in conflitto con quelli del coniuge: il suo reddito non conta. Contano quelli degli altri familiari che vivono con te.', 'solo_proprio')); usa('solo_proprio'); }
    if (red.completo) {
      esito.differenza = tondo(sg.totale - red.totale);
      const dentro = red.totale <= sg.totale;
      voci.push(voce(dentro ? 'si' : 'no', dentro ? 'Il reddito rientra nella soglia' : 'Il reddito supera la soglia',
        `Reddito che conta: ${euro(red.totale)}${red.familiari ? ` (tuo ${euro(red.proprio)} più familiari ${euro(red.familiari)})` : ''}. Soglia: ${euro(sg.totale)}${sg.maggiorazione ? ` (${euro(sg.base)} più ${euro(sg.maggiorazione)} per ${sg.familiari} familiar${sg.familiari === 1 ? 'e' : 'i'} conviventi)` : ''}. ${dentro ? `Ti restano ${euro(esito.differenza)} di margine.` : `La superi di ${euro(-esito.differenza)}.`}`, pen && sg.maggiorazione ? 'elevazione' : 'soglia'));
      if (dentro && esito.differenza < sg.totale * 0.05) voci.push(voce('forse', 'Sei vicino alla soglia', 'Ogni anno devi comunicare se il reddito cambia: se la superi, l\'ammissione viene revocata da quel momento.', 'contenuto'));
    } else {
      for (const m of red.manca) {
        const t = { conviventi: ['Quanti familiari vivono con te', 'Si sommano i redditi di tutta la famiglia che vive con te.'], reddito_tuo: ['Il tuo reddito', `Il reddito imponibile dell'ultima dichiarazione: ${anno.testo}.`], redditi_esenti_tuoi: ['I tuoi redditi esenti o tassati alla fonte', 'Contano anche questi (per esempio interessi, affitti con cedolare secca, regime forfettario). Scrivi 0 se non ne hai.'], reddito_familiari: ['Il reddito dei familiari conviventi', 'La somma dei loro redditi dello stesso anno, anche esenti. Scrivi 0 se non ne hanno.'] }[m];
        voci.push(voce('dato', t[0], t[1], null, m));
      }
    }
  }

  // ---------- civile: pretesa non infondata, appello ----------
  if (!pen && tipo !== 'tributario') {
    voci.push(voce('forse', 'Le tue ragioni non devono essere manifestamente infondate', tipo === 'amministrativo' ? 'La commissione guarda anche se il ricorso ha un fondamento: spiega i fatti e allega i documenti.' : 'Il Consiglio dell\'ordine guarda anche se la tua pretesa ha un fondamento: spiega i fatti e indica le prove.', 'coa_decide'));
    usa('istanza_civile', 'coa_decide');
  }
  if (!pen && s.fase === 'impugnazione') { voci.push(voce('forse', 'Per l\'appello serve un\'istanza nuova', 'Se hai perso, l\'ammissione del grado precedente non vale per impugnare.', 'impugnazione')); usa('impugnazione'); }
  if (tipo === 'lavoro') { voci.push(voce('si', 'Nelle cause di lavoro il contributo unificato spesso non si paga', `Si paga solo se il reddito supera tre volte la soglia (${euro(tondo(3 * N.soglia))}).`, 'lavoro_contributo')); usa('lavoro_contributo'); }
  if (tipo === 'volontaria') { avvisi.push('Per l\'amministratore di sostegno non serve un avvocato e non si paga il contributo unificato: c\'è lo strumento apposito.'); }
  if (pen && s.fase_penale === 'esecuzione') voci.push(voce('forse', 'Per l\'esecuzione serve una richiesta nuova', 'Nell\'esecuzione della pena e davanti al tribunale di sorveglianza l\'ammissione si chiede di nuovo.', 'ambito'));

  // ---------- verdetto ----------
  if (escluso) esito.verdetto = { tono: 'no', ...escluso };
  else if (deroga) esito.verdetto = { tono: 'si', titolo: 'Puoi avere l\'avvocato pagato dallo Stato anche sopra la soglia', testo: `Per il reato che hai subito la legge permette l'ammissione senza guardare al reddito. Presenti comunque l'istanza${esito.dove?.tribunale ? ` al giudice del processo (${esito.dove.tribunale.nome})` : ' al giudice del processo'}.` };
  else if (!red.completo) esito.verdetto = { tono: 'dato', titolo: 'Mi servono i redditi', testo: `La soglia per questa causa è ${euro(sg.totale)} all'anno. Contano ${anno.testo}${red.soloProprio ? '' : ', tuoi e dei familiari che vivono con te'}.` };
  else if (red.totale > sg.totale) esito.verdetto = { tono: 'no', titolo: 'Con questi redditi lo Stato non paga l\'avvocato', testo: `Il reddito che conta (${euro(red.totale)}) supera la soglia di ${euro(sg.totale)} di ${euro(-esito.differenza)}.` };
  else if (dubbio) esito.verdetto = { tono: 'forse', titolo: dubbio.titolo, testo: `Il reddito rientra nella soglia (${euro(red.totale)} su ${euro(sg.totale)}). ${dubbio.testo}` };
  else esito.verdetto = { tono: 'si', titolo: 'Puoi chiedere l\'avvocato pagato dallo Stato', testo: `Il reddito che conta (${euro(red.totale)}) non supera la soglia di ${euro(sg.totale)}. ${pen ? 'Decide il giudice' : tipo === 'tributario' || tipo === 'amministrativo' ? 'Decide la commissione per il patrocinio' : 'Decide il Consiglio dell\'ordine degli avvocati'}, entro 10 giorni.` };

  // ---------- cosa copre e cosa no ----------
  if (pen) {
    esito.copre.push('L\'avvocato: onorario e spese li anticipa lo Stato', 'Il consulente tecnico di parte e l\'investigatore privato autorizzato, nei casi previsti', 'Le spese per i testimoni, le notifiche e le trasferte', 'Le copie degli atti che servono alla difesa, gratis');
    if (tipo === 'penale_offeso') esito.copre.push('Se chiedi il risarcimento come parte civile: contributo unificato, notifiche e imposte prenotati a debito');
    esito.non_copre.push('Un secondo avvocato di fiducia', 'Le spese di trasferta se scegli un avvocato iscritto in un altro distretto');
    usa('effetti_penale', 'difensore', 'trasferta', 'divieto_compensi');
    if (tipo === 'penale_offeso') usa('parte_civile');
  } else {
    esito.copre.push('Il contributo unificato e le altre spese del processo (bolli, notifiche, imposte di registro, copie): prenotati a debito, non li paghi', 'L\'avvocato: l\'onorario lo anticipa lo Stato', 'Il consulente tecnico di parte e quello del giudice, i testimoni');
    if (['civile', 'lavoro', 'separazione'].includes(tipo)) esito.copre.push('L\'avvocato nella mediazione obbligatoria, se si arriva all\'accordo');
    esito.non_copre.push('Le spese dell\'altra parte se perdi: il giudice può condannarti a rimborsarle', 'L\'appello se hai perso: serve un\'istanza nuova', 'Le spese di trasferta se scegli un avvocato iscritto in un altro distretto');
    esito.non_copre.push('Se vinci e ottieni almeno sei volte le spese, lo Stato può chiederti indietro quelle che ha pagato');
    usa('effetti_civile', 'spese_controparte', 'impugnazione', 'rivalsa', 'difensore', 'trasferta', 'divieto_compensi');
    if (['civile', 'lavoro', 'separazione'].includes(tipo)) usa('mediazione');
  }
  esito.copre.push('L\'avvocato non può chiederti altri soldi: ogni accordo diverso è nullo');

  // ---------- passi ----------
  const dove = esito.dove;
  esito.passi.push({ titolo: 'Raccogli i redditi', testo: `Ti servono ${anno.testo}: i tuoi e quelli di chi vive con te${red.soloProprio ? ' (qui conta solo il tuo)' : ''}, con i codici fiscali. Contano anche i redditi esenti o tassati alla fonte.` });
  esito.passi.push({ titolo: 'Scegli l\'avvocato, se vuoi già adesso', testo: 'Deve essere iscritto nell\'elenco degli avvocati per il patrocinio a spese dello Stato del Consiglio dell\'ordine. Spesso è lui a presentare l\'istanza e ad autenticare la tua firma.' });
  esito.passi.push({ titolo: 'Firma l\'istanza con l\'autocertificazione del reddito', testo: 'La firma deve essere tua. Se non la firmi davanti all\'impiegato o all\'avvocato, allega la copia di un documento d\'identità.' });
  if (dove) esito.passi.push({ titolo: 'Presentala', testo: dove.testo });
  if (pen) esito.passi.push({ titolo: 'Il giudice decide entro 10 giorni', testo: `Se la respinge, puoi fare ricorso entro ${N.giorni_ricorso_rigetto} giorni da quando lo sai, al presidente del tribunale o della corte d'appello. Gli effetti partono dal giorno dell'istanza.` });
  else if (tipo === 'tributario') esito.passi.push({ titolo: 'La commissione decide', testo: 'Se la respinge o la dichiara inammissibile, l\'istanza non si può riproporre al giudice.' });
  else esito.passi.push({ titolo: 'L\'ordine decide entro 10 giorni', testo: 'L\'ammissione è anticipata e provvisoria: la conferma o la revoca il giudice. Se l\'ordine la respinge, puoi riproporla al giudice della causa.' });
  esito.passi.push({ titolo: 'Ogni anno, comunica se il reddito cambia', testo: `Fino alla fine del processo, entro ${N.giorni_comunicazione_variazioni} giorni dalla scadenza di ogni anno dall'istanza, comunica le variazioni di reddito rilevanti.` });
  usa('istanza', 'contenuto', 'elenco');
  if (pen) usa('presentazione_penale', 'decisione_penale', 'rigetto_penale', 'decorrenza', 'ministero_penale');
  else if (tipo === 'tributario') usa('tributario');
  else if (tipo === 'amministrativo') usa('tar');
  else usa('coa', 'coa_decide', 'ministero_civile');

  // ---------- allegati ----------
  esito.allegati.push('Copia di un tuo documento d\'identità valido (se non firmi davanti all\'impiegato o all\'avvocato)');
  esito.allegati.push('Codice fiscale tuo e di ogni familiare che vive con te');
  esito.allegati.push(`Copia delle dichiarazioni dei redditi o delle Certificazioni Uniche (${anno.anno}) tue e dei familiari conviventi: non è obbligatoria, ma ${pen ? 'il giudice' : 'l\'ordine'} può chiederla`);
  if (nonEUR(s.cittadinanza)) esito.allegati.push('Certificato del consolato sui redditi prodotti all\'estero, o una dichiarazione sostitutiva se non riesci ad averlo');
  if (pen) {
    esito.allegati.push(tipo === 'penale_offeso' ? 'Copia della denuncia o della querela, e degli atti che hai ricevuto (con il numero del procedimento)' : 'Copia dell\'atto ricevuto (informazione di garanzia, avviso di conclusione delle indagini, decreto di citazione), con il numero del procedimento');
  } else {
    esito.allegati.push(tipo === 'tributario' ? 'Copia dell\'atto che vuoi impugnare (avviso, cartella, diniego) e della notifica' : tipo === 'amministrativo' ? 'Copia del provvedimento che vuoi impugnare e della comunicazione che l\'ha portato' : 'Gli atti della causa che hai (citazione, ricorso, sentenza, lettere), con la data della prossima udienza se c\'è');
    esito.allegati.push('I documenti che provano le tue ragioni, e i nomi degli eventuali testimoni');
    if (!['tributario', 'amministrativo', 'volontaria'].includes(tipo)) esito.allegati.push('Nome e indirizzo dell\'altra parte');
  }

  // ---------- revoca e false dichiarazioni ----------
  if (pen) {
    esito.revoca.push(`Il giudice revoca l'ammissione se non comunichi le variazioni di reddito, se il reddito supera la soglia o se risulta che le condizioni mancavano: anche fino a ${N.anni_revoca_penale} anni dopo la fine del processo.`);
    esito.revoca.push('L\'ufficio finanziario e la Guardia di finanza controllano il reddito dichiarato con l\'anagrafe tributaria.');
    usa('revoca_penale', 'effetti_revoca', 'verifica_penale', 'sanzioni_penale');
  } else {
    esito.revoca.push('Il giudice revoca l\'ammissione se il reddito cambia e supera la soglia, se mancavano i presupposti o se hai agito o resistito in giudizio con mala fede o colpa grave.');
    esito.revoca.push('L\'ufficio finanziario e la Guardia di finanza possono controllare il reddito in ogni momento.');
    usa('revoca_civile', 'verifica_civile', 'sanzioni_civile');
  }
  esito.revoca.push(`Dichiarare il falso, o non comunicare le variazioni, è un reato: reclusione da 1 a 5 anni e multa da ${euro(N.multa_min)} a ${euro(N.multa_max)}. La condanna fa perdere l'ammissione dall'inizio e obbliga a restituire quanto ha pagato lo Stato.`);
  esito.revoca.push('Se la revoca arriva perché il reddito è cambiato, vale da quel momento; negli altri casi vale dall\'inizio e lo Stato ti chiede indietro le spese.');

  // ---------- scadenze ----------
  if (s.data_istanza && data(s.data_istanza)) {
    const d = aggiungiGiorni(aggiungiAnni(s.data_istanza, 1), N.giorni_comunicazione_variazioni);
    const g = giorniTra(o, d);
    scadenze.push({ id: 'variazioni', data: iso(d), giorniMancanti: Math.max(0, g), scaduta: g < 0, titolo: 'Comunica le variazioni di reddito', testo: `Un anno dall'istanza più ${N.giorni_comunicazione_variazioni} giorni. Poi ogni anno alla stessa data, finché il processo non finisce.` });
  }
  if (pen && s.data_rigetto && data(s.data_rigetto)) {
    const d = aggiungiGiorni(data(s.data_rigetto), N.giorni_ricorso_rigetto);
    const g = giorniTra(o, d);
    scadenze.push({ id: 'ricorso_rigetto', data: iso(d), giorniMancanti: Math.max(0, g), scaduta: g < 0, titolo: 'Ricorso contro il rigetto', testo: `${N.giorni_ricorso_rigetto} giorni da quando hai saputo del rigetto, al presidente del tribunale o della corte d'appello.` });
  }
  scadenze.sort((a, b) => a.data.localeCompare(b.data));

  // ---------- documenti, avvisi, collegamenti ----------
  if (esito.verdetto.tono !== 'no' || deroga) esito.lettere.push('istanza');
  esito.lettere.push('allegati');
  if (s.data_istanza) esito.lettere.push('variazioni');
  avvisi.push(`La soglia si aggiorna ogni due anni: l'ultimo decreto è del 22 aprile 2025 (Gazzetta Ufficiale dell'11 luglio 2025); il prossimo è atteso nel 2027. La legge di bilancio 2027 è in approvazione: dal 1° gennaio 2027 ricontrolla le cifre.`);
  usa('adeguamento');
  const col = esito.collegamenti;
  if (tipo === 'separazione') col.push({ strumento: 'separazione', titolo: 'Separazione e divorzio', testo: 'Le strade, i tempi e i costi della separazione.' });
  if (tipo === 'penale_offeso') col.push({ strumento: 'denuncia', titolo: 'Denuncia e querela', testo: 'Come si presenta e entro quando.' });
  if (tipo === 'volontaria') col.push({ strumento: 'amministratore-sostegno', titolo: 'Amministratore di sostegno', testo: 'Il ricorso al giudice tutelare, senza avvocato.' });
  if (tipo === 'tributario') col.push({ strumento: 'cartelle', titolo: 'Cartelle e avvisi', testo: 'Rate, rottamazione, prescrizione, ricorso.' });
  if (tipo === 'lavoro') col.push({ strumento: 'lavoro', titolo: 'Lavoro', testo: 'Licenziamento, stipendi non pagati, TFR.' });
  usa('cnf');
  esito.fonti = fonte(...ids);
  return esito;
}

// ---------- testo semplice ----------

const segno = { si: 'sì', no: 'no', forse: 'da verificare', dato: 'serve un dato' };

/** L'esito in testo semplice (per il server MCP e per copiare). */
export function testo(e) {
  if (!e?.verdetto) return '';
  const righe = [e.verdetto.titolo, e.verdetto.testo];
  if (e.tipo) righe.push('', `Causa: ${e.etichetta}.`);
  if (e.tipo && !e.deroga) righe.push(`Soglia: ${euro(e.soglia.totale)} (decreto del Ministero della Giustizia 22 aprile 2025, GU 11/7/2025)${e.soglia.maggiorazione ? `, compresi ${euro(e.soglia.maggiorazione)} per ${e.soglia.familiari} familiari conviventi` : ''}. Redditi da considerare: ${e.anno.testo}.`);
  if (e.reddito?.completo && !e.deroga) righe.push(`Reddito che conta: ${euro(e.reddito.totale)}.`);
  if (e.voci.length) righe.push('', 'Il controllo:', ...e.voci.map((v) => `- [${segno[v.esito] || v.esito}] ${v.titolo}. ${v.spiegazione}`));
  if (e.dove) {
    righe.push('', `Dove: ${e.dove.titolo}. ${e.dove.testo}`);
    if (e.dove.ordine && e.dove.chi === 'coa') righe.push(`${e.dove.ordine.nome}${e.dove.ordine.sito ? `, ${e.dove.ordine.sito}` : ''}${e.dove.ordine.pec ? `, PEC ${e.dove.ordine.pec}` : ''}. L'elenco degli avvocati per il patrocinio è sul sito dell'ordine.`);
    if (e.dove.tribunale) righe.push(`${e.dove.tribunale.nome}: ${e.dove.tribunale.indirizzo}${e.dove.tribunale.citta ? `, ${e.dove.tribunale.cap ? e.dove.tribunale.cap + ' ' : ''}${e.dove.tribunale.citta}` : ''}.`);
    if (e.dove.link) righe.push(e.dove.link);
  }
  if (e.copre.length) righe.push('', 'Cosa copre:', ...e.copre.map((x) => `- ${x}`));
  if (e.non_copre.length) righe.push('', 'Cosa non copre:', ...e.non_copre.map((x) => `- ${x}`));
  if (e.scadenze.length) righe.push('', 'Scadenze:', ...e.scadenze.map((s) => `- ${giorno(s.data)}${s.scaduta ? ' (passata)' : ''}: ${s.titolo}. ${s.testo}`));
  if (e.passi.length) righe.push('', 'I passi:', ...e.passi.map((p, i) => `${i + 1}. ${p.titolo}. ${p.testo}`));
  if (e.allegati.length) righe.push('', 'Da allegare:', ...e.allegati.map((x) => `- ${x}`));
  if (e.revoca.length) righe.push('', 'Revoca e false dichiarazioni:', ...e.revoca.map((x) => `- ${x}`));
  if (e.avvisi.length) righe.push('', ...e.avvisi);
  if (e.fonti.length) righe.push('', `Fonti verificate il ${giorno(e.verificato)}:`, ...e.fonti.map((f) => `- ${f.titolo}: ${f.url}`));
  righe.push('', 'Informazioni sulle regole, non un parere legale: decidono il Consiglio dell\'ordine, la commissione o il giudice. La firma è tua.');
  return righe.join('\n');
}

// ---------- «Per te» ----------

/** Il riquadro per «Per te» (gruppo «diritti»): dove si chiede l'avvocato pagato dallo Stato nel tuo Comune. */
export function riquadroPerTe(istat) {
  const c = ordineDi(istat);
  if (!c) return null;
  return {
    id: 'patrocinio', gruppo: 'diritti', etichetta: 'Avvocato pagato dallo Stato',
    titolo: c.nome,
    testo: `Se il reddito della tua famiglia non supera ${euro(N.soglia)} all'anno, per le cause civili chiedi qui l'avvocato pagato dallo Stato; nel penale si chiede al giudice. ${c.sito ? `Sul sito dell'ordine c'è l'elenco degli avvocati per il patrocinio.` : ''}`.trim(),
    tono: null,
    azioni: [{ strumento: 'patrocinio', ancora: `istat=${String(istat).padStart(6, '0')}`, testo: 'Fai il conto e prepara l\'istanza' }],
    fonte: `D.P.R. 115/2002, artt. 76 e 124; decreto del Ministero della Giustizia 22 aprile 2025; ${TRIB.fonte_coa}`,
  };
}
