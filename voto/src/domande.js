// Le domande di «Come si vota». Nessun dato personale: niente nome, niente data di nascita,
// niente indirizzo. Il Comune (e quello dove abiti per studio o lavoro) lo sceglie la ricerca
// dell'interfaccia; nell'indirizzo della pagina va al massimo il codice ISTAT del Comune.

import { ELEZIONI, REFERENDUM } from './regole.js';

export const SEZIONI = [
  { id: 'voto', titolo: 'Che voto' },
  { id: 'tu', titolo: 'Chi vota' },
  { id: 'dove', titolo: 'Dove sei iscritto', sempre: true, aiuto: 'Il Comune nelle cui liste elettorali sei iscritto: quello di residenza, o quello dell\'AIRE se vivi all\'estero.' },
  { id: 'fuori', titolo: 'Studio, lavoro o cure fuori regione' },
  { id: 'salute', titolo: 'Se ti serve un aiuto', aiuto: 'Rispondi solo se ti riguarda. Le risposte restano su questo dispositivo.' },
  { id: 'tessera', titolo: 'La tessera elettorale' },
];

const NAZ = ['politiche', 'europee', 'referendum'];
const italiano = (r) => r.cittadinanza === 'italiana';
const inItalia = (r) => italiano(r) && r.estero === 'no';
const fuori = (r) => ['studio', 'lavoro', 'cure', 'caregiver'].includes(r.fuori_sede);
const cura = (r) => ['cure', 'caregiver'].includes(r.fuori_sede);
const nazionale = (r) => NAZ.includes(r.tipo);

/** Dalle risposte del questionario ai due argomenti di comeSiVota. */
export function argomenti(r = {}) {
  const persona = { ...r };
  for (const k of ['tipo', 'referendum', 'data', 'data_fine']) delete persona[k];
  return { persona, elezione: { tipo: r.tipo, referendum: r.referendum, data: r.data, data_fine: r.data_fine } };
}

export const DOMANDE = [
  { id: 'tipo', sezione: 'voto', tipo: 'scelta', etichetta: 'Per che cosa si vota?', opzioni: Object.entries(ELEZIONI) },
  { id: 'referendum', sezione: 'voto', tipo: 'scelta', etichetta: 'Che referendum?', opzioni: Object.entries(REFERENDUM), visibile: (r) => r.tipo === 'referendum' },
  { id: 'data', sezione: 'voto', tipo: 'data', etichetta: 'Quando si vota? (il primo giorno)', aiuto: 'La data la fissa un decreto e la trovi sul sito del Ministero dell\'Interno e del tuo Comune. Se non c\'è ancora, lascia vuoto: ti diciamo le regole e le scadenze che non dipendono dalla data.', visibile: (r) => Boolean(r.tipo) },
  { id: 'data_fine', sezione: 'voto', tipo: 'data', etichetta: 'Ultimo giorno del periodo di voto europeo', aiuto: 'Per chi è all\'estero per un periodo: il termine per votare al consolato si conta da qui. Lo pubblica il Ministero in Gazzetta Ufficiale.', visibile: (r) => r.tipo === 'europee' && r.estero === 'temporaneo' },

  { id: 'cittadinanza', sezione: 'tu', tipo: 'scelta', etichetta: 'Che cittadinanza hai?', opzioni: [['italiana', 'Italiana'], ['ue', 'Di un altro Paese dell\'Unione europea'], ['altra', 'Di un Paese fuori dall\'Unione europea']] },
  { id: 'eta', sezione: 'tu', tipo: 'numero', segnaposto: 'es. 34', etichetta: 'Quanti anni hai?' },
  { id: 'diciotto', sezione: 'tu', tipo: 'si_no', etichetta: 'Compi 18 anni entro il primo giorno del voto?', visibile: (r) => Number(r.eta) === 17 },
  { id: 'ue_iscritto', sezione: 'tu', tipo: 'si_no', nonSo: true, etichetta: 'Sei già iscritto nella lista elettorale aggiunta del tuo Comune?', aiuto: 'Te l\'ha comunicato il Comune dopo una domanda fatta per un voto precedente.', visibile: (r) => r.cittadinanza === 'ue' && ['comunali', 'europee'].includes(r.tipo) },

  { id: 'estero', sezione: 'dove', tipo: 'scelta', etichetta: 'Vivi in Italia?', visibile: italiano,
    opzioni: [['no', 'Sì, vivo in Italia'], ['temporaneo', 'Vivo in Italia ma sono all\'estero per un periodo (lavoro, studio, cure)'], ['aire', 'No, vivo all\'estero e sono iscritto all\'AIRE']] },
  { id: 'estero_ue', sezione: 'dove', tipo: 'si_no', etichetta: 'Il Paese in cui ti trovi è nell\'Unione europea?', visibile: (r) => italiano(r) && ['aire', 'temporaneo'].includes(r.estero) && r.tipo === 'europee' },
  { id: 'motivo_estero', sezione: 'dove', tipo: 'scelta', etichetta: 'Perché sei all\'estero?', visibile: (r) => italiano(r) && r.estero === 'temporaneo' && nazionale(r),
    opzioni: [['lavoro', 'Lavoro'], ['studio', 'Studio'], ['cure', 'Cure mediche'], ['familiare', 'Accompagno un familiare con cui vivo, che è lì per uno di questi motivi']] },
  { id: 'mesi_estero', sezione: 'dove', tipo: 'numero', segnaposto: 'es. 6', etichetta: 'Per quanti mesi in tutto resti all\'estero?', aiuto: 'Servono almeno tre mesi, e il periodo deve comprendere il giorno del voto.', visibile: (r) => italiano(r) && r.estero === 'temporaneo' && ['politiche', 'referendum'].includes(r.tipo) },

  { id: 'fuori_sede', sezione: 'fuori', tipo: 'scelta', etichetta: 'Abiti per un periodo in un\'altra regione?', visibile: inItalia,
    opzioni: [['no', 'No'], ['studio', 'Sì, per studio'], ['lavoro', 'Sì, per lavoro'], ['cure', 'Sì, per curarmi in una struttura sanitaria'], ['caregiver', 'Sì, per assistere un familiare in cura (anche un figlio minore)']] },
  { id: 'mesi_fuori', sezione: 'fuori', tipo: 'numero', segnaposto: 'es. 5', etichetta: 'Per quanti mesi in tutto?', aiuto: 'La permanenza prevista: servono almeno 9 mesi per studio o lavoro, 3 per le cure o l\'assistenza.', visibile: (r) => inItalia(r) && fuori(r) && nazionale(r) },
  { id: 'dal', sezione: 'fuori', tipo: 'data', etichetta: 'Da quando sei lì (o da quando inizi)?', aiuto: 'Serve per capire quale termine vale: 31 dicembre, oppure 30 giorni per chi diventa fuori sede dopo.', visibile: (r) => inItalia(r) && fuori(r) && nazionale(r) },
  { id: 'comprende_voto', sezione: 'fuori', tipo: 'si_no', nonSo: true, etichetta: 'Il periodo di cure comprende il giorno del voto?', visibile: (r) => inItalia(r) && cura(r) && nazionale(r) },

  { id: 'aiuto_cabina', sezione: 'salute', tipo: 'si_no', etichetta: 'Ti serve qualcuno in cabina per votare?', aiuto: 'Per esempio se non vedi, non puoi usare le mani o sei paralizzato.' },
  { id: 'barriere', sezione: 'salute', tipo: 'si_no', etichetta: 'Ti muovi in sedia a ruote o con grande difficoltà?' },
  { id: 'casa', sezione: 'salute', tipo: 'si_no', etichetta: 'Non puoi uscire di casa, neanche con un trasporto, per una malattia gravissima o perché dipendi da apparecchi medici?' },
  { id: 'ricoverato', sezione: 'salute', tipo: 'si_no', etichetta: 'Sarai ricoverato in ospedale o in una casa di cura nei giorni del voto?' },
  { id: 'stesso_comune', sezione: 'salute', tipo: 'si_no', nonSo: true, etichetta: 'La casa o l\'ospedale sono nel Comune in cui voti?', aiuto: 'Per le comunali si vota a casa o in ospedale solo nel proprio Comune.', visibile: (r) => r.tipo === 'comunali' && (r.casa === true || r.ricoverato === true) },

  { id: 'tessera', sezione: 'tessera', tipo: 'scelta', etichetta: 'Com\'è la tua tessera elettorale?', visibile: (r) => r.estero !== 'aire',
    opzioni: [['ok', 'Ce l\'ho e ha ancora spazi liberi'], ['piena', 'Gli spazi per i timbri sono finiti'], ['persa', 'L\'ho persa o me l\'hanno rubata'], ['rovinata', 'È rovinata'], ['mai', 'Non l\'ho mai ricevuta (per esempio ho cambiato Comune o ho appena compiuto 18 anni)']] },
];
