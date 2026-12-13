// Le domande di «Fondare un'associazione». Compaiono solo quelle che servono.
// Il Comune della sede si sceglie con la ricerca (sezione «dove», aggiunta da web/app.js).
// I campi per i documenti sono facoltativi e restano sul dispositivo.

import { SCOPI, conSport } from './regole.js';

export const SEZIONI = [
  { id: 'gruppo', titolo: 'Cosa volete fare' },
  { id: 'persone', titolo: 'Le persone' },
  { id: 'soldi', titolo: 'I soldi', aiuto: 'Bastano delle previsioni: servono a capire quali regole fiscali valgono per voi.' },
  { id: 'tutela', titolo: 'Responsabilità e sport' },
  { id: 'dove', titolo: 'Dove avrà sede', sempre: true, aiuto: 'Serve per l\'ufficio del Registro del Terzo settore e la Prefettura competenti.' },
  { id: 'documenti', titolo: 'Per le bozze dei documenti (facoltativo)', aiuto: 'Restano su questo dispositivo. Quello che non scrivi resta tra parentesi quadre da completare.' },
];

export const DOMANDE = [
  { id: 'scopo', sezione: 'gruppo', tipo: 'scelta', etichetta: 'Che cosa volete fare insieme?', opzioni: SCOPI },
  { id: 'durata', sezione: 'gruppo', tipo: 'scelta', etichetta: 'Per quanto tempo?', opzioni: [['stabile', 'Un\'attività che continua nel tempo'], ['temporaneo', 'Un solo obiettivo, poi finisce (una raccolta fondi, una festa, un\'opera)']], visibile: (r) => r.scopo !== 'sport' },
  { id: 'beneficiari', sezione: 'gruppo', tipo: 'scelta', etichetta: 'Per chi sono le attività?', opzioni: [['soci', 'Soprattutto per noi soci e le nostre famiglie'], ['altri', 'Soprattutto per altre persone: chi ha bisogno, il quartiere, la città'], ['tutti', 'Per i soci e per chiunque']], visibile: (r) => r.durata !== 'temporaneo' || conSport(r) },
  { id: 'sport', sezione: 'gruppo', tipo: 'si_no', etichetta: 'Farete anche attività sportiva (corsi, allenamenti, gare)?', visibile: (r) => Boolean(r.scopo) && r.scopo !== 'sport' && r.durata !== 'temporaneo' },

  { id: 'persone', sezione: 'persone', tipo: 'numero', segnaposto: 'es. 9', etichetta: 'Quante persone fondano l\'associazione?', aiuto: 'Chi firmerà l\'atto costitutivo. Per ODV e APS ne servono almeno sette.' },
  { id: 'volontari', sezione: 'persone', tipo: 'si_no', etichetta: 'Le attività le faranno soprattutto i soci, come volontari senza paga?' },
  { id: 'pagati', sezione: 'persone', tipo: 'si_no', etichetta: 'Pensate di pagare qualcuno (istruttori, educatori, collaboratori)?' },
  { id: 'lavoratori', sezione: 'persone', tipo: 'numero', segnaposto: 'es. 2', etichetta: 'Quante persone pagate, più o meno?', visibile: (r) => r.pagati === true },
  { id: 'n_volontari', sezione: 'persone', tipo: 'numero', segnaposto: 'es. 12', etichetta: 'Quanti volontari attivi prevedete?', visibile: (r) => r.pagati === true },

  { id: 'quote', sezione: 'soldi', tipo: 'si_no', etichetta: 'I soci pagheranno una quota associativa?' },
  { id: 'eventi', sezione: 'soldi', tipo: 'si_no', etichetta: 'Organizzerete eventi a pagamento, un bar o vendite?' },
  { id: 'ricavi', sezione: 'soldi', tipo: 'euro', segnaposto: 'es. 6.000', etichetta: 'Quanto pensate di incassare in un anno da eventi, bar e vendite?', visibile: (r) => r.eventi === true },
  { id: 'contributi_pubblici', sezione: 'soldi', tipo: 'si_no', etichetta: 'Volete chiedere contributi o convenzioni al Comune o alla Regione, o partecipare a bandi?' },
  { id: 'cinque_mille', sezione: 'soldi', tipo: 'si_no', etichetta: 'Volete ricevere il 5 per mille?' },

  { id: 'tutela', sezione: 'tutela', tipo: 'si_no', etichetta: 'Volete che chi firma per l\'associazione non risponda dei debiti con i propri beni?', aiuto: 'Serve la personalità giuridica: notaio e un patrimonio iniziale.', visibile: (r) => r.durata !== 'temporaneo' || conSport(r) },
  { id: 'patrimonio', sezione: 'tutela', tipo: 'euro', segnaposto: 'es. 15.000', etichetta: 'Quanti soldi potete mettere come patrimonio iniziale?', visibile: (r) => r.tutela === true },
  { id: 'affiliazione', sezione: 'tutela', tipo: 'scelta', etichetta: 'Vi affilierete a una Federazione sportiva, una Disciplina associata o un Ente di promozione sportiva?', opzioni: [['si', 'Sì'], ['no', 'No'], ['non_so', 'Non lo so ancora']], visibile: conSport },

  { id: 'nome_associazione', sezione: 'documenti', tipo: 'testo', segnaposto: 'es. Amici del parco', etichetta: 'Il nome dell\'associazione' },
  { id: 'finalita', sezione: 'documenti', tipo: 'area', segnaposto: 'es. curare il parco del quartiere e organizzare attività all\'aperto per bambini e anziani', etichetta: 'In una frase: cosa farete' },
  { id: 'data_costituzione', sezione: 'documenti', tipo: 'data', etichetta: 'In che giorno farete (o avete fatto) l\'assemblea dei fondatori?', aiuto: 'Da qui partono le scadenze: 30 giorni per registrare l\'atto.' },
  { id: 'quota_importo', sezione: 'documenti', tipo: 'euro', segnaposto: 'es. 20', etichetta: 'Quota associativa annuale', visibile: (r) => r.quote === true },
];
