// Le domande di «Lavoro: i tuoi diritti». Compaiono solo quelle che servono
// per la situazione scelta. I dati personali (sezione «tuoi») restano nel browser.

import { CASI, ITL } from './regole.js';

export const SEZIONI = [
  { id: 'cosa', titolo: 'La situazione' },
  { id: 'fatti', titolo: 'I fatti', aiuto: 'Le date le trovi sulla lettera, sulla ricevuta della PEC o della raccomandata, nel contratto e in busta paga.' },
  { id: 'lavoro', titolo: 'Il tuo rapporto di lavoro', aiuto: 'Servono per capire quali tutele valgono.' },
  { id: 'seguito', titolo: 'Cosa hai già fatto', aiuto: 'Serve per calcolare le scadenze del passo successivo.' },
  { id: 'tuoi', titolo: 'I dati per la lettera', aiuto: 'Restano su questo dispositivo e servono solo a riempire il documento.' },
];

const caso = (...c) => (r) => c.includes(r.caso);
const lic = caso('licenziamento');
const PROVINCE = Object.entries(ITL.province).map(([k, v]) => [k, v.nome]).sort((a, b) => a[1].localeCompare(b[1], 'it'));
export const LETTERE = ['licenziamento', 'contestazione', 'termine', 'tfr', 'stipendio', 'ferie'];
const lettera = (r) => LETTERE.includes(r.caso);

export const DOMANDE = [
  { id: 'caso', sezione: 'cosa', tipo: 'scelta', etichetta: 'Cosa ti succede?', opzioni: CASI },
  { id: 'provincia', sezione: 'cosa', tipo: 'elenco', etichetta: 'Provincia in cui lavori (facoltativa)', aiuto: 'Per indicarti l\'Ispettorato territoriale del lavoro con la sua PEC.', opzioni: PROVINCE, visibile: (r) => Boolean(r.caso) },

  // 1. licenziamento
  {
    id: 'tipo_licenziamento', sezione: 'fatti', tipo: 'scelta', etichetta: 'Che motivo ti hanno dato?', visibile: lic,
    opzioni: [
      ['giusta_causa', 'Giusta causa: licenziato in tronco, senza preavviso'],
      ['disciplinare', 'Un mio comportamento (motivo disciplinare), con preavviso'],
      ['economico', 'Motivi economici o organizzativi: crisi, riorganizzazione, posto soppresso'],
      ['prova', 'Non ho superato il periodo di prova'],
      ['orale', 'Me l\'hanno detto solo a voce'],
      ['non_so', 'Non lo so, la lettera non lo dice'],
    ],
  },
  { id: 'forma_scritta', sezione: 'fatti', tipo: 'si_no', etichetta: 'Hai ricevuto una lettera (o una PEC) di licenziamento?', visibile: (r) => lic(r) && r.tipo_licenziamento !== 'orale' },
  { id: 'motivi_indicati', sezione: 'fatti', tipo: 'si_no', etichetta: 'La lettera spiega i motivi?', visibile: (r) => lic(r) && r.forma_scritta === true },
  { id: 'data_ricezione', sezione: 'fatti', tipo: 'data', etichetta: 'Quando l\'hai ricevuta?', aiuto: 'Il giorno di consegna della raccomandata o della PEC (o dei motivi, se sono arrivati dopo). Da qui partono i 60 giorni.', visibile: (r) => lic(r) && r.forma_scritta !== false && r.tipo_licenziamento !== 'orale' },
  { id: 'patto_prova_scritto', sezione: 'fatti', tipo: 'si_no', etichetta: 'Il periodo di prova era scritto nel contratto?', visibile: (r) => lic(r) && r.tipo_licenziamento === 'prova' },
  { id: 'contestazione_ricevuta', sezione: 'fatti', tipo: 'si_no', etichetta: 'Prima ti avevano contestato i fatti per iscritto?', visibile: (r) => lic(r) && ['giusta_causa', 'disciplinare'].includes(r.tipo_licenziamento) },
  { id: 'data_contestazione', sezione: 'fatti', tipo: 'data', etichetta: 'Quando hai ricevuto la contestazione?', visibile: (r) => (lic(r) && r.contestazione_ricevuta === true) || r.caso === 'contestazione' },
  { id: 'procedura_itl', sezione: 'fatti', tipo: 'si_no', etichetta: 'Prima del licenziamento sei stato convocato all\'Ispettorato del lavoro?', aiuto: 'Serve solo per chi è stato assunto prima del 7 marzo 2015 da un datore con più di 15 dipendenti.', visibile: (r) => lic(r) && r.tipo_licenziamento === 'economico' && r.data_assunzione && r.data_assunzione < '2015-03-07' && ['oltre15', 'oltre60'].includes(r.dipendenti) },
  {
    id: 'situazione_protetta', sezione: 'fatti', tipo: 'scelta', etichetta: 'Sei in una di queste situazioni?', visibile: caso('licenziamento', 'dimissioni'),
    opzioni: [['nessuna', 'Nessuna'], ['gravidanza', 'Sono incinta'], ['figlio', 'Ho un figlio piccolo (nato o entrato in famiglia da meno di 3 anni)'], ['matrimonio', 'Mi sono sposata da meno di un anno o ho chiesto le pubblicazioni']],
  },
  { id: 'genitore', sezione: 'fatti', tipo: 'scelta', etichetta: 'Sei…', opzioni: [['madre', 'La madre'], ['padre', 'Il padre']], visibile: (r) => caso('licenziamento', 'dimissioni')(r) && r.situazione_protetta === 'figlio' },
  { id: 'data_nascita_figlio', sezione: 'fatti', tipo: 'data', etichetta: 'Quando è nato il bambino (o è entrato in famiglia)?', visibile: (r) => caso('licenziamento', 'dimissioni')(r) && r.situazione_protetta === 'figlio' },
  { id: 'congedo_paternita', sezione: 'fatti', tipo: 'si_no', etichetta: 'Hai preso il congedo di paternità?', visibile: (r) => caso('licenziamento', 'dimissioni')(r) && r.situazione_protetta === 'figlio' && r.genitore === 'padre' },

  { id: 'data_assunzione', sezione: 'lavoro', tipo: 'data', etichetta: 'Quando sei stato assunto a tempo indeterminato?', aiuto: 'Lo trovi nel contratto o in busta paga. Se il contratto a termine è stato trasformato, la data della trasformazione.', visibile: lic },
  { id: 'dipendenti', sezione: 'lavoro', tipo: 'scelta', etichetta: 'Quanti dipendenti ha il datore?', aiuto: 'Conta la sede o il Comune in cui lavori; oltre 60 in tutta Italia conta sempre.', opzioni: [['fino15', 'Fino a 15 (fino a 5 in agricoltura)'], ['oltre15', 'Più di 15 nella sede o nel Comune'], ['oltre60', 'Più di 60 in tutto']], visibile: lic },
  { id: 'anni_servizio', sezione: 'lavoro', tipo: 'numero', segnaposto: 'es. 6', etichetta: 'Da quanti anni lavori per questo datore?', visibile: (r) => (lic(r) && r.dipendenti === 'fino15' && r.data_assunzione && r.data_assunzione < '2015-03-07') || (r.caso === 'tfr' && r.domanda_tfr === 'anticipo') },

  { id: 'data_impugnazione', sezione: 'seguito', tipo: 'data', etichetta: 'Hai già spedito l\'impugnazione? Quando?', aiuto: 'La data di spedizione della PEC o della raccomandata. Lascia vuoto se non l\'hai ancora fatto.', visibile: caso('licenziamento', 'termine') },
  { id: 'conciliazione', sezione: 'seguito', tipo: 'scelta', etichetta: 'La conciliazione', opzioni: [['no', 'Non l\'ho chiesta'], ['chiesta', 'L\'ho chiesta, è in corso'], ['rifiutata', 'Rifiutata o senza accordo']], visibile: (r) => lic(r) && Boolean(r.data_impugnazione) },
  { id: 'data_rifiuto', sezione: 'seguito', tipo: 'data', etichetta: 'Quando è stata rifiutata o è finita senza accordo?', visibile: (r) => lic(r) && r.conciliazione === 'rifiutata' },

  // 2. contestazione disciplinare
  { id: 'fatti_contestati', sezione: 'fatti', tipo: 'area', etichetta: 'Che cosa ti contestano?', segnaposto: 'es. ritardo di 40 minuti il 3 novembre', visibile: caso('contestazione') },
  { id: 'difese', sezione: 'fatti', tipo: 'area', etichetta: 'Le tue giustificazioni', segnaposto: 'es. il treno delle 7.10 è stato soppresso: allego l\'avviso di Trenitalia', visibile: caso('contestazione') },
  { id: 'codice_affisso', sezione: 'fatti', tipo: 'si_no', nonSo: true, etichetta: 'Il codice disciplinare è affisso in azienda?', visibile: caso('contestazione') },
  { id: 'chiedi_audizione', sezione: 'fatti', tipo: 'si_no', etichetta: 'Vuoi chiedere di essere sentito di persona?', visibile: caso('contestazione') },
  { id: 'data_sanzione', sezione: 'seguito', tipo: 'data', etichetta: 'Ti hanno già dato una sanzione? Quando?', aiuto: 'Multa, sospensione, rimprovero scritto. Lascia vuoto se non è arrivata.', visibile: caso('contestazione') },

  // 3. dimissioni
  { id: 'motivo_dimissioni', sezione: 'fatti', tipo: 'scelta', etichetta: 'Che cosa succede?', visibile: caso('dimissioni'), opzioni: [['volontarie', 'Voglio dimettermi'], ['giusta_causa', 'Voglio dimettermi per colpa del datore (giusta causa)'], ['assenza', 'Non vado al lavoro da giorni e il datore dice che mi sono dimesso']] },
  { id: 'domestico', sezione: 'lavoro', tipo: 'si_no', etichetta: 'Sei lavoratore domestico (colf, badante, baby sitter)?', visibile: (r) => r.caso === 'dimissioni' && r.motivo_dimissioni !== 'assenza' },
  { id: 'data_dimissioni', sezione: 'fatti', tipo: 'data', etichetta: 'Quando vuoi dare le dimissioni?', visibile: (r) => r.caso === 'dimissioni' && r.motivo_dimissioni === 'volontarie' && !r.data_trasmissione },
  { id: 'preavviso_quantita', sezione: 'lavoro', tipo: 'numero', segnaposto: 'es. 30', etichetta: 'Preavviso previsto dal tuo contratto collettivo', aiuto: 'Dipende da contratto, livello e anzianità. Lo trovi nel contratto collettivo o chiedendo al sindacato.', visibile: (r) => r.caso === 'dimissioni' && r.motivo_dimissioni === 'volontarie' },
  { id: 'preavviso_unita', sezione: 'lavoro', tipo: 'scelta', etichetta: 'Il preavviso è in…', opzioni: [['giorni', 'Giorni di calendario'], ['settimane', 'Settimane'], ['mesi', 'Mesi']], visibile: (r) => r.caso === 'dimissioni' && r.motivo_dimissioni === 'volontarie' },
  { id: 'preavviso_decorrenza', sezione: 'lavoro', tipo: 'scelta', etichetta: 'Da quando parte?', aiuto: 'Alcuni contratti collettivi (per esempio nel commercio) lo fanno partire dal 1° o dal 16 del mese.', opzioni: [['subito', 'Dal giorno dopo le dimissioni'], ['meta_mese', 'Dal 1° o dal 16 del mese']], visibile: (r) => r.caso === 'dimissioni' && r.motivo_dimissioni === 'volontarie' },
  { id: 'data_inizio_assenza', sezione: 'fatti', tipo: 'data', etichetta: 'Primo giorno di assenza', visibile: (r) => r.caso === 'dimissioni' && r.motivo_dimissioni === 'assenza' },
  { id: 'giorni_ccnl', sezione: 'lavoro', tipo: 'numero', segnaposto: 'es. 3', etichetta: 'Giorni di assenza previsti dal contratto collettivo (se lo dice)', aiuto: 'Se il contratto collettivo non fissa un termine, valgono 15 giorni. Lascia vuoto se non lo sai.', visibile: (r) => r.caso === 'dimissioni' && r.motivo_dimissioni === 'assenza' },
  { id: 'data_trasmissione', sezione: 'seguito', tipo: 'data', etichetta: 'Hai già trasmesso le dimissioni online? Quando?', visibile: (r) => r.caso === 'dimissioni' && r.motivo_dimissioni !== 'assenza' },

  // 4. contratto a termine
  { id: 'data_inizio', sezione: 'fatti', tipo: 'data', etichetta: 'Inizio del contratto a termine', visibile: caso('termine') },
  { id: 'data_fine', sezione: 'fatti', tipo: 'data', etichetta: 'Fine del contratto, con le proroghe', visibile: caso('termine') },
  { id: 'proroghe', sezione: 'fatti', tipo: 'numero', etichetta: 'Quante proroghe ci sono state?', segnaposto: '0', visibile: caso('termine') },
  { id: 'causale', sezione: 'fatti', tipo: 'scelta', etichetta: 'Il contratto indica un motivo (causale)?', opzioni: [['nessuna', 'No'], ['ccnl', 'Sì, un caso previsto dal contratto collettivo'], ['sostituzione', 'Sì, sostituisco un altro lavoratore'], ['esigenze', 'Sì, esigenze tecniche, organizzative o produttive']], visibile: caso('termine') },
  { id: 'scritto', sezione: 'fatti', tipo: 'si_no', etichetta: 'Hai un contratto scritto con la data di fine?', visibile: caso('termine') },
  { id: 'mesi_precedenti', sezione: 'lavoro', tipo: 'numero', segnaposto: 'es. 6', passo: '0.5', etichetta: 'Mesi di altri contratti a termine con lo stesso datore', aiuto: 'Stesso livello e categoria, anche in somministrazione. 0 se è il primo.', visibile: caso('termine') },
  { id: 'stagionale', sezione: 'lavoro', tipo: 'si_no', etichetta: 'È un lavoro stagionale?', visibile: caso('termine') },
  { id: 'giorni_oltre', sezione: 'seguito', tipo: 'numero', segnaposto: 'es. 10', etichetta: 'Giorni lavorati dopo la scadenza (se ci sono)', visibile: caso('termine') },
  { id: 'data_riassunzione', sezione: 'seguito', tipo: 'data', etichetta: 'Se ti hanno riassunto a termine, quando è iniziato il nuovo contratto?', visibile: caso('termine') },

  // 5. TFR
  { id: 'domanda_tfr', sezione: 'fatti', tipo: 'scelta', etichetta: 'Cosa ti serve?', visibile: caso('tfr'), opzioni: [['pagamento', 'Il rapporto è finito e il TFR non arriva'], ['insolvente', 'L\'azienda è fallita o non può pagare'], ['anticipo', 'Voglio un anticipo del TFR']] },
  { id: 'fondo_pensione', sezione: 'lavoro', tipo: 'si_no', etichetta: 'Il tuo TFR va a un fondo pensione?', visibile: (r) => r.caso === 'tfr' && r.domanda_tfr === 'anticipo' },
  { id: 'motivo_anticipo', sezione: 'fatti', tipo: 'scelta', etichetta: 'Per che cosa ti serve?', opzioni: [['sanitarie', 'Spese sanitarie straordinarie'], ['casa', 'Comprare la prima casa per me o un figlio'], ['congedi', 'Spese durante il congedo parentale o per formazione'], ['altro', 'Altro']], visibile: (r) => r.caso === 'tfr' && r.domanda_tfr === 'anticipo' && r.fondo_pensione !== true },
  { id: 'anticipo_gia', sezione: 'seguito', tipo: 'si_no', etichetta: 'Hai già avuto un anticipo da questo datore?', visibile: (r) => r.caso === 'tfr' && r.domanda_tfr === 'anticipo' && r.fondo_pensione !== true },
  { id: 'tfr_maturato', sezione: 'lavoro', tipo: 'euro', segnaposto: 'es. 8.000', etichetta: 'TFR maturato (facoltativo)', aiuto: 'Lo trovi in busta paga o nella Certificazione Unica.', visibile: (r) => r.caso === 'tfr' && r.domanda_tfr === 'anticipo' && r.fondo_pensione !== true },
  { id: 'data_cessazione', sezione: 'fatti', tipo: 'data', etichetta: 'Quando è finito il rapporto?', visibile: (r) => (r.caso === 'tfr' && r.domanda_tfr && r.domanda_tfr !== 'anticipo') || (r.caso === 'stipendio' && r.rapporto_finito === true) },
  { id: 'tfr_pagato', sezione: 'seguito', tipo: 'si_no', etichetta: 'Ti hanno pagato il TFR?', visibile: (r) => r.caso === 'tfr' && r.domanda_tfr === 'pagamento' },

  // 6. stipendio
  { id: 'data_prima_non_pagata', sezione: 'fatti', tipo: 'data', etichetta: 'Quando doveva arrivare il primo stipendio non pagato?', visibile: caso('stipendio') },
  { id: 'mesi_non_pagati', sezione: 'fatti', tipo: 'numero', segnaposto: 'es. 2', etichetta: 'Quante mensilità mancano?', visibile: caso('stipendio') },
  { id: 'importo_dovuto', sezione: 'fatti', tipo: 'euro', segnaposto: 'es. 3.200,00', etichetta: 'Quanto ti devono in tutto (netto in busta)?', visibile: caso('stipendio') },
  { id: 'rapporto_finito', sezione: 'lavoro', tipo: 'si_no', etichetta: 'Il rapporto di lavoro è finito?', visibile: caso('stipendio', 'ferie') },
  { id: 'buste_paga', sezione: 'lavoro', tipo: 'si_no', etichetta: 'Ricevi le buste paga?', visibile: caso('stipendio', 'busta_paga') },
  { id: 'azienda_insolvente', sezione: 'lavoro', tipo: 'si_no', etichetta: 'L\'azienda è fallita, in liquidazione o chiusa?', visibile: caso('stipendio') },

  // 7. ferie
  { id: 'anno_ferie', sezione: 'fatti', tipo: 'numero', etichetta: 'Anno delle ferie', segnaposto: 'es. 2025', visibile: (r) => r.caso === 'ferie' && r.rapporto_finito !== true },
  { id: 'settimane_godute', sezione: 'fatti', tipo: 'numero', segnaposto: 'es. 2', passo: '0.5', etichetta: 'Settimane di ferie fatte in quell\'anno', visibile: (r) => r.caso === 'ferie' && r.rapporto_finito !== true },
  { id: 'giorni_non_goduti', sezione: 'fatti', tipo: 'numero', segnaposto: 'es. 12', passo: '0.5', etichetta: 'Giorni di ferie non godute alla fine del rapporto', visibile: (r) => r.caso === 'ferie' && r.rapporto_finito === true },
  { id: 'ferie_pagate', sezione: 'seguito', tipo: 'si_no', etichetta: 'Te le hanno pagate nell\'ultima busta paga?', visibile: (r) => r.caso === 'ferie' && r.rapporto_finito === true },

  // dati per la lettera
  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome e cognome', visibile: lettera },
  { id: 'mansione', sezione: 'tuoi', tipo: 'testo', etichetta: 'Mansione e livello', segnaposto: 'es. commessa, 4° livello', visibile: lettera },
  { id: 'datore', sezione: 'tuoi', tipo: 'testo', etichetta: 'Datore di lavoro (ragione sociale)', visibile: lettera },
  { id: 'sede_datore', sezione: 'tuoi', tipo: 'testo', etichetta: 'Sede del datore', segnaposto: 'es. via Roma 1, Bari', visibile: lettera },
  { id: 'pec_datore', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC del datore', aiuto: 'La trovi su www.inipec.gov.it o nella visura camerale.', visibile: lettera },
  { id: 'data_lettera', sezione: 'tuoi', tipo: 'data', etichetta: 'Data della lettera che hai ricevuto', visibile: caso('licenziamento', 'contestazione') },
  { id: 'motivi_impugnazione', sezione: 'tuoi', tipo: 'area', etichetta: 'Perché il licenziamento non è giusto (facoltativo)', segnaposto: 'es. i fatti contestati non sono veri; il mio posto non è stato soppresso', visibile: caso('licenziamento') },
  { id: 'recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC o email dove ricevere la risposta', visibile: lettera },
  { id: 'comune_firma', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo in cui firmi', segnaposto: 'es. Bari', visibile: lettera },
];
