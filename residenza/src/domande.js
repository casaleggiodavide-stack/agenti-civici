// Le domande di «Cambio di residenza: chi avvisare». I due Comuni li sceglie la ricerca
// dell'interfaccia; nell'indirizzo della pagina vanno al massimo i loro codici ISTAT.
// I dati della lettera (nome, indirizzi, numero di conto o di polizza) restano su questo dispositivo.

import { TIPI } from './regole.js';

export const SEZIONI = [
  { id: 'trasloco', titolo: 'Il trasloco', sempre: true },
  { id: 'casa', titolo: 'La casa nuova e quella che lasci' },
  { id: 'hai', titolo: 'Cosa ti porti dietro', aiuto: 'Rispondi solo per quello che ti riguarda: ogni sì aggiunge una voce alla lista.' },
  { id: 'fatto', titolo: 'A che punto sei' },
  { id: 'lettera', titolo: 'La lettera per il nuovo indirizzo', aiuto: 'Facoltativo. Serve solo a completare la lettera per banca, assicurazione e fornitori: resta su questo dispositivo.' },
];

const proprieta = (r) => r.casa === 'proprieta';

export const DOMANDE = [
  { id: 'tipo', sezione: 'trasloco', tipo: 'scelta', etichetta: 'Dove vai?', opzioni: Object.entries(TIPI) },
  { id: 'data_trasloco', sezione: 'trasloco', tipo: 'data', etichetta: 'In che giorno ti trasferisci (o ti sei trasferito) nella casa nuova?', aiuto: 'Il giorno da cui ci abiti davvero: da qui partono i 20 giorni per la dichiarazione e i 90 per la TARI.' },

  { id: 'casa', sezione: 'casa', tipo: 'scelta', etichetta: 'Nella casa nuova sei…', opzioni: [['proprieta', 'Proprietario (anche in parte)'], ['affitto', 'In affitto'], ['comodato', 'In comodato o con un altro diritto (usufrutto, uso)'], ['famiglia', 'Vado a vivere con chi ci abita già (famiglia, compagno, coinquilini)']] },
  { id: 'data_acquisto', sezione: 'casa', tipo: 'data', etichetta: 'Quando l\'hai comprata (data del rogito)?', aiuto: 'Serve per i termini del mutuo e della prima casa. Lascia vuoto se è tua da molti anni.', visibile: proprieta },
  { id: 'mutuo_nuova', sezione: 'casa', tipo: 'si_no', etichetta: 'Hai fatto un mutuo per comprarla?', visibile: proprieta },
  { id: 'prima_casa', sezione: 'casa', tipo: 'si_no', nonSo: true, etichetta: 'L\'hai comprata con le agevolazioni prima casa?', aiuto: 'Lo trovi nell\'atto: imposta di registro al 2% o IVA al 4%.', visibile: proprieta },
  { id: 'vecchia', sezione: 'casa', tipo: 'scelta', etichetta: 'La casa che lasci…', visibile: (r) => r.tipo !== 'estero',
    opzioni: [['mia_tengo', 'È mia e la tengo (vuota, affittata o per la famiglia)'], ['mia_vendo', 'È mia e l\'ho venduta o la vendo'], ['affitto', 'Ero in affitto'], ['altri', 'Vivevo con altri (genitori, coinquilini) in una casa non mia']] },
  { id: 'mutuo_vecchia', sezione: 'casa', tipo: 'si_no', etichetta: 'Su quella casa paghi un mutuo di cui detrai gli interessi?', visibile: (r) => r.vecchia === 'mia_tengo' },
  { id: 'per_lavoro', sezione: 'casa', tipo: 'si_no', etichetta: 'Ti trasferisci per lavoro?', aiuto: 'Con un trasferimento per lavoro la detrazione degli interessi non si perde.', visibile: (r) => r.vecchia === 'mia_tengo' && r.mutuo_vecchia === true },

  { id: 'figli_minori', sezione: 'hai', tipo: 'si_no', etichetta: 'Si trasferiscono con te figli minorenni?' },
  { id: 'scuola', sezione: 'hai', tipo: 'si_no', etichetta: 'Vanno a scuola o al nido?', visibile: (r) => r.figli_minori === true },
  { id: 'cambia_scuola', sezione: 'hai', tipo: 'si_no', etichetta: 'Cambiano scuola?', visibile: (r) => r.figli_minori === true && r.scuola === true },
  { id: 'medico', sezione: 'hai', tipo: 'si_no', etichetta: 'Hai un medico di famiglia?' },
  { id: 'auto', sezione: 'hai', tipo: 'si_no', etichetta: 'Hai la patente, un\'auto o una moto?' },
  { id: 'utenze_nuova', sezione: 'hai', tipo: 'scelta', etichetta: 'Nella casa nuova luce e gas…', visibile: (r) => r.casa !== 'famiglia',
    opzioni: [['attive', 'Sono attive, a nome di qualcun altro'], ['chiuse', 'Sono staccate o da allacciare'], ['tue', 'Restano a nome del proprietario o di chi ci abita'], ['non_so', 'Non lo so ancora']] },
  { id: 'utenze_vecchia', sezione: 'hai', tipo: 'si_no', etichetta: 'Nella casa che lasci ci sono contratti a tuo nome (luce, gas, acqua)?', visibile: (r) => r.tipo !== 'estero' && r.vecchia !== 'altri' },
  { id: 'internet', sezione: 'hai', tipo: 'si_no', etichetta: 'Hai un contratto internet o di telefono fisso?' },
  { id: 'lavoro', sezione: 'hai', tipo: 'si_no', etichetta: 'Lavori come dipendente?' },
  { id: 'pensione', sezione: 'hai', tipo: 'si_no', etichetta: 'Prendi una pensione o un assegno dall\'INPS?' },
  { id: 'animale', sezione: 'hai', tipo: 'si_no', etichetta: 'Hai un cane o un altro animale con il microchip?' },

  { id: 'dichiarata', sezione: 'fatto', tipo: 'si_no', etichetta: 'Hai già fatto la dichiarazione di residenza?' },
  { id: 'data_dichiarazione', sezione: 'fatto', tipo: 'data', etichetta: 'In che giorno l\'hai presentata o inviata?', aiuto: 'La trovi nella ricevuta di ANPR o del Comune.', visibile: (r) => r.dichiarata === true },
  { id: 'esito', sezione: 'fatto', tipo: 'scelta', etichetta: 'Com\'è andata finora?', visibile: (r) => r.dichiarata === true,
    opzioni: [['attesa', 'Aspetto ancora i controlli'], ['vigili', 'Sono passati i vigili, aspetto la conferma'], ['confermata', 'Me l\'hanno confermata'], ['preavviso', 'Mi è arrivato un preavviso di rigetto']] },

  { id: 'destinatario', sezione: 'lettera', tipo: 'testo', etichetta: 'A chi scrivi?', segnaposto: 'es. la tua banca, la compagnia dell\'assicurazione' },
  { id: 'riferimento', sezione: 'lettera', tipo: 'testo', etichetta: 'Numero del conto, della polizza o del contratto', segnaposto: 'es. polizza n. 123456' },
  { id: 'nome', sezione: 'lettera', tipo: 'testo', etichetta: 'Nome e cognome' },
  { id: 'residenza', sezione: 'lettera', tipo: 'testo', etichetta: 'L\'indirizzo vecchio', segnaposto: 'es. via Roma 12, 40121 Bologna' },
  { id: 'indirizzo', sezione: 'lettera', tipo: 'testo', etichetta: 'L\'indirizzo nuovo', segnaposto: 'es. via Garibaldi 3, 00153 Roma' },
  { id: 'recapito', sezione: 'lettera', tipo: 'testo', etichetta: 'Email o telefono per risponderti (facoltativo)' },
];
