// Regole di «Separazione e divorzio». Funzioni pure, senza DOM: le usano la pagina, i test
// e il server MCP. Ogni termine, costo e testo viene da separazione/dati/fonti.json (norme
// lette sul testo vigente di Normattiva il 13/12/2026, circolari del Ministero dell'Interno
// e del Ministero della Giustizia; vedi scripts/separazione-dati.py).
// Niente cifre di mantenimento: la legge non ha tabelle, solo criteri.
//
//   valutaSeparazione(situazione, { oggi })  strade possibili, date, costi, criteri, documenti, fonti
//   quandoDivorzio(data, tipo)               da quando si può chiedere il divorzio (6 o 12 mesi)
//   quandoScioglimento(data)                 da quando si chiede lo scioglimento dell'unione civile (3 mesi)
//   confermaInComune(data)                   il primo giorno utile per confermare l'accordo in Comune (30 giorni)
//   testo(esito)                             l'esito in testo semplice

import DATI from './dati/fonti.js';
import { data, iso, oggi as oggiDi, aggiungiGiorni } from './comune/date.js';

export const VERIFICATO = DATI.verificato;
const R = DATI.regole;

/** Le fonti: id → { titolo, url, testo }. */
export const FONTI = Object.fromEntries(Object.entries(R).map(([id, r]) => [id, { titolo: r.norma.titolo, url: r.norma.url, testo: r.testo }]));
/** La fonte dal 2027, dove c'è (esenzione da bollo e registro nel nuovo testo unico). */
export const DAL_2027 = Object.fromEntries(Object.entries(R).filter(([, r]) => r.dal_2027).map(([id, r]) => [id, r.dal_2027]));

export const LEGAMI = { matrimonio: 'Siamo sposati', unione_civile: 'Siamo uniti civilmente', convivenza: 'Conviviamo senza essere sposati' };
export const FASI = {
  inizio: 'Non siamo ancora separati',
  separati: 'Siamo già separati: vogliamo il divorzio',
  modifica: 'Siamo separati o divorziati: vogliamo cambiare le condizioni',
};
export const FASI_UNIONE = {
  inizio: 'Non abbiamo ancora fatto niente',
  dichiarato: 'Uno di noi ha già dichiarato in Comune di voler sciogliere l\'unione',
};
export const ACCORDI = {
  si: 'Siamo d\'accordo su tutto: figli, casa, soldi',
  parziale: 'Siamo d\'accordo di lasciarci, non ancora su tutto',
  no: 'Non siamo d\'accordo',
};
export const TIPI = {
  comune: 'In Comune, davanti all\'ufficiale di stato civile',
  negoziazione: 'Con gli avvocati (negoziazione assistita)',
  consensuale: 'In tribunale, d\'accordo (consensuale)',
  giudiziale: 'In tribunale, senza accordo (giudiziale)',
  non_so: 'Non lo so ancora',
};
export const CASE = {
  proprieta_comune: 'Di proprietà di tutti e due',
  proprieta_uno: 'Di proprietà di uno dei due',
  affitto: 'In affitto',
  altro: 'Di altri (per esempio dei genitori, in comodato)',
};
export const REDDITI = {
  simili: 'Simili',
  diversi: 'Uno guadagna molto più dell\'altro',
  uno_senza: 'Uno dei due non ha un reddito',
};

/** Mesi di separazione prima del divorzio (legge 898/1970, art. 3, n. 2, lett. b). */
export const MESI_DIVORZIO = { comune: 6, negoziazione: 6, consensuale: 6, giudiziale: 12 };
/** Mesi tra la dichiarazione in Comune e la domanda di scioglimento dell'unione civile (legge 76/2016, art. 1, c. 24). */
export const MESI_UNIONE = 3;
/** Giorni minimi tra il primo appuntamento in Comune e la conferma (d.l. 132/2014, art. 12, c. 3). */
export const GIORNI_CONFERMA = 30;
/** Costi certi, in euro, con la loro fonte. */
export const COSTI = {
  diritto_comune: { euro: 16, fonte: 'comune_costo' },            // al massimo
  contributo_congiunta: { euro: 43, fonte: 'contributo' },
  contributo_contenziosa: { euro: 98, fonte: 'contributo' },
  anticipazione: { euro: 27, fonte: 'anticipazione' },
};

// ---------- date ----------

const lungo = (d) => (d ? data(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');

/** Aggiunge mesi con il calendario comune: 31 agosto + 6 mesi = 28 (o 29) febbraio (c.c., art. 2963). */
export function aggiungiMesi(d, n) {
  const x = data(d);
  if (!x) return null;
  const anno = x.getUTCFullYear(), mese = x.getUTCMonth() + n, giorno = x.getUTCDate();
  const ultimo = new Date(Date.UTC(anno, mese + 1, 0, 12)).getUTCDate();
  return new Date(Date.UTC(anno, mese, Math.min(giorno, ultimo), 12));
}

const valida = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && data(s) && iso(data(s)) === s;

/**
 * Da quando si può chiedere il divorzio.
 * @param {string} dataSeparazione 'AAAA-MM-GG': udienza di comparizione (tribunale), data certificata
 *   nell'accordo (avvocati) o data del primo atto firmato in Comune.
 * @param {'comune'|'negoziazione'|'consensuale'|'giudiziale'} tipo
 * @returns {{ mesi, compiuto, dal, fonte } | null}  compiuto = giorno in cui si compiono i mesi; dal = il giorno dopo.
 */
export function quandoDivorzio(dataSeparazione, tipo) {
  const mesi = MESI_DIVORZIO[tipo];
  if (!mesi || !valida(dataSeparazione)) return null;
  const c = aggiungiMesi(dataSeparazione, mesi);
  return { mesi, compiuto: iso(c), dal: iso(aggiungiGiorni(c, 1)), fonte: 'termini_divorzio' };
}

/** Da quando si può chiedere lo scioglimento dell'unione civile, dopo la dichiarazione in Comune. */
export function quandoScioglimento(dataDichiarazione) {
  if (!valida(dataDichiarazione)) return null;
  const c = aggiungiMesi(dataDichiarazione, MESI_UNIONE);
  return { mesi: MESI_UNIONE, compiuto: iso(c), dal: iso(aggiungiGiorni(c, 1)), fonte: 'unione_civile' };
}

/** Il primo giorno in cui si può confermare in Comune l'accordo firmato al primo appuntamento. */
export function confermaInComune(dataPrimo) {
  if (!valida(dataPrimo)) return null;
  return iso(aggiungiGiorni(data(dataPrimo), GIORNI_CONFERMA));
}

// ---------- la situazione ----------

const vero = (x) => x === true || x === 'si';
const falso = (x) => x === false || x === 'no';
const noto = (x) => vero(x) || falso(x);

/** Figli in comune che impediscono la strada del Comune: true, false o null se non si sa ancora. */
export function figliCheContano(s = {}) {
  const v = [s.figli_minori, s.figli_non_autosufficienti, s.figli_disabili];
  if (v.some(vero)) return true;
  if (v.every(falso)) return false;
  return null;
}

const COSA = {
  inizio: 'la separazione',
  separati: 'il divorzio',
  modifica: 'la modifica delle condizioni',
  unione: 'lo scioglimento dell\'unione civile',
  figli: 'l\'affidamento e il mantenimento dei figli',
};

// ---------- le strade ----------

function stradaComune(s, figli, cosa) {
  const out = { id: 'comune', titolo: 'In Comune, davanti all\'ufficiale di stato civile', breve: 'in Comune', fonti: ['comune', 'comune_figli_comuni', 'comune_assegno', 'comune_conferma', 'comune_costo'] };
  if (s.accordo && s.accordo !== 'si') return { ...out, stato: 'no', perche: 'Serve un accordo su tutto: in Comune non c\'è un giudice che decide.' };
  if (figli === true) return { ...out, stato: 'no', perche: 'Avete figli in comune minorenni, non ancora autosufficienti o con disabilità grave: in Comune non si può.' };
  if (vero(s.trasferimenti)) return { ...out, stato: 'no', perche: 'L\'accordo in Comune non può contenere il passaggio di una casa o di altri beni, né un pagamento in un\'unica soluzione. Un assegno periodico invece sì.' };
  const manca = [];
  if (!s.accordo) manca.push('accordo');
  if (figli === null) manca.push('figli');
  if (!noto(s.trasferimenti)) manca.push('trasferimenti');
  const comporta = cosa === COSA.modifica
    ? ['Basta un appuntamento: per la modifica non serve la conferma.']
    : ['Due appuntamenti: al primo ciascuno dichiara di persona e si firma l\'accordo; al secondo, dopo almeno trenta giorni, lo confermate.', 'Se uno dei due non torna a confermare, l\'accordo non vale.'];
  comporta.push('L\'avvocato è facoltativo. Si può concordare un assegno periodico tra voi, non il passaggio di beni.', 'Contano solo i figli in comune: quelli di uno solo dei due non impediscono questa strada.');
  return {
    ...out,
    stato: manca.length ? 'forse' : 'si',
    perche: manca.length ? 'Si può se siete d\'accordo su tutto, senza figli in comune minorenni, non autosufficienti o con disabilità grave, e senza passaggi di beni.' : `Per ${cosa} siete nelle condizioni previste: accordo, nessun figlio in comune che lo impedisca, nessun passaggio di beni.`,
    comporta,
    costo: 'Al massimo 16 euro di diritto fisso.',
    manca,
  };
}

function stradaNegoziazione(s, figli, cosa) {
  const out = { id: 'negoziazione', titolo: 'Con gli avvocati: negoziazione assistita', breve: 'con gli avvocati', fonti: ['negoziazione', 'negoziazione_effetti', 'patrocinio_negoziazione'] };
  const comporta = [
    'Un avvocato per ciascuno di voi: non si può avere lo stesso avvocato.',
    figli ? 'Avete figli: il procuratore della Repubblica controlla che l\'accordo rispetti il loro interesse e lo autorizza.' : 'Il procuratore della Repubblica controlla l\'accordo e dà il nulla osta.',
    'L\'accordo vale come una sentenza; gli avvocati lo mandano al Comune entro dieci giorni.',
  ];
  if (cosa !== COSA.figli) comporta.push('Si possono prevedere passaggi di case (servirà poi l\'atto dal notaio) e, nel divorzio, un assegno in un\'unica soluzione.');
  const costo = 'Il compenso dei due avvocati: non c\'è una cifra fissa, chiedi un preventivo scritto. Niente contributo unificato; per questa materia la legge non prevede il patrocinio a spese dello Stato.';
  if (s.accordo === 'no') return { ...out, stato: 'no', perche: 'Alla fine serve un accordo firmato da tutti e due.', comporta, costo };
  if (s.accordo === 'parziale') return { ...out, stato: 'forse', perche: 'Gli avvocati vi aiutano a trovare l\'accordo sul resto. Se non ci riuscite, si va in tribunale.', comporta, costo };
  return { ...out, stato: s.accordo === 'si' ? 'si' : 'forse', perche: s.accordo === 'si' ? `Va bene per ${cosa}${figli ? ', anche con i figli: l\'accordo lo controlla il procuratore della Repubblica' : ''}.` : 'Si può se arrivate a un accordo su tutto.', comporta, costo, manca: s.accordo ? [] : ['accordo'] };
}

function stradaCongiunta(s, figli, cosa, soloFigli = false) {
  const out = { id: 'congiunta', titolo: 'In tribunale, insieme: domanda congiunta', breve: 'in tribunale con domanda congiunta', fonti: soloFigli ? ['congiunta', 'figli_non_sposati', 'contributo_figli', 'anticipazione'] : ['congiunta', 'contributo', 'anticipazione', 'documenti_ricorso'] };
  const comporta = [
    'Un ricorso firmato anche da voi, al tribunale dove vive o ha domicilio uno dei due.',
    'Il giudice vi sente in udienza, oppure legge le note scritte se le chiedete nel ricorso; poi il tribunale omologa l\'accordo con sentenza.',
  ];
  if (figli) comporta.push('Se l\'accordo va contro l\'interesse dei figli, il tribunale vi chiede di cambiarlo.');
  if (!soloFigli) comporta.push('Nel ricorso potete anche sistemare i rapporti sui beni.');
  const costo = soloFigli
    ? 'Niente contributo unificato: la causa riguarda solo i figli. Di solito 27 euro di anticipazione forfettaria, più l\'avvocato.'
    : `Contributo unificato ${COSTI.contributo_congiunta.euro} euro, più ${COSTI.anticipazione.euro} euro di anticipazione forfettaria, più l'avvocato.`;
  if (s.accordo === 'no') return { ...out, stato: 'no', perche: 'Serve un accordo: senza, si va con la causa giudiziale.', comporta, costo };
  if (s.accordo === 'parziale') return { ...out, stato: 'forse', perche: 'Si può quando trovate l\'accordo su tutto.', comporta, costo };
  return { ...out, stato: s.accordo === 'si' ? 'si' : 'forse', perche: s.accordo === 'si' ? `Va bene per ${cosa}${figli ? ', anche con i figli: il tribunale controlla il loro interesse' : ''}.` : 'Si può se siete d\'accordo su tutto.', comporta, costo, manca: s.accordo ? [] : ['accordo'] };
}

function stradaCumulo(s) {
  return {
    id: 'cumulo',
    titolo: 'In tribunale: separazione e divorzio nello stesso ricorso',
    breve: 'separazione e divorzio nello stesso ricorso',
    stato: s.accordo === 'si' ? 'si' : 'forse',
    perche: s.accordo === 'si' ? 'Potete chiedere insieme, con un solo ricorso congiunto, la separazione e il divorzio.' : 'Si può anche nella causa giudiziale: separazione e divorzio nello stesso atto.',
    comporta: [
      'Un solo ricorso con due domande: prima la separazione, poi il divorzio.',
      'Il divorzio si esamina solo quando la separazione è definitiva e sono passati i sei mesi (dodici se giudiziale).',
      'Una sola causa al posto di due, ma i contributi si pagano due volte.',
    ],
    costo: `Contributo unificato ${COSTI.contributo_congiunta.euro} + ${COSTI.contributo_congiunta.euro} euro se è congiunto, ${COSTI.contributo_contenziosa.euro} + ${COSTI.contributo_contenziosa.euro} se è contenzioso; più ${COSTI.anticipazione.euro} euro e l'avvocato.`,
    fonti: ['cumulo', 'termini_divorzio', 'contributo'],
  };
}

function stradaGiudiziale(s, figli, cosa, matrimonio, soloFigli = false) {
  const comporta = [
    'Ciascuno con il proprio avvocato.',
    figli ? 'Decide il tribunale del luogo dove vivono abitualmente i figli minori.' : 'Decide il tribunale del luogo di residenza o domicilio dell\'altra persona.',
    'All\'inizio il giudice prende i provvedimenti urgenti (figli, casa, assegni), poi decide con sentenza.',
  ];
  if (matrimonio && cosa === COSA.inizio) comporta.push('Si può chiedere al giudice di dire a chi è addebitabile la separazione: chi ha l\'addebito non ha diritto all\'assegno di mantenimento.');
  const costo = soloFigli
    ? 'Niente contributo unificato: la causa riguarda solo i figli. Di solito 27 euro di anticipazione forfettaria, più l\'avvocato. Puoi chiedere il patrocinio a spese dello Stato.'
    : `Contributo unificato ${COSTI.contributo_contenziosa.euro} euro, più ${COSTI.anticipazione.euro} euro di anticipazione forfettaria, più l'avvocato. Puoi chiedere il patrocinio a spese dello Stato.`;
  return {
    id: 'giudiziale',
    titolo: 'In tribunale, senza accordo: causa giudiziale',
    breve: 'causa giudiziale in tribunale',
    stato: s.accordo === 'si' ? 'forse' : 'si',
    perche: s.accordo === 'si' ? 'Serve solo se l\'accordo salta.' : `È la strada quando non c'è accordo su ${cosa}: decide il giudice.`,
    comporta,
    costo,
    fonti: soloFigli ? ['giudiziale', 'figli_non_sposati', 'contributo_figli', 'anticipazione', 'documenti_ricorso'] : ['giudiziale', ...(matrimonio && cosa === COSA.inizio ? ['separazione_giudiziale'] : []), 'contributo', 'anticipazione', 'documenti_ricorso', 'patrocinio_reddito'],
  };
}

// con violenza un accordo deve essere davvero libero: le strade senza giudice diventano «da valutare»
function conViolenza(st) {
  if (st.stato !== 'si' || !['comune', 'negoziazione', 'congiunta', 'cumulo'].includes(st.id)) return st;
  return { ...st, stato: 'forse', perche: `${st.perche} Con la violenza, però, un accordo deve essere davvero libero: prima parlane con un centro antiviolenza (1522) o con un avvocato.` };
}

// ---------- la valutazione ----------

const CRITERIO = (id, titolo, extra = {}) => ({ id, titolo, testo: FONTI[id].testo, fonte: id, ...extra });

/**
 * Le strade possibili e cosa comporta ciascuna, con date, costi, criteri e documenti.
 * @param {object} s { legame: 'matrimonio'|'unione_civile'|'convivenza', fase: 'inizio'|'separati'|'modifica'
 *   (per l'unione civile: 'inizio'|'dichiarato'), accordo: 'si'|'parziale'|'no', violenza, figli_minori,
 *   figli_non_autosufficienti, figli_disabili, trasferimenti, contratto (bool), casa, regime, redditi,
 *   tipo_separazione, data_separazione, data_dichiarazione ('AAAA-MM-GG'), riconciliazione (bool) }
 * @param {{ oggi?: string }} opz
 */
export function valutaSeparazione(s = {}, opz = {}) {
  const oggi = iso(opz.oggi ? data(opz.oggi) : oggiDi());
  const e = { verificato: VERIFICATO, oggi, legame: s.legame || null, strade: [], date: [], criteri: [], costi: [], documenti: [], promemoria: [], avvisi: [], collegamenti: [], mancano: [], fonti: [] };
  const violenza = vero(s.violenza);
  const figli = figliCheContano(s);
  const conFigli = figli === true;
  const usate = new Set();

  if (violenza) {
    e.avvisi.push({ tono: 'no', titolo: 'Se c\'è violenza: 1522, gratuito, giorno e notte', testo: `${FONTI.numero_1522.testo} ${FONTI.mediazione_violenza.testo}`, fonti: ['numero_1522', 'violenza', 'mediazione_violenza', 'patrocinio_vittime'] });
    e.collegamenti.push({ strumento: 'denuncia', titolo: 'Fare una denuncia', testo: 'Come e dove presentarla, con i termini.' });
  }

  if (!s.legame || !LEGAMI[s.legame]) {
    e.mancano.push('legame');
    e.verdetto = { tono: violenza ? 'no' : 'dato', titolo: violenza ? 'Prima di tutto la tua sicurezza' : 'Inizia da qui: che legame c\'è tra voi?', testo: violenza ? 'Il 1522 risponde giorno e notte, gratis. In pericolo immediato chiama il 112.' : 'Sposati, uniti civilmente o conviventi: le strade cambiano. Rispondi alle domande e ti mostro quelle possibili, con le date e i costi.' };
    e.fonti = [...new Set(e.avvisi.flatMap((a) => a.fonti))].map((id) => ({ id, ...FONTI[id] }));
    return e;
  }

  const matrimonio = s.legame === 'matrimonio';
  const unione = s.legame === 'unione_civile';
  const convivenza = s.legame === 'convivenza';
  const fase = s.fase || null;

  // ----- strade -----
  if (matrimonio) {
    if (!FASI[fase]) e.mancano.push('fase');
    const cosa = COSA[fase] || COSA.inizio;
    if (fase) {
      e.strade.push(stradaComune(s, figli, cosa), stradaNegoziazione(s, figli, cosa), stradaCongiunta(s, conFigli, cosa));
      if (fase === 'inizio') e.strade.push(stradaCumulo(s));
      e.strade.push(stradaGiudiziale(s, conFigli, cosa, true));
    }
  } else if (unione) {
    if (!FASI_UNIONE[fase]) e.mancano.push('fase_unione');
    e.strade.push({
      id: 'dichiarazione',
      titolo: 'Dichiarazione in Comune di voler sciogliere l\'unione',
      breve: 'la dichiarazione in Comune',
      stato: fase === 'dichiarato' ? 'fatto' : 'si',
      perche: fase === 'dichiarato' ? 'L\'avete già fatta: ora contano i tre mesi.' : 'È il primo passo. Basta uno di voi, anche da solo.',
      comporta: ['Si va all\'ufficio di stato civile del Comune.', 'Dopo tre mesi si può chiedere lo scioglimento: in Comune, con gli avvocati o in tribunale.', 'Non c\'è la separazione: si passa direttamente allo scioglimento.'],
      costo: 'La dichiarazione è un atto dello stato civile: chiedi al Comune se c\'è un costo.',
      fonti: ['unione_civile', 'unioni_civili_circolare'],
    });
    const cosa = COSA.unione;
    const dopo = (st) => (fase === 'dichiarato' || st.stato === 'no' ? st : { ...st, stato: st.stato === 'si' ? 'forse' : st.stato, perche: `${st.perche} Dopo i tre mesi dalla dichiarazione in Comune.` });
    e.strade.push(...[stradaComune(s, figli, cosa), stradaNegoziazione(s, figli, cosa), stradaCongiunta(s, conFigli, cosa), stradaGiudiziale(s, conFigli, cosa, false)].map(dopo));
    for (const st of e.strade) if (st.id !== 'dichiarazione') st.fonti = [...st.fonti, 'unione_civile'];
  } else if (convivenza) {
    e.strade.push({
      id: 'fine_convivenza',
      titolo: 'Per lasciarvi non serve una procedura',
      stato: 'si',
      perche: 'La convivenza di fatto finisce quando finisce la vita in comune.',
      comporta: ['Chi cambia casa comunica all\'anagrafe del Comune il cambio di residenza; chi resta, il cambio della famiglia.', 'Non c\'è un assegno di mantenimento tra conviventi: solo, in caso di bisogno, gli alimenti decisi dal giudice.'],
      costo: 'Nessun costo per lasciarsi.',
      fonti: ['conviventi', 'alimenti_conviventi'],
    });
    if (vero(s.contratto)) {
      e.strade.push({
        id: 'contratto',
        titolo: 'Sciogliere il contratto di convivenza',
        breve: 'sciogliere il contratto di convivenza',
        stato: 'si',
        perche: 'Avete un contratto di convivenza: va sciolto con la stessa forma con cui è stato fatto.',
        comporta: ['Per accordo, o per recesso di uno dei due, davanti a un notaio o a un avvocato che autentica la firma.', 'Se la casa è a disposizione solo di chi recede, deve lasciare all\'altro almeno novanta giorni per andarsene.', 'Se il contratto prevedeva la comunione dei beni, la comunione si scioglie.'],
        costo: 'Il compenso del notaio o dell\'avvocato: chiedi un preventivo.',
        fonti: ['contratto_convivenza'],
      });
    }
    if (conFigli) {
      const cosa = COSA.figli;
      e.strade.push(stradaNegoziazione(s, true, cosa), stradaCongiunta(s, true, cosa, true), stradaGiudiziale(s, true, cosa, false, true));
      for (const st of e.strade.slice(-3)) st.fonti = [...st.fonti, 'figli_non_sposati'];
    }
  }
  if (violenza) e.strade = e.strade.map(conViolenza);

  // ----- cosa manca -----
  const serveAccordo = e.strade.some((x) => ['comune', 'negoziazione', 'congiunta'].includes(x.id));
  if (serveAccordo && !s.accordo) e.mancano.push('accordo');
  if (figli === null) {
    if (!noto(s.figli_minori)) e.mancano.push('figli_minori');
    else if (!noto(s.figli_non_autosufficienti)) e.mancano.push('figli_non_autosufficienti');
    else e.mancano.push('figli_disabili');
  }
  if ((matrimonio || unione) && figli === false && !noto(s.trasferimenti) && s.accordo === 'si') e.mancano.push('trasferimenti');
  if (convivenza && !noto(s.contratto)) e.mancano.push('contratto');

  // ----- date -----
  const quando = (d) => ({ passata: d < oggi });
  if (matrimonio && (fase === 'inizio' || fase === 'separati') && s.data_separazione) {
    if (!valida(s.data_separazione)) e.avvisi.push({ tono: 'forse', titolo: 'La data della separazione non è valida', testo: 'Scrivila nel formato giorno, mese, anno.' });
    else {
      const tipi = MESI_DIVORZIO[s.tipo_separazione] ? [s.tipo_separazione] : ['consensuale', 'giudiziale'];
      if (s.tipo_separazione === 'comune' && fase === 'inizio') {
        const c = confermaInComune(s.data_separazione);
        e.date.push({ id: 'conferma', titolo: 'Il primo giorno utile per confermare in Comune', data: c, testo: 'Al primo appuntamento l\'ufficiale vi dà la data della conferma, non prima di trenta giorni. Se uno dei due non si presenta, l\'accordo non vale.', fonte: 'comune_conferma', ...quando(c) });
      }
      for (const t of tipi) {
        const q = quandoDivorzio(s.data_separazione, t);
        const partenza = { comune: 'dalla data del primo atto firmato in Comune (non dalla conferma)', negoziazione: 'dalla data certificata nell\'accordo degli avvocati', consensuale: 'dall\'udienza di comparizione davanti al giudice', giudiziale: 'dall\'udienza di comparizione davanti al giudice' }[t];
        const etichetta = tipi.length > 1 ? (t === 'giudiziale' ? ' (se la separazione è giudiziale)' : ' (se la separazione è consensuale, in Comune o con gli avvocati)') : '';
        e.date.push({ id: `divorzio_${t}`, titolo: `Da questo giorno si può chiedere il divorzio${etichetta}`, data: q.dal, testo: `I ${q.mesi} mesi ${partenza} si compiono il ${lungo(q.compiuto)}. La separazione deve essere durata senza interruzioni.`, fonte: 'termini_divorzio', mesi: q.mesi, compiuto: q.compiuto, ...quando(q.dal) });
      }
      usate.add('computo_mesi');
      if (s.data_separazione > oggi) e.avvisi.push({ tono: 'info', titolo: 'La data è nel futuro', testo: 'Ho fatto il calcolo sulla data prevista: rifallo quando avrai quella vera.' });
    }
  }
  if (matrimonio && fase === 'separati') {
    if (!s.data_separazione) e.mancano.push('data_separazione');
    else if (!MESI_DIVORZIO[s.tipo_separazione]) e.mancano.push('tipo_separazione');
    if (vero(s.riconciliazione)) e.avvisi.push({ tono: 'forse', titolo: 'Siete tornati insieme dopo la separazione', testo: 'La riconciliazione fa cessare la separazione: i mesi per il divorzio potrebbero ripartire da una nuova separazione. Nel divorzio l\'interruzione la deve far valere l\'altro coniuge. Parlane con un avvocato.', fonti: ['riconciliazione'] });
  }
  if (unione && fase === 'dichiarato') {
    if (!s.data_dichiarazione) e.mancano.push('data_dichiarazione');
    else {
      const q = quandoScioglimento(s.data_dichiarazione);
      if (!q) e.avvisi.push({ tono: 'forse', titolo: 'La data della dichiarazione non è valida', testo: 'Scrivila nel formato giorno, mese, anno.' });
      else {
        e.date.push({ id: 'scioglimento', titolo: 'Da questo giorno si può chiedere lo scioglimento', data: q.dal, testo: `I tre mesi dalla dichiarazione in Comune si compiono il ${lungo(q.compiuto)}.`, fonte: 'unione_civile', mesi: q.mesi, compiuto: q.compiuto, ...quando(q.dal) });
        usate.add('computo_mesi');
      }
    }
  }

  // ----- criteri (senza cifre: la legge non ha tabelle) -----
  const redditiDiversi = ['diversi', 'uno_senza'].includes(s.redditi);
  if (vero(s.figli_minori)) e.criteri.push(CRITERIO('affidamento', 'Affidamento: di regola a tutti e due'));
  if (conFigli) e.criteri.push(CRITERIO('mantenimento_figli', 'Il mantenimento dei figli: i criteri, non le cifre'));
  if (vero(s.figli_non_autosufficienti) || vero(s.figli_disabili)) e.criteri.push(CRITERIO('figli_maggiorenni', 'I figli maggiorenni'));
  if (conFigli && s.casa) e.criteri.push(CRITERIO('casa_familiare', 'La casa familiare'));
  else if (s.casa && !convivenza && figli === false) e.criteri.push({ id: 'casa_senza_figli', titolo: 'La casa, senza figli da tutelare', testo: 'L\'assegnazione della casa familiare la legge la lega all\'interesse dei figli. Senza figli minori o non autosufficienti di regola conta chi ne è proprietario o intestatario del contratto, salvo quello che concordate.', fonte: 'casa_familiare' });
  if (s.casa === 'affitto' && (matrimonio || conFigli)) e.criteri.push(CRITERIO('casa_affitto', 'La casa in affitto'));
  if (matrimonio && fase !== 'separati') e.criteri.push(CRITERIO('assegno_separazione', 'L\'assegno di mantenimento tra coniugi', { tono: redditiDiversi ? 'forse' : 'info' }));
  if ((matrimonio && fase !== 'inizio') || unione || (matrimonio && fase === 'inizio' && e.strade.some((x) => x.id === 'cumulo'))) e.criteri.push(CRITERIO('assegno_divorzile', unione ? 'L\'assegno dopo lo scioglimento dell\'unione' : 'L\'assegno divorzile', { tono: redditiDiversi ? 'forse' : 'info' }));
  if (matrimonio && fase === 'inizio' && s.accordo && s.accordo !== 'si') e.criteri.push(CRITERIO('separazione_giudiziale', 'L\'addebito della separazione'));
  if ((matrimonio || unione) && s.regime === 'comunione') e.criteri.push(CRITERIO('comunione', 'La comunione dei beni'));
  if ((matrimonio && fase === 'separati') || unione) e.criteri.push(CRITERIO('cognome', 'Il cognome'));
  if (matrimonio && fase === 'separati' && conFigli) e.criteri.push(CRITERIO('figli_dopo_divorzio', 'I figli dopo il divorzio'));
  if (convivenza) {
    e.criteri.push(CRITERIO('alimenti_conviventi', 'Tra ex conviventi: solo gli alimenti, se c\'è bisogno', { tono: s.redditi === 'uno_senza' ? 'forse' : 'info' }));
    if (conFigli) e.criteri.push(CRITERIO('figli_non_sposati', 'I figli di genitori non sposati'));
  }
  // prima i criteri che vi toccano di più
  e.criteri.sort((a, b) => (b.tono === 'forse') - (a.tono === 'forse'));

  // ----- costi -----
  const aperte = e.strade.filter((x) => x.stato === 'si' || x.stato === 'forse');
  const ha = (id) => aperte.some((x) => x.id === id);
  const soloFigli = convivenza;
  if (ha('comune')) e.costi.push({ voce: 'Diritto fisso in Comune', euro: COSTI.diritto_comune.euro, testo: 'al massimo, da pagare quando firmate l\'accordo', fonte: 'comune_costo' });
  if (ha('congiunta') && !soloFigli) e.costi.push({ voce: 'Contributo unificato, domanda congiunta', euro: COSTI.contributo_congiunta.euro, testo: ha('cumulo') ? 'il doppio (86 euro) se chiedete insieme separazione e divorzio' : '', fonte: 'contributo' });
  if (ha('giudiziale') && !soloFigli) e.costi.push({ voce: 'Contributo unificato, causa contenziosa', euro: COSTI.contributo_contenziosa.euro, testo: ha('cumulo') ? 'il doppio (196 euro) se nello stesso ricorso chiedi anche il divorzio' : '', fonte: 'contributo' });
  if (soloFigli && (ha('congiunta') || ha('giudiziale'))) e.costi.push({ voce: 'Contributo unificato per le cause solo sui figli', euro: 0, testo: 'esente: va dichiarato nelle conclusioni del ricorso', fonte: 'contributo_figli' });
  if (ha('congiunta') || ha('giudiziale')) e.costi.push({ voce: 'Anticipazione forfettaria per le notifiche', euro: COSTI.anticipazione.euro, testo: 'salvo esenzioni', fonte: 'anticipazione' });
  if (!convivenza && aperte.some((x) => x.id !== 'dichiarazione')) e.costi.push({ voce: 'Imposta di bollo e di registro', euro: 0, testo: 'esenti gli atti di separazione e divorzio; dal 1° gennaio 2027 la regola è nel nuovo Testo unico del registro, con le stesse esenzioni', fonte: 'esenzione_bollo' });
  if (ha('negoziazione') || ha('congiunta') || ha('giudiziale') || ha('contratto')) e.costi.push({ voce: 'Avvocati o notaio', euro: null, testo: 'nessuna cifra fissa: chiedi un preventivo scritto prima di cominciare', fonte: null });
  if (ha('congiunta') || ha('giudiziale')) {
    e.costi.push({ voce: 'Patrocinio a spese dello Stato', euro: null, testo: violenza ? 'conta solo il tuo reddito; chi ha subito maltrattamenti o stalking può averlo anche oltre i limiti di reddito' : 'conta solo il tuo reddito, non quello dell\'altra persona', fonte: violenza ? 'patrocinio_vittime' : 'patrocinio_reddito' });
    if (!e.collegamenti.some((c) => c.strumento === 'patrocinio')) e.collegamenti.unshift({ strumento: 'patrocinio', titolo: 'Il patrocinio a spese dello Stato', testo: 'Se il tuo reddito è basso, l\'avvocato lo paga lo Stato: controlla se ti spetta.' });
    usate.add('patrocinio_reddito');
  }
  if (e.costi.some((c) => c.fonte === 'contributo')) e.avvisi.push({ tono: 'info', titolo: 'Importi in vigore a dicembre 2026', testo: 'La legge di bilancio 2027 è in approvazione: se cambia il contributo unificato, gli importi dal 1° gennaio 2027 potrebbero essere diversi.' });

  // ----- documenti -----
  const doc = new Set(['Documento d\'identità valido e codice fiscale di tutti e due']);
  if (matrimonio || unione) doc.add(unione ? 'I dati dell\'unione civile: data e Comune in cui è stata costituita' : 'I dati del matrimonio: data e Comune in cui è stato celebrato o trascritto');
  if (matrimonio && fase === 'separati') doc.add('La separazione: sentenza, accordo degli avvocati o atto del Comune, con la data');
  if (matrimonio && fase === 'modifica') doc.add('Il provvedimento di separazione o di divorzio che volete cambiare');
  if (unione && fase === 'dichiarato') doc.add('La data della dichiarazione di scioglimento fatta in Comune');
  if (ha('comune')) doc.add('Per il Comune: certificato di residenza o i dati dell\'atto di matrimonio, per mostrare che l\'ufficio è competente (lo chiede l\'ufficio)');
  if (ha('negoziazione') || ha('congiunta') || ha('giudiziale')) {
    doc.add('Le dichiarazioni dei redditi degli ultimi tre anni');
    doc.add('Gli estratti conto di conti e investimenti degli ultimi tre anni');
    doc.add('I documenti di case, auto e moto intestate e delle quote di società (visure, atti, libretti)');
    if (vero(s.figli_minori)) doc.add('Il piano genitoriale: scuola, attività, frequentazioni, vacanze dei figli');
    if (conFigli) doc.add('Il certificato di nascita o lo stato di famiglia dei figli');
    if (vero(s.figli_disabili)) doc.add('Il verbale di disabilità grave (legge 104, art. 3, comma 3), se c\'è');
    usate.add('documenti_ricorso');
  }
  if (s.casa === 'affitto') doc.add('Il contratto d\'affitto della casa');
  if (s.casa === 'proprieta_comune' || s.casa === 'proprieta_uno') doc.add('L\'atto di acquisto della casa e, se c\'è, il contratto di mutuo');
  if (convivenza && vero(s.contratto)) doc.add('Il contratto di convivenza');
  if (violenza) doc.add('Se ci sono: denunce, referti medici, provvedimenti di protezione (servono al giudice per le tutele)');
  e.documenti = [...doc];

  // ----- da decidere insieme -----
  if (conFigli) e.promemoria.push(
    { tema: 'Figli', voci: ['Con chi vivono di più e dove hanno la residenza', 'Quando stanno con ciascuno di voi: settimana, fine settimana, feste, compleanni, vacanze', 'Come prendete insieme le decisioni importanti: scuola, salute, educazione', 'Come vi tenete informati e come vi avvisate dei cambi di casa'] },
    { tema: 'Mantenimento dei figli', voci: ['Chi paga cosa nelle spese di tutti i giorni, in proporzione ai redditi', 'Se c\'è un assegno, quanto, a chi e in che giorno del mese', 'Come si aggiorna ogni anno (di regola con gli indici ISTAT)', 'Le spese straordinarie: quali sono (medico, dentista, scuola, sport, viaggi), come le dividete e come vi accordate prima di farle'] },
  );
  if (s.casa) e.promemoria.push({ tema: 'Casa', voci: ['Chi resta nella casa e da quando', s.casa === 'affitto' ? 'Chi resta nel contratto d\'affitto e chi paga il canone' : 'Chi paga il mutuo, le tasse sulla casa e il condominio', 'Le bollette e le utenze da volturare', 'Mobili, oggetti, auto: chi tiene cosa'] });
  if (!convivenza || conFigli || redditiDiversi) e.promemoria.push({ tema: 'Soldi', voci: [...(convivenza ? [] : ['Se c\'è un assegno tra voi, quanto e come si aggiorna']), 'I conti cointestati: chiuderli o dividerli, e da quando', 'Carte di credito, deleghe e accrediti da cambiare', 'I debiti in comune: prestiti, finanziamenti, garanzie firmate', ...(s.regime === 'comunione' ? ['Come dividete i beni in comunione'] : [])] });
  e.promemoria.push({ tema: 'Documenti e indirizzi', voci: ['Il cambio di residenza all\'anagrafe di chi va a vivere altrove', 'Le persone e gli uffici da avvisare: datore di lavoro, banca, scuola, medico', ...(conFigli ? ['Chi tiene i documenti dei figli (carta d\'identità, tessera sanitaria)'] : [])] });
  if (!e.collegamenti.some((c) => c.strumento === 'residenza')) e.collegamenti.push({ strumento: 'residenza', titolo: 'Il cambio di residenza', testo: 'Come comunicarlo all\'anagrafe e in quanto tempo.' });

  // ----- verdetto -----
  const si = e.strade.filter((x) => x.stato === 'si' && x.id !== 'fine_convivenza');
  const forse = e.strade.filter((x) => x.stato === 'forse');
  if (violenza) {
    e.verdetto = { tono: 'no', titolo: 'Prima di tutto la tua sicurezza: il 1522 risponde giorno e notte', testo: 'È gratuito e ti mette in contatto con il centro antiviolenza più vicino. In pericolo immediato chiama il 112. Qui sotto trovi le strade e le tutele previste dalla legge: in tribunale ci sono regole apposite per chi subisce violenza.' };
  } else if (convivenza && !conFigli) {
    e.verdetto = { tono: 'si', titolo: 'Per lasciarvi non serve una procedura', testo: vero(s.contratto) ? 'C\'è solo da sciogliere il contratto di convivenza davanti a un notaio o a un avvocato, e da aggiornare l\'anagrafe.' : `Basta aggiornare l'anagrafe del Comune.${figli === null ? ' Se avete figli in comune, rispondi alle domande sui figli: per loro servono accordi che valgano davanti al giudice.' : ''}` };
  } else if (convivenza) {
    const perFigli = e.strade.filter((x) => ['negoziazione', 'congiunta', 'giudiziale'].includes(x.id) && x.stato !== 'no');
    e.verdetto = { tono: 'si', titolo: 'Per lasciarvi non serve una procedura; per i figli servono accordi validi', testo: `Per l'affidamento e il mantenimento dei figli: ${perFigli.map((x) => x.breve).join('; ')}. Le regole sui figli sono le stesse delle coppie sposate.` };
  } else if (e.mancano.length && !si.length) {
    e.verdetto = { tono: 'dato', titolo: 'Mi servono ancora alcune risposte', testo: 'Rispondi alle domande che restano: le strade cambiano con l\'accordo, i figli e i beni.' };
  } else {
    const nomi = (l) => l.map((x) => x.breve || x.titolo).join('; ');
    const prima = e.date.find((d) => !d.passata && d.id.startsWith('divorzio')) || e.date.find((d) => d.id === 'scioglimento');
    e.verdetto = {
      tono: si.length ? 'si' : 'forse',
      titolo: si.length === 1 ? 'Per voi c\'è una strada sicura' : si.length ? `Per voi ci sono ${si.length} strade` : 'Le strade dipendono da un accordo',
      testo: `${si.length ? `Possibili: ${nomi(si)}.` : ''}${forse.length ? ` Da valutare: ${nomi(forse)}.` : ''}${prima ? ` ${prima.titolo}: ${lungo(prima.data)}.` : ''} La scelta è vostra: le regole sono le stesse per tutti e due.`.trim(),
    };
  }

  // ----- fonti -----
  for (const x of e.strade) x.fonti.forEach((f) => usate.add(f));
  for (const x of [...e.date, ...e.criteri, ...e.costi]) if (x.fonte) usate.add(x.fonte);
  for (const a of e.avvisi) (a.fonti || []).forEach((f) => usate.add(f));
  e.fonti = [...usate].filter((id) => FONTI[id]).map((id) => ({ id, ...FONTI[id] }));
  if (usate.has('esenzione_bollo')) e.fonti.push({ id: 'esenzione_bollo_2027', titolo: DAL_2027.esenzione_bollo.titolo, url: DAL_2027.esenzione_bollo.url, testo: DAL_2027.esenzione_bollo.testo });
  return e;
}

// ---------- testo semplice ----------

const SEGNO = { si: 'possibile', forse: 'da valutare', no: 'non possibile', fatto: 'già fatto' };

/** L'esito in testo semplice, per l'assistente, il server MCP e la copia. */
export function testo(e) {
  if (!e?.verdetto) return '';
  const r = [e.verdetto.titolo, e.verdetto.testo];
  for (const a of e.avvisi) r.push('', `${a.titolo}. ${a.testo}`);
  if (e.strade.length) {
    r.push('', 'Le strade:');
    for (const s of e.strade) {
      r.push(`- ${s.titolo} [${SEGNO[s.stato] || s.stato}]: ${s.perche}`);
      if (s.stato !== 'no') for (const c of s.comporta || []) r.push(`  · ${c}`);
      if (s.stato !== 'no' && s.costo) r.push(`  · Costo: ${s.costo}`);
    }
  }
  if (e.date.length) r.push('', 'Le date:', ...e.date.map((d) => `- ${lungo(d.data)}${d.passata ? ' (già passata)' : ''}: ${d.titolo}. ${d.testo}`));
  if (e.costi.length) r.push('', 'I costi certi:', ...e.costi.map((c) => `- ${c.voce}: ${c.euro === null ? '' : c.euro === 0 ? 'nulla' : `${c.euro} euro`}${c.euro !== null && c.testo ? ` (${c.testo})` : c.testo}`));
  if (e.criteri.length) r.push('', 'Come si decide (la legge dà criteri, non cifre):', ...e.criteri.map((c) => `- ${c.titolo}: ${c.testo}`));
  if (e.documenti.length) r.push('', 'Documenti da preparare:', ...e.documenti.map((d) => `- ${d}`));
  if (e.promemoria.length) r.push('', 'Da decidere insieme:', ...e.promemoria.map((p) => `- ${p.tema}: ${p.voci.join('; ')}`));
  if (e.mancano.length) r.push('', `Mancano ancora: ${e.mancano.join(', ')}.`);
  if (e.fonti.length) r.push('', `Fonti verificate il ${lungo(e.verificato)}:`, ...e.fonti.map((f) => `- ${f.titolo}: ${f.url}`));
  r.push('', 'Informazioni sulle regole, non un parere legale: le scelte e le firme sono vostre. Se c\'è violenza: 1522, gratuito, giorno e notte.');
  return r.join('\n');
}
