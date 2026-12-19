// Le domande di «Iscrivere i figli a scuola e al nido». Compaiono solo quelle che servono
// per la situazione scelta. I dati personali (sezione «tuoi») restano nel browser.

import { CASI, CLASSI, LUOGHI, BISOGNI, TIPI_SCUOLA, RIFIUTI, MOMENTI, RICHIESTE, ordineDaClasse, scuolaPer } from './regole.js';

export const SEZIONI = [
  { id: 'cosa', titolo: 'Cosa ti serve' },
  { id: 'figlio', titolo: 'Tuo figlio o tua figlia', aiuto: 'La data di nascita decide la scuola. Resta su questo dispositivo.' },
  { id: 'dove', titolo: 'Dove vivi', aiuto: 'Il Comune è facoltativo: serve ad aprire l\'elenco delle scuole.', sempre: true },
  { id: 'situazione', titolo: 'La sua situazione', aiuto: 'Non devi giustificarti: serve solo a dirti quali regole valgono.' },
  { id: 'nido', titolo: 'Il nido', aiuto: 'Con questi dati calcolo il bonus dell\'INPS.' },
  { id: 'rifiuto', titolo: 'Cosa ti ha risposto la scuola' },
  { id: 'cambio', titolo: 'Il cambio di scuola' },
  { id: 'soldi', titolo: 'Cosa ti chiedono di pagare' },
  { id: 'tuoi', titolo: 'I dati per le lettere', aiuto: 'Restano su questo dispositivo e servono solo a riempire le lettere.' },
];

const caso = (...c) => (r) => c.includes(r.caso);
const scuola = caso('iscrivere', 'rifiuto', 'trasferire', 'parentale');
// i dati personali si chiedono solo se c'è una lettera da riempire
const lettera = (r) => (r.caso === 'iscrivere' ? ['cartacea', 'segreteria'].includes(scuolaPer(r).modo) : scuola(r)) || (r.caso === 'soldi' && ['contributo', 'gia_pagato'].includes(r.richiesta));
const superiori = (r) => ordineDaClasse(r.classe) === 'superiore';

export const DOMANDE = [
  { id: 'caso', sezione: 'cosa', tipo: 'scelta', etichetta: 'Cosa ti serve?', opzioni: CASI },

  { id: 'nascita', sezione: 'figlio', tipo: 'data', etichetta: 'Quando è nato o nata?', visibile: caso('iscrivere', 'nido', 'rifiuto', 'trasferire', 'parentale') },
  { id: 'classe', sezione: 'figlio', tipo: 'elenco', etichetta: 'Cosa frequenta quest\'anno (2026/2027)?', opzioni: CLASSI, visibile: caso('iscrivere', 'rifiuto', 'trasferire', 'soldi', 'parentale') },

  { id: 'luogo', sezione: 'dove', tipo: 'elenco', etichetta: 'In quale zona è la scuola?', aiuto: 'In Valle d\'Aosta, Trento e Bolzano le iscrizioni hanno regole e date proprie.', opzioni: LUOGHI, visibile: caso('iscrivere', 'rifiuto', 'trasferire', 'parentale') },

  { id: 'tipo_scuola', sezione: 'situazione', tipo: 'scelta', etichetta: 'Che scuola è?', opzioni: TIPI_SCUOLA, visibile: caso('iscrivere', 'rifiuto', 'soldi') },
  { id: 'straniero', sezione: 'situazione', tipo: 'si_no', etichetta: 'Ha una cittadinanza non italiana?', visibile: caso('iscrivere') },
  { id: 'senza_documenti', sezione: 'situazione', tipo: 'si_no', etichetta: 'Gli manca qualche documento (permesso di soggiorno, codice fiscale, certificati tradotti)?', visibile: (r) => r.caso === 'iscrivere' && r.straniero === true },
  { id: 'bisogno', sezione: 'situazione', tipo: 'scelta', etichetta: 'Ha una disabilità certificata o un disturbo dell\'apprendimento (DSA)?', opzioni: BISOGNI, visibile: caso('iscrivere') },
  { id: 'vaccini', sezione: 'situazione', tipo: 'si_no', nonSo: true, etichetta: 'È in regola con le vaccinazioni obbligatorie?', aiuto: 'Conta anche l\'esonero o il rinvio firmato dal medico e l\'appuntamento già chiesto alla ASL.', visibile: caso('iscrivere') },
  { id: 'separati', sezione: 'situazione', tipo: 'si_no', etichetta: 'I genitori sono separati o non vivono insieme?', visibile: caso('iscrivere') },

  { id: 'isee', sezione: 'nido', tipo: 'euro', segnaposto: 'es. 22.000', etichetta: 'ISEE per le prestazioni familiari, per minorenni (senza Assegno unico)', aiuto: 'Se non ce l\'hai lascia vuoto: il bonus è quello minimo finché non lo fai.', visibile: caso('nido') },
  { id: 'retta', sezione: 'nido', tipo: 'euro', segnaposto: 'es. 420', etichetta: 'Retta di un mese, pasti compresi', visibile: caso('nido') },
  { id: 'mesi', sezione: 'nido', tipo: 'numero', segnaposto: 'es. 10', etichetta: 'Quanti mesi di nido nell\'anno solare?', aiuto: 'Il bonus copre al massimo 11 mesi per anno.', visibile: caso('nido') },
  { id: 'autorizzato', sezione: 'nido', tipo: 'si_no', nonSo: true, etichetta: 'Il nido è comunale o privato autorizzato?', visibile: caso('nido') },
  { id: 'extra_ue', sezione: 'nido', tipo: 'si_no', etichetta: 'Chi chiede il bonus è cittadino di un Paese fuori dall\'Unione europea?', visibile: caso('nido') },
  { id: 'malattia', sezione: 'nido', tipo: 'si_no', etichetta: 'Non può andare al nido per una grave malattia cronica?', visibile: caso('nido') },

  { id: 'motivo_rifiuto', sezione: 'rifiuto', tipo: 'scelta', etichetta: 'Cosa ti ha risposto?', opzioni: RIFIUTI, visibile: caso('rifiuto') },
  { id: 'data_rifiuto', sezione: 'rifiuto', tipo: 'data', etichetta: 'Quando te l\'ha comunicato (o è uscita la graduatoria)?', visibile: caso('rifiuto') },
  { id: 'data_accesso', sezione: 'rifiuto', tipo: 'data', etichetta: 'Hai già chiesto gli atti? In che giorno?', aiuto: 'Se non l\'hai ancora fatto lascia vuoto.', visibile: caso('rifiuto') },

  { id: 'momento', sezione: 'cambio', tipo: 'scelta', etichetta: 'Quando vuoi cambiare?', opzioni: MOMENTI, visibile: caso('trasferire') },
  { id: 'trasloco', sezione: 'cambio', tipo: 'si_no', etichetta: 'Cambi scuola perché la famiglia si trasferisce?', visibile: caso('trasferire') },
  { id: 'altro_indirizzo', sezione: 'cambio', tipo: 'si_no', etichetta: 'Vuole passare a un altro indirizzo di studi?', visibile: (r) => r.caso === 'trasferire' && superiori(r) },
  { id: 'nulla_osta_negato', sezione: 'cambio', tipo: 'si_no', etichetta: 'La scuola di adesso non ti dà il nulla osta?', visibile: caso('trasferire') },

  { id: 'richiesta', sezione: 'soldi', tipo: 'scelta', etichetta: 'Di cosa si tratta?', opzioni: RICHIESTE, visibile: caso('soldi') },
  { id: 'importo', sezione: 'soldi', tipo: 'euro', segnaposto: 'es. 150', etichetta: 'Quanto ti chiedono?', visibile: (r) => r.caso === 'soldi' && ['contributo', 'gia_pagato', 'tasse'].includes(r.richiesta) },
  { id: 'isee_scuola', sezione: 'soldi', tipo: 'euro', segnaposto: 'es. 14.000', etichetta: 'Il tuo ISEE', visibile: (r) => r.caso === 'soldi' && ['tasse', 'aiuti'].includes(r.richiesta) },
  { id: 'media', sezione: 'soldi', tipo: 'numero', passo: '0.01', segnaposto: 'es. 7,8', etichetta: 'La media dei voti dell\'ultimo scrutinio finale', visibile: (r) => r.caso === 'soldi' && r.richiesta === 'tasse' },

  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome e cognome del genitore', visibile: lettera },
  { id: 'nome2', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome e cognome dell\'altro genitore', visibile: caso('trasferire', 'parentale') },
  { id: 'nome_figlio', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome e cognome di tuo figlio o tua figlia', visibile: lettera },
  { id: 'scuola', sezione: 'tuoi', tipo: 'testo', etichetta: 'La scuola a cui scrivi', segnaposto: 'es. Istituto comprensivo 5, Bologna', visibile: lettera },
  { id: 'scuola_nuova', sezione: 'tuoi', tipo: 'testo', etichetta: 'La scuola dove vuoi andare', segnaposto: 'es. Istituto comprensivo 2, Modena', visibile: caso('trasferire') },
  { id: 'recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'Email o PEC per la risposta', visibile: lettera },
  { id: 'comune_firma', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo in cui firmi', segnaposto: 'es. Bologna', visibile: lettera },
];
