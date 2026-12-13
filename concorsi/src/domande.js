// Le domande di «Concorsi pubblici». Compaiono solo quelle che servono per la parte scelta.
// I dati per le lettere (sezione «tuoi») restano nel browser e non entrano mai nell'indirizzo.

import { CASI, CITTADINANZE, TITOLI, PROBLEMI, ENTI, ECCEZIONI_IDONEI, OPZIONI_REGIONE } from './regole.js';

export const SEZIONI = [
  { id: 'cosa', titolo: 'Da dove parti' },
  { id: 'requisiti', titolo: 'I requisiti', aiuto: 'Valgono alla scadenza del bando e alla firma del contratto.' },
  { id: 'aiuti', titolo: 'Aiuti, riserve e preferenze', aiuto: 'Servono a chiedere ausili e a far valere i titoli: si dichiarano nella domanda.' },
  { id: 'bandi', titolo: 'I bandi aperti', aiuto: 'L\'elenco viene dal portale inPA e si aggiorna con lo script dei dati.' },
  { id: 'fatti', titolo: 'Cosa è successo', aiuto: 'Le date le trovi nella tua area del portale inPA o nella PEC dell\'ente.' },
  { id: 'graduatoria', titolo: 'La graduatoria', aiuto: 'Posti e posizione sono nel bando e nella graduatoria pubblicata.' },
  { id: 'tuoi', titolo: 'I dati per la lettera', aiuto: 'Restano su questo dispositivo e servono solo a riempire il documento.' },
];

const part = (r) => r.caso === 'partecipare';
const dopo = (r) => r.caso === 'dopo';
const pb = (...p) => (r) => dopo(r) && p.includes(r.problema);
const conLettera = (r) => dopo(r) && r.problema && r.problema !== 'scorrimento';
const disab = (r) => part(r) && (r.disabilita === 'disabilita' || r.disabilita === 'disabilita80');

export const DOMANDE = [
  { id: 'caso', sezione: 'cosa', tipo: 'scelta', etichetta: 'Cosa ti serve?', opzioni: CASI },

  // parte 1
  { id: 'cittadinanza', sezione: 'requisiti', tipo: 'elenco', etichetta: 'La tua cittadinanza', opzioni: CITTADINANZE, visibile: part },
  { id: 'eta', sezione: 'requisiti', tipo: 'numero', etichetta: 'Quanti anni hai?', segnaposto: 'es. 29', visibile: part },
  { id: 'titolo_richiesto', sezione: 'requisiti', tipo: 'elenco', etichetta: 'Quale titolo di studio chiede il bando?', aiuto: 'Di solito: scuola dell\'obbligo per gli operatori, diploma per gli assistenti, laurea per i funzionari.', opzioni: TITOLI, visibile: part },
  { id: 'titolo', sezione: 'requisiti', tipo: 'elenco', etichetta: 'Il tuo titolo di studio più alto', opzioni: [...TITOLI, ['in_corso', 'Lo sto per prendere']], visibile: part },
  { id: 'titolo_estero', sezione: 'requisiti', tipo: 'si_no', etichetta: 'L\'hai preso all\'estero?', visibile: (r) => part(r) && r.titolo && r.titolo !== 'obbligo' },
  { id: 'diritti_politici', sezione: 'requisiti', tipo: 'si_no', etichetta: 'Godi dei diritti civili e politici?', aiuto: 'Per i cittadini italiani: sei iscritto nelle liste elettorali. Per gli stranieri contano i diritti nel Paese di cittadinanza.', visibile: part },
  { id: 'licenziato', sezione: 'requisiti', tipo: 'si_no', etichetta: 'Sei mai stato licenziato, destituito o dichiarato decaduto da una pubblica amministrazione?', aiuto: 'Per scarso rendimento, motivi disciplinari o documenti falsi.', visibile: part },
  { id: 'condanne', sezione: 'requisiti', tipo: 'scelta', etichetta: 'Condanne o procedimenti penali', opzioni: [['no', 'Nessuno'], ['in_corso', 'Un procedimento in corso o un precedente nel casellario'], ['definitiva', 'Una condanna definitiva']], visibile: part },
  { id: 'spid', sezione: 'requisiti', tipo: 'si_no', etichetta: 'Hai SPID, carta d\'identità elettronica (CIE) o CNS?', visibile: part },
  { id: 'pec', sezione: 'requisiti', tipo: 'si_no', etichetta: 'Hai una PEC o un domicilio digitale a tuo nome?', visibile: part },
  { id: 'bando_chiusura', sezione: 'requisiti', tipo: 'data', etichetta: 'Se hai già un bando: quando scade la domanda?', visibile: part },

  { id: 'disabilita', sezione: 'aiuti', tipo: 'scelta', etichetta: 'Disabilità o DSA', opzioni: [['no', 'No'], ['disabilita', 'Disabilità riconosciuta (legge 104)'], ['disabilita80', 'Invalidità dell\'80% o più'], ['dsa', 'Disturbo specifico di apprendimento (DSA)']], visibile: part },
  { id: 'collocamento_mirato', sezione: 'aiuti', tipo: 'si_no', etichetta: 'Sei iscritto negli elenchi del collocamento mirato (legge 68/1999)?', visibile: disab },
  { id: 'militare', sezione: 'aiuti', tipo: 'si_no', etichetta: 'Sei volontario delle Forze armate, congedato senza demerito o in servizio permanente?', visibile: part },
  { id: 'servizio_ente', sezione: 'aiuti', tipo: 'si_no', etichetta: 'Hai lavorato almeno un anno nell\'ente che fa il concorso?', visibile: part },
  { id: 'figli', sezione: 'aiuti', tipo: 'numero', etichetta: 'Quanti figli hai a carico?', segnaposto: 'es. 2', visibile: part },

  { id: 'regione', sezione: 'bandi', tipo: 'elenco', etichetta: 'In quale Regione cerchi?', opzioni: OPZIONI_REGIONE, visibile: part },

  // parte 2
  { id: 'problema', sezione: 'fatti', tipo: 'scelta', etichetta: 'Cosa non ti torna?', opzioni: PROBLEMI, visibile: dopo },
  { id: 'data_conoscenza', sezione: 'fatti', tipo: 'data', etichetta: 'Da quando lo sai?', aiuto: 'Per la graduatoria: il giorno della pubblicazione sul portale inPA. Per voto o esclusione: il giorno della comunicazione.', visibile: (r) => dopo(r) && r.problema && r.problema !== 'scorrimento' },
  { id: 'verbali_visti', sezione: 'fatti', tipo: 'si_no', etichetta: 'Hai già visto la tua prova, le schede di valutazione e i verbali?', visibile: conLettera },
  { id: 'data_accesso', sezione: 'fatti', tipo: 'data', etichetta: 'Se hai già chiesto gli atti: in che giorno?', visibile: conLettera },
  { id: 'punti_attribuiti', sezione: 'fatti', tipo: 'numero', passo: '0.01', etichetta: 'Punti che ti hanno dato per i titoli', segnaposto: 'es. 4,5', visibile: pb('titoli') },
  { id: 'punti_attesi', sezione: 'fatti', tipo: 'numero', passo: '0.01', etichetta: 'Punti che ti spettano secondo la tabella del bando', segnaposto: 'es. 6', visibile: pb('titoli') },

  { id: 'ente_tipo', sezione: 'graduatoria', tipo: 'scelta', etichetta: 'Chi ha fatto il concorso?', opzioni: ENTI, visibile: pb('scorrimento', 'graduatoria') },
  { id: 'polizia_locale', sezione: 'graduatoria', tipo: 'si_no', etichetta: 'È un concorso per la polizia locale?', visibile: (r) => pb('scorrimento', 'graduatoria')(r) && r.ente_tipo === 'locale' },
  { id: 'data_graduatoria', sezione: 'graduatoria', tipo: 'data', etichetta: 'Data della graduatoria', aiuto: 'Quella dell\'atto che la approva; per Comuni e Province conta la pubblicazione.', visibile: pb('scorrimento', 'graduatoria') },
  { id: 'posti', sezione: 'graduatoria', tipo: 'numero', etichetta: 'Quanti posti erano messi a concorso?', segnaposto: 'es. 20', visibile: pb('scorrimento', 'graduatoria') },
  { id: 'posizione', sezione: 'graduatoria', tipo: 'numero', etichetta: 'In che posizione sei in graduatoria?', segnaposto: 'es. 23', visibile: pb('scorrimento', 'graduatoria') },
  { id: 'eccezione_idonei', sezione: 'graduatoria', tipo: 'elenco', etichetta: 'Il concorso rientra in uno di questi casi?', aiuto: 'Qui la legge non limita gli idonei al 20% dei posti.', opzioni: [...ECCEZIONI_IDONEI, ['non_so', 'Non so']], visibile: pb('scorrimento', 'graduatoria') },

  // dati per le lettere
  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome e cognome', visibile: conLettera },
  { id: 'recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'La tua PEC o email', visibile: conLettera },
  { id: 'ente', sezione: 'tuoi', tipo: 'testo', etichetta: 'Ente che ha bandito il concorso', segnaposto: 'es. Comune di Bergamo', visibile: conLettera },
  { id: 'pec_ente', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC dell\'ente', aiuto: 'È nel bando o su indicepa.gov.it.', visibile: conLettera },
  { id: 'concorso', sezione: 'tuoi', tipo: 'testo', etichetta: 'Titolo o codice del concorso', segnaposto: 'es. Concorso per 5 istruttori amministrativi', visibile: conLettera },
  { id: 'titolo_contestato', sezione: 'tuoi', tipo: 'area', etichetta: 'Quale titolo non è stato valutato bene, e dove lo avevi dichiarato?', visibile: pb('titoli') },
];
