// Le domande di «Aprire la partita IVA: quanto pago». Compaiono solo quelle che servono.
// Nessun dato personale: solo importi, anni e risposte sì/no, che restano nel browser.

import { GRUPPI, PREVIDENZE } from './regole.js';

export const SEZIONI = [
  { id: 'attivita', titolo: 'La tua attività', aiuto: 'Il codice ATECO decide il coefficiente di redditività; la gestione INPS decide i contributi.', sempre: true },
  { id: 'soldi', titolo: 'Quanto pensi di incassare', aiuto: 'Nel forfettario conta quello che incassi davvero nell\'anno, non quello che fatturi.' },
  { id: 'primo', titolo: 'Il 5% dei primi cinque anni', aiuto: 'Per l\'anno di inizio e i quattro successivi l\'imposta è del 5% invece del 15%, se ricorrono tre condizioni.' },
  { id: 'esclusioni', titolo: 'Le cause che escludono il forfettario', aiuto: 'Se una di queste vale per te, il forfettario non si può usare.' },
];

export const OPZIONI_GRUPPO = Object.entries(GRUPPI).map(([k, g]) => [k, `${g.coeff}%: ${g.nome}`]);
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const ac = (r) => r.previdenza === 'artigiani' || r.previdenza === 'commercianti';

export const DOMANDE = [
  { id: 'ateco', sezione: 'attivita', tipo: 'testo', etichetta: 'Codice ATECO 2025', segnaposto: 'es. 62.10.00', aiuto: 'Cercalo qui sopra con una parola che descrive il tuo lavoro, oppure scrivi il codice se lo sai già.' },
  { id: 'gruppo', sezione: 'attivita', tipo: 'elenco', etichetta: 'Gruppo di attività e coefficiente di redditività', opzioni: OPZIONI_GRUPPO, aiuto: 'Si compila da solo quando scegli il codice ATECO. Il coefficiente è la parte dei ricavi che diventa reddito.' },
  { id: 'previdenza', sezione: 'attivita', tipo: 'scelta', etichetta: 'Dove verserai i contributi?', opzioni: PREVIDENZE, aiuto: 'Chi ha un\'impresa artigiana o commerciale si iscrive alla gestione artigiani o commercianti; il professionista senza cassa alla Gestione separata.' },
  { id: 'altra_copertura', sezione: 'attivita', tipo: 'si_no', etichetta: 'Mentre lavori con la partita IVA sei anche dipendente (con i contributi pagati) o già in pensione?', aiuto: 'In questo caso l\'aliquota della Gestione separata è del 24% invece del 26,07%.', visibile: (r) => r.previdenza === 'gestione_separata' },
  { id: 'riduzione_35', sezione: 'attivita', tipo: 'si_no', etichetta: 'Chiederai all\'INPS la riduzione del 35% dei contributi?', aiuto: 'È facoltativa: paghi meno, ma anche la pensione cresce meno. Chi la lascia non può più chiederla.', visibile: ac },
  { id: 'contributi_cassa', sezione: 'attivita', tipo: 'euro', etichetta: 'Contributi che verserai alla tua cassa in un anno', segnaposto: 'es. 4.500', aiuto: 'Li trovi sul sito della tua cassa: si tolgono dal reddito prima dell\'imposta.', visibile: (r) => r.previdenza === 'cassa' },
  { id: 'ricavi', sezione: 'soldi', tipo: 'euro', etichetta: 'Ricavi o compensi che pensi di incassare in un anno intero', segnaposto: 'es. 30.000' },
  { id: 'spese', sezione: 'soldi', tipo: 'euro', etichetta: 'Spese vere dell\'attività in un anno (facoltativo)', segnaposto: 'es. 4.000', aiuto: 'Nel forfettario non si scaricano, ma servono a sapere quanto ti resta e per il confronto con il regime ordinario.' },
  { id: 'anno_inizio', sezione: 'soldi', tipo: 'numero', etichetta: 'Anno in cui hai aperto o aprirai la partita IVA', segnaposto: 'es. 2027' },
  { id: 'mese_inizio', sezione: 'soldi', tipo: 'elenco', etichetta: 'Mese di apertura (facoltativo)', opzioni: MESI.map((m, i) => [String(i + 1), m]), aiuto: 'Serve per il primo anno: contributi fissi e ricavi in proporzione ai mesi.', visibile: (r) => Number(r.anno_inizio) >= 2025 },
  { id: 'attivita_prima', sezione: 'primo', tipo: 'si_no', etichetta: 'Nei tre anni prima dell\'apertura hai avuto un\'altra attività d\'impresa, arte o professione?', aiuto: 'Conta anche in società o nell\'impresa di famiglia.' },
  { id: 'prosecuzione', sezione: 'primo', tipo: 'si_no', etichetta: 'La nuova attività è lo stesso lavoro che facevi prima da dipendente o collaboratore?', aiuto: 'Non conta il periodo di pratica obbligatoria per una professione (per esempio il praticantato).' },
  { id: 'subentro', sezione: 'primo', tipo: 'si_no', etichetta: 'Rilevi l\'attività di un altro (per esempio un negozio già aperto)?' },
  { id: 'ricavi_precedente', sezione: 'primo', tipo: 'euro', etichetta: 'Ricavi di quell\'attività nell\'anno prima', segnaposto: 'es. 60.000', visibile: (r) => r.subentro === true },
  { id: 'altro_reddito', sezione: 'esclusioni', tipo: 'scelta', etichetta: 'L\'anno prima hai avuto uno stipendio o una pensione?', opzioni: [['nessuno', 'No'], ['dipendente', 'Sì, lavoro dipendente o collaborazione'], ['pensione', 'Sì, una pensione']] },
  { id: 'reddito_dip', sezione: 'esclusioni', tipo: 'euro', etichetta: 'Quanto, in tutto, nell\'anno prima (lordo, dalla Certificazione Unica)', segnaposto: 'es. 28.000', aiuto: 'Il limite è 35.000 euro per chi applica il forfettario nel 2025 o nel 2026, 30.000 euro dal 2027.', visibile: (r) => r.altro_reddito === 'dipendente' || r.altro_reddito === 'pensione' },
  { id: 'cessato', sezione: 'esclusioni', tipo: 'si_no', etichetta: 'Quel lavoro dipendente è finito?', aiuto: 'Se il rapporto è cessato, il limite non conta.', visibile: (r) => r.altro_reddito === 'dipendente' },
  { id: 'ex_datore', sezione: 'esclusioni', tipo: 'si_no', etichetta: 'Fatturerai soprattutto al tuo datore di lavoro attuale o di uno dei due anni prima (o ad aziende collegate a lui)?' },
  { id: 'pratica', sezione: 'esclusioni', tipo: 'si_no', etichetta: 'Quel lavoro era la pratica obbligatoria per la tua professione?', visibile: (r) => r.ex_datore === true },
  { id: 'partecipazioni', sezione: 'esclusioni', tipo: 'si_no', etichetta: 'Hai quote di una società di persone (snc, sas), di un\'associazione professionale o di un\'impresa familiare, o controlli una srl che fa un lavoro simile al tuo?' },
  { id: 'spese_personale', sezione: 'esclusioni', tipo: 'si_no', etichetta: 'Pagherai dipendenti o collaboratori per più di 20.000 euro lordi in un anno?' },
];
