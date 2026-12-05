// Regole di «Sanità: i tuoi diritti». Funzioni pure, senza DOM: le usano la pagina,
// i test e il server MCP. Ogni termine, soglia e testo viene da sanita/dati/fonti.json
// (norme lette il 5/12/2026 su Normattiva, Gazzetta Ufficiale, Garante privacy, EUR-Lex
// e SISAC: vedi scripts/sanita-dati.py e il campo «metodo» di fonti.json).
//
//   valutaSanita(situazione, { oggi })  una delle nove situazioni: termini, passi, lettera, fonti
//   testo(esito)                        l'esito in testo semplice
//
// I tempi per visite ed esami sono in ../liste-attesa/, le esenzioni dal ticket in ../mi-spetta/:
// qui c'è solo il rimando.

import FONTI from './dati/fonti.js';
import { data, iso, scadenza, oggi as oggiDi, giorniTra } from './comune/date.js';

export const VERIFICATO = FONTI.verificato;
export { FONTI };
const R = FONTI.regole;

export const CASI = [
  ['cartella', 'Voglio la mia cartella clinica o altri documenti sanitari'],
  ['fse', 'Il Fascicolo sanitario elettronico: accesso, consenso, delega, oscuramento'],
  ['medico', 'Scegliere o cambiare il medico di famiglia o il pediatra'],
  ['reclamo', 'Voglio fare un reclamo all\'ASL o all\'ospedale'],
  ['danno', 'Penso di aver subito un danno dalle cure'],
  ['dat', 'Consenso informato e disposizioni anticipate di trattamento (DAT)'],
  ['estero', 'Cure in un altro Paese dell\'Unione europea'],
  ['ticket', 'Esenzione dal ticket'],
  ['attesa', 'Tempi d\'attesa per visite ed esami'],
];

export const REGIONI = FONTI.difensori.map((d) => d.regione);

// ---------- utilità ----------

const fonte = (id) => (R[id] ? { id, titolo: R[id].norma.titolo, url: R[id].norma.url } : null);
const unici = (lista) => [...new Map(lista.filter((f) => f?.url).map((f) => [f.titolo + f.url, f])).values()];
export const lungo = (d) => data(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** Aggiunge mesi «secondo il calendario comune»: 31 agosto + 6 mesi = 28 (o 29) febbraio. */
export function aggiungiMesi(d, n) {
  const x = data(d);
  if (!x) return null;
  const anno = x.getUTCFullYear(), mese = x.getUTCMonth() + n, giorno = x.getUTCDate();
  const ultimo = new Date(Date.UTC(anno, mese + 1, 0, 12)).getUTCDate();
  return new Date(Date.UTC(anno, mese, Math.min(giorno, ultimo), 12));
}

/** Il giorno in cui si compiono `anni` anni (29 febbraio: il 28 negli anni non bisestili). */
export const compleanno = (nascita, anni) => aggiungiMesi(nascita, anni * 12);

/** Anni compiuti a una data. null se la data di nascita manca o è nel futuro. */
export function eta(nascita, rif) {
  const n = data(nascita), o = data(rif);
  if (!n || !o || n > o) return null;
  let a = o.getUTCFullYear() - n.getUTCFullYear();
  if (compleanno(nascita, a) > o) a -= 1;
  return a;
}

/** Numero da stringa o numero; null se manca o non è valido. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  const n = typeof x === 'number' ? x : Number(String(x).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

/** Termini della cartella clinica (L. 24/2017, art. 4, c. 2): 7 giorni, integrazioni entro 30. */
export function terminiCartella(richiesta) {
  if (!data(richiesta)) return null;
  return { consegna: iso(scadenza(richiesta, R.cartella_7_30.giorni)), integrazioni: iso(scadenza(richiesta, R.cartella_7_30.giorni_integrazioni)) };
}

/** Il difensore civico regionale (dati verificati per Reclami alla PA). */
export function difensore(regione) {
  return FONTI.difensori.find((d) => d.regione === regione) || null;
}

function nuovoEsito(caso) {
  return { caso, verdetto: null, voci: [], scadenze: [], passi: [], fonti: [], documento: null, rimandi: [], calcolo: null, sobrio: false };
}

function scadenziere(e, oggi) {
  return (d, titolo, testo) => {
    const x = data(d);
    if (!x) return;
    e.scadenze.push({ data: iso(x), titolo, testo, scaduta: x < oggi, giorniMancanti: Math.max(0, giorniTra(oggi, x)) });
  };
}

const usa = (e, ...ids) => e.fonti.push(...ids.map(fonte));
const voce = (e, esito, titolo, spiegazione, dato) => e.voci.push({ esito, titolo, spiegazione, ...(dato ? { dato } : {}) });

// ---------- 1. Cartella clinica ----------

const CHI = {
  io: 'il paziente',
  delegato: 'una persona delegata dal paziente',
  genitore: 'un genitore del paziente minorenne',
  tutore: 'il tutore o l\'amministratore di sostegno del paziente',
  erede: 'un familiare o erede del paziente deceduto',
  terzo: 'un\'altra persona',
};

function cartella(s, e, oggi) {
  const scad = scadenziere(e, oggi);
  usa(e, 'cartella_7_30', 'gdpr_copia', 'cgue_prima_copia', 'gdpr_un_mese');
  if (!s.chi) voce(e, 'dato', 'Chi fa la richiesta?', 'Il paziente, un delegato, un genitore, il tutore, un familiare o erede: cambia cosa allegare.', 'chi');
  else if (s.chi === 'io') voce(e, 'si', 'La chiedi per te', 'Sei l\'interessato: basta la richiesta con un documento d\'identità.');
  else if (s.chi === 'delegato') voce(e, 'forse', 'La chiedi su delega', 'Allega la delega firmata dal paziente e la copia dei documenti tuoi e suoi. Controlla se la struttura ha un modulo di delega.');
  else if (s.chi === 'genitore') { usa(e, 'minori_rappresentanza'); voce(e, 'si', 'Per un figlio minorenne', R.minori_rappresentanza.testo); }
  else if (s.chi === 'tutore') { usa(e, 'fse_tutori'); voce(e, 'forse', 'Per una persona che rappresenti', 'Allega il provvedimento del giudice che ti nomina e che ti dà poteri in ambito sanitario.'); }
  else if (s.chi === 'erede') { usa(e, 'deceduti'); voce(e, 'forse', 'Per una persona deceduta', `${R.deceduti.testo} Nella richiesta spiega il tuo legame e perché ti serve.`); }
  else if (s.chi === 'terzo') { usa(e, 'terzi_cartella'); voce(e, 'forse', 'Per conto di un\'altra persona', R.terzi_cartella.testo); }

  if (s.struttura === 'pubblica') { usa(e, 'copia_costo'); voce(e, 'si', 'Quanto costa', `${R.copia_costo.testo} ${R.cgue_prima_copia.testo}`); }
  else voce(e, 'si', 'Quanto costa', `${R.gdpr_copia.testo} ${R.cgue_prima_copia.testo}`);
  if (!s.struttura) voce(e, 'dato', 'Struttura pubblica o privata?', 'Cambia la regola sui costi e cosa puoi fare se non risponde.', 'struttura');

  const t = terminiCartella(s.data_richiesta);
  e.calcolo = t;
  if (t) {
    scad(t.consegna, 'Ultimo giorno per ricevere i documenti', 'La direzione sanitaria deve darti la documentazione disponibile entro 7 giorni dalla richiesta.');
    scad(t.integrazioni, 'Ultimo giorno per le integrazioni', 'Le eventuali integrazioni vanno date entro 30 giorni dalla richiesta.');
  }
  const passato7 = t && data(t.consegna) < oggi;
  const passato30 = t && data(t.integrazioni) < oggi;

  if (!t) {
    e.verdetto = { tono: 'si', titolo: 'La struttura deve darti i documenti entro 7 giorni', testo: `${R.cartella_7_30.testo} Ti prepariamo la richiesta da mandare alla direzione sanitaria.` };
    e.documento = { tipo: 'cartella', sollecito: false };
  } else if (s.ricevuto === 'si') {
    e.verdetto = { tono: 'si', titolo: 'Hai ricevuto i documenti', testo: `Controlla che ci sia tutto. ${passato30 ? '' : `Le integrazioni vanno date entro il ${lungo(t.integrazioni)}.`}`.trim() };
  } else if (s.ricevuto === 'parziale') {
    e.verdetto = passato30
      ? { tono: 'no', titolo: `Le integrazioni andavano date entro il ${lungo(t.integrazioni)}`, testo: 'Il termine massimo di 30 giorni è passato. Manda un sollecito e, se non basta, rivolgiti al Garante privacy.' }
      : { tono: 'forse', titolo: `Per le integrazioni la struttura ha tempo fino al ${lungo(t.integrazioni)}`, testo: R.cartella_7_30.testo };
    e.documento = passato30 ? { tipo: 'cartella', sollecito: true } : null;
  } else if (passato7) {
    e.verdetto = { tono: 'no', titolo: `I 7 giorni sono finiti il ${lungo(t.consegna)}`, testo: 'La struttura è in ritardo. Manda un sollecito per PEC; se non risponde puoi rivolgerti al Garante privacy, e per una struttura pubblica anche al difensore civico o al TAR.' };
    e.documento = { tipo: 'cartella', sollecito: true };
  } else {
    e.verdetto = { tono: 'si', titolo: `La struttura ha tempo fino al ${lungo(t.consegna)}`, testo: R.cartella_7_30.testo };
  }
  if (!s.ricevuto && t) voce(e, 'dato', 'Hai ricevuto i documenti?', 'Serve per capire se mandare un sollecito.', 'ricevuto');

  e.passi.push(
    { titolo: 'Scrivi alla direzione sanitaria', testo: 'Per PEC o raccomandata, alla struttura dove sei stato curato. Indica quali documenti vuoi e in che formato. Conserva la ricevuta: da lì partono i 7 giorni.' },
    { titolo: 'Chiedi la prima copia gratis', testo: R.cgue_prima_copia.testo },
    { titolo: 'Se non rispondono', testo: `${R.gdpr_un_mese.testo} Puoi presentare reclamo gratuito al ${FONTI.garante_privacy.nome} (PEC ${FONTI.garante_privacy.pec}).` },
  );
  if (s.struttura === 'pubblica') {
    usa(e, 'accesso_silenzio_30');
    e.passi.push({ titolo: 'Per una struttura pubblica', testo: R.accesso_silenzio_30.testo });
    if (t) scad(scadenza(s.data_richiesta, R.accesso_silenzio_30.giorni), 'Il silenzio vale come rifiuto dell\'accesso', 'Da qui puoi chiedere il riesame al difensore civico o ricorrere al TAR.');
  }
}

// ---------- 2. Fascicolo sanitario elettronico ----------

function fse(s, e, oggi) {
  const scad = scadenziere(e, oggi);
  usa(e, 'fse_cosa', 'fse_alimentazione', 'fse_consenso');
  const c = s.fse_cosa;
  if (!c) {
    e.verdetto = { tono: 'dato', titolo: 'Cosa ti serve sul FSE?', testo: `${R.fse_cosa.testo} ${R.fse_consenso.testo}` };
    voce(e, 'dato', 'Scegli cosa vuoi fare', 'Entrare, dare o revocare il consenso, oscurare un documento, delegare qualcuno, gestire il FSE di un figlio, vedere chi l\'ha consultato, un documento che manca.', 'fse_cosa');
    return;
  }
  if (c === 'accedere') {
    usa(e, 'fse_accesso', 'fse_contenuti', 'fse_pregresso', 'fse_fasi', 'fse_conservazione');
    e.verdetto = { tono: 'si', titolo: 'Entri con SPID, CIE o CNS', testo: R.fse_accesso.testo };
    voce(e, 'si', 'Cosa trovi', R.fse_contenuti.testo);
    voce(e, 'si', 'I documenti prima del 19 maggio 2020', R.fse_pregresso.testo);
    voce(e, 'forse', 'Se manca una funzione', R.fse_fasi.testo);
  } else if (c === 'consenso') {
    usa(e, 'fse_emergenza', 'fse_non_accedono');
    e.verdetto = { tono: 'si', titolo: 'Il consenso alla consultazione è tuo e lo puoi revocare', testo: R.fse_consenso.testo };
    voce(e, 'si', 'Senza consenso, in emergenza', R.fse_emergenza.testo);
    voce(e, 'si', 'Chi non può mai entrare', R.fse_non_accedono.testo);
    e.passi.push({ titolo: 'Dove si fa', testo: 'Nel portale FSE della tua Regione o nel portale nazionale, nella sezione dei consensi; oppure agli sportelli che la Regione indica.' });
  } else if (c === 'oscurare') {
    usa(e, 'fse_oscuramento', 'fse_maggior_tutela');
    e.verdetto = { tono: 'si', titolo: 'Puoi oscurare un documento, e tornare indietro quando vuoi', testo: R.fse_oscuramento.testo };
    voce(e, 'si', 'Alcuni documenti sono già oscurati', R.fse_maggior_tutela.testo);
    e.passi.push({ titolo: 'Online, subito', testo: 'Usa la funzione di oscuramento del portale FSE: l\'effetto è immediato.' }, { titolo: 'Oppure per iscritto', testo: 'Manda la richiesta alla struttura che ha prodotto il documento: trovi la lettera qui sotto.' });
    e.documento = { tipo: 'oscuramento' };
  } else if (c === 'delega') {
    usa(e, 'fse_delega');
    e.verdetto = { tono: 'si', titolo: `Puoi delegare fino a ${R.fse_delega.massimo_delegati} persone`, testo: R.fse_delega.testo };
    voce(e, 'si', 'Cosa non vede il delegato', R.fse_maggior_tutela.testo.split('. ').slice(-2).join('. '));
    usa(e, 'fse_maggior_tutela');
    if (s.data_delega) {
      scad(scadenza(s.data_delega, R.fse_delega.giorni_accettazione), 'Ultimo giorno per accettare la delega', 'Il delegato accetta o rifiuta entro 30 giorni, dopo essersi identificato.');
      scad(aggiungiMesi(s.data_delega, R.fse_delega.anni * 12), 'La delega scade: rinnovala se serve', 'La delega dura al massimo 3 anni dal rilascio.');
    } else voce(e, 'dato', 'Quando hai dato la delega?', 'Con la data calcoliamo il termine per accettarla e la scadenza dei 3 anni.', 'data_delega');
  } else if (c === 'minore') {
    usa(e, 'fse_minori', 'fse_maggior_tutela');
    e.verdetto = { tono: 'si', titolo: 'Accedi tu, con le tue credenziali, fino ai 18 anni', testo: R.fse_minori.testo };
    const a = eta(s.data_nascita_figlio, oggi);
    if (s.data_nascita_figlio && a !== null) {
      const diciotto = compleanno(s.data_nascita_figlio, R.fse_minori.anni);
      if (a >= 18) e.verdetto = { tono: 'no', titolo: 'Tuo figlio è maggiorenne', testo: 'Dai 18 anni l\'accesso del genitore si disattiva da solo: ora entra lui con le sue credenziali e conferma i consensi. Può delegarti, se vuole.' };
      else scad(diciotto, 'Compie 18 anni: il tuo accesso al suo FSE si spegne', 'Da quel giorno entra lui con le sue credenziali e deve confermare i consensi.');
    } else voce(e, 'dato', 'Quando è nato tuo figlio?', 'Calcoliamo quando compie 18 anni.', 'data_nascita_figlio');
    voce(e, 'forse', 'Se rappresenti un adulto', R.fse_tutori.testo);
    usa(e, 'fse_tutori');
  } else if (c === 'accessi') {
    usa(e, 'fse_accessi_registrati', 'fse_non_accedono');
    e.verdetto = { tono: 'si', titolo: 'Puoi vedere chi ha consultato il tuo FSE', testo: R.fse_accessi_registrati.testo };
    voce(e, 'si', 'Chi non può mai entrare', R.fse_non_accedono.testo);
    e.passi.push(
      { titolo: 'Se trovi un accesso che non ti torna', testo: 'Chiedi spiegazioni alla tua Regione, titolare del FSE, con una richiesta di accesso ai tuoi dati: deve rispondere entro un mese.' },
      { titolo: 'Se la risposta non basta', testo: `Reclamo gratuito al ${FONTI.garante_privacy.nome} (PEC ${FONTI.garante_privacy.pec}).` },
    );
    usa(e, 'gdpr_un_mese');
  } else if (c === 'manca_documento') {
    const fine = s.data_prestazione_fse ? scadenza(s.data_prestazione_fse, R.fse_cosa.giorni) : null;
    if (!fine) {
      e.verdetto = { tono: 'dato', titolo: 'Ogni prestazione va inserita entro 5 giorni', testo: R.fse_cosa.testo };
      voce(e, 'dato', 'Quando hai fatto la prestazione?', 'Con la data calcoliamo entro quando doveva comparire nel FSE.', 'data_prestazione_fse');
    } else {
      scad(fine, 'Ultimo giorno per inserire il documento nel FSE', 'Ogni prestazione va inserita entro 5 giorni.');
      if (fine < oggi) {
        e.verdetto = { tono: 'no', titolo: `Doveva comparire entro il ${lungo(fine)}`, testo: 'Scrivi alla struttura che ha fatto la prestazione e chiedi di inserire il documento nel FSE. Se l\'hai fatta in forma anonima o il documento è tra quelli a maggior tutela, è normale che tu non lo veda o che sia oscurato.' };
        e.documento = { tipo: 'integrazione_fse' };
      } else e.verdetto = { tono: 'si', titolo: `La struttura ha tempo fino al ${lungo(fine)}`, testo: R.fse_cosa.testo };
    }
    usa(e, 'fse_maggior_tutela');
    voce(e, 'forse', 'Prestazioni private prima del 19 maggio 2020', 'Puoi caricarle tu nel taccuino personale del FSE.');
  }
}

// ---------- 3. Medico di famiglia e pediatra ----------

function medico(s, e, oggi) {
  const scad = scadenziere(e, oggi);
  usa(e, 'libera_scelta');
  if (!s.per_chi) {
    e.verdetto = { tono: 'dato', titolo: 'Per chi scegli il medico?', testo: R.libera_scelta.testo };
    voce(e, 'dato', 'Per te o per un figlio?', 'Per i bambini le regole cambiano con l\'età: pediatra fino a 6 anni, poi si può scegliere, a 14 anni si passa al medico di famiglia.', 'per_chi');
    return;
  }
  if (s.per_chi === 'figlio') {
    usa(e, 'pls_eta', 'pls_14_16', 'mmg_dai_6', 'pls_scelta', 'pls_revoca', 'pls_massimale');
    const a = eta(s.data_nascita_figlio, oggi);
    if (a === null) {
      e.verdetto = { tono: 'dato', titolo: 'Serve la data di nascita', testo: `${R.pls_eta.testo} ${R.pls_14_16.testo}` };
      voce(e, 'dato', 'Quando è nato tuo figlio?', 'Calcoliamo fino a quando ha il pediatra e da quando serve il medico di famiglia.', 'data_nascita_figlio');
      return;
    }
    const sei = compleanno(s.data_nascita_figlio, 6), quattordici = compleanno(s.data_nascita_figlio, 14), sedici = compleanno(s.data_nascita_figlio, 16);
    e.calcolo = { eta: a, sei: iso(sei), quattordici: iso(quattordici), sedici: iso(sedici) };
    if (a >= 18) {
      e.verdetto = { tono: 'no', titolo: 'È maggiorenne: sceglie da sé', testo: 'Il medico di famiglia lo sceglie lui, alla ASL di residenza.' };
    } else if (a < 6) {
      e.verdetto = { tono: 'si', titolo: `Fino al ${lungo(sei)} serve il pediatra`, testo: R.pls_eta.testo };
      scad(sei, 'Compie 6 anni: puoi scegliere tra pediatra e medico di famiglia', R.mmg_dai_6.testo);
      scad(quattordici, 'Compie 14 anni: la ASL toglie il pediatra', R.pls_14_16.testo);
    } else if (a < 14) {
      e.verdetto = { tono: 'si', titolo: 'Puoi scegliere tra pediatra e medico di famiglia', testo: `${R.mmg_dai_6.testo} Il pediatra lo può seguire fino al ${lungo(quattordici)}.` };
      scad(quattordici, 'Compie 14 anni: la ASL toglie il pediatra', `${R.pls_14_16.testo} Prima di quella data scegli il medico di famiglia.`);
    } else if (a < 16 && s.condizione_cronica === true) {
      e.verdetto = { tono: 'forse', titolo: `Puoi chiedere di tenere il pediatra fino al ${lungo(sedici)}`, testo: R.pls_14_16.testo };
      scad(sedici, 'Compie 16 anni: finisce comunque l\'assistenza pediatrica', 'Il prolungamento non va oltre i 16 anni.');
      e.documento = { tipo: 'prolungamento' };
    } else {
      e.verdetto = { tono: 'no', titolo: 'Serve il medico di famiglia', testo: `${R.pls_14_16.testo}${a < 16 && s.condizione_cronica === undefined ? ' Se ha una malattia cronica, una disabilità o un disagio documentato, dillo qui sotto.' : ''}` };
      if (a < 16 && s.condizione_cronica === undefined) voce(e, 'dato', 'Ha una malattia cronica, una disabilità o un disagio documentato?', 'In questi casi il pediatra può seguirlo fino a 16 anni.', 'condizione_cronica');
    }
    e.passi.push({ titolo: 'Come si sceglie', testo: 'Agli sportelli della ASL di residenza o con il servizio online della tua Regione, se c\'è. Ti serve la tessera sanitaria del bambino.' });
    return;
  }

  usa(e, 'mmg_scelta', 'mmg_revoca', 'mmg_massimale');
  const az = s.azione;
  if (!az) voce(e, 'dato', 'Cosa devi fare?', 'Scegliere per la prima volta, cambiare medico, il medico ti ha ricusato, ti sei trasferito.', 'azione');
  if (az === 'ricusato') {
    usa(e, 'mmg_ricusazione');
    if (s.data_ricusazione) {
      const fine = scadenza(s.data_ricusazione, R.mmg_ricusazione.giorni);
      scad(fine, 'Da oggi il medico non ti segue più', 'Scegli un altro medico prima di questa data.');
      e.verdetto = { tono: 'forse', titolo: `Il medico ti segue fino al ${lungo(scadenza(s.data_ricusazione, R.mmg_ricusazione.giorni - 1))}`, testo: `${R.mmg_ricusazione.testo} Scegli un nuovo medico: vale subito.` };
    } else {
      e.verdetto = { tono: 'forse', titolo: 'La ricusazione vale dal sedicesimo giorno', testo: R.mmg_ricusazione.testo };
      voce(e, 'dato', 'Quando la ricusazione è stata comunicata alla ASL?', 'Calcoliamo da quando il medico non ti segue più.', 'data_ricusazione');
    }
  } else if (az === 'trasferimento') {
    usa(e, 'mmg_revoca_ufficio');
    e.verdetto = { tono: 'si', titolo: 'Scegli il medico nella nuova ASL', testo: `${R.mmg_revoca_ufficio.testo} ${R.mmg_scelta.testo}` };
  } else if (az) {
    e.verdetto = { tono: 'si', titolo: az === 'cambiare' ? 'Puoi cambiare medico quando vuoi' : 'Scegli tra i medici con posti liberi', testo: `${az === 'cambiare' ? R.mmg_revoca.testo + ' ' : ''}${R.mmg_scelta.testo}` };
  } else e.verdetto = { tono: 'dato', titolo: 'Puoi scegliere e cambiare il medico liberamente', testo: R.mmg_revoca.testo };

  if (s.dove_vivi === 'domicilio' || s.dove_vivi === 'extra_ue') {
    usa(e, 'mmg_temporaneo');
    voce(e, 'forse', 'Scelta temporanea', R.mmg_temporaneo.testo);
    if (s.dove_vivi === 'domicilio' && s.data_scelta) scad(aggiungiMesi(s.data_scelta, R.mmg_temporaneo.mesi_massimo), 'Scade la scelta temporanea: chiedi la proroga', 'La scelta per chi non è residente dura al massimo un anno, ma si può prorogare.');
    else if (s.dove_vivi === 'domicilio') voce(e, 'dato', 'Quando hai fatto la scelta temporanea?', 'Calcoliamo quando scade l\'anno.', 'data_scelta');
  }
  voce(e, 'si', 'Se il medico che vuoi è pieno', R.mmg_massimale.testo);
  e.passi.push(
    { titolo: 'Dove si fa', testo: 'Agli sportelli della ASL di residenza o con il servizio online della tua Regione, se c\'è, con la tessera sanitaria. Gli elenchi dei medici con posti liberi li ha la ASL.' },
    { titolo: 'Se ti trasferisci', testo: 'La scelta nella vecchia ASL si chiude da sola quando ne fai una nuova.' },
  );
}

// ---------- 4. Reclamo all'URP ----------

function reclamo(s, e, oggi) {
  const scad = scadenziere(e, oggi);
  usa(e, 'reclamo_15', 'disservizi', 'carta_servizi', 'garante_salute');
  const limite = s.data_fatto ? scadenza(s.data_fatto, R.reclamo_15.giorni) : null;
  const giorniCarta = num(s.giorni_carta);
  const risp = s.data_reclamo ? scadenza(s.data_reclamo, R.reclamo_15.giorni_risposta) : null;
  const rispCarta = s.data_reclamo && giorniCarta ? scadenza(s.data_reclamo, giorniCarta) : null;
  const ultima = [risp, rispCarta].filter(Boolean).sort((a, b) => b - a)[0] || null;
  const dif = difensore(s.regione);

  if (s.motivo_reclamo === 'tempi') e.rimandi.push({ strumento: 'liste-attesa', titolo: 'La visita nei tempi', testo: 'Per i tempi massimi di visite ed esami e la richiesta di farle nei tempi al costo del ticket.' });

  if (!s.data_reclamo) {
    if (limite) scad(limite, 'Ultimo giorno per il reclamo nei 15 giorni di legge', 'Da quando hai saputo dell\'atto o del comportamento.');
    if (limite && limite < oggi) e.verdetto = { tono: 'forse', titolo: `I 15 giorni di legge sono finiti il ${lungo(limite)}`, testo: 'Puoi presentare il reclamo lo stesso: decide l\'azienda se esaminarlo. Restano sempre il difensore civico e, se serve, il giudice.' };
    else e.verdetto = { tono: 'si', titolo: limite ? `Hai tempo fino al ${lungo(limite)}` : 'Hai 15 giorni da quando hai saputo del problema', testo: R.reclamo_15.testo };
    if (!limite) voce(e, 'dato', 'Quando hai saputo del problema?', 'I 15 giorni partono da lì.', 'data_fatto');
    e.documento = { tipo: 'reclamo' };
  } else {
    if (risp) scad(risp, 'Il direttore generale deve rispondere (15 giorni di legge)', 'Il direttore generale decide o provvede entro 15 giorni, sentito il direttore sanitario.');
    if (rispCarta && iso(rispCarta) !== iso(risp)) scad(rispCarta, `Termine della Carta dei servizi (${giorniCarta} giorni)`, 'Il termine che la tua azienda si è data nella Carta dei servizi.');
    if (s.risposta === 'si') e.verdetto = { tono: 'si', titolo: 'Hai avuto risposta', testo: 'Se la risposta risolve il problema, conservala. Se no, puoi rivolgerti al difensore civico regionale.' };
    else if (s.risposta !== 'insoddisfacente' && risp && risp < oggi && rispCarta && rispCarta >= oggi) {
      e.verdetto = { tono: 'forse', titolo: `I 15 giorni di legge sono finiti il ${lungo(risp)}; la Carta dei servizi arriva al ${lungo(rispCarta)}`, testo: `Puoi già rivolgerti al difensore civico oppure aspettare il termine della Carta. ${R.garante_salute.testo}` };
      e.documento = { tipo: 'difensore' };
    } else if (s.risposta === 'insoddisfacente' || (ultima && ultima < oggi)) {
      e.verdetto = { tono: 'no', titolo: s.risposta === 'insoddisfacente' ? 'La risposta non ti soddisfa: il passo dopo è il difensore civico' : `Nessuna risposta entro il ${lungo(ultima)}`, testo: R.garante_salute.testo };
      e.documento = { tipo: 'difensore' };
    } else e.verdetto = { tono: 'si', titolo: ultima ? `Aspetta la risposta fino al ${lungo(ultima)}` : 'Aspetta la risposta', testo: R.reclamo_15.testo };
    if (!s.risposta && ultima && ultima < oggi) voce(e, 'dato', 'Ti hanno risposto?', 'Se non hai risposta, prepariamo la segnalazione al difensore civico.', 'risposta');
  }
  if (!giorniCarta) voce(e, 'forse', 'Controlla la Carta dei servizi', `${R.carta_servizi.testo} Se indica un termine di risposta, scrivilo qui: lo aggiungiamo alle date.`, 'giorni_carta');

  if (dif) {
    if (!dif.esiste) voce(e, 'no', `${dif.regione}: difensore civico regionale non in carica`, 'Per la tua Regione non risulta un difensore civico regionale. Puoi rivolgerti alle associazioni di tutela dei pazienti o, per atti e ritardi, usare «Reclami alla PA».');
    else voce(e, dif.sanita === true ? 'si' : 'forse', `Difensore civico: ${dif.regione}`, `${dif.ufficio || 'Difensore civico regionale'}${dif.pec ? `, PEC ${dif.pec}` : ''}${dif.url ? `, ${dif.url}` : ''}. ${dif.sanita === true ? 'Si occupa anche di sanità.' : dif.sanita === false ? 'Il sito non risulta occuparsi di sanità: verifica prima.' : 'Verifica sul sito se si occupa di sanità.'}${dif.pec ? '' : ' Recapiti non verificati: controlla in «Reclami alla PA».'} (Verificato il ${lungo(dif.verificato)}.)`);
  } else voce(e, 'dato', 'In quale Regione?', 'Ti indichiamo il difensore civico regionale con la PEC.', 'regione');

  e.rimandi.push({ strumento: 'reclami-pa', titolo: 'Reclami alla PA', testo: 'Per pratiche ferme, ritardi e il titolare del potere sostitutivo.' });
  e.passi.push(
    { titolo: 'Presenta il reclamo all\'URP', testo: 'In carta semplice, per PEC, email o a mano all\'Ufficio relazioni con il pubblico, indirizzato al direttore generale. Chiedi il numero di protocollo.' },
    { titolo: 'Racconta i fatti con le date', testo: 'Cosa è successo, dove, quando, chi era presente, cosa chiedi. Allega le carte che hai.' },
    { titolo: 'Se non rispondono o la risposta non basta', testo: R.garante_salute.testo },
    { titolo: 'Puoi farti aiutare', testo: 'Dalle associazioni di tutela dei pazienti accreditate presso la Regione, che possono anche presentare il reclamo per te. Il reclamo non ti impedisce di andare dal giudice.' },
  );
}

// ---------- 5. Danno da cure ----------

function danno(s, e, oggi) {
  const scad = scadenziere(e, oggi);
  e.sobrio = true;
  usa(e, 'resp_struttura', 'resp_esercente', 'prescrizione_10', 'prescrizione_5', 'interruzione', 'conciliazione', 'atp', 'mediazione_sanitaria', 'assicurazione_conciliazione', 'azione_diretta', 'risarcimenti_pubblicati');
  const inizio = s.data_messa_in_mora && data(s.data_messa_in_mora) > data(s.data_cure || '1900-01-01') ? s.data_messa_in_mora : s.data_cure;
  const dieci = inizio ? aggiungiMesi(inizio, R.prescrizione_10.anni * 12) : null;
  const cinque = inizio ? aggiungiMesi(inizio, R.prescrizione_5.anni * 12) : null;
  if (!s.data_cure) voce(e, 'dato', 'Quando sono avvenute le cure?', 'Contiamo da lì, per prudenza, i termini di prescrizione.', 'data_cure');
  if (dieci) {
    scad(cinque, 'Per prudenza: 5 anni per agire verso il singolo professionista', `${R.prescrizione_5.testo} Il giorno da cui contare lo decide il giudice caso per caso: qui contiamo dal ${s.data_messa_in_mora ? 'giorno della tua richiesta scritta' : 'giorno delle cure'}.`);
    scad(dieci, 'Per prudenza: 10 anni per agire verso la struttura', `${R.prescrizione_10.testo} La responsabilità della struttura è contrattuale.`);
    if (s.data_messa_in_mora) voce(e, 'si', 'La tua richiesta scritta ha interrotto la prescrizione', R.interruzione.testo);
    else voce(e, 'forse', 'Una richiesta scritta interrompe la prescrizione', `${R.interruzione.testo} Falla preparare a un avvocato o a un'associazione.`);
  }
  voce(e, 'si', 'Chi risponde', `${R.resp_struttura.testo} ${R.resp_esercente.testo}`);
  if (s.chi_danno === 'libero_professionista') voce(e, 'forse', 'Un professionista scelto e pagato da te', 'Se il professionista ha preso un impegno contrattuale diretto con te, risponde anche lui per contratto (art. 7, comma 3, L. 24/2017): chiedi a un avvocato quale termine vale.');

  let verdetto = { tono: 'forse', titolo: 'Prima i documenti, poi un tentativo di conciliazione', testo: `Non possiamo dire se c'è stato un errore: lo valutano un medico legale e un avvocato. Le regole: ${R.conciliazione.testo}` };
  if (dieci && dieci < oggi) verdetto = { tono: 'no', titolo: 'Per prudenza: i termini potrebbero essere passati', testo: 'Contando dalla data che hai indicato sono passati più di 10 anni. Possono esserci state interruzioni o decorrenze diverse: parlane subito con un avvocato.' };
  else if (cinque && cinque < oggi) voce(e, 'no', 'Per prudenza: i 5 anni verso il singolo professionista potrebbero essere passati', 'Restano i 10 anni verso la struttura. Verifica con un avvocato.');

  if (s.procedura === 'atp' || s.procedura === 'mediazione') {
    if (s.procedura === 'atp' && s.data_deposito_ricorso) {
      const sei = aggiungiMesi(s.data_deposito_ricorso, R.conciliazione.mesi);
      scad(sei, 'Finiscono i 6 mesi della consulenza tecnica preventiva', 'Se il procedimento non è finito, la domanda diventa comunque procedibile.');
      const base = s.data_relazione && data(s.data_relazione) < sei ? s.data_relazione : iso(sei);
      const novanta = scadenza(base, R.conciliazione.giorni);
      scad(novanta, 'Ultimo giorno per iniziare la causa salvando gli effetti della domanda', `Entro 90 giorni dal deposito della relazione${s.data_relazione ? '' : ' (o dalla fine dei 6 mesi)'}, davanti allo stesso giudice. Lo fa l'avvocato.`);
      verdetto = { tono: novanta < oggi ? 'no' : 'si', titolo: novanta < oggi ? `I 90 giorni sono finiti il ${lungo(novanta)}` : `La causa va iniziata entro il ${lungo(novanta)}`, testo: R.conciliazione.testo };
    } else if (s.procedura === 'atp') voce(e, 'dato', 'Quando è stato depositato il ricorso?', 'Calcoliamo i 6 mesi e i 90 giorni per la causa.', 'data_deposito_ricorso');
    else voce(e, 'si', 'Mediazione avviata', R.mediazione_sanitaria.testo);
  }
  e.verdetto = verdetto;
  if (s.cartella_avuta !== true) e.documento = { tipo: 'cartella', sollecito: false, perDanno: true };
  if (s.cartella_avuta === undefined) voce(e, 'dato', 'Hai già la cartella clinica?', 'È il primo documento da avere: ti prepariamo la richiesta.', 'cartella_avuta');

  e.passi.push(
    { titolo: 'Procurati la cartella clinica e tutti i documenti', testo: `${R.cartella_7_30.testo} Conserva referti, fatture, foto, messaggi.` },
    { titolo: 'Fatti valutare da un medico legale', testo: 'Serve a capire se c\'è un danno e se dipende dalle cure.' },
    { titolo: 'Rivolgiti a un avvocato o a un\'associazione di tutela dei pazienti', testo: 'Per il ricorso serve un avvocato. Le associazioni di tutela dei pazienti possono orientarti.' },
    { titolo: 'Il tentativo di conciliazione è obbligatorio', testo: `${R.conciliazione.testo} ${R.mediazione_sanitaria.testo}` },
    { titolo: 'Anche verso l\'assicurazione', testo: `${R.azione_diretta.testo} ${R.assicurazione_conciliazione.testo}` },
    { titolo: 'Da sapere', testo: R.risarcimenti_pubblicati.testo },
  );
  usa(e, 'cartella_7_30');
}

// ---------- 6. Consenso informato e DAT ----------

const TRATTAMENTI = [
  ['rianimazione', 'Rianimazione cardiopolmonare'],
  ['ventilazione', 'Respirazione con le macchine (ventilazione meccanica)'],
  ['nutrizione', 'Nutrizione artificiale'],
  ['idratazione', 'Idratazione artificiale'],
  ['dialisi', 'Dialisi'],
];
export { TRATTAMENTI };

function dat(s, e) {
  usa(e, 'consenso_informato');
  const c = s.dat_cosa;
  if (!c) {
    e.verdetto = { tono: 'dato', titolo: 'Cosa ti serve?', testo: R.consenso_informato.testo };
    voce(e, 'dato', 'Scegli', 'Scrivere le DAT, cambiarle o revocarle, rifiutare o revocare un trattamento, decidere per un minore o un incapace, pianificare le cure con il medico.', 'dat_cosa');
    return;
  }
  if (c === 'redigere') {
    usa(e, 'dat_cosa', 'dat_fiduciario', 'dat_forma', 'dat_medico', 'dat_banca_dati', 'terapia_dolore');
    if (s.maggiorenne === false) {
      e.verdetto = { tono: 'no', titolo: 'Le DAT le può fare solo chi è maggiorenne e capace', testo: R.dat_cosa.testo };
      return;
    }
    e.verdetto = { tono: 'si', titolo: 'Puoi scrivere le tue DAT: ecco il modulo', testo: `${R.dat_cosa.testo} Non si paga nulla.` };
    voce(e, 'si', 'Come si rendono valide', R.dat_forma.testo);
    voce(e, 'si', 'Il fiduciario', R.dat_fiduciario.testo);
    voce(e, 'si', 'Il medico deve rispettarle', R.dat_medico.testo);
    voce(e, 'si', 'La Banca dati nazionale', R.dat_banca_dati.testo);
    voce(e, 'si', 'Il dolore si cura sempre', R.terapia_dolore.testo);
    if (s.maggiorenne === undefined) voce(e, 'dato', 'Sei maggiorenne e capace di decidere?', 'È la condizione per fare le DAT.', 'maggiorenne');
    const dove = {
      comune: 'Consegnale di persona all\'ufficio dello stato civile del Comune di residenza, con un documento d\'identità. Il Comune le annota nel registro, se c\'è, e le manda alla Banca dati nazionale se acconsenti.',
      notaio: 'Il notaio le riceve per atto pubblico o autentica la tua firma, e le manda alla Banca dati nazionale.',
      struttura: 'Solo se la tua Regione ha regolato la raccolta delle DAT presso le strutture sanitarie o nel FSE: chiedi alla tua ASL.',
      consolato: 'All\'estero: all\'ufficio consolare italiano, che ha funzioni di stato civile e notarili.',
    };
    e.passi.push(
      { titolo: 'Parla prima con un medico', testo: 'La legge chiede che tu abbia avuto informazioni mediche adeguate sulle conseguenze delle tue scelte: puoi chiederle al tuo medico di famiglia.' },
      { titolo: 'Compila e firma il modulo', testo: 'Scrivi a mano o stampa il modulo qui sotto, data e firma. Se nomini un fiduciario, fallo firmare per accettazione e dagli una copia.' },
      { titolo: 'Rendile valide', testo: dove[s.modo_dat] || `${dove.comune} In alternativa: notaio o, dove previsto, struttura sanitaria.` },
      { titolo: 'Puoi cambiarle quando vuoi', testo: 'Con le stesse forme. Fa fede la data più recente.' },
    );
    e.documento = { tipo: 'dat' };
  } else if (c === 'modificare') {
    usa(e, 'dat_forma', 'dat_fiduciario', 'dat_banca_dati');
    e.verdetto = { tono: 'si', titolo: 'Puoi cambiare o revocare le DAT in ogni momento', testo: R.dat_forma.testo };
    voce(e, 'si', 'Il fiduciario', R.dat_fiduciario.testo);
    e.passi.push({ titolo: 'Con le stesse forme', testo: 'Consegna le nuove DAT o la revoca allo stesso ufficio (Comune, notaio, struttura): saranno trasmesse alla Banca dati nazionale. In caso di disposizioni diverse vale la più recente.' });
    e.documento = { tipo: 'dat', revoca: true };
  } else if (c === 'rifiutare') {
    usa(e, 'rifiuto', 'terapia_dolore');
    e.verdetto = { tono: 'si', titolo: 'Puoi rifiutare o revocare un trattamento', testo: R.rifiuto.testo };
    voce(e, 'si', 'Le cure palliative restano', R.terapia_dolore.testo);
    e.passi.push({ titolo: 'Mettilo per scritto', testo: 'Consegna la dichiarazione al medico o al reparto: va inserita in cartella clinica e nel FSE. Il medico ti spiega conseguenze e alternative.' });
    e.documento = { tipo: 'rifiuto' };
  } else if (c === 'minore_incapace') {
    usa(e, 'minori_incapaci');
    e.verdetto = { tono: 'si', titolo: 'Chi decide per un minore o per chi non può', testo: R.minori_incapaci.testo };
  } else if (c === 'pianificare') {
    usa(e, 'pianificazione', 'dat_fiduciario');
    e.verdetto = { tono: 'si', titolo: 'La pianificazione condivisa delle cure', testo: R.pianificazione.testo };
    e.passi.push({ titolo: 'Con il tuo medico', testo: 'Chiedi al medico che ti segue di scrivere insieme la pianificazione; puoi indicare un fiduciario.' });
  }
}

// ---------- 7. Cure nell'Unione europea ----------

function estero(s, e, oggi) {
  const scad = scadenziere(e, oggi);
  usa(e, 'team', 'punto_contatto');
  if (!s.estero_cosa) {
    e.verdetto = { tono: 'dato', titolo: 'Cure durante un viaggio o cure programmate?', testo: `${R.team.testo} ${R.direttiva_rimborso.testo}` };
    voce(e, 'dato', 'Scegli', 'Le regole cambiano se ti ammali durante un soggiorno o se vai apposta per curarti.', 'estero_cosa');
    return;
  }
  if (s.estero_cosa === 'viaggio') {
    e.verdetto = { tono: 'si', titolo: 'Hai diritto alle cure necessarie, come chi vive lì', testo: R.team.testo };
    e.passi.push(
      { titolo: 'Porta con te la TEAM', testo: 'Se non ce l\'hai o è scaduta, chiedila alla tua ASL prima di partire.' },
      { titolo: 'Vai nelle strutture pubbliche o convenzionate', testo: 'Paghi solo quello che pagano i residenti di quel Paese.' },
      { titolo: 'Se hai pagato', testo: 'Conserva fatture e ricevute e chiedi alla tua ASL come ottenere il rimborso.' },
    );
    return;
  }
  usa(e, 'direttiva_rimborso', 'autorizzazione_quando', 's2', 'rimborso_termini', 'verifica_10');
  const serveAut = s.ricovero_notte === true;
  if (s.ricovero_notte === undefined) voce(e, 'dato', 'La cura richiede almeno una notte di ricovero o apparecchiature molto costose?', 'In questi casi serve l\'autorizzazione preventiva della ASL.', 'ricovero_notte');
  let verdetto = { tono: 'si', titolo: 'Paghi tu, la ASL ti rimborsa', testo: R.direttiva_rimborso.testo };
  if (serveAut) {
    usa(e, 'autorizzazione_termini', 'autorizzazione_negata');
    verdetto = { tono: 'forse', titolo: 'Serve prima l\'autorizzazione della ASL', testo: `${R.autorizzazione_quando.testo} ${R.autorizzazione_termini.testo}` };
    voce(e, 'si', 'Quando non può essere negata', R.autorizzazione_negata.testo);
    voce(e, 'si', 'In alternativa: il modulo S2', R.s2.testo);
    if (s.data_domanda_aut) {
      const giorni = s.urgente === true ? R.autorizzazione_termini.giorni_urgenza : R.autorizzazione_termini.giorni;
      const fine = scadenza(s.data_domanda_aut, giorni);
      scad(fine, `La ASL deve rispondere (${giorni} giorni)`, 'Con la concessione o il diniego motivato dell\'autorizzazione.');
      if (s.esito_aut === 'negata') {
        if (s.data_diniego) {
          const ist = scadenza(s.data_diniego, R.autorizzazione_termini.giorni_istanza);
          scad(ist, 'Ultimo giorno per l\'istanza al direttore generale', 'Contro il diniego, entro 15 giorni da quando l\'hai ricevuto.');
          verdetto = { tono: ist < oggi ? 'no' : 'forse', titolo: ist < oggi ? `I 15 giorni per l'istanza sono finiti il ${lungo(ist)}` : `Puoi chiedere al direttore generale di rivedere il diniego entro il ${lungo(ist)}`, testo: `${R.autorizzazione_termini.testo} Restano anche il ricorso amministrativo e il giudice.` };
          e.documento = { tipo: 'istanza_dg' };
        } else voce(e, 'dato', 'Quando hai ricevuto il diniego?', 'Calcoliamo i 15 giorni per l\'istanza al direttore generale.', 'data_diniego');
      } else if (s.esito_aut === 'concessa') verdetto = { tono: 'si', titolo: 'Autorizzazione concessa', testo: 'L\'autorizzazione indica il costo ammesso al rimborso. Conserva fattura e certificato medico originali.' };
      else if (fine < oggi) verdetto = { tono: 'no', titolo: `La ASL doveva rispondere entro il ${lungo(fine)}`, testo: 'Manda un sollecito alla ASL. Puoi rivolgerti anche all\'URP e, se non basta, al difensore civico.' };
      else verdetto = { tono: 'si', titolo: `La ASL deve rispondere entro il ${lungo(fine)}`, testo: R.autorizzazione_termini.testo };
    } else e.documento = { tipo: 'autorizzazione' };
  } else if (s.ricovero_notte === false) {
    voce(e, 'si', 'Puoi chiedere una verifica prima di partire', R.verifica_10.testo);
  }
  if (s.data_prestazione) {
    const dom = scadenza(s.data_prestazione, R.rimborso_termini.giorni);
    scad(dom, 'Ultimo giorno per chiedere il rimborso alla ASL', 'Entro 60 giorni dalla prestazione, con certificato medico e fattura originali.');
    if (s.data_domanda_rimborso) {
      const pag = scadenza(s.data_domanda_rimborso, R.rimborso_termini.giorni_rimborso);
      scad(pag, 'La ASL deve pagare il rimborso', 'Entro 60 giorni dalla domanda.');
      if (s.esito_aut !== 'negata') verdetto = pag < oggi ? { tono: 'no', titolo: `Il rimborso andava pagato entro il ${lungo(pag)}`, testo: 'Manda un sollecito alla ASL.' } : { tono: 'si', titolo: `La ASL deve rimborsarti entro il ${lungo(pag)}`, testo: R.rimborso_termini.testo };
    } else {
      if (s.esito_aut !== 'negata') verdetto = dom < oggi ? { tono: 'forse', titolo: `I 60 giorni per la domanda sono finiti il ${lungo(dom)}`, testo: 'Si può presentare oltre solo in casi eccezionali e dimostrati: spiega il motivo nella domanda.' } : { tono: 'si', titolo: `Chiedi il rimborso entro il ${lungo(dom)}`, testo: R.rimborso_termini.testo };
      if (!e.documento || e.documento.tipo === 'autorizzazione') e.documento = { tipo: 'rimborso_estero' };
    }
  }
  e.verdetto = verdetto;
  e.passi.push(
    { titolo: 'Prima di partire', testo: 'Fatti prescrivere la cura come in Italia e chiedi alla ASL se serve l\'autorizzazione e quanto rimborsa.' },
    { titolo: 'Al ritorno', testo: R.rimborso_termini.testo },
    { titolo: 'Per informazioni', testo: R.punto_contatto.testo },
  );
}

// ---------- 8 e 9. Rimandi ----------

function ticket(s, e) {
  e.verdetto = { tono: 'forse', titolo: 'Le esenzioni dal ticket sono in «Mi spetta»', testo: 'Per reddito, età, malattie croniche e rare, invalidità, gravidanza: «Mi spetta» controlla i requisiti con le regole e le fonti, e ti dice come chiederle.' };
  e.rimandi.push({ strumento: 'mi-spetta', titolo: 'Mi spetta', testo: 'Esenzioni dal ticket, bonus e prestazioni.' });
}

function attesa(s, e) {
  e.verdetto = { tono: 'forse', titolo: 'I tempi d\'attesa sono in «La visita nei tempi»', testo: 'Tempi massimi per classe di priorità, cosa fare se il CUP non trova posto e la richiesta all\'ASL di farti la visita nei tempi pagando solo il ticket.' };
  e.rimandi.push({ strumento: 'liste-attesa', titolo: 'La visita nei tempi', testo: 'Tempi massimi di visite ed esami e richiesta all\'ASL.' });
}

/**
 * Valuta una situazione di sanità.
 * @param {object} s  s.caso in CASI; le altre chiavi sono le risposte (vedi src/domande.js).
 *                    s.ente (facoltativo): { nome, pec } dell'azienda sanitaria scelta da IndicePA.
 * @param {object} opz { oggi: 'AAAA-MM-GG' }
 * @returns {{caso, verdetto:{tono,titolo,testo}, voci, scadenze, passi, fonti, documento, rimandi, calcolo, sobrio}}
 */
export function valutaSanita(s = {}, opz = {}) {
  const oggi = oggiDi(opz.oggi);
  const e = nuovoEsito(s.caso || null);
  const casi = { cartella, fse, medico, reclamo, danno, dat, estero, ticket, attesa };
  if (!casi[s.caso]) {
    e.verdetto = { tono: 'dato', titolo: 'Scegli la situazione', testo: 'Cartella clinica, Fascicolo sanitario elettronico, medico di famiglia o pediatra, reclamo, danno da cure, consenso informato e DAT, cure all\'estero, ticket, tempi d\'attesa.' };
    return e;
  }
  casi[s.caso](s, e, oggi);
  if (e.voci.some((v) => v.esito === 'dato') && e.verdetto?.tono === 'si' && !e.documento) e.verdetto = { ...e.verdetto, tono: 'dato' };
  e.fonti = unici(e.fonti);
  e.scadenze.sort((a, b) => a.data.localeCompare(b.data));
  return e;
}

// ---------- testo semplice ----------

/** L'esito di valutaSanita in testo semplice, per il server MCP. */
export function testo(esito) {
  if (!esito) return '';
  const righe = [];
  const v = esito.verdetto;
  if (v) righe.push(`${v.titolo}.`, v.testo);
  for (const x of esito.voci || []) righe.push(`- ${x.titolo}: ${x.spiegazione}`);
  if (esito.scadenze?.length) {
    righe.push('Date:');
    for (const s of esito.scadenze) righe.push(`- ${lungo(s.data)}: ${s.titolo}${s.scaduta ? ' (passata)' : ''}. ${s.testo}`);
  }
  if (esito.passi?.length) {
    righe.push('Passi:');
    esito.passi.forEach((p, i) => righe.push(`${i + 1}. ${p.titolo}. ${p.testo}`));
  }
  if (esito.rimandi?.length) {
    righe.push('Vedi anche:');
    for (const r of esito.rimandi) righe.push(`- ${r.titolo} (../${r.strumento}/): ${r.testo}`);
  }
  if (esito.documento) righe.push(`Documento pronto da completare: ${esito.documento.tipo}.`);
  if (esito.fonti?.length) {
    righe.push(`Fonti (verificate il ${lungo(VERIFICATO)}):`);
    for (const f of esito.fonti) righe.push(`- ${f.titolo}: ${f.url}`);
  }
  righe.push('Informazioni sulle regole, non un parere medico o legale. Per un danno da cure serve un avvocato; per le scelte di salute parla con il tuo medico.');
  return righe.join('\n');
}
