// Le domande di «I miei dati personali». Compaiono solo quelle che servono per il caso scelto.
// I dati per le lettere (sezione «tuoi») restano nel browser e non entrano mai nell'indirizzo della pagina.

import { CASI, CHI } from './regole.js';

export const SEZIONI = [
  { id: 'cosa', titolo: 'Cosa è successo' },
  { id: 'fatti', titolo: 'Qualche dettaglio', aiuto: 'Se non sei sicuro scegli «Non so»: lo strumento ti dice cosa controllare.' },
  { id: 'seguito', titolo: 'Cosa hai già fatto', aiuto: 'Le date le trovi nella ricevuta della PEC o della raccomandata, o nell\'email di risposta.' },
  { id: 'tuoi', titolo: 'I dati per le lettere', aiuto: 'Restano su questo dispositivo e servono solo a riempire le lettere.' },
];

const caso = (...c) => (r) => c.includes(r.caso);
// i casi in cui si scrive a chi tiene i dati
const DIRITTI = ['vedere', 'cancellare', 'correggere', 'opporsi', 'limitare', 'portare'];
const conChi = caso(...DIRITTI, 'sanitari', 'diffusi', 'violazione');
const revenge = (r) => (r.caso === 'diffusi' || r.caso === 'minori') && r.intime === true;
const fse = (r) => r.caso === 'sanitari' && r.sanitari_cosa === 'fse';
const videoLibero = (r) => r.caso === 'telecamere' && r.tele_chi === 'vicino' && r.riprende === 'sua';
/** C'è una lettera da mandare: tutti i casi tranne pubblicità, foto intime (modulo del Garante), FSE e telecamera che riprende solo casa propria. */
export const conLettera = (r) => Boolean(r.caso) && r.caso !== 'pubblicita' && !revenge(r) && !fse(r) && !videoLibero(r);

export const DOMANDE = [
  { id: 'caso', sezione: 'cosa', tipo: 'scelta', etichetta: 'Cosa vuoi fare o cosa è successo?', opzioni: CASI },
  { id: 'chi', sezione: 'cosa', tipo: 'scelta', etichetta: 'Chi ha i tuoi dati?', aiuto: 'Chi decide come usarli: si chiama «titolare del trattamento».', visibile: conChi, opzioni: CHI },
  { id: 'per_conto', sezione: 'cosa', tipo: 'scelta', etichetta: 'Di chi sono i dati?', visibile: caso(...DIRITTI, 'sanitari'), opzioni: [['me', 'Miei'], ['figlio', 'Di mio figlio o mia figlia minorenne'], ['defunto', 'Di un familiare che è morto']] },

  // cancellare, opporsi, limitare
  { id: 'motivo_canc', sezione: 'fatti', tipo: 'scelta', etichetta: 'Perché vuoi che li cancellino?', visibile: caso('cancellare'), opzioni: [['non_servono', 'Non servono più (per esempio non sono più cliente)'], ['consenso', 'Avevo dato il consenso e lo ritiro'], ['illeciti', 'Li hanno raccolti o usati senza averne il diritto'], ['opposizione', 'Mi sono opposto e non hanno motivi per continuare'], ['minore', 'Li ho dati da minorenne a un sito o a un\'app'], ['non_so', 'Non so']] },
  { id: 'marketing', sezione: 'fatti', tipo: 'si_no', etichetta: 'Li usano per pubblicità, offerte o profilazione commerciale?', visibile: caso('opporsi') },
  { id: 'motivo_lim', sezione: 'fatti', tipo: 'scelta', etichetta: 'Perché vuoi bloccarli?', visibile: caso('limitare'), opzioni: [['esattezza', 'Contesto che siano esatti, mentre verificano'], ['illecito', 'Li usano illecitamente ma non voglio che li cancellino'], ['difesa', 'Mi servono per difendermi in tribunale'], ['opposizione', 'Mi sono opposto e aspetto la loro risposta']] },

  // motori di ricerca
  { id: 'penale', sezione: 'fatti', tipo: 'si_no', etichetta: 'I risultati parlano di un\'indagine o di un processo finito con archiviazione o proscioglimento?', visibile: caso('motore') },
  { id: 'inesatta', sezione: 'fatti', tipo: 'si_no', nonSo: true, etichetta: 'Quello che si legge è falso o superato?', visibile: caso('motore') },
  { id: 'ruolo_pubblico', sezione: 'fatti', tipo: 'si_no', etichetta: 'Hai un ruolo pubblico (politico, amministratore pubblico, personaggio noto)?', visibile: caso('motore') },

  // telecamere
  { id: 'tele_chi', sezione: 'fatti', tipo: 'scelta', etichetta: 'Di chi è la telecamera?', visibile: caso('telecamere'), opzioni: [['vicino', 'Di un vicino'], ['condominio', 'Del condominio'], ['lavoro', 'Del mio datore di lavoro'], ['negozio', 'Di un negozio o di un\'azienda'], ['comune', 'Del Comune, su strade e piazze']] },
  { id: 'riprende', sezione: 'fatti', tipo: 'scelta', etichetta: 'Cosa riprende?', visibile: (r) => r.caso === 'telecamere' && r.tele_chi === 'vicino', opzioni: [['mia', 'Casa mia, il mio balcone o il mio giardino'], ['comuni', 'Scale, cortile, pianerottolo o garage comuni'], ['strada', 'La strada o il marciapiede'], ['sua', 'Solo la sua proprietà'], ['non_so', 'Non lo so']] },
  { id: 'delibera', sezione: 'fatti', tipo: 'si_no', nonSo: true, etichetta: 'L\'assemblea del condominio ha approvato le telecamere?', visibile: (r) => r.caso === 'telecamere' && r.tele_chi === 'condominio' },
  { id: 'cartello', sezione: 'fatti', tipo: 'si_no', nonSo: true, etichetta: 'C\'è un cartello che avvisa delle telecamere?', visibile: (r) => r.caso === 'telecamere' && ['condominio', 'lavoro', 'negozio', 'comune'].includes(r.tele_chi) },

  // dati sanitari
  { id: 'sanitari_cosa', sezione: 'fatti', tipo: 'scelta', etichetta: 'Cosa ti serve?', visibile: caso('sanitari'), opzioni: [['copia', 'La copia della cartella clinica, dei referti o degli esami'], ['accesso', 'Sapere quali dati sulla mia salute hanno e a chi li hanno dati'], ['diffusi', 'Qualcuno ha diffuso o fatto sapere dati sulla mia salute'], ['fse', 'Il Fascicolo sanitario elettronico']] },

  // dati diffusi, foto di minori
  { id: 'dove', sezione: 'fatti', tipo: 'scelta', etichetta: 'Dove sono finiti?', visibile: caso('diffusi', 'minori'), opzioni: [['web', 'Su un sito o un social network'], ['chat', 'In una chat o un gruppo'], ['bacheca', 'In una bacheca, un albo o un documento pubblico'], ['altro', 'Altrove']] },
  { id: 'intime', sezione: 'fatti', tipo: 'si_no', etichetta: 'Sono foto o video intimi, a contenuto sessuale (anche solo il timore che vengano diffusi)?', visibile: caso('diffusi', 'minori') },
  { id: 'eta_minore', sezione: 'fatti', tipo: 'numero', etichetta: 'Quanti anni ha tuo figlio o tua figlia?', segnaposto: 'es. 13', visibile: caso('minori') },
  { id: 'bullismo', sezione: 'fatti', tipo: 'si_no', etichetta: 'I contenuti servono a offenderlo, deriderlo o isolarlo (cyberbullismo)?', visibile: (r) => r.caso === 'minori' && r.intime !== true },

  // violazione dei dati
  { id: 'dati_violati', sezione: 'fatti', tipo: 'scelta', etichetta: 'Quali dati sono coinvolti, secondo la comunicazione?', visibile: caso('violazione'), opzioni: [['password', 'Password o credenziali di accesso'], ['pagamento', 'Dati della carta o del conto'], ['documenti', 'Documenti d\'identità o codice fiscale'], ['salute', 'Dati sanitari'], ['contatti', 'Solo nome, email o telefono'], ['non_so', 'Non lo dice']] },
  { id: 'danno', sezione: 'fatti', tipo: 'si_no', etichetta: 'Hai già notato addebiti, accessi o richieste strane a tuo nome?', visibile: caso('violazione') },

  // cosa hai già fatto
  { id: 'data_richiesta', sezione: 'seguito', tipo: 'data', etichetta: 'Quando ha ricevuto la tua richiesta?', aiuto: 'La data di consegna della PEC o della raccomandata. Se non hai ancora scritto lascia vuoto: la lettera è qui sotto.', visibile: conLettera },
  { id: 'risposta', sezione: 'seguito', tipo: 'scelta', etichetta: 'Ti ha risposto?', visibile: (r) => conLettera(r) && Boolean(r.data_richiesta), opzioni: [['no', 'No, non ancora'], ['proroga', 'Mi ha scritto che gli serve più tempo'], ['rifiuto', 'Ha detto di no'], ['parziale', 'Ha risposto solo in parte o non mi soddisfa'], ['ok', 'Sì, ha fatto quello che ho chiesto']] },
  { id: 'giudice', sezione: 'seguito', tipo: 'si_no', etichetta: 'Hai già fatto causa davanti al giudice per questo stesso fatto?', visibile: (r) => conLettera(r) && Boolean(r.data_richiesta) },
  { id: 'data_reclamo', sezione: 'seguito', tipo: 'data', etichetta: 'Hai già fatto reclamo al Garante privacy? Quando?', aiuto: 'Lascia vuoto se non l\'hai fatto.', visibile: (r) => Boolean(r.caso) && r.caso !== 'pubblicita' && r.giudice !== true },
  { id: 'risposta_garante', sezione: 'seguito', tipo: 'scelta', etichetta: 'Il Garante ti ha scritto?', visibile: (r) => Boolean(r.data_reclamo), opzioni: [['nessuna', 'No, nessuna notizia'], ['stato', 'Sì, mi ha detto a che punto è il reclamo'], ['dodici', 'Sì, mi ha detto che gli servono fino a dodici mesi'], ['decisione', 'Sì, ha deciso']] },
  { id: 'data_decisione', sezione: 'seguito', tipo: 'data', etichetta: 'Quando ti è stata comunicata la decisione?', visibile: (r) => Boolean(r.data_reclamo) && r.risposta_garante === 'decisione' },

  // dati per le lettere
  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome e cognome', visibile: conLettera },
  { id: 'indirizzo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il tuo indirizzo', segnaposto: 'es. via Garibaldi 4, 10122 Torino', visibile: conLettera },
  { id: 'recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC o email dove ricevere la risposta', visibile: conLettera },
  { id: 'titolare', sezione: 'tuoi', tipo: 'testo', etichetta: 'A chi scrivi (azienda, ente, sito, amministratore o persona)', segnaposto: 'es. Palestra Centro Fitness srl', visibile: conLettera },
  { id: 'recapito_titolare', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il suo indirizzo, PEC o email privacy', aiuto: 'Lo trovi nell\'informativa privacy del sito o del contratto. Se c\'è il responsabile della protezione dei dati (RPD o DPO), usa il suo recapito.', visibile: conLettera },
  { id: 'dettagli', sezione: 'tuoi', tipo: 'area', etichetta: 'Cosa chiedi, in concreto', segnaposto: 'es. il mio indirizzo è via Po 3, non via Po 30; il numero di cliente è 12345', aiuto: 'Quali dati, quali documenti o quali contenuti: aiuta a trovarli e a risponderti.', visibile: conLettera },
  { id: 'indirizzi_web', sezione: 'tuoi', tipo: 'area', etichetta: 'Indirizzi delle pagine (URL)', segnaposto: 'es. https://www.esempio.it/notizia-2015', visibile: (r) => conLettera(r) && ['motore', 'diffusi', 'minori'].includes(r.caso) },
  { id: 'comune_firma', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo in cui firmi', segnaposto: 'es. Torino', visibile: conLettera },
];
