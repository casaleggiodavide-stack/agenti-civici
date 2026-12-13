// Regole di «Concorsi pubblici». Funzioni pure, senza DOM: le usano la pagina, i test,
// lo sportello e il server MCP. Ogni requisito, termine e percentuale viene da una norma
// in concorsi/dati/fonti.json (testo vigente letto su Normattiva e Gazzetta Ufficiale il
// 13/12/2026, vedi scripts/concorsi-dati.py).
//
//   valutaConcorsi(situazione, { oggi })   requisiti o passi dopo la prova: voci, scadenze, lettere, fonti
//   requisiti(r)                            i requisiti generali, uno per uno (D.P.R. 487/1994, art. 2)
//   termineTar(data) / termineStraordinario(data)   60 giorni con sospensione feriale / 120 giorni
//   validitaGraduatoria(data, ente)         fino a quando la graduatoria si può scorrere
//   posizioneInGraduatoria(posti, posizione, eccezione)   vincitore, idoneo o oltre il 20%
//   riepilogoBandi(lista, oggi)             conteggi dei bandi aperti di una Regione
//   riquadroPerTe({ regione }, indice)      il riquadro per «Per te»
//   testo(esito)                            l'esito in testo semplice

import DATI from './dati/fonti.js';
import { data, iso, scadenza, oggi as oggiDi, giorniTra } from './comune/date.js';

export const VERIFICATO = DATI.verificato;
const N = DATI.norme;

/** Le fonti: id → { titolo, url }. */
export const FONTI = Object.fromEntries(Object.entries(N).map(([id, n]) => [id, { titolo: n.titolo, url: n.url }]));
export const PAGINE_UFFICIALI = DATI.pagine;

/** Numeri delle norme, con la fonte accanto. */
export const NUMERI = {
  eta_minima: 18, //                 D.P.R. 487/1994, art. 2, c. 1, lett. b)
  riserve_max: 50, //                D.P.R. 487/1994, art. 5, c. 1
  riserva_l68: 50, //                L. 68/1999, art. 7, c. 2 (nei limiti della quota d'obbligo)
  riserva_militari: 30, //           d.lgs. 66/2010, art. 1014, c. 1, lett. a)
  riserva_militari_pl: 20, //        art. 1014, c. 1, lett. b) (polizia locale)
  riserva_militari_difesa: 50, //    art. 1014, c. 1, lett. c) (civili della Difesa)
  preselezione_esonero: 80, //       L. 104/1992, art. 20, c. 2-bis
  dsa_tempo_max: 50, //              D.M. 9/11/2021, art. 5
  preavviso_prove: 15, //            D.P.R. 487/1994, art. 4, c. 6
  riconoscimento_titolo: 15, //      d.lgs. 165/2001, art. 38, c. 3
  idonei_percento: 20, //            d.lgs. 165/2001, art. 35, c. 5-ter
  validita_anni: 2, //               d.lgs. 165/2001, art. 35, c. 5-ter; D.P.R. 487/1994, art. 15, c. 7
  validita_locali: 3, //             TUEL, art. 91, c. 4
  validita_polizia_locale: 4, //     D.L. 144/2026, art. 2, c. 9 (fino al 31/12/2028)
  polizia_locale_fino: '2028-12-31',
  tar_giorni: 60, //                 c.p.a., art. 29
  straordinario_giorni: 120, //      D.P.R. 1199/1971, art. 9
  accesso_silenzio: 30, //           L. 241/1990, art. 25, c. 4
  ricorso_accesso: 30, //            c.p.a., art. 116, c. 1
};

export const CASI = [
  ['partecipare', 'Voglio sapere se posso partecipare a un concorso'],
  ['dopo', 'Ho fatto un concorso e qualcosa non mi torna'],
];

export const CITTADINANZE = [
  ['italiana', 'Italiana'],
  ['ue', 'Di un altro Paese dell\'Unione europea'],
  ['familiare_ue', 'Familiare di un cittadino UE, con diritto di soggiorno'],
  ['lungo_periodo', 'Di un Paese fuori dall\'UE, con permesso UE per soggiornanti di lungo periodo'],
  ['protezione', 'Rifugiato o con protezione sussidiaria'],
  ['altro_permesso', 'Di un Paese fuori dall\'UE, con un altro permesso di soggiorno'],
];

export const TITOLI = [
  ['obbligo', 'Licenza media (scuola dell\'obbligo)'],
  ['diploma', 'Diploma di scuola superiore'],
  ['laurea', 'Laurea triennale'],
  ['magistrale', 'Laurea magistrale o vecchio ordinamento'],
];
const LIVELLO = { obbligo: 0, diploma: 1, laurea: 2, magistrale: 3 };

export const PROBLEMI = [
  ['voto_prova', 'Il voto di una prova non mi convince'],
  ['titoli', 'Mi hanno dato meno punti per i titoli'],
  ['esclusione', 'Mi hanno escluso dal concorso'],
  ['graduatoria', 'La mia posizione in graduatoria non mi torna'],
  ['scorrimento', 'Sono idoneo: mi chiameranno? Fino a quando vale la graduatoria?'],
];

export const ENTI = [
  ['stato', 'Ministero, agenzia o altro ente nazionale'],
  ['regione', 'Regione, ASL, ospedale o ente regionale'],
  ['locale', 'Comune, Provincia, Città metropolitana o Unione di Comuni'],
  ['altro', 'Università, Camera di commercio o altro ente'],
];

export const ECCEZIONI_IDONEI = [
  ['no', 'Nessuna di queste'],
  ['sanita_scuola', 'Sanità, socio-sanitario, personale educativo o scolastico, ricercatori'],
  ['locale_piccolo', 'Regione, Provincia, Camera di commercio o ente locale con non più di 20 posti, oppure Comune sotto i 3.000 abitanti'],
  ['determinato', 'Assunzioni a tempo determinato'],
  ['diritto_pubblico', 'Magistrati, avvocati dello Stato, forze armate e di polizia, diplomatici, prefetti, docenti universitari'],
];

/** I titoli di preferenza a parità di punteggio, nell'ordine di legge (D.P.R. 487/1994, art. 5, c. 4). */
export const PREFERENZE = [
  ['a', 'Medaglia al valor militare o al valor civile, se hai lasciato il servizio'],
  ['b', 'Mutilati e invalidi per servizio, nel settore pubblico o privato'],
  ['c', 'Orfani dei caduti e figli di mutilati, invalidi e inabili per servizio, compresi i figli di sanitari, assistenti sociali e operatori socio-sanitari morti per Covid-19 contratto sul lavoro'],
  ['d', 'Almeno un anno di lodevole servizio, a qualunque titolo, nell\'ente che fa il concorso'],
  ['e', 'Più figli a carico'],
  ['f', 'Invalidi e mutilati civili'],
  ['g', 'Volontari delle Forze armate congedati senza demerito'],
  ['h', 'Atleti dei gruppi sportivi militari e dei corpi civili dello Stato'],
  ['i', 'Periodo di perfezionamento all\'Ufficio per il processo concluso con esito positivo'],
  ['l', 'Tirocinio formativo negli uffici giudiziari concluso con esito positivo'],
  ['m', 'Stage negli uffici giudiziari concluso con esito positivo'],
  ['n', 'Incarichi di collaborazione conferiti da ANPAL Servizi'],
  ['o', 'Genere meno rappresentato nell\'ente, per quella qualifica'],
  ['p', 'Età più giovane'],
];

export const REGIONI = ['Abruzzo', 'Basilicata', 'Calabria', 'Campania', 'Emilia-Romagna', 'Friuli-Venezia Giulia', 'Lazio',
  'Liguria', 'Lombardia', 'Marche', 'Molise', 'Piemonte', 'Puglia', 'Sardegna', 'Sicilia', 'Toscana',
  'Trentino-Alto Adige', 'Umbria', 'Valle d\'Aosta', 'Veneto'];

/** «Valle d'Aosta» → «valle-d-aosta»: il nome del file in dati/r/ (come lo scrive scripts/concorsi-dati.py). */
export function slugRegione(nome) {
  if (!nome) return null;
  if (nome === 'nazionali') return 'nazionali';
  return String(nome).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, ' ').replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
}
export const OPZIONI_REGIONE = [...REGIONI.map((r) => [slugRegione(r), r]), ['nazionali', 'Bandi nazionali o senza una Regione']];
export const nomeRegione = (slug) => OPZIONI_REGIONE.find(([s]) => s === slug)?.[1] || null;

// ---------- utilità ----------

const fonte = (id) => (FONTI[id] ? { id, ...FONTI[id] } : null);
const unici = (lista) => [...new Map(lista.filter(Boolean).map((f) => [f.url + f.titolo, f])).values()];
const lungo = (d) => (d ? data(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
const numeroValido = (x) => (x === undefined || x === null || x === '' || !Number.isFinite(Number(x)) ? null : Number(x));
const voce = (esito, titolo, spiegazione, f, dato) => ({ esito, titolo, spiegazione, fonte: f || null, dato: dato || null });

/** Aggiunge anni «di calendario»: 29 febbraio + 1 anno = 28 febbraio. */
export function aggiungiAnni(d, n) {
  const x = data(d);
  if (!x) return null;
  const anno = x.getUTCFullYear() + n, mese = x.getUTCMonth();
  const ultimo = new Date(Date.UTC(anno, mese + 1, 0, 12)).getUTCDate();
  return new Date(Date.UTC(anno, mese, Math.min(x.getUTCDate(), ultimo), 12));
}

// ---------- i termini ----------

/**
 * Ricorso al TAR: 60 giorni (c.p.a. art. 29), sospesi dal 1° al 31 agosto (L. 742/1969),
 * con slittamento se la scadenza cade di sabato o in un festivo (c.p.a. art. 52, c. 3 e 5).
 */
export function termineTar(inizio) {
  if (!data(inizio)) return null;
  const n = NUMERI.tar_giorni;
  const conTutto = scadenza(inizio, n, { feriale: true, slitta: true, sabato: true });
  const soloFeriale = scadenza(inizio, n, { feriale: true });
  const semplice = scadenza(inizio, n);
  return { scadenza: iso(conTutto), sospesa: iso(soloFeriale) !== iso(semplice), slittata: iso(soloFeriale) !== iso(conTutto) };
}

/**
 * Ricorso straordinario al Presidente della Repubblica: 120 giorni (D.P.R. 1199/1971, art. 9).
 * È un rimedio amministrativo: niente sospensione feriale; se l'ultimo giorno è festivo
 * passa al primo giorno non festivo (regola generale, art. 2963 c.c.).
 */
export function termineStraordinario(inizio) {
  if (!data(inizio)) return null;
  return iso(scadenza(inizio, NUMERI.straordinario_giorni, { slitta: true }));
}

/** Accesso agli atti: silenzio dopo 30 giorni (L. 241/1990, art. 25, c. 4), poi 30 giorni per il TAR (c.p.a. art. 116). */
export function terminiAccesso(inviata) {
  if (!data(inviata)) return null;
  const silenzio = iso(scadenza(inviata, NUMERI.accesso_silenzio));
  return { silenzio, ricorso: iso(scadenza(silenzio, NUMERI.ricorso_accesso, { feriale: true, slitta: true, sabato: true })) };
}

/**
 * Fino a quando vale la graduatoria.
 * @param {string} dataGraduatoria  data di approvazione (enti locali: di pubblicazione)
 * @param {string} ente  'stato' | 'regione' | 'locale' | 'altro'
 * @param {boolean} poliziaLocale  concorso per la polizia locale (4 anni, deroga fino al 31/12/2028)
 */
export function validitaGraduatoria(dataGraduatoria, ente, poliziaLocale = false) {
  if (!data(dataGraduatoria) || !ente) return null;
  const locale = ente === 'locale';
  const anni = locale ? (poliziaLocale ? NUMERI.validita_polizia_locale : NUMERI.validita_locali) : NUMERI.validita_anni;
  return {
    anni,
    scadenza: iso(aggiungiAnni(dataGraduatoria, anni)),
    fonte: locale ? fonte('tuel_graduatorie') : fonte('graduatorie_165'),
    nota: locale
      ? (poliziaLocale ? 'Per la polizia locale la legge porta la validità a quattro anni fino al 31 dicembre 2028: dal 2029 torna la regola dei tre anni.' : 'Per Comuni, Province e Città metropolitane la validità è di tre anni dalla pubblicazione.')
      : ente === 'regione' ? 'Una legge regionale può prevedere una validità più breve: controlla la delibera che approva la graduatoria.' : 'Due anni dall\'approvazione della graduatoria.',
  };
}

/**
 * Vincitore, idoneo o oltre il limite: senza contare riserve e preferenze, che cambiano l'ordine.
 * Gli idonei sono al massimo il 20% dei posti messi a concorso (d.lgs. 165/2001, art. 35, c. 5-ter),
 * arrotondato per difetto perché la norma dice «non superiore».
 */
export function posizioneInGraduatoria(posti, posizione, eccezione = 'no') {
  const p = numeroValido(posti), pos = numeroValido(posizione);
  if (!p || p < 1 || !pos || pos < 1) return null;
  const senzaLimite = eccezione && eccezione !== 'no' && eccezione !== 'non_so';
  const idonei = senzaLimite ? null : Math.floor((p * NUMERI.idonei_percento) / 100);
  let esito;
  if (pos <= p) esito = 'vincitore';
  else if (senzaLimite) esito = 'idoneo_senza_limite';
  else if (pos <= p + idonei) esito = 'idoneo';
  else esito = 'oltre';
  return { posti: p, posizione: pos, idonei, ultimoIdoneo: idonei === null ? null : p + idonei, esito, eccezioneDaVerificare: eccezione === 'non_so' };
}

// ---------- parte 1: posso partecipare? ----------

/** I requisiti generali, uno per uno. Ogni voce: { esito: si|forse|no|dato, titolo, spiegazione, fonte, dato }. */
export function requisiti(r = {}) {
  const v = [];
  const straniero = r.cittadinanza && r.cittadinanza !== 'italiana';

  // cittadinanza
  if (!r.cittadinanza) v.push(voce('dato', 'Cittadinanza', 'Dimmi la tua cittadinanza: cambia i posti a cui puoi accedere.', fonte('stranieri'), 'cittadinanza'));
  else if (r.cittadinanza === 'italiana') v.push(voce('si', 'Cittadinanza italiana', 'Puoi accedere a tutti i posti.', fonte('requisiti')));
  else if (r.cittadinanza === 'altro_permesso') v.push(voce('no', 'Cittadinanza e permesso di soggiorno', 'La legge apre i concorsi ai cittadini UE e ai loro familiari, a chi ha il permesso UE per soggiornanti di lungo periodo e a rifugiati e titolari di protezione sussidiaria. Con un altro permesso la regola generale non lo prevede: controlla se il bando ammette eccezioni.', fonte('stranieri'), 'cittadinanza'));
  else v.push(voce('forse', 'Cittadinanza', 'Puoi partecipare, ma non ai posti riservati ai cittadini italiani: dirigenti, vertici degli uffici, magistrati, avvocati dello Stato e i ruoli di Presidenza del Consiglio e dei ministeri di Esteri, Interno, Giustizia, Difesa e Finanze. Il bando lo dice.', fonte('solo_italiani')));

  // età
  const eta = numeroValido(r.eta);
  if (eta === null) v.push(voce('dato', 'Età', 'Serve la tua età: devi essere maggiorenne.', fonte('requisiti'), 'eta'));
  else if (eta < NUMERI.eta_minima) v.push(voce('no', 'Età', `Hai ${eta} anni: serve la maggiore età alla scadenza del bando.`, fonte('requisiti'), 'eta'));
  else v.push(voce('si', 'Età', 'Sei maggiorenne. Non ci sono limiti massimi, salvo quelli che un ente fissa per la natura del servizio (per esempio forze di polizia): li trovi nel bando.', fonte('requisiti')));

  // titolo di studio
  if (!r.titolo_richiesto || !r.titolo) {
    v.push(voce('dato', 'Titolo di studio', 'Dimmi quale titolo chiede il bando e quale hai tu.', fonte('requisiti'), !r.titolo_richiesto ? 'titolo_richiesto' : 'titolo'));
  } else if (r.titolo === 'in_corso') {
    v.push(voce('forse', 'Titolo di studio', 'Lo stai per prendere: conta solo se lo hai entro la scadenza del bando. I requisiti servono a quella data e alla firma del contratto.', fonte('requisiti'), 'titolo'));
  } else if (LIVELLO[r.titolo] >= LIVELLO[r.titolo_richiesto]) {
    v.push(voce('si', 'Titolo di studio', 'Il tuo titolo è almeno quello richiesto. Se il bando chiede una classe di laurea o un\'abilitazione precise, controlla che siano le tue.', fonte('requisiti')));
  } else {
    v.push(voce('no', 'Titolo di studio', 'Il titolo richiesto dal bando è più alto del tuo.', fonte('requisiti'), 'titolo'));
  }
  if (r.titolo_estero === true) v.push(voce('forse', 'Titolo preso all\'estero', `Sei ammesso con riserva. Se vinci, devi chiedere il riconoscimento al Ministero dell'università o dell'istruzione entro ${NUMERI.riconoscimento_titolo} giorni dalla graduatoria finale, a pena di decadenza.`, fonte('stranieri')));

  // diritti civili e politici
  if (r.diritti_politici === false) v.push(voce('no', 'Diritti civili e politici', straniero && r.cittadinanza !== 'protezione' ? 'Servono i diritti civili e politici nel tuo Paese di cittadinanza.' : 'Chi è escluso dall\'elettorato politico attivo non può essere assunto da una pubblica amministrazione.', fonte('requisiti'), 'diritti_politici'));
  else if (r.diritti_politici === true) v.push(voce('si', 'Diritti civili e politici', straniero && r.cittadinanza !== 'protezione' ? 'Contano quelli nel tuo Paese di cittadinanza.' : 'Ne godi: nella domanda indichi il Comune nelle cui liste elettorali sei iscritto.', fonte('requisiti')));
  else v.push(voce('dato', 'Diritti civili e politici', 'Sei iscritto nelle liste elettorali (o, se sei straniero, godi dei diritti nel tuo Paese)?', fonte('requisiti'), 'diritti_politici'));

  // licenziamenti e decadenze
  if (r.licenziato === true) v.push(voce('no', 'Precedenti impieghi pubblici', 'Chi è stato destituito, dispensato o licenziato da una pubblica amministrazione per scarso rendimento o per motivi disciplinari, o dichiarato decaduto per documenti falsi, non può essere assunto.', fonte('requisiti'), 'licenziato'));
  else if (r.licenziato === false) v.push(voce('si', 'Precedenti impieghi pubblici', 'Nessun licenziamento o decadenza da dichiarare.', fonte('requisiti')));
  else v.push(voce('dato', 'Precedenti impieghi pubblici', 'Sei mai stato licenziato, destituito o dichiarato decaduto da una pubblica amministrazione?', fonte('requisiti'), 'licenziato'));

  // condanne
  if (r.condanne === 'definitiva') v.push(voce('forse', 'Condanne', 'Escludono solo le condanne definitive per reati che impediscono l\'assunzione in una pubblica amministrazione. Va dichiarata nella domanda: decide l\'ente, guardando il reato.', fonte('requisiti')));
  else if (r.condanne === 'in_corso') v.push(voce('forse', 'Procedimenti penali', 'Un procedimento in corso o un precedente iscritto nel casellario non ti esclude da solo: va dichiarato nella domanda, con la data del provvedimento e l\'autorità giudiziaria.', fonte('inpa_registrazione')));
  else if (r.condanne === 'no') v.push(voce('si', 'Condanne', 'Niente da dichiarare.', fonte('requisiti')));
  else v.push(voce('dato', 'Condanne', 'Hai condanne o procedimenti penali? Vanno dichiarati nella domanda.', fonte('requisiti'), 'condanne'));

  // inPA
  if (r.spid === false) v.push(voce('forse', 'Identità digitale', 'Ai concorsi si partecipa solo dal portale inPA, e ci si registra solo con SPID, CIE o CNS. Chiedine una prima della scadenza del bando.', fonte('inpa_registrazione'), 'spid'));
  else if (r.spid === true) v.push(voce('si', 'Identità digitale', 'Con SPID, CIE o CNS ti registri gratis su inPA e compili il curriculum, che vale come dichiarazione sostitutiva.', fonte('inpa_registrazione')));
  else v.push(voce('dato', 'Identità digitale', 'Hai SPID, CIE o CNS? Senza, non ti registri su inPA.', fonte('inpa_registrazione'), 'spid'));
  if (r.pec === false) v.push(voce('forse', 'PEC o domicilio digitale', 'Nella registrazione indichi una PEC o un domicilio digitale a tuo nome: lì arrivano le comunicazioni, anche quella dell\'assunzione. Puoi attivarne uno prima di candidarti.', fonte('portale'), 'pec'));
  else if (r.pec === true) v.push(voce('si', 'PEC o domicilio digitale', 'Le comunicazioni del concorso arrivano lì e nella tua area del portale.', fonte('portale')));

  return v;
}

/** Aiuti e riserve: disabilità, DSA, collocamento mirato, volontari delle Forze armate, preferenze. */
export function aiuti(r = {}) {
  const v = [];
  if (r.disabilita === 'disabilita' || r.disabilita === 'disabilita80') {
    v.push(voce('si', 'Ausili e tempi aggiuntivi', 'Nella domanda scrivi quali ausili ti servono e se ti servono tempi aggiuntivi. Le misure le stabilisce la commissione.', fonte('disabilita')));
    if (r.disabilita === 'disabilita80') v.push(voce('si', 'Niente preselezione', `Con un'invalidità pari o superiore all'${NUMERI.preselezione_esonero}% non sostieni la prova preselettiva, se c'è.`, fonte('disabilita')));
  }
  if (r.disabilita === 'dsa') {
    v.push(voce('si', 'Disturbi specifici di apprendimento (DSA)', `Puoi chiedere strumenti compensativi (videoscrittura con correttore, dettatore, lettura vocale, calcolatrice), tempi più lunghi fino al ${NUMERI.dsa_tempo_max}% e, con disgrafia e disortografia gravi, un colloquio orale al posto dello scritto. Lo chiedi nella domanda, con la dichiarazione della commissione medico-legale dell'ASL o di una struttura pubblica; decide la commissione. Il bando deve prevederlo.`, fonte('dm_dsa')));
  }
  if ((r.disabilita === 'disabilita' || r.disabilita === 'disabilita80') && r.collocamento_mirato === true) {
    v.push(voce('si', 'Riserva per le persone con disabilità', `Se sei iscritto negli elenchi del collocamento mirato puoi avere un posto riservato, fino al ${NUMERI.riserva_l68}% dei posti, nei limiti della quota d'obbligo dell'ente. Devi essere disoccupato alla scadenza del bando e all'assunzione.`, fonte('l68')));
  } else if ((r.disabilita === 'disabilita' || r.disabilita === 'disabilita80') && r.collocamento_mirato === false) {
    v.push(voce('forse', 'Riserva per le persone con disabilità', 'La riserva dei posti vale per chi è iscritto negli elenchi del collocamento mirato (legge 68/1999) al centro per l\'impiego.', fonte('l68'), 'collocamento_mirato'));
  }
  if (r.militare === true) {
    v.push(voce('si', 'Riserva per i volontari delle Forze armate', `Ai volontari in ferma breve o prefissata congedati senza demerito, o in servizio permanente, è riservato il ${NUMERI.riserva_militari}% dei posti non dirigenziali (${NUMERI.riserva_militari_pl}% nella polizia locale, ${NUMERI.riserva_militari_difesa}% nel personale civile della Difesa). Non vale per forze di polizia e Vigili del fuoco.`, fonte('militari')));
  }
  if (r.militare === true || r.collocamento_mirato === true) {
    v.push(voce('forse', 'Il tetto delle riserve', `Tutte le riserve insieme non superano la metà dei posti. Se hai più titoli, prima conta la legge 68/1999, poi quella dei volontari.`, fonte('riserve_preferenze')));
  }
  const figli = numeroValido(r.figli);
  const pref = [];
  if (r.servizio_ente === true) pref.push('d) un anno di lodevole servizio nell\'ente');
  if (figli && figli > 0) pref.push(`e) ${figli === 1 ? 'un figlio' : `${figli} figli`} a carico`);
  if (r.disabilita === 'disabilita' || r.disabilita === 'disabilita80') pref.push('f) invalidità civile, se riconosciuta');
  if (r.militare === true) pref.push('g) volontario delle Forze armate congedato senza demerito');
  if (pref.length) v.push(voce('si', 'Titoli di preferenza', `A parità di punteggio contano, nell'ordine di legge: ${pref.join('; ')}. Dichiarali nella domanda: dopo l'orale l'ente fissa un termine perentorio per mandare i documenti.`, fonte('riserve_preferenze')));
  return v;
}

// ---------- parte 2: ho fatto il concorso ----------

function dopoIlConcorso(r, o, e) {
  const aggiungi = (d, titolo, testo) => {
    if (!d) return;
    const x = data(d);
    e.scadenze.push({ data: iso(x), titolo, testo, scaduta: x < o, giorniMancanti: Math.max(0, giorniTra(o, x)) });
  };
  const p = r.problema;
  if (!p) {
    e.voci.push(voce('dato', 'Cosa è successo', 'Scegli cosa non ti torna: voto, titoli, esclusione, graduatoria o scorrimento.', null, 'problema'));
    return;
  }
  e.fonti.push(fonte('graduatoria'));

  // l'accesso agli atti: prima di tutto, vedere la prova e i verbali
  if (p !== 'scorrimento') {
    if (r.verbali_visti !== true) {
      e.voci.push(voce('forse', 'Prima guarda le carte', 'Hai diritto di vedere e copiare la tua prova, le schede di valutazione e i verbali della commissione, dove alla prima riunione sono scritti i criteri dei punteggi. Per gli atti degli altri candidati l\'ente avvisa i controinteressati con un avviso sul portale inPA.', fonte('trasparenza'), r.verbali_visti === undefined ? 'verbali_visti' : null));
      e.documenti.push('accesso');
      e.passi.push({ titolo: 'Chiedi gli atti', testo: 'Manda la richiesta di accesso qui sotto per PEC all\'ente che ha bandito il concorso. Per ogni altro atto pubblico c\'è anche lo strumento Chiedo gli atti.', link: '../chiedo-gli-atti/' });
      e.fonti.push(fonte('accesso'), fonte('trasparenza'));
    }
    const acc = terminiAccesso(r.data_accesso);
    if (acc) {
      aggiungi(acc.silenzio, 'Silenzio sulla richiesta di accesso', 'Se l\'ente non risponde entro 30 giorni la richiesta si intende respinta. Puoi chiedere il riesame al difensore civico (Comuni, Province, Regioni) o alla Commissione per l\'accesso (uffici dello Stato), oppure fare ricorso al TAR.');
      aggiungi(acc.ricorso, 'Ricorso al TAR sull\'accesso', 'Trenta giorni dal silenzio o dal rifiuto, con la sospensione di agosto. Se l\'ente risponde prima, il termine parte dalla risposta.');
      e.fonti.push(fonte('ricorso_accesso'));
    }
  }

  if (p === 'titoli') {
    e.documenti.push('correzione');
    const dati = numeroValido(r.punti_attribuiti), attesi = numeroValido(r.punti_attesi);
    if (dati !== null && attesi !== null) {
      const diff = Math.round((attesi - dati) * 100) / 100;
      e.calcolo = { righe: [`Punti dati per i titoli: ${dati.toLocaleString('it-IT')}`, `Punti che ti aspetti secondo il bando: ${attesi.toLocaleString('it-IT')}`, `Differenza: ${diff.toLocaleString('it-IT')}`] };
      e.voci.push(diff > 0
        ? voce('forse', 'La differenza sui titoli', `Ti mancano ${diff.toLocaleString('it-IT')} punti rispetto alla tabella del bando. Chiedi la correzione citando la voce del bando e il documento che avevi dichiarato.`, fonte('graduatoria'))
        : voce('si', 'La differenza sui titoli', 'I punti dati sono almeno quelli che ti aspetti: controlla la tabella dei titoli del bando prima di scrivere.', fonte('graduatoria')));
    }
    e.passi.push({ titolo: 'Chiedi la correzione', testo: 'Con la lettera qui sotto chiedi all\'ente di riesaminare il punteggio dei titoli. È una richiesta di autotutela: l\'ente non è obbligato a rispondere e la richiesta non ferma i termini del ricorso.' });
  }
  if (p === 'voto_prova') e.passi.push({ titolo: 'Confronta voto e criteri', testo: 'Con la prova e i verbali in mano controlla se il voto segue i criteri fissati dalla commissione. Sul merito tecnico del giudizio il giudice entra poco: conta se i criteri sono stati rispettati e se il voto è motivato.' });
  if (p === 'esclusione') e.passi.push({ titolo: 'Leggi il motivo dell\'esclusione', testo: 'L\'esclusione va motivata. Se dipende da un requisito che avevi, scrivilo subito all\'ente con i documenti: l\'esclusione si contesta dal giorno in cui ti è stata comunicata, senza aspettare la graduatoria.' });
  if (p === 'graduatoria') e.passi.push({ titolo: 'Controlla riserve e preferenze', testo: 'A parità di punti contano i titoli di preferenza nell\'ordine di legge; le riserve si applicano dopo, sulla graduatoria finale. Le tre graduatorie (di merito, con i titoli, finale con le riserve) sono pubblicate insieme sul portale inPA.' });

  // i ricorsi
  if (p !== 'scorrimento' || r.data_conoscenza) {
    if (!r.data_conoscenza) {
      e.voci.push(voce('dato', 'Da quando contano i termini', p === 'graduatoria' ? 'Serve la data di pubblicazione della graduatoria sul portale inPA: da lì partono i termini per il ricorso.' : 'Serve la data in cui ti è stato comunicato l\'esito o l\'esclusione.', fonte('graduatoria'), 'data_conoscenza'));
    } else {
      const t = termineTar(r.data_conoscenza);
      const s = termineStraordinario(r.data_conoscenza);
      aggiungi(t.scadenza, 'Ricorso al TAR', `Sessanta giorni dal ${lungo(r.data_conoscenza)}${t.sospesa ? ', senza contare i giorni di agosto' : ''}${t.slittata ? ', spostata al primo giorno non festivo' : ''}. Il ricorso va notificato all'ente e ad almeno un controinteressato. Serve un avvocato.`);
      aggiungi(s, 'Ricorso straordinario al Presidente della Repubblica', `Centoventi giorni dal ${lungo(r.data_conoscenza)}, in alternativa al TAR: o l'uno o l'altro. Solo per motivi di legittimità; decide il Presidente della Repubblica su parere del Consiglio di Stato.`);
      e.fonti.push(fonte('tar'), fonte('feriale'), fonte('scadenza_festiva'), fonte('straordinario'), fonte('calcolo_termini'));
    }
  }

  // scorrimento e validità
  if (p === 'scorrimento' || p === 'graduatoria') {
    const val = validitaGraduatoria(r.data_graduatoria, r.ente_tipo, r.polizia_locale === true);
    if (val) {
      aggiungi(val.scadenza, 'Fine della validità della graduatoria', `${val.nota} Entro questa data l'ente può chiamare gli idonei, anche cedendoli ad altri enti; conta il giorno in cui li individua, non la firma del contratto.`);
      e.fonti.push(val.fonte, fonte('graduatorie_165'));
    } else if (p === 'scorrimento') {
      e.voci.push(voce('dato', 'Validità della graduatoria', 'Servono il tipo di ente e la data della graduatoria.', fonte('graduatorie_165'), !r.ente_tipo ? 'ente_tipo' : 'data_graduatoria'));
    }
    const pos = posizioneInGraduatoria(r.posti, r.posizione, r.eccezione_idonei);
    if (pos) {
      e.calcolo = { righe: [`Posti messi a concorso: ${pos.posti}`, `La tua posizione: ${pos.posizione}`, pos.idonei === null ? 'Idonei: senza il limite del 20%' : `Idonei al massimo: ${pos.idonei} (il 20% di ${pos.posti}, per difetto), fino alla posizione ${pos.ultimoIdoneo}`] };
      const T = {
        vincitore: voce('si', 'Sei tra i vincitori', 'La tua posizione è entro il numero dei posti, prima di riserve e preferenze: controlla la graduatoria finale, dove le riserve possono spostare qualcuno.', fonte('graduatorie_165')),
        idoneo: voce('forse', 'Sei tra gli idonei', `Sei dopo l'ultimo vincitore ma entro il ${NUMERI.idonei_percento}% dei posti: l'ente può chiamarti scorrendo la graduatoria finché è valida, se ha posti autorizzati. Non è un obbligo.`, fonte('graduatorie_165')),
        idoneo_senza_limite: voce('forse', 'Sei tra gli idonei', 'Per questo tipo di concorso la legge non fissa il limite del 20%: l\'ente può scorrere la graduatoria finché è valida, se ha posti autorizzati.', fonte('graduatorie_165')),
        oltre: voce('no', 'Oltre il numero degli idonei', `Sei dopo la posizione ${pos.ultimoIdoneo}: la legge considera idonei al massimo il ${NUMERI.idonei_percento}% dei posti messi a concorso, salvo le eccezioni (sanità, scuola, piccoli enti locali, tempo determinato). Controlla nel bando se rientri in un'eccezione.`, fonte('graduatorie_165'), 'eccezione_idonei'),
      };
      e.voci.push(T[pos.esito]);
      if (pos.eccezioneDaVerificare) e.voci.push(voce('dato', 'Eccezioni al limite del 20%', 'Ho applicato il limite del 20%: se il concorso rientra in un\'eccezione il limite non vale. Lo dice il bando.', fonte('graduatorie_165'), 'eccezione_idonei'));
    } else if (p === 'scorrimento') {
      e.voci.push(voce('dato', 'La tua posizione', 'Con i posti messi a concorso e la tua posizione conto se sei tra i vincitori o gli idonei.', fonte('graduatorie_165'), !numeroValido(r.posti) ? 'posti' : 'posizione'));
    }
  }
}

// ---------- la funzione principale ----------

/**
 * Valuta una situazione.
 * @param {object} r  r.caso: 'partecipare' | 'dopo'; le altre chiavi sono le risposte di src/domande.js
 * @param {object} opz { oggi: 'AAAA-MM-GG' }
 * @returns {{caso, verdetto:{tono,titolo,testo}, voci, aiuti, scadenze, passi, documenti, fonti, calcolo, preferenze}}
 */
export function valutaConcorsi(r = {}, opz = {}) {
  const o = oggiDi(opz.oggi);
  const e = { caso: r.caso || null, verdetto: null, voci: [], aiuti: [], scadenze: [], passi: [], documenti: [], fonti: [], calcolo: null, preferenze: PREFERENZE, regione: r.regione || null };

  if (r.caso === 'partecipare') {
    e.voci = requisiti(r);
    e.aiuti = aiuti(r);
    if (r.bando_chiusura && data(r.bando_chiusura)) {
      const d = data(r.bando_chiusura);
      if (d < o) e.voci.push(voce('no', 'Scadenza del bando', `Il termine per la domanda è passato il ${lungo(r.bando_chiusura)}.`, fonte('inpa_registrazione'), 'bando_chiusura'));
      else e.scadenze.push({ data: iso(d), titolo: 'Scadenza della domanda su inPA', testo: 'I requisiti devono esserci entro questa data. Non aspettare l\'ultimo giorno: il portale chiede la registrazione con l\'identità digitale e il curriculum completo.', scaduta: false, giorniMancanti: giorniTra(o, d) });
    }
    const no = e.voci.filter((x) => x.esito === 'no'), dato = e.voci.filter((x) => x.esito === 'dato'), forse = e.voci.filter((x) => x.esito === 'forse');
    if (no.length) e.verdetto = { tono: 'no', titolo: 'Con queste risposte manca un requisito', testo: `${no.map((x) => x.titolo).join(', ')}: leggi sotto. Se una risposta non è esatta, correggila.` };
    else if (dato.length) e.verdetto = { tono: 'dato', titolo: 'Servono altri dati', testo: `Mi mancano: ${dato.map((x) => x.titolo.toLowerCase()).join(', ')}.` };
    else if (forse.length) e.verdetto = { tono: 'forse', titolo: 'Hai i requisiti generali, con qualcosa da controllare', testo: `${forse.map((x) => x.titolo).join(', ')}: leggi sotto. Il bando può chiedere altri requisiti per il profilo.` };
    else e.verdetto = { tono: 'si', titolo: 'Hai i requisiti generali', testo: 'Il bando può chiedere altri requisiti per il profilo (titolo preciso, abilitazione, patente, esperienza): leggilo tutto prima di candidarti.' };
    e.passi.push(
      { titolo: 'Registrati su inPA', testo: 'Entra con SPID, CIE o CNS e compila il curriculum: vale come dichiarazione sostitutiva, quindi scrivi solo cose vere e verificabili.', link: 'https://www.inpa.gov.it/' },
      { titolo: 'Trova il bando', testo: 'Cerca sul portale inPA, che dal 2022 raccoglie i bandi delle amministrazioni centrali e poi di Regioni ed enti locali. Molti bandi escono anche nella Gazzetta Ufficiale, 4ª serie speciale Concorsi.', link: 'https://www.inpa.gov.it/bandi-e-avvisi/' },
      { titolo: 'Dichiara tutto nella domanda', testo: 'Titoli di preferenza e di riserva, ausili e tempi aggiuntivi, eventuali procedimenti penali: quello che non scrivi nella domanda poi non si può aggiungere.' },
      { titolo: 'Segui il portale', testo: `Calendario, luoghi e risultati delle prove arrivano nella tua area di inPA, almeno ${NUMERI.preavviso_prove} giorni prima della prova.` },
    );
    e.fonti.push(...e.voci.map((x) => x.fonte), ...e.aiuti.map((x) => x.fonte), fonte('inpa_registrazione'), fonte('riserve_preferenze'));
  } else if (r.caso === 'dopo') {
    dopoIlConcorso(r, o, e);
    const no = e.voci.find((x) => x.esito === 'no');
    const prima = e.scadenze.filter((s) => !s.scaduta).sort((a, b) => a.data.localeCompare(b.data))[0];
    const tar = e.scadenze.find((s) => s.titolo === 'Ricorso al TAR');
    if (!r.problema) e.verdetto = { tono: 'dato', titolo: 'Dimmi cosa non ti torna', testo: 'Voto, titoli, esclusione, graduatoria o scorrimento: per ognuno ci sono passi e termini diversi.' };
    else if (tar?.scaduta && !e.scadenze.find((s) => s.titolo.startsWith('Ricorso straordinario') && !s.scaduta)) e.verdetto = { tono: 'no', titolo: 'I termini per il ricorso sono passati', testo: `Il ricorso al TAR scadeva il ${lungo(tar.data)} e quello straordinario dopo 120 giorni. Puoi ancora chiedere atti e correzioni all'ente, ma l'ente non è obbligato a cambiare la decisione.` };
    else if (tar && !tar.scaduta) e.verdetto = { tono: 'forse', titolo: `Per il ricorso al TAR hai tempo fino al ${lungo(tar.data)}`, testo: 'In alternativa, ricorso straordinario al Presidente della Repubblica entro 120 giorni. Le richieste all\'ente non fermano questi termini: muoviti in parallelo.' };
    else if (tar?.scaduta) e.verdetto = { tono: 'forse', titolo: 'Il termine per il TAR è passato', testo: `Resta il ricorso straordinario al Presidente della Repubblica entro il ${lungo(e.scadenze.find((s) => s.titolo.startsWith('Ricorso straordinario')).data)}.` };
    else if (no) e.verdetto = { tono: 'no', titolo: no.titolo, testo: no.spiegazione };
    else if (prima) e.verdetto = { tono: 'si', titolo: `${prima.titolo}: ${lungo(prima.data)}`, testo: prima.testo };
    else e.verdetto = { tono: 'dato', titolo: 'Servono altri dati', testo: (e.voci.find((x) => x.esito === 'dato') || {}).spiegazione || 'Completa le date per calcolare i termini.' };
    e.fonti.push(...e.voci.map((x) => x.fonte));
  } else {
    e.verdetto = { tono: 'neutro', titolo: 'Scegli da dove partire', testo: 'Vuoi sapere se puoi partecipare a un concorso, oppure lo hai già fatto e qualcosa non ti torna?' };
  }
  e.scadenze.sort((a, b) => a.data.localeCompare(b.data));
  e.fonti = unici(e.fonti);
  return e;
}

// ---------- i bandi aperti (dati preparati da scripts/concorsi-dati.py) ----------

/** Bandi ancora aperti a una data, ordinati per chiusura; conteggi di bandi e posti. */
export function riepilogoBandi(lista = [], oggi) {
  const o = iso(oggiDi(oggi));
  const aperti = lista.filter((b) => b.chiusura && b.chiusura >= o).sort((a, b) => a.chiusura.localeCompare(b.chiusura) || String(a.ente).localeCompare(String(b.ente)));
  const settimana = iso(scadenza(o, 7));
  return { aperti, bandi: aperti.length, posti: aperti.reduce((s, b) => s + (b.posti || 0), 0), inScadenza: aperti.filter((b) => b.chiusura <= settimana).length };
}

/** Filtra per parole (ente o titolo, senza accenti) e ordina per chiave: chiusura, posti, ente. */
export function filtraBandi(lista = [], { cerca = '', ordine = 'chiusura', verso = 1 } = {}) {
  const n = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const parole = n(cerca).split(/\s+/).filter(Boolean);
  const out = lista.filter((b) => parole.every((p) => n(`${b.ente} ${b.titolo}`).includes(p)));
  const val = (b) => (ordine === 'posti' ? b.posti ?? -1 : ordine === 'ente' ? n(b.ente) : b[ordine] || '');
  return out.sort((a, b) => (val(a) < val(b) ? -1 : val(a) > val(b) ? 1 : 0) * verso);
}

// ---------- «Per te» ----------

/**
 * Il riquadro per «Per te» (gruppo «diritti»): i bandi aperti su inPA nella Regione di residenza.
 * @param {{regione: string}} luogo  nome della Regione (come in per-te/dati/comuni.json)
 * @param {object} indice  il contenuto di concorsi/dati/regioni.json
 */
export function riquadroPerTe({ regione } = {}, indice = null) {
  const slug = slugRegione(regione === 'Trentino-Alto Adige/Südtirol' ? 'Trentino-Alto Adige' : regione);
  const nome = nomeRegione(slug);
  const c = nome && indice?.regioni?.[nome];
  if (!c) return null;
  const naz = indice.regioni.nazionali;
  return {
    id: 'concorsi', gruppo: 'diritti', etichetta: 'Concorsi pubblici',
    titolo: c.bandi ? `${c.bandi.toLocaleString('it-IT')} concorsi aperti in ${nome}` : `Nessun concorso aperto in ${nome} sul portale inPA`,
    testo: [c.posti ? `Per ${c.posti.toLocaleString('it-IT')} posti in tutto, secondo il portale inPA al ${lungo(indice.aggiornato)}.` : '', naz?.bandi ? `Altri ${naz.bandi.toLocaleString('it-IT')} bandi sono nazionali.` : '', 'Ci si candida solo dal portale, con SPID, CIE o CNS.'].filter(Boolean).join(' '),
    tono: null,
    azioni: [{ strumento: 'concorsi', ancora: `regione=${slug}`, testo: 'Concorsi pubblici' }, { href: 'https://www.inpa.gov.it/bandi-e-avvisi/', testo: 'Il portale inPA' }],
    fonte: 'Portale del reclutamento inPA, Dipartimento della Funzione pubblica (CC BY 3.0 IT)',
  };
}

// ---------- testo semplice ----------

/** L'esito in testo semplice (per il server MCP e per copiarlo). */
export function testo(esito) {
  if (!esito) return '';
  const righe = [];
  const v = esito.verdetto;
  if (v) righe.push(`${v.titolo}.`, v.testo);
  const segno = { si: 'sì', no: 'no', forse: 'da controllare', dato: 'serve un dato' };
  for (const x of esito.voci || []) righe.push(`- ${x.titolo} (${segno[x.esito] || x.esito}): ${x.spiegazione}`);
  if (esito.aiuti?.length) {
    righe.push('Aiuti, riserve e preferenze:');
    for (const x of esito.aiuti) righe.push(`- ${x.titolo}: ${x.spiegazione}`);
  }
  if (esito.calcolo?.righe) righe.push(...esito.calcolo.righe.map((x) => `Calcolo: ${x}`));
  if (esito.scadenze?.length) {
    righe.push('Scadenze:');
    for (const s of esito.scadenze) righe.push(`- ${lungo(s.data)}: ${s.titolo}${s.scaduta ? ' (passata)' : ''}. ${s.testo}`);
  }
  if (esito.passi?.length) {
    righe.push('Passi:');
    esito.passi.forEach((p, i) => righe.push(`${i + 1}. ${p.titolo}. ${p.testo}${p.link ? ` (${p.link})` : ''}`));
  }
  if (esito.documenti?.length) righe.push(`Lettere pronte nello strumento: ${esito.documenti.map((d) => (d === 'accesso' ? 'richiesta di accesso agli atti del concorso' : 'richiesta di correzione del punteggio dei titoli')).join('; ')}.`);
  if (esito.fonti?.length) {
    righe.push(`Fonti (verificate il ${lungo(VERIFICATO)}):`);
    for (const f of esito.fonti) righe.push(`- ${f.titolo}: ${f.url}`);
  }
  righe.push('Informazioni sulle regole, non un parere legale: decidono l\'ente, la commissione o il giudice. Per un ricorso al TAR serve un avvocato.');
  return righe.join('\n');
}
