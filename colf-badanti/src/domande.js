// Le domande di «Colf, badanti e baby sitter». Compaiono solo quelle che servono.
// I dati per la lettera e il prospetto (sezione «tuoi») restano nel browser e non vanno mai nell'indirizzo.

import { CONVIVENZE, FONTI } from './regole.js';

const L = FONTI.minimi.livelli;
export const SEZIONI = [
  { id: 'rapporto', titolo: 'Il rapporto di lavoro', aiuto: 'Il livello dipende dalla mansione che prevale. Chi assiste una persona non autosufficiente è almeno C super.' },
  { id: 'paga', titolo: 'La paga', aiuto: 'Se la lasci vuota usiamo il minimo del contratto collettivo 2026.' },
  { id: 'assistito', titolo: 'Chi viene assistito', aiuto: 'Serve per la detrazione e i bonus per gli anziani. Facoltativo.' },
  { id: 'tuoi', titolo: 'I dati per la lettera e il prospetto', aiuto: 'Restano su questo dispositivo e servono solo a riempire i documenti da stampare.' },
];

export const OPZIONI_LIVELLO = Object.entries(L).map(([k, v]) => [k, `${v.nome}: ${v.profilo.charAt(0).toLowerCase()}${v.profilo.slice(1)}`]);
const conv = (r) => Boolean(r.convivenza);
const convive = (r) => r.convivenza === 'convivente' || r.convivenza === 'convivente_ridotto';

export const DOMANDE = [
  { id: 'convivenza', sezione: 'rapporto', tipo: 'scelta', etichetta: 'Vive in casa con te?', opzioni: CONVIVENZE },
  { id: 'livello', sezione: 'rapporto', tipo: 'elenco', etichetta: 'Livello e mansione', opzioni: OPZIONI_LIVELLO, visibile: conv },
  { id: 'ore_settimana', sezione: 'rapporto', tipo: 'numero', passo: '0.5', etichetta: 'Ore di lavoro a settimana', segnaposto: 'es. 25', aiuto: 'Al massimo 54 per chi vive in casa, 30 per la convivenza ridotta, 40 per chi lavora a ore.', visibile: conv },
  { id: 'data_inizio', sezione: 'rapporto', tipo: 'data', etichetta: 'Data di inizio del lavoro (anche prevista)', aiuto: 'Serve per la comunicazione all\'INPS, gli scatti di anzianità e il preavviso.', visibile: conv },
  { id: 'tempo_determinato', sezione: 'rapporto', tipo: 'si_no', etichetta: 'È un contratto a termine?', visibile: conv },
  { id: 'sostituzione', sezione: 'rapporto', tipo: 'si_no', etichetta: 'Sostituisce un lavoratore assente (malattia, maternità, ferie)?', visibile: (r) => r.tempo_determinato === true },
  { id: 'parente', sezione: 'rapporto', tipo: 'si_no', etichetta: 'È un tuo parente o affine fino al terzo grado che vive con te?', aiuto: 'Cambia di poco i contributi e l\'INPS controlla il rapporto prima di accettarlo.', visibile: conv },
  { id: 'vitto_alloggio', sezione: 'paga', tipo: 'scelta', etichetta: 'Vitto e alloggio', opzioni: [['natura', 'Li offro io in casa (in natura)'], ['denaro', 'Li pago in denaro (indennità sostitutiva)']], visibile: convive },
  { id: 'bambini_6', sezione: 'paga', tipo: 'si_no', etichetta: 'Assiste bambini sotto i 6 anni?', aiuto: 'Per la baby sitter di livello B super c\'è un\'indennità in più.', visibile: (r) => r.livello === 'BS' },
  { id: 'piu_persone', sezione: 'paga', tipo: 'si_no', etichetta: 'Assiste più di una persona non autosufficiente?', visibile: (r) => r.livello === 'CS' || r.livello === 'DS' },
  { id: 'uni', sezione: 'paga', tipo: 'si_no', etichetta: 'Ha la certificazione di qualità UNI 11766?', visibile: (r) => ['B', 'BS', 'CS'].includes(r.livello) },
  { id: 'paga', sezione: 'paga', tipo: 'euro', etichetta: 'Paga lorda che vuoi dare (facoltativa)', segnaposto: 'es. 9,50 l\'ora o 1.300 al mese', aiuto: 'Al mese per chi vive in casa, all\'ora per chi lavora a ore. Senza vitto e alloggio.', visibile: (r) => Boolean(r.livello) },
  { id: 'non_autosufficiente', sezione: 'assistito', tipo: 'si_no', etichetta: 'La persona assistita è non autosufficiente, con certificato medico?' },
  { id: 'reddito', sezione: 'assistito', tipo: 'euro', etichetta: 'Reddito complessivo dell\'anno di chi paga', segnaposto: 'es. 28.000', aiuto: 'La detrazione del 19% spetta fino a 40.000 € di reddito.', visibile: (r) => r.non_autosufficiente === true },
  { id: 'eta_assistito', sezione: 'assistito', tipo: 'numero', etichetta: 'Età della persona assistita', segnaposto: 'es. 84' },
  { id: 'accompagnamento', sezione: 'assistito', tipo: 'si_no', etichetta: 'Ha l\'indennità di accompagnamento?', visibile: (r) => Number(r.eta_assistito) >= 80 },
  { id: 'isee_sociosanitario', sezione: 'assistito', tipo: 'euro', etichetta: 'ISEE sociosanitario', segnaposto: 'es. 5.400', aiuto: 'Per la prestazione universale serve un ISEE sociosanitario fino a 6.000 €.', visibile: (r) => Number(r.eta_assistito) >= 80 && r.accompagnamento === true },
  { id: 'datore', sezione: 'tuoi', tipo: 'testo', etichetta: 'Datore di lavoro: nome e cognome', segnaposto: 'nome e cognome' },
  { id: 'lavoratore', sezione: 'tuoi', tipo: 'testo', etichetta: 'Lavoratore: nome e cognome', segnaposto: 'nome e cognome' },
  { id: 'luogo_lavoro', sezione: 'tuoi', tipo: 'testo', etichetta: 'Indirizzo dove si lavora', segnaposto: 'via, numero, Comune' },
  { id: 'mansioni', sezione: 'tuoi', tipo: 'testo', etichetta: 'Mansioni in breve', segnaposto: 'es. assistenza alla signora, spesa e pasti' },
  { id: 'orario_testo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Come è distribuito l\'orario', segnaposto: 'es. dal lunedì al venerdì, dalle 9 alle 13' },
  { id: 'ferie_periodo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Periodo concordato per le ferie', segnaposto: 'es. tre settimane ad agosto' },
  { id: 'mese', sezione: 'tuoi', tipo: 'testo', etichetta: 'Mese del prospetto paga', segnaposto: 'es. gennaio 2027' },
];
