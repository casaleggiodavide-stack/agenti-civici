// Le domande di «Una cartella o un avviso da pagare». Compaiono solo quelle che servono.
// I dati personali (sezione «tuoi») restano nel browser e servono solo a riempire le lettere.

import { ATTI, MATERIE } from './regole.js';

export const SEZIONI = [
  { id: 'atto', titolo: 'L\'atto', aiuto: 'Prendi in mano l\'atto: il nome è scritto in alto, la data di notifica sulla busta, sulla ricevuta della raccomandata o della PEC.' },
  { id: 'debito', titolo: 'Il debito' },
  { id: 'storia', titolo: 'Cosa è successo prima', aiuto: 'Serve per la prescrizione: ogni atto notificato la interrompe e la fa ripartire.' },
  { id: 'tuoi', titolo: 'I dati per le lettere', aiuto: 'Restano su questo dispositivo e servono solo a riempire i documenti.' },
];

const materiaLibera = (r) => !['addebito_inps', 'accertamento'].includes(r.tipo_atto);
const multe = (r) => r.materia === 'multe';
const lettera = (r) => Boolean(r.tipo_atto);

export const DOMANDE = [
  { id: 'tipo_atto', sezione: 'atto', tipo: 'scelta', etichetta: 'Che cosa ti è arrivato?', opzioni: ATTI },
  { id: 'materia', sezione: 'atto', tipo: 'scelta', etichetta: 'A cosa si riferisce?', aiuto: 'Sull\'atto è scritto il tributo, il contributo o la multa, con il codice e l\'ente che ha chiesto il pagamento.', opzioni: MATERIE, visibile: materiaLibera },
  { id: 'data_notifica', sezione: 'atto', tipo: 'data', etichetta: 'Quando ti è stato notificato?', aiuto: 'Il giorno in cui hai firmato la raccomandata, ricevuto la PEC o il messo te l\'ha consegnato. Se l\'avviso di giacenza è rimasto in cassetta, chiedi all\'ufficio postale la data.' },

  { id: 'anno', sezione: 'debito', tipo: 'numero', etichetta: 'Di che anno è il debito?', aiuto: 'L\'anno d\'imposta, l\'anno dei contributi, del bollo o della multa. Se l\'atto riguarda più anni, metti il più vecchio.', segnaposto: 'es. 2019', visibile: (r) => Boolean(r.tipo_atto) },
  { id: 'data_violazione', sezione: 'debito', tipo: 'data', etichetta: 'Data della violazione (facoltativa)', aiuto: 'È scritta sul verbale o nella cartella: rende più preciso il conto della prescrizione.', visibile: multe },
  { id: 'verbale_notificato', sezione: 'debito', tipo: 'si_no', etichetta: 'Ti era arrivato il verbale della multa?', visibile: multe },
  { id: 'dichiarazione', sezione: 'debito', tipo: 'si_no', etichetta: 'Avevi presentato la dichiarazione dei redditi per quell\'anno?', visibile: (r) => r.tipo_atto === 'accertamento' },
  { id: 'importo', sezione: 'debito', tipo: 'euro', segnaposto: 'es. 1.250,00', etichetta: 'Totale da pagare', aiuto: 'Il totale scritto sull\'atto. Serve per le rate.', visibile: (r) => Boolean(r.tipo_atto) },
  {
    id: 'pagato', sezione: 'debito', tipo: 'scelta', etichetta: 'Hai già pagato?', visibile: (r) => Boolean(r.tipo_atto),
    opzioni: [['no', 'No'], ['tutto_prima', 'Sì, avevo già pagato tutto prima di ricevere l\'atto'], ['parte', 'Ho pagato una parte'], ['rate', 'Sto pagando a rate']],
  },
  { id: 'data_pagamento', sezione: 'debito', tipo: 'data', etichetta: 'Quando avevi pagato?', aiuto: 'La data sulla ricevuta (F24, bollettino, pagoPA).', visibile: (r) => r.pagato === 'tutto_prima' },
  {
    id: 'annullato', sezione: 'debito', tipo: 'scelta', etichetta: 'L\'ente o un giudice ha già annullato o sospeso questo debito?', visibile: (r) => Boolean(r.tipo_atto),
    opzioni: [['no', 'No'], ['sgravio', 'Sì, l\'ente lo ha annullato (sgravio)'], ['sentenza', 'Sì, c\'è una sentenza che lo annulla'], ['sospensione', 'Sì, la riscossione era stata sospesa']],
  },

  { id: 'atti_prima', sezione: 'storia', tipo: 'scelta', etichetta: 'Prima di questo atto ti era arrivato altro per lo stesso debito?', aiuto: 'Un avviso, un verbale, una cartella, un sollecito, un preavviso di fermo: qualsiasi atto notificato.', opzioni: [['si', 'Sì'], ['no', 'No, è il primo'], ['non_so', 'Non lo so']], visibile: (r) => Boolean(r.tipo_atto) },
  { id: 'data_atto_precedente', sezione: 'storia', tipo: 'data', etichetta: 'Quando ti è stato notificato l\'ultimo di questi atti?', aiuto: 'Se non ricordi, la cartella o l\'intimazione spesso elencano gli atti precedenti con le date.', visibile: (r) => r.atti_prima === 'si' },

  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome e cognome', visibile: lettera },
  { id: 'codice_fiscale', sezione: 'tuoi', tipo: 'testo', etichetta: 'Codice fiscale', visibile: lettera },
  { id: 'indirizzo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Indirizzo di residenza', segnaposto: 'es. via Roma 10, 70121 Bari', visibile: lettera },
  { id: 'recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC o email dove ricevere la risposta', visibile: lettera },
  { id: 'numero_atto', sezione: 'tuoi', tipo: 'testo', etichetta: 'Numero dell\'atto', aiuto: 'Il numero della cartella, dell\'avviso o dell\'ingiunzione, scritto in alto.', visibile: lettera },
  { id: 'pec_ente', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC dell\'ufficio a cui scrivi', aiuto: 'Usa quella indicata nell\'atto o sul sito ufficiale dell\'ente.', visibile: lettera },
  { id: 'comune_firma', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo in cui firmi', segnaposto: 'es. Bari', visibile: lettera },
];
