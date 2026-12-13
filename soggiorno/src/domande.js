// Le domande di «Permesso di soggiorno e cittadinanza». Compaiono solo quelle che servono.
// I dati personali (sezione «tuoi») restano sul dispositivo e servono solo alle lettere.

import { ORIGINI, MOTIVI, DURATE, PRATICHE, PREFETTURE } from './regole.js';

export const SEZIONI = [
  { id: 'chi', titolo: 'Chi sei' },
  { id: 'permesso', titolo: 'Il tuo permesso', aiuto: 'Guarda il documento: tipo («motivo») e data di scadenza sono scritti sul fronte.' },
  { id: 'anni', titolo: 'Da quanto tempo vivi in Italia', aiuto: 'Servono per calcolare da quando puoi chiedere il permesso UE di lungo periodo e la cittadinanza.' },
  { id: 'famiglia', titolo: 'La tua famiglia' },
  { id: 'reddito', titolo: 'Reddito, casa e lingua italiana', aiuto: 'Il reddito è quello lordo dell\'ultimo anno, scritto nella dichiarazione dei redditi o nella Certificazione Unica.' },
  { id: 'pratica', titolo: 'Una domanda che aspetta risposta', aiuto: 'Se hai già presentato una domanda, calcolo il termine dell\'ufficio e preparo il sollecito.' },
  { id: 'tuoi', titolo: 'I dati per le lettere', aiuto: 'Restano su questo dispositivo e servono solo a riempire le lettere.' },
];

const extraUe = (r) => r.origine !== 'ue';
const conPermesso = (r) => extraUe(r) && ['permesso', 'ricevuta'].includes(r.titolo);
const conRicong = (r) => extraUe(r) && Number(r.ricongiungere) > 0;
const conPratica = (r) => Boolean(r.pratica) && r.pratica !== 'nessuna';

export const DOMANDE = [
  { id: 'origine', sezione: 'chi', tipo: 'scelta', etichetta: 'Di che Paese sei cittadino?', opzioni: Object.entries(ORIGINI) },
  { id: 'eta', sezione: 'chi', tipo: 'numero', segnaposto: 'es. 34', etichetta: 'Quanti anni hai?', aiuto: 'Per i minori cambiano costi e test di italiano.' },
  { id: 'nato_italia', sezione: 'chi', tipo: 'si_no', etichetta: 'Sei nato in Italia?' },
  { id: 'data_18', sezione: 'chi', tipo: 'data', etichetta: 'Il giorno in cui compi (o hai compiuto) 18 anni', aiuto: 'Chi è nato in Italia può dichiarare di voler diventare italiano entro un anno dai 18 anni.', visibile: (r) => r.nato_italia === true && (r.eta === undefined || (Number(r.eta) >= 15 && Number(r.eta) <= 20)) },
  { id: 'sempre_in_italia', sezione: 'chi', tipo: 'si_no', etichetta: 'Hai sempre vissuto in Italia in modo regolare, dalla nascita?', visibile: (r) => r.nato_italia === true && Boolean(r.data_18) },
  { id: 'discendente', sezione: 'chi', tipo: 'si_no', etichetta: 'Un tuo genitore o un tuo nonno è (o era) cittadino italiano per nascita?', aiuto: 'Bastano 2 anni di residenza legale per chiedere la cittadinanza.' },

  { id: 'titolo', sezione: 'permesso', tipo: 'scelta', etichetta: 'Che documento hai oggi?', visibile: extraUe, opzioni: [
    ['permesso', 'Un permesso di soggiorno'],
    ['ricevuta', 'La ricevuta della domanda di rinnovo'],
    ['lungo', 'Il permesso UE di lungo periodo (la vecchia carta di soggiorno)'],
    ['nessuno', 'Nessuno: sono appena arrivato con il visto'],
  ] },
  { id: 'motivo', sezione: 'permesso', tipo: 'elenco', etichetta: 'Per quale motivo è il permesso?', opzioni: Object.entries(MOTIVI), visibile: (r) => conPermesso(r) || (extraUe(r) && r.titolo === 'nessuno') },
  { id: 'durata', sezione: 'permesso', tipo: 'scelta', etichetta: 'Quanto dura il permesso (dal rilascio alla scadenza)?', aiuto: 'Serve per il contributo da pagare e per il ricongiungimento.', opzioni: Object.entries(DURATE), visibile: (r) => conPermesso(r) || (extraUe(r) && r.titolo === 'nessuno') },
  { id: 'scadenza', sezione: 'permesso', tipo: 'data', etichetta: 'Quando scade (o è scaduto) il permesso?', visibile: conPermesso },
  { id: 'data_ricevuta', sezione: 'permesso', tipo: 'data', etichetta: 'In che giorno hai consegnato la domanda di rinnovo?', aiuto: 'È la data sulla ricevuta delle Poste o della Questura.', visibile: (r) => extraUe(r) && r.titolo === 'ricevuta' },
  { id: 'data_ingresso', sezione: 'permesso', tipo: 'data', etichetta: 'In che giorno sei entrato in Italia?', aiuto: 'È il timbro sul passaporto.', visibile: (r) => extraUe(r) && r.titolo === 'nessuno' },

  { id: 'inizio_permesso', sezione: 'anni', tipo: 'data', etichetta: 'Da quando hai un permesso di soggiorno valido, senza interruzioni?', aiuto: 'Se hai la protezione internazionale, scrivi la data della domanda di protezione.', visibile: extraUe },
  { id: 'inizio_residenza', sezione: 'anni', tipo: 'data', etichetta: 'Da quando sei iscritto all\'anagrafe (residenza) di un Comune italiano, senza interruzioni?', aiuto: 'La data è sul certificato storico di residenza del Comune.' },
  { id: 'assenze', sezione: 'anni', tipo: 'si_no', etichetta: 'Negli ultimi 5 anni sei stato fuori dall\'Italia più di 6 mesi di fila, o più di 10 mesi in tutto?', visibile: extraUe },

  { id: 'sposato_italiano', sezione: 'famiglia', tipo: 'si_no', etichetta: 'Sei sposato o sposata con un cittadino italiano?' },
  { id: 'data_matrimonio', sezione: 'famiglia', tipo: 'data', etichetta: 'In che giorno vi siete sposati?', aiuto: 'Se vi siete sposati all\'estero, il matrimonio va trascritto in Comune.', visibile: (r) => r.sposato_italiano === true },
  { id: 'coniuge_naturalizzato', sezione: 'famiglia', tipo: 'si_no', etichetta: 'Il tuo coniuge è diventato italiano dopo il matrimonio?', visibile: (r) => r.sposato_italiano === true },
  { id: 'data_giuramento_coniuge', sezione: 'famiglia', tipo: 'data', etichetta: 'In che giorno ha giurato?', visibile: (r) => r.sposato_italiano === true && r.coniuge_naturalizzato === true },
  { id: 'figli_coppia', sezione: 'famiglia', tipo: 'si_no', etichetta: 'Avete figli nati o adottati insieme?', aiuto: 'Con figli i tempi per la cittadinanza si dimezzano.', visibile: (r) => r.sposato_italiano === true },
  { id: 'ricongiungere', sezione: 'famiglia', tipo: 'numero', segnaposto: 'es. 2', etichetta: 'Quanti familiari vuoi far venire in Italia (ricongiungimento)?', aiuto: 'Scrivi 0 se nessuno.', visibile: extraUe },
  { id: 'ricong_sotto14', sezione: 'famiglia', tipo: 'numero', segnaposto: 'es. 1', etichetta: 'Quanti di loro sono figli sotto i 14 anni?', visibile: conRicong },
  { id: 'ricong_adulti', sezione: 'famiglia', tipo: 'si_no', etichetta: 'Tra loro c\'è il coniuge, un genitore o un figlio maggiorenne?', aiuto: 'Per loro servono due anni di soggiorno in Italia.', visibile: conRicong },
  { id: 'genitore_65', sezione: 'famiglia', tipo: 'si_no', etichetta: 'C\'è un genitore con più di 65 anni?', visibile: (r) => conRicong(r) && r.ricong_adulti === true },

  { id: 'reddito', sezione: 'reddito', tipo: 'euro', segnaposto: 'es. 18.000', etichetta: 'Reddito lordo dell\'ultimo anno: il tuo più quello dei familiari che vivono con te', aiuto: 'Per la cittadinanza le Prefetture guardano gli ultimi tre anni.' },
  { id: 'coniuge_carico', sezione: 'reddito', tipo: 'si_no', etichetta: 'Hai il coniuge a carico (senza redditi propri)?' },
  { id: 'figli_carico', sezione: 'reddito', tipo: 'numero', segnaposto: 'es. 2', etichetta: 'Quanti figli hai a carico?', aiuto: 'Scrivi 0 se nessuno.' },
  { id: 'alloggio', sezione: 'reddito', tipo: 'scelta', etichetta: 'Hai il certificato di idoneità dell\'alloggio rilasciato dal Comune?', opzioni: [['si', 'Sì'], ['no', 'No'], ['non_so', 'Non lo so']], visibile: conRicong },
  { id: 'italiano', sezione: 'reddito', tipo: 'scelta', etichetta: 'Hai un certificato di lingua italiana o un diploma di una scuola italiana?', aiuto: 'Valgono i certificati delle Università per stranieri di Perugia e di Siena, di Roma Tre e della Società Dante Alighieri.', opzioni: [
    ['b1', 'Sì, livello B1 o più alto (o un diploma italiano)'],
    ['a2', 'Sì, livello A2'],
    ['no', 'No'],
    ['esonero', 'Ho gravi difficoltà ad imparare la lingua, certificate da una struttura sanitaria pubblica'],
  ] },

  { id: 'pratica', sezione: 'pratica', tipo: 'elenco', etichetta: 'Hai già presentato una di queste domande?', opzioni: [['nessuna', 'No, nessuna'], ...Object.entries(PRATICHE)] },
  { id: 'data_domanda', sezione: 'pratica', tipo: 'data', etichetta: 'In che giorno hai presentato la domanda?', aiuto: 'È la data della ricevuta o dell\'invio online.', visibile: conPratica },
  { id: 'data_notifica_decreto', sezione: 'pratica', tipo: 'data', etichetta: 'Ti hanno già notificato il decreto di cittadinanza? Se sì, in che giorno?', aiuto: 'Da qui partono i sei mesi per il giuramento.', visibile: (r) => String(r.pratica || '').startsWith('cittadinanza') },
  { id: 'provincia', sezione: 'pratica', tipo: 'elenco', etichetta: 'In quale provincia vivi?', aiuto: 'Serve per l\'indirizzo PEC della Prefettura.', opzioni: PREFETTURE.map((p) => [p.sigla, p.citta]) },

  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il tuo nome e cognome', visibile: conPratica },
  { id: 'nascita', sezione: 'tuoi', tipo: 'testo', etichetta: 'Data e luogo di nascita', segnaposto: 'es. 3 marzo 1985, Casablanca (Marocco)', visibile: conPratica },
  { id: 'indirizzo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il tuo indirizzo in Italia', visibile: conPratica },
  { id: 'recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'Email o PEC per la risposta', visibile: conPratica },
  { id: 'riferimento', sezione: 'tuoi', tipo: 'testo', etichetta: 'Numero della pratica', segnaposto: 'es. K10/123456 o il numero sulla ricevuta', visibile: conPratica },
  { id: 'comune_firma', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo in cui firmi', segnaposto: 'es. Brescia', visibile: conPratica },
];
