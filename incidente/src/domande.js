// Le domande di «Incidente stradale e assicurazione». Compaiono solo quelle che servono.
// I dati per la lettera (sezione «tuoi») restano nel browser e non entrano mai nell'indirizzo.

import { RUOLI, ALTRI, DANNI, COLPE, MODULI_CAI, RISPOSTE, RISPOSTE_RECLAMO } from './regole.js';

export const SEZIONI = [
  { id: 'fatti', titolo: 'L\'incidente', aiuto: 'Bastano poche risposte per sapere a chi chiedere il risarcimento.' },
  { id: 'danni', titolo: 'I danni' },
  { id: 'seguito', titolo: 'Cosa hai già fatto', aiuto: 'Le date sono quelle in cui le lettere sono arrivate: le trovi sulla ricevuta della raccomandata o della PEC.' },
  { id: 'reclamo', titolo: 'Il reclamo', aiuto: 'Serve prima di rivolgerti all\'IVASS o all\'Arbitro Assicurativo.' },
  { id: 'tuoi', titolo: 'I dati per le lettere', aiuto: 'Restano su questo dispositivo e servono solo a riempire le lettere.' },
];

const conducente = (r) => r.ruolo === 'conducente';
const conAltro = (r) => conducente(r) && ['assicurato', 'estero'].includes(r.altro_veicolo) && r.dove !== 'estero';
const richiesta = (r) => Boolean(r.data_richiesta);
const lettere = (r) => Boolean(r.ruolo && r.altro_veicolo && r.altro_veicolo !== 'nessuno');

export const DOMANDE = [
  { id: 'data_incidente', sezione: 'fatti', tipo: 'data', etichetta: 'Quando è successo l\'incidente?' },
  { id: 'dove', sezione: 'fatti', tipo: 'scelta', etichetta: 'Dove?', opzioni: [['italia', 'In Italia'], ['estero', 'All\'estero']] },
  { id: 'ruolo', sezione: 'fatti', tipo: 'scelta', etichetta: 'Come eri coinvolto?', opzioni: RUOLI },
  { id: 'altro_veicolo', sezione: 'fatti', tipo: 'scelta', etichetta: 'Quale altro veicolo c\'era?', aiuto: 'Se eri passeggero, pensa al veicolo che ha urtato quello su cui eri; se l\'incidente è stato da solo, scegli l\'ultima voce.', opzioni: ALTRI },
  { id: 'due_veicoli', sezione: 'fatti', tipo: 'si_no', etichetta: 'Erano coinvolti solo due veicoli a motore, il tuo e l\'altro?', visibile: (r) => conAltro(r) && r.altro_veicolo === 'assicurato' },
  { id: 'colpa', sezione: 'fatti', tipo: 'scelta', etichetta: 'Di chi è la colpa, secondo te?', aiuto: 'Non decide questo strumento: serve per capire cosa puoi chiedere.', opzioni: COLPE, visibile: (r) => conducente(r) && r.altro_veicolo && r.altro_veicolo !== 'nessuno' },
  { id: 'cai', sezione: 'fatti', tipo: 'scelta', etichetta: 'Avete compilato la constatazione amichevole (modulo CAI, il vecchio CID)?', opzioni: MODULI_CAI, visibile: conAltro },
  { id: 'testimoni', sezione: 'fatti', tipo: 'si_no', etichetta: 'Ci sono testimoni?', visibile: (r) => Boolean(r.ruolo) },
  { id: 'polizia', sezione: 'fatti', tipo: 'si_no', etichetta: 'Sono intervenuti polizia, carabinieri o vigili?', visibile: (r) => Boolean(r.ruolo) },

  { id: 'danni', sezione: 'danni', tipo: 'scelta', etichetta: 'Che danni ci sono?', opzioni: DANNI },
  { id: 'importo_richiesto', sezione: 'danni', tipo: 'euro', segnaposto: 'es. 3.200', etichetta: 'Quanto chiedi di risarcimento? (facoltativo)', aiuto: 'Il preventivo o la fattura del carrozziere, le spese mediche, i giorni di lavoro persi. Serve per i limiti dell\'Arbitro Assicurativo.', visibile: (r) => Boolean(r.danni) },

  { id: 'denuncia_fatta', sezione: 'seguito', tipo: 'si_no', etichetta: 'Hai già avvisato la tua assicurazione?', visibile: conducente },
  { id: 'data_richiesta', sezione: 'seguito', tipo: 'data', etichetta: 'Quando l\'assicurazione ha ricevuto la tua richiesta di risarcimento?', aiuto: 'La data sulla ricevuta della raccomandata o della PEC. Con ferite, quella in cui ha ricevuto anche il certificato di guarigione. Se non l\'hai ancora mandata, lascia vuoto.', visibile: lettere },
  { id: 'risposta', sezione: 'seguito', tipo: 'scelta', etichetta: 'Cosa ti hanno risposto?', opzioni: RISPOSTE, visibile: richiesta },
  { id: 'data_integrazioni', sezione: 'seguito', tipo: 'data', etichetta: 'Quando hanno ricevuto i documenti in più?', visibile: (r) => richiesta(r) && r.risposta === 'integrazioni' },
  { id: 'data_controlli', sezione: 'seguito', tipo: 'data', etichetta: 'Quando ti hanno scritto che devono fare altri controlli?', visibile: (r) => richiesta(r) && r.risposta === 'controlli' },
  { id: 'importo_offerto', sezione: 'seguito', tipo: 'euro', segnaposto: 'es. 1.800', etichetta: 'Quanto ti hanno offerto?', visibile: (r) => richiesta(r) && r.risposta === 'offerta' },
  { id: 'offerta_accettata', sezione: 'seguito', tipo: 'scelta', etichetta: 'Hai accettato l\'offerta?', opzioni: [['si', 'Sì'], ['no', 'No, non mi basta'], ['non_ancora', 'Non ho ancora deciso']], visibile: (r) => richiesta(r) && r.risposta === 'offerta' },
  { id: 'data_accettazione', sezione: 'seguito', tipo: 'data', etichetta: 'Quando hanno ricevuto il tuo sì?', visibile: (r) => richiesta(r) && r.risposta === 'offerta' && r.offerta_accettata === 'si' },
  { id: 'data_sollecito', sezione: 'seguito', tipo: 'data', etichetta: 'Hai già mandato un sollecito scritto? Quando è arrivato? (facoltativo)', aiuto: 'Serve per la prescrizione: ogni richiesta scritta fa ripartire i due anni.', visibile: richiesta },

  { id: 'data_reclamo', sezione: 'reclamo', tipo: 'data', etichetta: 'Quando l\'ufficio reclami ha ricevuto il tuo reclamo?', aiuto: 'Se non l\'hai ancora fatto, lascia vuoto.', visibile: (r) => richiesta(r) && r.risposta !== 'pagato' },
  { id: 'risposta_reclamo', sezione: 'reclamo', tipo: 'scelta', etichetta: 'Come hanno risposto al reclamo?', opzioni: RISPOSTE_RECLAMO, visibile: (r) => Boolean(r.data_reclamo) },

  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome e cognome', visibile: lettere },
  { id: 'recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'Indirizzo, PEC o email dove ricevere la risposta', visibile: lettere },
  { id: 'compagnia', sezione: 'tuoi', tipo: 'testo', etichetta: 'L\'assicurazione a cui scrivi', segnaposto: 'es. il nome che trovi sul contrassegno o sulla polizza', visibile: lettere },
  { id: 'pec_compagnia', sezione: 'tuoi', tipo: 'testo', etichetta: 'La sua PEC o l\'indirizzo dell\'ufficio sinistri', aiuto: 'Lo trovi sul sito dell\'assicurazione; per l\'ufficio reclami c\'è l\'elenco dell\'IVASS.', visibile: lettere },
  { id: 'compagnia_altro', sezione: 'tuoi', tipo: 'testo', etichetta: 'L\'assicurazione dell\'altro veicolo', visibile: (r) => lettere(r) && r.ruolo === 'conducente' && r.altro_veicolo === 'assicurato' },
  { id: 'numero_sinistro', sezione: 'tuoi', tipo: 'testo', etichetta: 'Numero del sinistro, se te l\'hanno dato', segnaposto: 'es. 2026/123456', visibile: lettere },
  { id: 'luogo_incidente', sezione: 'tuoi', tipo: 'testo', etichetta: 'Dove è successo, e a che ora', segnaposto: 'es. via Roma all\'incrocio con via Verdi, Bari, verso le 18', visibile: lettere },
  { id: 'targa_mia', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il tuo veicolo e la targa', segnaposto: 'es. Fiat Panda AB123CD', visibile: (r) => lettere(r) && r.ruolo === 'conducente' },
  { id: 'targa_altro', sezione: 'tuoi', tipo: 'testo', etichetta: 'L\'altro veicolo e la targa', segnaposto: 'es. Ford Focus EF456GH', visibile: (r) => lettere(r) && r.altro_veicolo !== 'non_identificato' },
  { id: 'dinamica', sezione: 'tuoi', tipo: 'area', etichetta: 'Come è andata', segnaposto: 'es. ero fermo al semaforo rosso quando sono stato tamponato', visibile: lettere },
  { id: 'visione_veicolo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Dove e quando si può vedere il veicolo per la perizia', segnaposto: 'es. carrozzeria di via Mazzini 4, dal lunedì al venerdì, 9-18', aiuto: 'Almeno cinque giorni non festivi.', visibile: (r) => lettere(r) && r.ruolo === 'conducente' },
  { id: 'nomi_testimoni', sezione: 'tuoi', tipo: 'area', etichetta: 'Nomi e recapiti dei testimoni', visibile: (r) => lettere(r) && r.testimoni === true },
  { id: 'luogo_firma', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo in cui firmi', segnaposto: 'es. Bari', visibile: lettere },
];
