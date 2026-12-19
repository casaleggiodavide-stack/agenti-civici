// Le domande della lettera al sindaco. Il Comune si sceglie con la ricerca in cima alla pagina.
import { INTERVENTI } from './regole.js';

export const SEZIONI = [
  { id: 'cosa', titolo: 'Cosa vuoi chiedere', aiuto: 'Serve per la lettera al sindaco. Se vuoi solo guardare i dati, salta questa parte.' },
  { id: 'dove', titolo: 'Dove e perché' },
  { id: 'tuoi', titolo: 'I tuoi dati per la lettera', aiuto: 'Restano su questo dispositivo e servono solo a riempire la lettera.' },
];

export const DOMANDE = [
  { id: 'intervento', sezione: 'cosa', tipo: 'elenco', etichetta: 'Che intervento vuoi chiedere?', opzioni: Object.entries(INTERVENTI).map(([id, x]) => [id, x.nome]) },
  { id: 'luogo', sezione: 'dove', tipo: 'testo', etichetta: 'In quale strada o incrocio?', segnaposto: 'es. via Garibaldi, all\'altezza del civico 40', aiuto: 'Più il punto è preciso, più è difficile rispondere in modo vago.' },
  { id: 'strada', sezione: 'dove', tipo: 'scelta', etichetta: 'Il punto è dentro il centro abitato?', aiuto: 'Il centro abitato va dal cartello bianco con il nome del paese a quello barrato.', opzioni: [['centro', 'Sì'], ['fuori', 'No, è fuori'], ['non_so', 'Non lo so']] },
  { id: 'motivo', sezione: 'dove', tipo: 'area', etichetta: 'Cosa succede in quel punto?', aiuto: 'Fatti che hai visto, non giudizi: quante auto, a che ora, chi attraversa, cosa è già successo. Non scrivere nomi di persone coinvolte in incidenti.', segnaposto: 'es. Tra le 7:45 e le 8:15 attraversano circa 60 bambini; le auto arrivano veloci dalla curva e le strisce non si vedono più.' },
  { id: 'vicino', sezione: 'dove', tipo: 'testo', etichetta: 'Cosa c\'è vicino, se conta', segnaposto: 'es. la scuola elementare, la fermata dell\'autobus, il centro anziani' },
  { id: 'firme', sezione: 'dove', tipo: 'numero', etichetta: 'Quante persone firmano con te?', segnaposto: 'es. 35', aiuto: 'Facoltativo. Lo statuto di ogni Comune prevede istanze e petizioni dei cittadini, singoli o insieme.' },
  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome e cognome' },
  { id: 'recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC o email dove ricevere la risposta' },
  { id: 'luogo_firma', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo in cui firmi', segnaposto: 'es. Treviso' },
];
