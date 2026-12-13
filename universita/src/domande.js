// Le domande di «Università: tasse e borse di studio». Compaiono solo quelle che servono
// per la situazione scelta. I dati personali (sezione «tuoi») restano nel browser.

import { CASI, CORSI, ABITAZIONI, ESITI, MOTIVI, AREE, OPZIONI_ENTI, entiDi } from './regole.js';

export const SEZIONI = [
  { id: 'cosa', titolo: 'Cosa ti serve' },
  { id: 'dove', titolo: 'Dove studi', aiuto: 'La borsa e la tassa regionale dipendono dalla Regione dell\'università, non da quella dove abiti.' },
  { id: 'corso', titolo: 'Il tuo corso', aiuto: 'Anni e crediti li trovi nel libretto online del tuo ateneo.' },
  { id: 'soldi', titolo: 'ISEE e condizione', aiuto: 'ISEE e ISPE sono scritti nell\'attestazione ISEE per le prestazioni universitarie.' },
  { id: 'esito', titolo: 'Cosa ti hanno comunicato', aiuto: 'Le trovi nella graduatoria o nella comunicazione dell\'ente.' },
  { id: 'spese', titolo: 'Le spese dell\'anno', aiuto: 'Quello che hai pagato tra gennaio e dicembre.' },
  { id: 'tuoi', titolo: 'I dati per la lettera', aiuto: 'Restano su questo dispositivo e servono solo a riempire la lettera.' },
];

const caso = (...c) => (r) => c.includes(r.caso);
const studio = caso('tasse', 'borsa', 'esito');
const borsa = caso('borsa', 'esito');
const lettera = (r) => r.caso === 'esito' && Boolean(r.esito_tipo) && r.esito_tipo !== 'idoneo';

export const DOMANDE = [
  { id: 'caso', sezione: 'cosa', tipo: 'scelta', etichetta: 'Cosa ti serve?', opzioni: CASI },

  { id: 'area', sezione: 'dove', tipo: 'elenco', etichetta: 'In quale Regione è la tua università?', opzioni: AREE, visibile: studio },
  { id: 'ente', sezione: 'dove', tipo: 'elenco', etichetta: 'Quale ente o università gestisce la tua borsa?', aiuto: 'Nella tua Regione ce n\'è più di uno: scegli quello della città o dell\'ateneo dove studi.', opzioni: OPZIONI_ENTI, visibile: (r) => studio(r) && entiDi(r.area).length > 1 },
  { id: 'statale', sezione: 'dove', tipo: 'si_no', etichetta: 'L\'università è statale?', aiuto: 'Le telematiche e le private non sono statali.', visibile: caso('tasse', 'detrazioni') },

  { id: 'corso', sezione: 'corso', tipo: 'scelta', etichetta: 'Che corso frequenti?', opzioni: CORSI, visibile: studio },
  { id: 'anno', sezione: 'corso', tipo: 'numero', segnaposto: 'es. 2', etichetta: 'Da quanti anni sei iscritto a questo corso, contando il 2026/27?', aiuto: 'Al primo anno scrivi 1. Conta anche gli anni fuori corso.', visibile: studio },
  { id: 'cfu_anno', sezione: 'corso', tipo: 'numero', segnaposto: 'es. 36', etichetta: 'Crediti fatti dall\'11 agosto 2025 al 10 agosto 2026', aiuto: 'Al secondo anno: i crediti del primo anno registrati entro il 10 agosto 2026.', visibile: (r) => r.caso === 'tasse' && Number(r.anno) > 1 },
  { id: 'cfu_totali', sezione: 'corso', tipo: 'numero', segnaposto: 'es. 85', etichetta: 'Crediti in tutto al 10 agosto 2026', aiuto: 'Tutti i crediti riconosciuti per questo corso, registrati entro il 10 agosto.', visibile: (r) => borsa(r) && Number(r.anno) > 1 && r.esito_tipo !== 'revoca' },
  { id: 'bonus_usato', sezione: 'corso', tipo: 'numero', segnaposto: 'es. 0', etichetta: 'Crediti di bonus già usati negli anni scorsi', aiuto: 'Il bonus si usa per la borsa quando mancano pochi crediti. Se non l\'hai mai usato scrivi 0.', visibile: (r) => borsa(r) && Number(r.anno) > 2 && r.corso !== 'magistrale' && r.esito_tipo !== 'revoca' },
  { id: 'bonus_residuo', sezione: 'corso', tipo: 'numero', segnaposto: 'es. 5', etichetta: 'Crediti di bonus della triennale non usati', aiuto: 'Nella magistrale puoi usare il bonus rimasto dalla triennale (al massimo 15).', visibile: (r) => borsa(r) && Number(r.anno) > 1 && r.corso === 'magistrale' && r.esito_tipo !== 'revoca' },
  { id: 'gia_titolo', sezione: 'corso', tipo: 'si_no', etichetta: 'Hai già una laurea dello stesso livello?', aiuto: 'La borsa spetta per il primo titolo di quel livello.', visibile: caso('borsa') },

  { id: 'isee', sezione: 'soldi', tipo: 'euro', segnaposto: 'es. 18.500', etichetta: 'Il tuo ISEE per le prestazioni universitarie', visibile: studio },
  { id: 'ispe', sezione: 'soldi', tipo: 'euro', segnaposto: 'es. 32.000', etichetta: 'Il tuo ISPE (indicatore del patrimonio)', aiuto: 'È nell\'attestazione ISEE, accanto all\'ISEE.', visibile: borsa },
  { id: 'abitazione', sezione: 'soldi', tipo: 'scelta', etichetta: 'Dove vivi mentre studi?', opzioni: ABITAZIONI, visibile: borsa },
  { id: 'stem', sezione: 'soldi', tipo: 'si_no', etichetta: 'Sei una studentessa iscritta a un corso STEM (scienze, tecnologia, ingegneria, matematica)?', visibile: borsa },
  { id: 'disabilita', sezione: 'soldi', tipo: 'si_no', etichetta: 'Hai un handicap riconosciuto (legge 104, art. 3, comma 1) o un\'invalidità almeno del 66%?', visibile: studio },

  { id: 'esito_tipo', sezione: 'esito', tipo: 'scelta', etichetta: 'Cosa ti hanno comunicato?', opzioni: ESITI, visibile: caso('esito') },
  { id: 'motivo', sezione: 'esito', tipo: 'scelta', etichetta: 'Per quale motivo?', opzioni: MOTIVI, visibile: (r) => r.caso === 'esito' && r.esito_tipo === 'escluso' },
  { id: 'cfu_30nov', sezione: 'esito', tipo: 'numero', segnaposto: 'es. 18', etichetta: 'Quanti crediti avevi al 30 novembre?', aiuto: 'Al 30 novembre dell\'anno dopo l\'iscrizione al primo anno.', visibile: (r) => r.caso === 'esito' && r.esito_tipo === 'revoca' },
  { id: 'data_esito', sezione: 'esito', tipo: 'data', etichetta: 'Quando ti è arrivata la comunicazione (o è uscita la graduatoria)?', visibile: lettera },
  { id: 'giorni_ente', sezione: 'esito', tipo: 'numero', segnaposto: 'es. 10', etichetta: 'Entro quanti giorni il bando permette di chiedere il riesame?', aiuto: 'Lo scrive il bando, all\'articolo sulle graduatorie o sui ricorsi.', visibile: lettera },

  { id: 'tasse_pagate', sezione: 'spese', tipo: 'euro', segnaposto: 'es. 1.250', etichetta: 'Tasse universitarie pagate nell\'anno', visibile: caso('detrazioni') },
  { id: 'affitto', sezione: 'spese', tipo: 'euro', segnaposto: 'es. 4.200', etichetta: 'Affitto pagato nell\'anno da fuori sede (0 se non sei fuori sede)', visibile: caso('detrazioni') },
  { id: 'distanza', sezione: 'spese', tipo: 'si_no', etichetta: 'L\'università è ad almeno 100 km dal tuo Comune di residenza?', visibile: (r) => r.caso === 'detrazioni' && Number(r.affitto) > 0 },
  { id: 'provincia_diversa', sezione: 'spese', tipo: 'si_no', etichetta: 'È in un\'altra provincia?', visibile: (r) => r.caso === 'detrazioni' && Number(r.affitto) > 0 },
  { id: 'contratto', sezione: 'spese', tipo: 'si_no', etichetta: 'Hai un contratto d\'affitto regolare o un posto in una residenza o un collegio?', visibile: (r) => r.caso === 'detrazioni' && Number(r.affitto) > 0 },
  { id: 'tracciabile', sezione: 'spese', tipo: 'si_no', etichetta: 'Hai pagato con bonifico, carta o bollettino (non in contanti)?', visibile: caso('detrazioni') },
  { id: 'reddito', sezione: 'spese', tipo: 'euro', segnaposto: 'es. 38.000', etichetta: 'Reddito complessivo di chi detrae (facoltativo)', aiuto: 'Serve solo sopra 75.000 euro, quando le detrazioni hanno un tetto.', visibile: caso('detrazioni') },

  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome e cognome', visibile: lettera },
  { id: 'matricola', sezione: 'tuoi', tipo: 'testo', etichetta: 'Matricola o numero della domanda', visibile: lettera },
  { id: 'ateneo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Università e corso', segnaposto: 'es. Università di Bari, Economia', visibile: lettera },
  { id: 'recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC o email dove ricevere la risposta', visibile: lettera },
  { id: 'pec_ente', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC dell\'ente', aiuto: 'La trovi sul sito dell\'ente, alla voce «Contatti» o «Amministrazione trasparente».', visibile: lettera },
  { id: 'comune_firma', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo in cui firmi', segnaposto: 'es. Bari', visibile: lettera },
];
