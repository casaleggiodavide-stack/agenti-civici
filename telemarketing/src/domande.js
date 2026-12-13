// Le domande di «Basta telefonate e pubblicità». Compaiono solo quelle che servono
// per il canale scelto. I dati personali (sezione «tuoi») restano nel browser.

import { CANALI } from './regole.js';

export const SEZIONI = [
  { id: 'cosa', titolo: 'Come ti contattano' },
  { id: 'fatti', titolo: 'Cosa succede', aiuto: 'Se non sei sicuro di una risposta scegli «Non so»: lo strumento ti dice cosa controllare.' },
  { id: 'seguito', titolo: 'Cosa hai già fatto', aiuto: 'Le date le trovi nella ricevuta della PEC o della raccomandata, o nell\'email di conferma del Registro.' },
  { id: 'tuoi', titolo: 'I dati per le lettere', aiuto: 'Restano su questo dispositivo e servono solo a riempire le lettere.' },
];

const canale = (...c) => (r) => c.includes(r.canale);
const telefono = canale('chiamata', 'robot');
const attivo = (r) => Boolean(r.canale) && r.canale !== 'volantini' && r.chiede_dati !== true;
const lettera = attivo;

export const DOMANDE = [
  { id: 'canale', sezione: 'cosa', tipo: 'scelta', etichetta: 'Come ti contattano?', opzioni: CANALI },
  { id: 'chiede_dati', sezione: 'cosa', tipo: 'si_no', etichetta: 'Ti hanno chiesto codici, password, dati della carta o di pagare subito?', aiuto: 'Se sì, potrebbe essere una truffa e non semplice pubblicità.', visibile: canale('chiamata', 'robot', 'sms', 'email') },

  // telefono
  { id: 'energia', sezione: 'fatti', tipo: 'si_no', etichetta: 'Ti propongono contratti di luce o gas?', visibile: (r) => attivo(r) && ['chiamata', 'robot', 'sms'].includes(r.canale) },
  { id: 'iscritto', sezione: 'fatti', tipo: 'scelta', etichetta: 'Il numero è iscritto al Registro pubblico delle opposizioni?', visibile: (r) => attivo(r) && (telefono(r) || (r.canale === 'posta' && r.elenco === true)), opzioni: [['no', 'No'], ['si', 'Sì'], ['non_so', 'Non lo so']] },
  { id: 'data_iscrizione', sezione: 'fatti', tipo: 'data', etichetta: 'Quando l\'hai iscritto (o rinnovato l\'iscrizione)?', aiuto: 'La data è nell\'email o nel messaggio di conferma del Registro.', visibile: (r) => attivo(r) && r.iscritto === 'si' && (telefono(r) || r.canale === 'posta') },
  { id: 'intestatario', sezione: 'fatti', tipo: 'si_no', etichetta: 'Il numero è intestato a te?', aiuto: 'Cioè il contratto con il gestore telefonico è a tuo nome.', visibile: (r) => attivo(r) && telefono(r) && r.iscritto !== 'si' },
  { id: 'cliente', sezione: 'fatti', tipo: 'si_no', etichetta: 'Sei cliente dell\'azienda che ti contatta (o lo eri fino a 30 giorni fa)?', visibile: (r) => attivo(r) && r.canale !== 'posta' },
  { id: 'consenso_dopo', sezione: 'fatti', tipo: 'si_no', nonSo: true, etichetta: 'Dopo l\'iscrizione hai dato il consenso alla pubblicità a qualcuno?', aiuto: 'Per esempio in un concorso, una carta fedeltà, un\'app o un modulo online.', visibile: (r) => attivo(r) && telefono(r) && r.iscritto === 'si' },
  { id: 'consenso', sezione: 'fatti', tipo: 'scelta', etichetta: 'Hai dato a quest\'azienda il consenso a ricevere pubblicità?', visibile: (r) => attivo(r) && (r.canale === 'robot' || ((r.canale === 'sms' || r.canale === 'email') && !(r.canale === 'email' && r.cliente === true))), opzioni: [['no', 'No, mai'], ['si', 'Sì'], ['non_so', 'Non lo so']] },
  { id: 'elenco', sezione: 'fatti', tipo: 'si_no', nonSo: true, etichetta: 'Il tuo numero e il tuo indirizzo sono negli elenchi telefonici pubblici?', aiuto: 'Gli elenchi degli abbonati, per esempio quelli consultabili online o in cartaceo.', visibile: (r) => attivo(r) && r.canale === 'posta' },
  { id: 'numero', sezione: 'fatti', tipo: 'scelta', etichetta: 'Che numero vedi quando ti chiamano?', visibile: (r) => attivo(r) && telefono(r), opzioni: [['richiamabile', 'Un numero che si può richiamare'], ['non_richiamabile', 'Un numero che non risponde o non esiste'], ['nascosto', 'Numero nascosto o «sconosciuto»'], ['prefisso_084', 'Un numero che inizia con 0844 o 0843'], ['diversi', 'Numeri sempre diversi, anche cellulari o di altre città']] },
  { id: 'azienda_nota', sezione: 'fatti', tipo: 'si_no', etichetta: 'Sai per quale azienda ti contattano?', visibile: attivo },
  { id: 'contratto', sezione: 'fatti', tipo: 'si_no', etichetta: 'Dopo la telefonata ti hanno attivato un contratto che non volevi?', visibile: (r) => attivo(r) && telefono(r) },

  // seguito
  { id: 'data_richiesta', sezione: 'seguito', tipo: 'data', etichetta: 'Quando l\'azienda ha ricevuto la tua richiesta (opposizione, cancellazione, «da dove viene il mio numero»)?', aiuto: 'Se non le hai ancora scritto lascia vuoto: la lettera è qui.', visibile: attivo },
  { id: 'risposta', sezione: 'seguito', tipo: 'scelta', etichetta: 'L\'azienda ti ha risposto?', visibile: (r) => attivo(r) && Boolean(r.data_richiesta), opzioni: [['no', 'No, non ancora'], ['proroga', 'Mi ha scritto che le serve più tempo'], ['insoddisfacente', 'Sì, ma la risposta non mi soddisfa'], ['ok', 'Sì, ha accolto la richiesta']] },
  { id: 'continua', sezione: 'seguito', tipo: 'si_no', etichetta: 'Dopo la risposta ti contattano ancora per pubblicità?', visibile: (r) => attivo(r) && r.risposta === 'ok' },
  { id: 'data_reclamo', sezione: 'seguito', tipo: 'data', etichetta: 'Hai già fatto reclamo al Garante privacy? Quando?', aiuto: 'Lascia vuoto se non l\'hai fatto.', visibile: (r) => attivo(r) && Boolean(r.data_richiesta) },

  // dati per le lettere
  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome e cognome', visibile: lettera },
  { id: 'indirizzo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il tuo indirizzo', segnaposto: 'es. via Roma 10, 70121 Bari', visibile: lettera },
  { id: 'recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC o email dove ricevere la risposta', visibile: lettera },
  { id: 'contatto', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il numero, l\'email o l\'indirizzo su cui ti contattano', aiuto: 'Serve all\'azienda per trovarti nelle sue liste.', visibile: lettera },
  { id: 'quando', sezione: 'tuoi', tipo: 'testo', etichetta: 'Quando ti hanno contattato', segnaposto: 'es. 3, 5 e 10 novembre, verso le 19, dal numero 02…', visibile: lettera },
  { id: 'azienda', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome dell\'azienda', visibile: lettera },
  { id: 'recapito_azienda', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC o email privacy dell\'azienda', aiuto: 'La trovi nell\'informativa privacy del suo sito, spesso come «responsabile della protezione dei dati» o «DPO».', visibile: lettera },
  { id: 'call_center', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome del call center o di chi ha chiamato (facoltativo)', visibile: (r) => lettera(r) && telefono(r) },
  { id: 'comune_firma', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo in cui firmi', segnaposto: 'es. Bari', visibile: lettera },
];
