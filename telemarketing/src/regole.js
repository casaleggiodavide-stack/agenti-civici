// Regole di «Basta telefonate e pubblicità». Funzioni pure, senza DOM: le usano la pagina,
// i test, lo sportello e il server MCP. Ogni termine e ogni testo viene da
// telemarketing/dati/fonti.json (norme lette il 13/12/2026 su Normattiva, Garante privacy,
// Registro pubblico delle opposizioni e AGCOM; vedi scripts/telemarketing-dati.py e
// l'elenco dei siti e dei robots.txt in fonti.json).
//
//   valutaTelemarketing(situazione, { oggi })   il passo giusto per telefonate, chiamate
//                                               automatiche, SMS, email, posta e volantini:
//                                               verdetto, controlli, scadenze, passi, lettere, fonti
//   testo(esito)                                l'esito in testo semplice
//   rpoEfficace(dataIscrizione, canale)         da quando l'iscrizione al Registro deve essere rispettata
//   termineRisposta(dataRichiesta, proroga)     ultimo giorno per la risposta dell'azienda (1 mese, 3 con la proroga)
//   aggiungiMesi(data, n)                       mesi «di calendario» (31 gennaio + 1 mese = 28 o 29 febbraio)
//
// Avvertenza: le regole sui numeri dei call center sono in revisione all'AGCOM (tavolo tecnico
// della delibera 21/26/CIR) e le regole sulle chiamate commerciali possono cambiare (proposte in Parlamento):
// da ricontrollare a inizio 2027. I testi unici fiscali del 1° gennaio 2027 non toccano questa materia.

import FONTI from './dati/fonti.js';
import { data, iso, aggiungiGiorni, oggi as oggiDi, giorniTra } from './comune/date.js';

export const VERIFICATO = FONTI.verificato;
export { FONTI };
const R = FONTI.regole;

export const CANALI = [
  ['chiamata', 'Telefonate di un operatore'],
  ['robot', 'Chiamate con voce registrata o automatica'],
  ['sms', 'SMS o messaggi (anche WhatsApp)'],
  ['email', 'Email pubblicitarie'],
  ['posta', 'Lettere pubblicitarie con il mio nome e indirizzo'],
  ['volantini', 'Volantini o giornalini nella cassetta, senza il mio nome'],
];
const NOMI_CANALE = Object.fromEntries(CANALI);
const TELEFONO = ['chiamata', 'robot'];
const MESSAGGI = ['sms', 'email'];

// ---------- utilità ----------

const fonte = (id) => (R[id] ? { id, titolo: R[id].norma.titolo, url: R[id].norma.url } : null);
const unici = (lista) => [...new Map(lista.filter((f) => f?.url).map((f) => [f.titolo + f.url, f])).values()];
export const lungo = (d) => (d ? data(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
const vero = (x) => x === true || x === 'si';
const falso = (x) => x === false || x === 'no';

/** Aggiunge mesi «secondo il calendario comune»: 31 gennaio + 1 mese = 28 (o 29) febbraio. */
export function aggiungiMesi(d, n) {
  const x = data(d);
  if (!x) return null;
  const anno = x.getUTCFullYear(), mese = x.getUTCMonth() + n, giorno = x.getUTCDate();
  const ultimo = new Date(Date.UTC(anno, mese + 1, 0, 12)).getUTCDate();
  return new Date(Date.UTC(anno, mese, Math.min(giorno, ultimo), 12));
}

/**
 * Da quando l'iscrizione al Registro deve essere rispettata: ogni consultazione del Registro
 * vale 15 giorni per il telefono e 30 per la posta (D.P.R. 26/2022, art. 8, comma 2).
 * @returns {Date|null}
 */
export function rpoEfficace(dataIscrizione, canale = 'chiamata') {
  const d = data(dataIscrizione);
  if (!d) return null;
  return aggiungiGiorni(d, canale === 'posta' ? R.rpo_efficacia.giorni_posta : R.rpo_efficacia.giorni);
}

/**
 * Ultimo giorno per la risposta dell'azienda: un mese dal ricevimento della richiesta,
 * tre mesi se ti ha comunicato una proroga (GDPR, art. 12, par. 3).
 * @returns {Date|null}
 */
export function termineRisposta(dataRichiesta, proroga = false) {
  return aggiungiMesi(dataRichiesta, R.gdpr_termine.mesi + (proroga ? R.gdpr_termine.mesi_proroga : 0));
}

function nuovoEsito(canale) {
  return { canale, verdetto: null, voci: [], scadenze: [], passi: [], fonti: [], documenti: [], rimandi: [] };
}

function strumenti(e, oggi) {
  const voce = (esito, titolo, spiegazione, dato) => e.voci.push(dato ? { esito, titolo, spiegazione, dato } : { esito, titolo, spiegazione });
  const scad = (d, titolo, testo) => d && e.scadenze.push({ data: iso(d), titolo, testo, scaduta: d < oggi, giorniMancanti: Math.max(0, giorniTra(oggi, d)) });
  const usa = (...ids) => e.fonti.push(...ids.map(fonte));
  const passo = (titolo, testo, link) => e.passi.push(link ? { titolo, testo, link } : { titolo, testo });
  const rimando = (titolo, url, testo) => { if (!e.rimandi.some((r) => r.url === url)) e.rimandi.push({ titolo, url, testo }); };
  return { voce, scad, usa, passo, rimando };
}

const LINK_RPO = 'https://registrodelleopposizioni.it/cittadino/';
const LINK_SEGNALA = R.garante_segnalazione.link;
const LINK_RECLAMO = R.garante_reclamo.norma.url;

// ---------- la richiesta all'azienda e il reclamo ----------

/** Stato della richiesta all'azienda (artt. 15, 17, 21, 7 GDPR) e del reclamo. Restituisce 'reclamo' | 'attesa' | 'garante' | null. */
function seguito(s, e, oggi) {
  const { voce, scad, usa } = strumenti(e, oggi);
  const dRic = data(s.data_richiesta);
  const dRec = data(s.data_reclamo);
  if (dRec) {
    usa('garante_tempi');
    scad(aggiungiMesi(dRec, R.garante_tempi.mesi_stato), 'Il Garante deve dirti a che punto è il reclamo', 'Entro tre mesi dalla presentazione (Codice privacy, art. 143, comma 3).');
    scad(aggiungiMesi(dRec, R.garante_tempi.mesi_decisione), 'Il Garante deve decidere il reclamo', 'Entro nove mesi; dodici se ti comunica che servono accertamenti complessi.');
    voce('si', 'Hai già fatto reclamo al Garante', R.garante_tempi.testo);
    return 'garante';
  }
  if (!dRic) return null;
  usa('gdpr_termine');
  const proroga = s.risposta === 'proroga';
  const termine = termineRisposta(dRic, proroga);
  scad(termine, 'Ultimo giorno per la risposta dell\'azienda', proroga ? 'Un mese dalla richiesta più la proroga di due mesi che ti ha comunicato.' : 'Un mese da quando ha ricevuto la richiesta (GDPR, art. 12, par. 3). Se ti comunica una proroga, al massimo altri due mesi.');
  const reclamoDal = aggiungiGiorni(termine, 1);
  const passato = oggi > termine;
  if (s.risposta === 'insoddisfacente') {
    voce('no', 'La risposta non ti soddisfa', 'Puoi fare reclamo al Garante privacy allegando la tua richiesta e la risposta.');
    return 'reclamo';
  }
  if (s.risposta === 'ok') {
    if (vero(s.continua)) {
      voce('no', 'Ti contattano ancora dopo l\'opposizione', `${R.gdpr_opposizione.testo} Se continuano, puoi fare reclamo al Garante e usare il modulo di segnalazione.`);
      return 'reclamo';
    }
    voce('si', 'L\'azienda ti ha risposto', 'Conserva la risposta. Se ti ricontattano per pubblicità, è una violazione della tua opposizione: torna qui.');
    return null;
  }
  if (passato) {
    voce('no', proroga ? 'Anche la proroga è scaduta senza risposta' : 'Il termine per risponderti è passato', `Il termine è scaduto il ${lungo(termine)}. ${R.gdpr_termine.testo}`);
    return 'reclamo';
  }
  if (!s.risposta) voce('dato', 'L\'azienda ti ha risposto?', 'Serve per sapere se aspettare o fare reclamo.', 'risposta');
  scad(reclamoDal, 'Se non rispondono, da oggi puoi fare reclamo al Garante', 'Il reclamo è gratuito; la lettera è pronta qui.');
  voce('forse', `L'azienda ha tempo fino al ${lungo(termine)}`, proroga ? 'Ti ha comunicato una proroga: deve comunque risponderti entro tre mesi dalla richiesta.' : R.gdpr_termine.testo);
  return 'attesa';
}

// ---------- i canali ----------

function telefonate(s, e, oggi) {
  const { voce, scad, usa, passo, rimando } = strumenti(e, oggi);
  const robot = s.canale === 'robot';
  usa('rpo_cosa', 'rpo_come', 'rpo_efficacia', 'rpo_revoca_consensi', 'numero_visibile', 'informativa_chiamata');
  let stato = null;

  // luce e gas: divieto dal giugno 2026
  if (vero(s.energia)) {
    usa('energia_divieto', 'energia_segnala');
    voce('no', 'Le chiamate per vendere luce e gas sono vietate', `${R.energia_divieto.testo}${vero(s.cliente) ? ' Se sei già cliente di quell\'azienda, può chiamarti solo se le hai dato un consenso specifico per le proposte commerciali.' : ''}`);
    stato = 'energia';
  }

  // chiamate automatiche: sempre il consenso prima
  if (robot) {
    usa('consenso_automatiche');
    if (s.consenso === 'no') voce('no', 'Senza il tuo consenso le chiamate automatiche sono vietate', R.consenso_automatiche.testo);
    else if (s.consenso === 'si') { usa('gdpr_revoca'); voce('forse', 'Hai dato il consenso: revocalo', R.gdpr_revoca.testo); }
    else if (s.consenso === 'non_so') { usa('gdpr_accesso'); voce('forse', 'Non sai se hai dato il consenso', `${R.consenso_automatiche.testo} Chiedi all'azienda quando e come l'avrebbe ottenuto: la lettera qui sotto lo fa.`); }
    else voce('dato', 'Hai mai dato il consenso a quest\'azienda?', 'Le chiamate automatiche richiedono sempre il consenso preventivo.', 'consenso');
  }

  // il Registro delle opposizioni
  if (falso(s.intestatario)) { usa('rpo_intestatario'); voce('forse', 'Il numero non è intestato a te', R.rpo_intestatario.testo); }
  const iscr = s.iscritto;
  if (!iscr) voce('dato', 'Il numero è iscritto al Registro delle opposizioni?', 'Cambia il primo passo da fare.', 'iscritto');
  else if (iscr === 'no' || iscr === 'non_so') {
    voce('si', 'Iscrivi il numero al Registro delle opposizioni', `${R.rpo_come.testo} ${R.rpo_revoca_consensi.testo}`);
    if (iscr === 'non_so') voce('forse', 'Non sai se sei iscritto', 'Per saperlo chiama il Registro dal numero che vuoi controllare: 800 957 766 dai fissi, 06 42986411 dai cellulari.');
    passo('Iscrivi il numero', 'Sul sito del Registro, oppure chiamando dal numero da iscrivere l\'800 957 766 (fissi) o lo 06 42986411 (cellulari). È gratis e non scade.', LINK_RPO);
    stato = stato || 'iscriviti';
  } else if (iscr === 'si') {
    usa('rpo_durata', 'rpo_verifiche');
    const efficace = rpoEfficace(s.data_iscrizione, 'chiamata');
    if (!efficace) {
      voce('dato', 'Quando hai iscritto il numero?', 'Le aziende hanno 15 giorni per aggiornare le loro liste.', 'data_iscrizione');
      stato = stato || 'dato';
    } else if (oggi < efficace) {
      voce('forse', `Le aziende hanno tempo fino al ${lungo(efficace)}`, R.rpo_efficacia.testo);
      scad(efficace, 'Da oggi le telefonate pubblicitarie devono fermarsi', 'Quindici giorni dall\'iscrizione al Registro delle opposizioni.');
      stato = stato || 'aspetta';
    } else {
      voce('si', `Sei iscritto dal ${lungo(s.data_iscrizione)}`, `Dal ${lungo(efficace)} le aziende non possono più telefonarti per pubblicità, salvo quelle di cui sei cliente e quelle a cui hai dato il consenso dopo l'iscrizione.`);
      if (vero(s.cliente)) voce('forse', 'Il Registro non ferma le aziende di cui sei cliente', `${R.rpo_revoca_consensi.testo} Usa la lettera qui sotto per opporti.`);
      if (vero(s.consenso_dopo)) {
        voce('forse', 'Dopo l\'iscrizione hai dato nuovi consensi', 'Rinnova l\'iscrizione al Registro: il rinnovo annulla i consensi dati dopo la prima iscrizione.');
        passo('Rinnova l\'iscrizione', 'Dal sito del Registro, alla voce «Gestisci iscrizione», con il codice ricevuto quando ti sei iscritto, oppure chiamando dal numero iscritto.', LINK_RPO);
      } else if (s.consenso_dopo === 'non_so') voce('forse', 'Non sai se hai dato nuovi consensi', 'Concorsi, carte fedeltà, app e moduli online spesso chiedono il consenso alla pubblicità. Nel dubbio, rinnova l\'iscrizione: è gratis.');
      if (!vero(s.cliente) && !vero(s.consenso_dopo)) voce('no', 'Se ti chiamano ancora, il Registro potrebbe non essere rispettato', R.rpo_verifiche.testo);
      stato = stato || (vero(s.cliente) ? 'opponiti' : 'violazione');
    }
  }

  // il numero che vedi
  if (s.numero === 'nascosto' || s.numero === 'non_richiamabile') {
    usa('agcom_segnalazione');
    voce('no', s.numero === 'nascosto' ? 'Chiamano con il numero nascosto' : 'Il numero non si può richiamare', `${R.numero_visibile.testo} ${R.agcom_segnalazione.testo}`);
    passo('Segnala il numero all\'AGCOM', 'Con il modulo del sito dell\'AGCOM, da mandare per email a drs@agcom.it, con data, ora e numero mostrato.', R.agcom_segnalazione.norma.url);
  } else if (s.numero === 'diversi') {
    usa('spoofing_estero', 'spoofing_italia', 'agcom_segnalazione');
    voce('forse', 'Numeri sempre diversi: il numero mostrato può essere falso', `${R.spoofing_estero.testo} ${R.spoofing_italia.testo} Non richiamare i numeri sconosciuti e non dare dati.`);
    passo('Segnala all\'AGCOM', 'Con il modulo del sito dell\'AGCOM (per email a drs@agcom.it): indica giorni, ore e numeri mostrati.', R.agcom_segnalazione.norma.url);
  } else if (s.numero === 'prefisso_084') {
    voce('si', 'Il numero inizia con 0844 (o 0843)', 'È un numero riservato alle chiamate commerciali (0844) o statistiche (0843): chi chiama lo dichiara. Puoi opporti come per ogni altra azienda.');
  }
  if (s.numero) { usa('prefissi_inutilizzati'); if (s.numero !== 'prefisso_084') voce('forse', 'Dal prefisso non si capisce se è telemarketing', R.prefissi_inutilizzati.testo); }

  if (falso(s.azienda_nota)) {
    usa('mittente_nascosto', 'garante_segnalazione');
    voce('forse', 'Non sai per chi chiamano', `${R.informativa_chiamata.testo} Alla prossima chiamata chiedi il nome dell'azienda e per conto di chi chiamano. Il modulo del Garante funziona anche senza il nome.`);
  }

  if (vero(s.contratto)) {
    usa('contratto_telefono');
    voce(vero(s.energia) ? 'si' : 'forse', vero(s.energia) ? 'Il contratto di luce o gas può essere nullo' : 'Un contratto nato al telefono ti vincola solo per iscritto', vero(s.energia) ? `${R.energia_divieto.testo} ${R.energia_segnala.testo}` : R.contratto_telefono.testo);
    rimando('Si è rotto o ci ho ripensato', '../garanzia/', 'Il recesso di 14 giorni dai contratti fatti al telefono, con la lettera.');
  }
  if (vero(s.energia)) {
    passo('Segnala la chiamata', 'Al Garante privacy (modulo online) e all\'AGCOM, indicando il numero da cui arriva: lo prevede il Codice del consumo, art. 51, comma 8-quater.', LINK_SEGNALA);
    rimando('Mi rimborsano?', '../mi-rimborsano/', 'Per contestare bollette di luce e gas e chiedere la conciliazione dell\'ARERA.');
  }
  return stato;
}

function messaggi(s, e, oggi) {
  const { voce, usa, passo } = strumenti(e, oggi);
  const email = s.canale === 'email';
  usa('consenso_automatiche', 'mittente_nascosto');
  let stato = 'opponiti';
  if (vero(s.energia)) {
    usa('energia_divieto', 'energia_segnala');
    voce('no', 'I messaggi per vendere luce e gas sono vietati', R.energia_divieto.testo);
    passo('Segnala il messaggio', 'Al Garante privacy e all\'AGCOM, indicando il numero o il mittente (Codice del consumo, art. 51, comma 8-quater).', LINK_SEGNALA);
    stato = 'energia';
  }
  if (email && vero(s.cliente)) {
    usa('soft_spam', 'gdpr_opposizione');
    voce('forse', 'Sei cliente: possono scriverti finché non ti opponi', `${R.soft_spam.testo} Usa il link per disiscriverti o la lettera qui sotto.`);
  } else if (s.consenso === 'no') {
    voce('no', 'Senza il tuo consenso non possono mandarti pubblicità', R.consenso_automatiche.testo);
    stato = stato === 'energia' ? stato : 'senza_consenso';
  } else if (s.consenso === 'si') {
    usa('gdpr_revoca');
    voce('forse', 'Hai dato il consenso: puoi revocarlo quando vuoi', R.gdpr_revoca.testo);
  } else if (s.consenso === 'non_so') {
    usa('gdpr_accesso');
    voce('forse', 'Non sai se hai dato il consenso', 'Chiedi all\'azienda quando e come l\'avrebbe ottenuto e da dove viene il tuo contatto: la lettera qui sotto lo fa.');
  } else voce('dato', 'Hai mai dato il consenso a quest\'azienda?', email ? 'Senza consenso possono scriverti solo se hai comprato da loro e solo per prodotti simili.' : 'SMS e messaggi pubblicitari richiedono sempre il consenso.', 'consenso');
  voce('forse', 'Il Registro delle opposizioni qui non serve', 'Il Registro riguarda le telefonate e la posta. Per SMS, messaggi ed email devi opporti o revocare il consenso direttamente all\'azienda.');
  if (falso(s.azienda_nota)) {
    usa('garante_segnalazione');
    voce('no', 'Non si capisce chi manda i messaggi', `${R.mittente_nascosto.testo} Puoi usare il modulo di segnalazione del Garante.`);
  }
  return stato;
}

function posta(s, e, oggi) {
  const { voce, scad, usa, passo } = strumenti(e, oggi);
  usa('rpo_cosa', 'gdpr_opposizione', 'gdpr_accesso');
  if (vero(s.elenco)) {
    usa('rpo_come', 'rpo_efficacia');
    if (s.iscritto === 'si') {
      const efficace = rpoEfficace(s.data_iscrizione, 'posta');
      if (efficace && oggi < efficace) {
        voce('forse', `Le aziende hanno tempo fino al ${lungo(efficace)}`, 'Per la posta ogni consultazione del Registro vale 30 giorni.');
        scad(efficace, 'Da oggi la pubblicità per posta deve fermarsi', 'Trenta giorni dall\'iscrizione al Registro delle opposizioni.');
        return 'aspetta';
      }
      if (!efficace) { voce('dato', 'Quando hai fatto l\'iscrizione?', 'Per la posta le aziende hanno 30 giorni.', 'data_iscrizione'); return 'dato'; }
      voce('no', 'Sei iscritto ma la pubblicità arriva ancora', 'Se sono passati 30 giorni e non sei cliente di quell\'azienda, scrivile con la lettera qui sotto per sapere da dove ha preso il tuo indirizzo e opporti.');
      return 'violazione';
    }
    voce('si', 'Iscrivi al Registro anche l\'indirizzo', 'Il tuo indirizzo è negli elenchi telefonici pubblici: iscrivendo il numero al Registro ti opponi anche alla pubblicità per posta di chi usa quegli elenchi. Le aziende hanno 30 giorni per aggiornare le liste.');
    passo('Iscrivi numero e indirizzo', 'Con le stesse modalità dei numeri di telefono: sito, telefono o email del Registro.', LINK_RPO);
    return 'iscriviti';
  }
  voce('si', 'Opponiti con una lettera all\'azienda', `${R.gdpr_opposizione.testo} ${R.gdpr_accesso.testo}`);
  if (s.elenco === undefined) voce('dato', 'Il tuo indirizzo è negli elenchi telefonici pubblici?', 'Se sì, puoi usare anche il Registro delle opposizioni.', 'elenco');
  else voce('forse', 'Il Registro qui non basta', 'Per la posta il Registro vale solo per gli indirizzi negli elenchi telefonici pubblici. Negli altri casi scrivi all\'azienda.');
  return 'opponiti';
}

// ---------- valutazione ----------

/**
 * Valuta una situazione di pubblicità indesiderata.
 * @param {object} situazione  le risposte (vedi src/domande.js):
 *   canale ('chiamata'|'robot'|'sms'|'email'|'posta'|'volantini'), chiede_dati, energia, contratto,
 *   intestatario, iscritto ('si'|'no'|'non_so'), data_iscrizione, consenso_dopo, cliente,
 *   consenso ('si'|'no'|'non_so'), elenco, azienda_nota,
 *   numero ('richiamabile'|'non_richiamabile'|'nascosto'|'prefisso_084'|'diversi'),
 *   data_richiesta, risposta ('no'|'proroga'|'insoddisfacente'|'ok'), continua, data_reclamo
 * @param {{ oggi?: string }} opz  data di riferimento 'AAAA-MM-GG' (di default oggi)
 * @returns {{ canale, verdetto:{tono,titolo,testo}, voci, scadenze, passi, fonti, documenti:[{tipo}], rimandi }}
 */
export function valutaTelemarketing(situazione = {}, opz = {}) {
  const s = situazione || {};
  const oggi = oggiDi(opz.oggi);
  const e = nuovoEsito(NOMI_CANALE[s.canale] ? s.canale : null);
  const { voce, usa, passo, rimando } = strumenti(e, oggi);
  if (!e.canale) {
    e.verdetto = { tono: 'dato', titolo: 'Come ti contattano?', testo: 'Telefonate, chiamate registrate, SMS, email, lettere o volantini: il passo giusto cambia per ognuno.' };
    return e;
  }

  // prima di tutto: è una truffa?
  if (vero(s.chiede_dati)) {
    voce('no', 'Ti chiedono codici, password, dati della carta o soldi', 'Questo non è telemarketing: le aziende serie non chiedono mai codici o password al telefono o per messaggio. Non dare niente e chiudi.');
    rimando('È una truffa?', '../truffe/', 'I segnali di truffa in telefonate, SMS ed email, cosa fare subito e come bloccare carte e conti.');
    e.verdetto = { tono: 'no', titolo: 'Attento: potrebbe essere una truffa', testo: 'Non richiamare, non aprire link e non dare codici. Controlla con lo strumento sulle truffe cosa fare subito.' };
    return e;
  }

  if (s.canale === 'volantini') {
    usa('posta_non_indirizzata');
    voce('forse', 'Qui il Registro e le lettere privacy non servono', R.posta_non_indirizzata.testo);
    passo('Se c\'è il tuo nome', 'Se la pubblicità arriva con il tuo nome e indirizzo, scegli «Lettere pubblicitarie con il mio nome e indirizzo».');
    e.verdetto = { tono: 'forse', titolo: 'Per i volantini senza nome non c\'è un\'opposizione privacy', testo: R.posta_non_indirizzata.testo };
    e.fonti = unici(e.fonti);
    return e;
  }

  let stato = TELEFONO.includes(s.canale) ? telefonate(s, e, oggi) : MESSAGGI.includes(s.canale) ? messaggi(s, e, oggi) : posta(s, e, oggi);
  const dopo = seguito(s, e, oggi);

  usa('gdpr_accesso', 'gdpr_opposizione', 'gdpr_revoca', 'gdpr_cancellazione', 'gdpr_termine');
  // con il reclamo pronto, prima il reclamo; la richiesta resta sotto, se va rimandata
  if (dopo === 'reclamo') e.documenti.push({ tipo: 'reclamo' });
  e.documenti.push({ tipo: 'richiesta' });
  if (dopo === 'reclamo' || dopo === 'garante') usa('garante_reclamo', 'garante_tempi');
  usa('garante_segnalazione', 'codice_condotta', 'sanzioni');
  if (s.canale === 'chiamata' || s.canale === 'robot') usa('codice_condotta_agcom');

  // passi comuni
  if (!s.data_richiesta && !falso(s.azienda_nota)) passo('Scrivi all\'azienda', 'Con la lettera qui sotto chiedi da dove viene il tuo numero (art. 15), revochi il consenso (art. 7), ti opponi alla pubblicità (art. 21) e chiedi la cancellazione (art. 17). Mandala all\'indirizzo privacy o del responsabile della protezione dei dati indicato nell\'informativa del suo sito, per PEC o email, e conserva la ricevuta.');
  if (dopo === 'reclamo') passo('Fai reclamo al Garante privacy', 'Con il reclamo qui sotto: per PEC a protocollo@pec.gpdp.it, per raccomandata a Piazza Venezia 11, 00187 Roma, o a mano. È gratuito. Allega la tua richiesta, la ricevuta e l\'eventuale risposta.', LINK_RECLAMO);
  passo('Segnala al Garante', 'Per telefonate, chiamate mute e messaggi indesiderati c\'è il modulo online del Garante: gratuito, anche senza il numero di chi chiama.', LINK_SEGNALA);

  // verdetto
  const v = (tono, titolo, testo) => { e.verdetto = { tono, titolo, testo }; };
  const termine = data(s.data_richiesta) ? termineRisposta(s.data_richiesta, s.risposta === 'proroga') : null;
  if (dopo === 'reclamo') v('si', 'Puoi fare reclamo al Garante privacy', `${s.risposta === 'insoddisfacente' ? 'La risposta dell\'azienda non ti soddisfa' : vero(s.continua) ? 'Ti contattano ancora dopo la tua opposizione' : 'L\'azienda non ti ha risposto nei termini'}. Il reclamo è gratuito: è pronto qui sotto, da firmare. Il Garante deve dirti a che punto è entro tre mesi.`);
  else if (dopo === 'garante') v('forse', 'Il reclamo è nelle mani del Garante', R.garante_tempi.testo);
  else if (dopo === 'attesa') v('forse', `Aspetta la risposta fino al ${lungo(termine)}`, 'Hai già scritto all\'azienda: ha un mese per risponderti. Se non risponde, da quel giorno puoi fare reclamo al Garante, con la lettera già pronta.');
  else if (stato === 'energia') v('si', 'Chiamate e messaggi per luce e gas sono vietati', 'Da giugno 2026 non possono contattarti per venderti luce o gas, salvo che l\'abbia chiesto tu o che tu sia già loro cliente con un consenso specifico. Segnala il numero al Garante e all\'AGCOM e opponiti con la lettera.');
  else if (stato === 'iscriviti') v('si', s.canale === 'posta' ? 'Iscrivi numero e indirizzo al Registro delle opposizioni' : 'Iscrivi il numero al Registro delle opposizioni', `È gratis, vale per fissi e cellulari e non scade. Annulla i consensi dati prima${vero(s.cliente) ? '; alle aziende di cui sei cliente scrivi con la lettera qui sotto' : ''}.`);
  else if (stato === 'aspetta') v('forse', 'Sei iscritto da poco: aspetta qualche giorno', 'Le aziende hanno 15 giorni (30 per la posta) per togliere il tuo numero dalle liste.');
  else if (stato === 'violazione') v('si', 'Scrivi all\'azienda e segnala al Garante', 'Sei iscritto al Registro da abbastanza tempo. Chiedi all\'azienda da dove ha preso il tuo numero e opponiti; poi segnala al Garante con il modulo online.');
  else if (stato === 'senza_consenso') v('si', 'Senza consenso non possono: opponiti e segnala', 'SMS, email e chiamate automatiche pubblicitarie richiedono il tuo consenso. Scrivi all\'azienda con la lettera qui sotto e segnala al Garante.');
  else if (stato === 'dato') v('dato', 'Manca la data dell\'iscrizione', 'Serve per sapere se le aziende devono già rispettarla.');
  else if (TELEFONO.includes(s.canale) && !s.iscritto) v('dato', 'Il numero è iscritto al Registro delle opposizioni?', 'Se non lo è, il primo passo è iscriverlo: gratis, per fissi e cellulari.');
  else v('si', 'Opponiti con la lettera all\'azienda', 'Chiedi da dove viene il tuo contatto, revoca il consenso e opponiti alla pubblicità. Deve risponderti entro un mese.');

  if (e.voci.some((x) => x.esito === 'dato') && e.verdetto.tono === 'si' && !e.voci.some((x) => x.esito === 'si' || x.esito === 'no')) e.verdetto = { ...e.verdetto, tono: 'dato' };
  e.fonti = unici(e.fonti);
  e.scadenze.sort((a, b) => a.data.localeCompare(b.data));
  return e;
}

// ---------- testo semplice ----------

/** L'esito di valutaTelemarketing in testo semplice, per il server MCP e per chi copia. */
export function testo(esito) {
  if (!esito) return '';
  const righe = [];
  const v = esito.verdetto;
  if (v) righe.push(`${v.titolo}.`, v.testo);
  for (const x of esito.voci || []) righe.push(`- ${x.titolo}: ${x.spiegazione}`);
  for (const r of esito.rimandi || []) righe.push(`Vedi «${r.titolo}» (${r.url}): ${r.testo}`);
  if (esito.scadenze?.length) {
    righe.push('Scadenze:');
    for (const s of esito.scadenze) righe.push(`- ${lungo(s.data)}: ${s.titolo}${s.scaduta ? ' (passata)' : ''}. ${s.testo}`);
  }
  if (esito.passi?.length) {
    righe.push('Passi:');
    esito.passi.forEach((p, i) => righe.push(`${i + 1}. ${p.titolo}. ${p.testo}${p.link ? ` (${p.link})` : ''}`));
  }
  if (esito.documenti?.length) righe.push(`Lettere pronte nello strumento: ${esito.documenti.map((d) => (d.tipo === 'reclamo' ? 'reclamo al Garante privacy' : 'richiesta all\'azienda (artt. 7, 15, 17 e 21 GDPR)')).join('; ')}.`);
  if (esito.fonti?.length) {
    righe.push(`Fonti (verificate il ${lungo(VERIFICATO)}):`);
    for (const f of esito.fonti) righe.push(`- ${f.titolo}: ${f.url}`);
  }
  righe.push('Informazioni sulle regole, non un parere legale: decidono il Garante privacy, l\'AGCOM o il giudice.');
  return righe.join('\n');
}
