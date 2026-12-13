// Le domande di «Separazione e divorzio». Compaiono solo quelle che servono.
// I dati per la richiesta di appuntamento (sezione «lettera») restano sul dispositivo.

import { LEGAMI, FASI, FASI_UNIONE, ACCORDI, TIPI, CASE, REDDITI } from './regole.js';

export const SEZIONI = [
  { id: 'coppia', titolo: 'Voi due', aiuto: 'Le risposte restano su questo dispositivo. Lo strumento non sta dalla parte di nessuno: le regole sono le stesse per tutti e due.' },
  { id: 'figli', titolo: 'I figli in comune', aiuto: 'Contano solo i figli che avete insieme, anche adottivi. I figli di uno solo dei due non cambiano le strade.' },
  { id: 'beni', titolo: 'Casa, beni e redditi', aiuto: 'Non chiedo cifre: la legge non ha tabelle per il mantenimento, e qui non ne inventiamo.' },
  { id: 'date', titolo: 'Le date' },
  { id: 'lettera', titolo: 'Per la richiesta di appuntamento in Comune', aiuto: 'Facoltativo. Serve solo a riempire la richiesta: resta su questo dispositivo.' },
];

const matrimonio = (r) => r.legame === 'matrimonio';
const unione = (r) => r.legame === 'unione_civile';
const sposatiOUniti = (r) => matrimonio(r) || unione(r);
const conDate = (r) => matrimonio(r) && ['inizio', 'separati'].includes(r.fase);
const nessunFiglio = (r) => r.figli_minori === false && r.figli_non_autosufficienti === false && r.figli_disabili === false;
/** Quando la strada del Comune è aperta: accordo, nessun figlio che lo impedisca, niente passaggi di beni. */
export const comunePossibile = (r) => sposatiOUniti(r) && r.accordo === 'si' && nessunFiglio(r) && r.trasferimenti === false;

/** Dalle risposte del questionario alla situazione per valutaSeparazione. */
export function situazione(r = {}) {
  const s = { ...r };
  if (unione(r)) s.fase = r.fase_unione;
  delete s.fase_unione;
  return s;
}

export const DOMANDE = [
  { id: 'legame', sezione: 'coppia', tipo: 'scelta', etichetta: 'Che legame c\'è tra voi?', opzioni: Object.entries(LEGAMI) },
  { id: 'fase', sezione: 'coppia', tipo: 'scelta', etichetta: 'A che punto siete?', opzioni: Object.entries(FASI), visibile: matrimonio },
  { id: 'fase_unione', sezione: 'coppia', tipo: 'scelta', etichetta: 'A che punto siete?', aiuto: 'Per l\'unione civile non c\'è la separazione: si comincia con una dichiarazione in Comune.', opzioni: Object.entries(FASI_UNIONE), visibile: unione },
  { id: 'accordo', sezione: 'coppia', tipo: 'scelta', etichetta: 'Siete d\'accordo?', aiuto: 'Su come lasciarvi e sulle condizioni: figli, casa, soldi.', opzioni: Object.entries(ACCORDI) },
  { id: 'violenza', sezione: 'coppia', tipo: 'si_no', etichetta: 'Ci sono violenze, minacce o hai paura dell\'altra persona?', aiuto: 'Se sì, il 1522 risponde giorno e notte, gratis. Per chi subisce violenza la legge prevede tutele apposite.' },

  { id: 'figli_minori', sezione: 'figli', tipo: 'si_no', etichetta: 'Avete figli in comune minorenni?' },
  { id: 'figli_non_autosufficienti', sezione: 'figli', tipo: 'si_no', etichetta: 'Avete figli in comune maggiorenni che non sono ancora economicamente autosufficienti?', aiuto: 'Per esempio studenti o in cerca del primo lavoro, che vivono ancora con voi o a vostro carico.' },
  { id: 'figli_disabili', sezione: 'figli', tipo: 'si_no', etichetta: 'Avete figli in comune maggiorenni con disabilità grave o incapaci?', aiuto: 'Disabilità grave riconosciuta con la legge 104, art. 3, comma 3, oppure sotto tutela o amministrazione di sostegno.' },

  { id: 'casa', sezione: 'beni', tipo: 'scelta', etichetta: 'La casa dove vivete è…', opzioni: Object.entries(CASE) },
  { id: 'regime', sezione: 'beni', tipo: 'scelta', etichetta: 'Che regime dei beni avete?', aiuto: 'È scritto nell\'estratto dell\'atto di matrimonio o di unione civile. Se non avete scelto niente, è la comunione.', opzioni: [['comunione', 'Comunione dei beni'], ['separazione', 'Separazione dei beni'], ['non_so', 'Non lo so']], visibile: sposatiOUniti },
  { id: 'trasferimenti', sezione: 'beni', tipo: 'si_no', etichetta: 'Volete passarvi la casa o altri beni, o pagare una somma in un\'unica volta?', aiuto: 'Per esempio: uno cede all\'altro la sua metà della casa, o si chiude tutto con una cifra una tantum. Un assegno mensile non conta.', visibile: sposatiOUniti },
  { id: 'contratto', sezione: 'beni', tipo: 'si_no', etichetta: 'Avete firmato un contratto di convivenza davanti a un notaio o a un avvocato?', visibile: (r) => r.legame === 'convivenza' },
  { id: 'redditi', sezione: 'beni', tipo: 'scelta', etichetta: 'Come sono i vostri redditi?', aiuto: 'Serve solo a dirti quali criteri della legge ti riguardano di più. Nessun calcolo.', opzioni: Object.entries(REDDITI) },

  { id: 'tipo_separazione', sezione: 'date', tipo: 'scelta', etichetta: 'Come vi siete separati, o come pensate di farlo?', opzioni: Object.entries(TIPI), visibile: conDate },
  { id: 'data_separazione', sezione: 'date', tipo: 'data', etichetta: 'Data della separazione', aiuto: 'In tribunale: l\'udienza davanti al giudice. Con gli avvocati: la data scritta nell\'accordo. In Comune: il primo appuntamento, non la conferma. Se non c\'è ancora, scrivi la data prevista: calcolo da quando si potrà chiedere il divorzio.', visibile: conDate },
  { id: 'riconciliazione', sezione: 'date', tipo: 'si_no', etichetta: 'Dopo la separazione siete tornati a vivere insieme come coppia?', visibile: (r) => matrimonio(r) && r.fase === 'separati' },
  { id: 'data_dichiarazione', sezione: 'date', tipo: 'data', etichetta: 'In che giorno è stata fatta la dichiarazione in Comune?', visibile: (r) => unione(r) && r.fase_unione === 'dichiarato' },

  { id: 'nome', sezione: 'lettera', tipo: 'testo', etichetta: 'Il tuo nome e cognome', visibile: comunePossibile },
  { id: 'nome_altro', sezione: 'lettera', tipo: 'testo', etichetta: 'Nome e cognome dell\'altra persona', visibile: comunePossibile },
  { id: 'comune_ufficio', sezione: 'lettera', tipo: 'testo', etichetta: 'Il Comune a cui chiedete l\'appuntamento', segnaposto: 'es. Bologna', aiuto: 'Quello dove risiede uno di voi, o quello dove è iscritto o trascritto il matrimonio.', visibile: comunePossibile },
  { id: 'competenza', sezione: 'lettera', tipo: 'scelta', etichetta: 'Perché proprio quel Comune?', opzioni: [['residenza', 'Uno di noi ci risiede'], ['atto', 'Lì è iscritto o trascritto il nostro matrimonio o la nostra unione']], visibile: comunePossibile },
  { id: 'data_unione', sezione: 'lettera', tipo: 'data', etichetta: 'Data del matrimonio o dell\'unione civile', visibile: comunePossibile },
  { id: 'luogo_unione', sezione: 'lettera', tipo: 'testo', etichetta: 'Comune in cui vi siete sposati o uniti civilmente', segnaposto: 'es. Modena', visibile: comunePossibile },
  { id: 'avvocato', sezione: 'lettera', tipo: 'si_no', etichetta: 'Verrete con un avvocato?', aiuto: 'È facoltativo.', visibile: comunePossibile },
  { id: 'recapito', sezione: 'lettera', tipo: 'testo', etichetta: 'Email o telefono per la risposta', visibile: comunePossibile },
];
