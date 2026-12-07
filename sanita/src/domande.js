// Le domande di «Sanità: i tuoi diritti». Compaiono solo quelle che servono
// per la situazione scelta. Tutte le risposte restano nel browser: niente dati
// sanitari lasciano il dispositivo né entrano nell'indirizzo della pagina.

import { CASI, REGIONI, TRATTAMENTI } from './regole.js';

export const SEZIONI = [
  { id: 'cosa', titolo: 'La situazione' },
  { id: 'fatti', titolo: 'I fatti', aiuto: 'Le date le trovi nelle ricevute delle PEC, nelle lettere dell\'azienda o nei referti.' },
  { id: 'struttura', titolo: 'L\'azienda sanitaria o l\'ospedale', aiuto: 'Cerca l\'ASL o l\'ospedale per avere la PEC da IndicePA, oppure scrivila a mano.' },
  { id: 'volonta', titolo: 'Le tue volontà', aiuto: 'Servono solo a riempire il modulo. Restano su questo dispositivo: puoi cancellarle in fondo alla pagina.' },
  { id: 'seguito', titolo: 'Cosa hai già fatto', aiuto: 'Serve per calcolare le date del passo successivo.' },
  { id: 'tuoi', titolo: 'I dati per la lettera', aiuto: 'Restano su questo dispositivo e servono solo a riempire il documento.' },
];

const caso = (...c) => (r) => c.includes(r.caso);
const lettera = (r) => ['cartella', 'reclamo', 'danno'].includes(r.caso)
  || (r.caso === 'fse' && ['oscurare', 'manca_documento'].includes(r.fse_cosa))
  || (r.caso === 'medico' && r.per_chi === 'figlio')
  || (r.caso === 'dat' && ['redigere', 'modificare', 'rifiutare'].includes(r.dat_cosa))
  || (r.caso === 'estero' && r.estero_cosa === 'programmata');
const conStruttura = (r) => ['cartella', 'reclamo', 'danno', 'estero'].includes(r.caso)
  || (r.caso === 'fse' && ['oscurare', 'manca_documento'].includes(r.fse_cosa))
  || (r.caso === 'medico' && r.per_chi === 'figlio');

const SCELTE_TRATTAMENTO = [['accetto', 'Acconsento'], ['rifiuto', 'Non acconsento'], ['fiduciario', 'Decida il fiduciario con i medici'], ['non_indico', 'Non esprimo una scelta']];

export const DOMANDE = [
  { id: 'caso', sezione: 'cosa', tipo: 'scelta', etichetta: 'Cosa ti serve?', opzioni: CASI },

  // 1. cartella clinica
  { id: 'chi', sezione: 'fatti', tipo: 'scelta', etichetta: 'Chi chiede i documenti?', visibile: caso('cartella'), opzioni: [['io', 'Io, sono il paziente'], ['delegato', 'Io, con una delega del paziente'], ['genitore', 'Io, per mio figlio minorenne'], ['tutore', 'Io, come tutore o amministratore di sostegno'], ['erede', 'Io, per un familiare che è morto'], ['terzo', 'Io, per un altro motivo (per esempio una causa)']] },
  { id: 'struttura', sezione: 'fatti', tipo: 'scelta', etichetta: 'Dove sei stato curato?', visibile: caso('cartella', 'danno'), opzioni: [['pubblica', 'In una struttura pubblica (ASL, ospedale pubblico)'], ['privata', 'In una struttura privata, anche convenzionata']] },
  { id: 'documenti', sezione: 'fatti', tipo: 'area', etichetta: 'Quali documenti ti servono?', segnaposto: 'es. cartella clinica del ricovero in ortopedia dal 3 al 10 marzo 2026, con gli esami', visibile: (r) => r.caso === 'cartella' || (r.caso === 'danno' && r.cartella_avuta !== true) },
  { id: 'formato', sezione: 'fatti', tipo: 'scelta', etichetta: 'In che formato?', visibile: (r) => r.caso === 'cartella' || (r.caso === 'danno' && r.cartella_avuta !== true), opzioni: [['digitale', 'In formato elettronico (PDF per PEC o email)'], ['carta', 'Su carta']] },
  { id: 'data_richiesta', sezione: 'seguito', tipo: 'data', etichetta: 'Quando è arrivata la tua richiesta alla struttura?', aiuto: 'La data di consegna della PEC o della raccomandata. Se non l\'hai ancora mandata, lascia vuoto.', visibile: caso('cartella') },
  { id: 'ricevuto', sezione: 'seguito', tipo: 'scelta', etichetta: 'Hai ricevuto i documenti?', visibile: (r) => r.caso === 'cartella' && Boolean(r.data_richiesta), opzioni: [['no', 'No'], ['parziale', 'Solo in parte'], ['si', 'Sì, tutti']] },

  // 2. FSE
  { id: 'fse_cosa', sezione: 'fatti', tipo: 'scelta', etichetta: 'Cosa vuoi fare con il Fascicolo sanitario elettronico?', visibile: caso('fse'), opzioni: [['accedere', 'Entrare e capire cosa contiene'], ['consenso', 'Dare o revocare il consenso alla consultazione'], ['oscurare', 'Nascondere (oscurare) un documento'], ['delega', 'Delegare una persona'], ['minore', 'Gestire il FSE di mio figlio'], ['accessi', 'Vedere chi l\'ha consultato'], ['manca_documento', 'Manca un documento']] },
  { id: 'data_delega', sezione: 'seguito', tipo: 'data', etichetta: 'Quando hai dato la delega?', visibile: (r) => r.caso === 'fse' && r.fse_cosa === 'delega' },
  { id: 'data_prestazione_fse', sezione: 'fatti', tipo: 'data', etichetta: 'Quando hai fatto la visita o l\'esame?', visibile: (r) => r.caso === 'fse' && r.fse_cosa === 'manca_documento' },
  { id: 'documento_fse', sezione: 'fatti', tipo: 'testo', etichetta: 'Quale documento?', segnaposto: 'es. referto della visita del 12 novembre 2026', aiuto: 'Basta il tipo e la data: non serve scrivere la diagnosi.', visibile: (r) => r.caso === 'fse' && ['oscurare', 'manca_documento'].includes(r.fse_cosa) },

  // 3. medico e pediatra
  { id: 'per_chi', sezione: 'fatti', tipo: 'scelta', etichetta: 'Per chi?', visibile: caso('medico'), opzioni: [['io', 'Per me'], ['figlio', 'Per mio figlio']] },
  { id: 'data_nascita_figlio', sezione: 'fatti', tipo: 'data', etichetta: 'Data di nascita di tuo figlio', aiuto: 'Serve solo a calcolare le età: resta su questo dispositivo.', visibile: (r) => (r.caso === 'medico' && r.per_chi === 'figlio') || (r.caso === 'fse' && r.fse_cosa === 'minore') },
  { id: 'condizione_cronica', sezione: 'fatti', tipo: 'si_no', etichetta: 'Ha una malattia cronica, una disabilità o un disagio psico-sociale documentato?', aiuto: 'Non serve dire quale.', visibile: (r) => r.caso === 'medico' && r.per_chi === 'figlio' && Boolean(r.data_nascita_figlio) },
  { id: 'azione', sezione: 'fatti', tipo: 'scelta', etichetta: 'Cosa devi fare?', visibile: (r) => r.caso === 'medico' && r.per_chi === 'io', opzioni: [['scegliere', 'Scegliere il medico'], ['cambiare', 'Cambiare medico'], ['ricusato', 'Il medico non vuole più seguirmi'], ['trasferimento', 'Mi sono trasferito in un\'altra ASL']] },
  { id: 'dove_vivi', sezione: 'fatti', tipo: 'scelta', etichetta: 'Dove vivi?', visibile: (r) => r.caso === 'medico' && r.per_chi === 'io', opzioni: [['residente', 'Sono residente qui'], ['domicilio', 'Vivo qui ma la residenza è altrove (lavoro, studio, cure)'], ['extra_ue', 'Sono cittadino di un Paese fuori dall\'UE con permesso di soggiorno']] },
  { id: 'data_scelta', sezione: 'seguito', tipo: 'data', etichetta: 'Quando hai fatto la scelta temporanea?', visibile: (r) => r.caso === 'medico' && r.dove_vivi === 'domicilio' },
  { id: 'data_ricusazione', sezione: 'seguito', tipo: 'data', etichetta: 'Quando la ricusazione è stata comunicata alla ASL?', aiuto: 'La trovi nella lettera della ASL o del medico.', visibile: (r) => r.caso === 'medico' && r.azione === 'ricusato' },

  // 4. reclamo
  { id: 'motivo_reclamo', sezione: 'fatti', tipo: 'scelta', etichetta: 'Di cosa ti lamenti?', visibile: caso('reclamo'), opzioni: [['negata', 'Mi hanno negato o limitato una prestazione'], ['tempi', 'Tempi d\'attesa troppo lunghi'], ['comportamento', 'Il comportamento del personale'], ['disservizio', 'Un disservizio (pulizia, informazioni, organizzazione)'], ['altro', 'Altro']] },
  { id: 'fatti_reclamo', sezione: 'fatti', tipo: 'area', etichetta: 'Racconta i fatti, con date e luoghi', segnaposto: 'es. il 2 dicembre al pronto soccorso dell\'ospedale X ho atteso 9 ore senza informazioni…', visibile: caso('reclamo') },
  { id: 'data_fatto', sezione: 'fatti', tipo: 'data', etichetta: 'Quando hai saputo del problema?', visibile: caso('reclamo') },
  { id: 'regione', sezione: 'fatti', tipo: 'elenco', etichetta: 'In quale Regione?', opzioni: REGIONI.map((x) => [x, x]), visibile: caso('reclamo') },
  { id: 'data_reclamo', sezione: 'seguito', tipo: 'data', etichetta: 'Quando hai presentato il reclamo?', aiuto: 'Se non l\'hai ancora presentato, lascia vuoto.', visibile: caso('reclamo') },
  { id: 'giorni_carta', sezione: 'seguito', tipo: 'numero', etichetta: 'Termine di risposta scritto nella Carta dei servizi (giorni, facoltativo)', segnaposto: 'es. 30', visibile: caso('reclamo') },
  { id: 'risposta', sezione: 'seguito', tipo: 'scelta', etichetta: 'Ti hanno risposto?', visibile: (r) => r.caso === 'reclamo' && Boolean(r.data_reclamo), opzioni: [['no', 'No'], ['insoddisfacente', 'Sì, ma la risposta non risolve'], ['si', 'Sì, problema risolto']] },

  // 5. danno
  { id: 'data_cure', sezione: 'fatti', tipo: 'data', etichetta: 'Quando sono avvenute le cure?', aiuto: 'Il giorno dell\'intervento o della prestazione. Se sono più giorni, il primo.', visibile: caso('danno') },
  { id: 'chi_danno', sezione: 'fatti', tipo: 'scelta', etichetta: 'Chi ti ha curato?', visibile: caso('danno'), opzioni: [['struttura', 'Un ospedale o una clinica, pubblici o privati'], ['libero_professionista', 'Un professionista privato che ho scelto e pagato io']] },
  { id: 'cartella_avuta', sezione: 'seguito', tipo: 'si_no', etichetta: 'Hai già la cartella clinica?', visibile: caso('danno') },
  { id: 'data_messa_in_mora', sezione: 'seguito', tipo: 'data', etichetta: 'Hai già mandato una richiesta scritta di risarcimento? Quando?', aiuto: 'Facoltativa. Se non l\'hai mandata, lascia vuoto.', visibile: caso('danno') },
  { id: 'procedura', sezione: 'seguito', tipo: 'scelta', etichetta: 'Il tentativo di conciliazione', visibile: caso('danno'), opzioni: [['nessuna', 'Non è ancora iniziato'], ['atp', 'È stato depositato il ricorso per la consulenza tecnica preventiva'], ['mediazione', 'È in corso una mediazione']] },
  { id: 'data_deposito_ricorso', sezione: 'seguito', tipo: 'data', etichetta: 'Data di deposito del ricorso', visibile: (r) => r.caso === 'danno' && r.procedura === 'atp' },
  { id: 'data_relazione', sezione: 'seguito', tipo: 'data', etichetta: 'Data di deposito della relazione del consulente (se c\'è)', visibile: (r) => r.caso === 'danno' && r.procedura === 'atp' },

  // 6. consenso e DAT
  { id: 'dat_cosa', sezione: 'fatti', tipo: 'scelta', etichetta: 'Cosa vuoi fare?', visibile: caso('dat'), opzioni: [['redigere', 'Scrivere le mie DAT (testamento biologico)'], ['modificare', 'Cambiare o revocare le DAT'], ['rifiutare', 'Rifiutare o revocare il consenso a un trattamento'], ['minore_incapace', 'Capire chi decide per un minore o un incapace'], ['pianificare', 'Pianificare le cure con il medico per una malattia grave']] },
  { id: 'maggiorenne', sezione: 'fatti', tipo: 'si_no', etichetta: 'Sei maggiorenne e in grado di decidere?', visibile: (r) => r.caso === 'dat' && r.dat_cosa === 'redigere' },
  { id: 'modo_dat', sezione: 'fatti', tipo: 'scelta', etichetta: 'Come vuoi renderle valide?', visibile: (r) => r.caso === 'dat' && ['redigere', 'modificare'].includes(r.dat_cosa), opzioni: [['comune', 'Le consegno al mio Comune'], ['notaio', 'Dal notaio'], ['struttura', 'In una struttura sanitaria, se la Regione lo prevede'], ['consolato', 'Al consolato, se vivo all\'estero']] },
  ...TRATTAMENTI.map(([id, nome]) => ({ id: 'tr_' + id, sezione: 'volonta', tipo: 'scelta', etichetta: nome, opzioni: SCELTE_TRATTAMENTO, visibile: (r) => r.caso === 'dat' && r.dat_cosa === 'redigere' })),
  { id: 'altre_volonta', sezione: 'volonta', tipo: 'area', etichetta: 'Altre volontà (facoltativo)', segnaposto: 'es. voglio sempre la terapia del dolore; desidero l\'assistenza religiosa…', visibile: (r) => r.caso === 'dat' && r.dat_cosa === 'redigere' },
  { id: 'trattamento_rifiutato', sezione: 'volonta', tipo: 'testo', etichetta: 'Quale trattamento rifiuti o per quale revochi il consenso?', visibile: (r) => r.caso === 'dat' && r.dat_cosa === 'rifiutare' },
  { id: 'fiduciario_nome', sezione: 'volonta', tipo: 'testo', etichetta: 'Nome e cognome del fiduciario (facoltativo)', visibile: (r) => r.caso === 'dat' && ['redigere', 'modificare'].includes(r.dat_cosa) },
  { id: 'fiduciario_recapito', sezione: 'volonta', tipo: 'testo', etichetta: 'Data e luogo di nascita, recapito del fiduciario', visibile: (r) => r.caso === 'dat' && ['redigere', 'modificare'].includes(r.dat_cosa) && Boolean(r.fiduciario_nome) },

  // 7. estero
  { id: 'estero_cosa', sezione: 'fatti', tipo: 'scelta', etichetta: 'Che cure?', visibile: caso('estero'), opzioni: [['viaggio', 'Mi sono ammalato o ho avuto un incidente durante un soggiorno'], ['programmata', 'Voglio andare apposta a curarmi in un altro Paese UE']] },
  { id: 'paese', sezione: 'fatti', tipo: 'testo', etichetta: 'In quale Paese?', segnaposto: 'es. Francia', visibile: caso('estero') },
  { id: 'ricovero_notte', sezione: 'fatti', tipo: 'si_no', etichetta: 'Serve almeno una notte di ricovero o un\'apparecchiatura molto costosa?', aiuto: 'Per esempio un intervento con ricovero, una PET, una radioterapia.', visibile: (r) => r.caso === 'estero' && r.estero_cosa === 'programmata' },
  { id: 'cura_estero', sezione: 'fatti', tipo: 'testo', etichetta: 'Quale cura e presso chi?', segnaposto: 'es. intervento all\'anca, ospedale X di Lione', visibile: (r) => r.caso === 'estero' && r.estero_cosa === 'programmata' },
  { id: 'data_domanda_aut', sezione: 'seguito', tipo: 'data', etichetta: 'Quando hai presentato la domanda di autorizzazione?', visibile: (r) => r.caso === 'estero' && r.ricovero_notte === true },
  { id: 'urgente', sezione: 'seguito', tipo: 'si_no', etichetta: 'Nella domanda hai motivato l\'urgenza?', visibile: (r) => r.caso === 'estero' && Boolean(r.data_domanda_aut) },
  { id: 'esito_aut', sezione: 'seguito', tipo: 'scelta', etichetta: 'Com\'è andata?', visibile: (r) => r.caso === 'estero' && Boolean(r.data_domanda_aut), opzioni: [['attesa', 'Aspetto la risposta'], ['concessa', 'Autorizzazione concessa'], ['negata', 'Autorizzazione negata']] },
  { id: 'data_diniego', sezione: 'seguito', tipo: 'data', etichetta: 'Quando hai ricevuto il diniego?', visibile: (r) => r.caso === 'estero' && r.esito_aut === 'negata' },
  { id: 'data_prestazione', sezione: 'seguito', tipo: 'data', etichetta: 'Quando hai ricevuto la cura all\'estero?', aiuto: 'Se non sei ancora partito, lascia vuoto.', visibile: (r) => r.caso === 'estero' && r.estero_cosa === 'programmata' },
  { id: 'importo_estero', sezione: 'seguito', tipo: 'euro', segnaposto: 'es. 120,00', etichetta: 'Quanto hai pagato?', visibile: (r) => r.caso === 'estero' && Boolean(r.data_prestazione) },
  { id: 'data_domanda_rimborso', sezione: 'seguito', tipo: 'data', etichetta: 'Quando hai chiesto il rimborso alla ASL?', visibile: (r) => r.caso === 'estero' && Boolean(r.data_prestazione) },

  // dati per la lettera
  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome e cognome', visibile: lettera },
  { id: 'nascita', sezione: 'tuoi', tipo: 'testo', etichetta: 'Data e luogo di nascita', segnaposto: 'es. 3 aprile 1960, Bari', visibile: lettera },
  { id: 'codice_fiscale', sezione: 'tuoi', tipo: 'testo', etichetta: 'Codice fiscale', visibile: lettera },
  { id: 'residenza', sezione: 'tuoi', tipo: 'testo', etichetta: 'Indirizzo di residenza', visibile: lettera },
  { id: 'paziente', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome, data di nascita e codice fiscale del paziente', aiuto: 'Se chiedi per un\'altra persona o per tuo figlio.', visibile: (r) => (r.caso === 'cartella' && r.chi && r.chi !== 'io') || (r.caso === 'medico' && r.per_chi === 'figlio') },
  { id: 'recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC o email dove ricevere la risposta', visibile: lettera },
  { id: 'struttura_nome', sezione: 'struttura', tipo: 'testo', etichetta: 'Nome della struttura (se non l\'hai trovata sopra)', segnaposto: 'es. Clinica San Luca, Milano', visibile: conStruttura },
  { id: 'pec_struttura', sezione: 'struttura', tipo: 'testo', etichetta: 'PEC o email della struttura (se non l\'hai trovata sopra)', visibile: conStruttura },
  { id: 'comune_firma', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo in cui firmi', segnaposto: 'es. Bari', visibile: lettera },
];
