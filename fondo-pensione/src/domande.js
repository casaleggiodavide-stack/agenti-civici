// Le domande di «TFR: in azienda o nel fondo pensione». Compaiono solo quelle che servono.
// I dati personali (sezione «tuoi») restano nel browser e servono solo a riempire la lettera.

import { OBIETTIVI, PROBLEMI, TIPI } from './regole.js';

export const SEZIONI = [
  { id: 'cosa', titolo: 'Cosa ti serve' },
  { id: 'lavoro', titolo: 'Il tuo lavoro', aiuto: 'La data di assunzione è nella lettera di assunzione e in busta paga.' },
  { id: 'numeri', titolo: 'I numeri', aiuto: 'Li trovi in busta paga, nella Certificazione Unica e nel contratto collettivo.' },
  { id: 'ipotesi', titolo: 'Le ipotesi per il fondo', aiuto: 'Nessuno sa quanto renderà un fondo: qui decidi tu che ipotesi provare.' },
  { id: 'fatti', titolo: 'I fatti' },
  { id: 'tuoi', titolo: 'I dati per la lettera', aiuto: 'Restano su questo dispositivo e servono solo a riempire il documento.' },
];

const ob = (...o) => (r) => o.includes(r.obiettivo);
const privato = (r) => r.obiettivo === 'scelta' && r.settore === 'privato';
const conti = (r) => r.obiettivo === 'confronto';
const senzaLavoro = (r) => r.obiettivo === 'soldi' && ['senza_lavoro', 'pensione_vicina'].includes(r.motivo);
const reclamo = (r) => r.obiettivo === 'problema' && ['fondo_tace', 'fondo_ritardo', 'fondo_errore'].includes(r.problema);
const lettera = (r) => privato(r) || r.obiettivo === 'trasferimento' || (r.obiettivo === 'problema' && Boolean(r.problema));

export const DOMANDE = [
  { id: 'obiettivo', sezione: 'cosa', tipo: 'scelta', etichetta: 'Cosa vuoi fare?', opzioni: OBIETTIVI },

  // il lavoro
  { id: 'settore', sezione: 'lavoro', tipo: 'scelta', etichetta: 'Che lavoro fai?', opzioni: [['privato', 'Dipendente di un\'azienda o di un datore privato'], ['domestico', 'Colf, badante o baby sitter'], ['pubblico', 'Dipendente pubblico']], visibile: ob('scelta') },
  { id: 'data_assunzione', sezione: 'lavoro', tipo: 'data', etichetta: 'Quando sei stato assunto?', aiuto: 'Conta il primo giorno di lavoro scritto nel contratto.', visibile: privato },
  { id: 'prima_assunzione', sezione: 'lavoro', tipo: 'si_no', etichetta: 'È il tuo primo lavoro da dipendente?', aiuto: 'Contano tutti i lavori dipendenti che hai fatto, anche brevi.', visibile: privato },
  { id: 'fondo_attivo', sezione: 'lavoro', tipo: 'scelta', etichetta: 'Hai già un fondo pensione?', opzioni: [['si_tfr', 'Sì, e ci verso (o ci versavo) il TFR, anche in parte'], ['si_contributi', 'Sì, ma ci verso solo contributi, non il TFR'], ['riscattato', 'L\'avevo, ma ho riscattato tutto'], ['no', 'No']], visibile: (r) => privato(r) && r.prima_assunzione === false && (!r.data_assunzione || r.data_assunzione >= '2026-07-01') },
  { id: 'contratto_breve', sezione: 'lavoro', tipo: 'si_no', etichetta: 'Hai un contratto a termine più breve di 60 giorni?', visibile: (r) => privato(r) && Boolean(r.data_assunzione) && r.data_assunzione >= '2026-07-01' },
  { id: 'fondo_contratto', sezione: 'lavoro', tipo: 'si_no', nonSo: true, etichetta: 'Il tuo contratto collettivo prevede un fondo pensione?', visibile: privato },
  { id: 'decisione', sezione: 'lavoro', tipo: 'scelta', etichetta: 'Cosa vuoi fare del TFR?', aiuto: 'Non serve deciderlo adesso: se lo indichi, preparo la lettera giusta.', opzioni: [['azienda', 'Lasciarlo in azienda'], ['fondo_contratto', 'Aderire al fondo del contratto'], ['altro_fondo', 'Versarlo a un altro fondo'], ['non_so', 'Non lo so ancora']], visibile: privato },

  // i numeri
  { id: 'retribuzione', sezione: 'numeri', tipo: 'euro', segnaposto: 'es. 26.000', etichetta: 'Retribuzione annua lorda', aiuto: 'Quella su cui si calcola il TFR: paga base, tredicesima e voci fisse.', visibile: (r) => conti(r) || privato(r) },
  { id: 'anni', sezione: 'numeri', tipo: 'numero', segnaposto: 'es. 25', etichetta: 'Tra quanti anni vuoi fare il confronto?', aiuto: 'Di solito gli anni che mancano alla pensione.', visibile: conti },
  { id: 'contributo_datore', sezione: 'numeri', tipo: 'numero', passo: '0.01', segnaposto: 'es. 1,55', etichetta: 'Contributo del datore se aderisci, in %', aiuto: 'È scritto nel contratto collettivo o nella nota informativa del fondo. Lascia vuoto se non lo sai.', visibile: (r) => conti(r) || (privato(r) && r.fondo_contratto !== false) },
  { id: 'contributo_mio', sezione: 'numeri', tipo: 'numero', passo: '0.01', segnaposto: 'es. 1', etichetta: 'Contributo tuo, in %', aiuto: 'Di solito serve almeno il minimo del contratto per avere quello del datore.', visibile: (r) => conti(r) || (privato(r) && r.fondo_contratto !== false) },
  { id: 'imponibile', sezione: 'numeri', tipo: 'euro', segnaposto: 'es. 23.600', etichetta: 'Reddito imponibile IRPEF (facoltativo)', aiuto: 'Punto 1 della Certificazione Unica. Se manca lo stimo togliendo il 9,19% di contributi INPS.', visibile: (r) => conti(r) && Boolean(r.contributo_mio) },
  { id: 'inflazione', sezione: 'numeri', tipo: 'numero', passo: '0.1', segnaposto: 'es. 2', etichetta: 'Di quanto salgono i prezzi ogni anno, in % (facoltativo)', aiuto: 'Serve per il TFR in azienda. Se lo lasci vuoto uso 1,9%, la media dal 2014 al 2024.', visibile: conti },

  // le ipotesi
  { id: 'scenario', sezione: 'ipotesi', tipo: 'scelta', etichetta: 'Che rendimento proviamo per il fondo?', opzioni: [['mio', 'Uno che scrivo io'], ['medie', 'La media passata di un tipo di linea (COVIP, 2014-2024)']], visibile: conti },
  { id: 'rendimento', sezione: 'ipotesi', tipo: 'numero', passo: '0.1', segnaposto: 'es. 3', etichetta: 'Rendimento annuo prima di costi e tasse, in %', aiuto: 'È un\'ipotesi, non una previsione. Prova anche un numero basso o negativo.', visibile: (r) => conti(r) && r.scenario === 'mio' },
  { id: 'tipo_fondo', sezione: 'ipotesi', tipo: 'scelta', etichetta: 'Che tipo di fondo?', opzioni: Object.entries(TIPI), visibile: (r) => conti(r) && Boolean(r.scenario) },
  { id: 'linea', sezione: 'ipotesi', tipo: 'scelta', etichetta: 'Quale tipo di linea?', opzioni: [['garantito', 'Garantita (nei PIP: gestione separata)'], ['obbligazionario', 'Obbligazionaria pura'], ['misto', 'Obbligazionaria mista'], ['bilanciato', 'Bilanciata'], ['azionario', 'Azionaria']], visibile: (r) => conti(r) && r.scenario === 'medie' },
  { id: 'isc', sezione: 'ipotesi', tipo: 'numero', passo: '0.01', segnaposto: 'es. 0,55', etichetta: 'Costo annuo del tuo fondo (ISC), in % (facoltativo)', aiuto: 'È nella scheda dei costi. Se manca uso la media COVIP del tipo di fondo.', visibile: (r) => conti(r) && r.scenario === 'mio' },

  // soldi prima della pensione
  { id: 'motivo', sezione: 'fatti', tipo: 'scelta', etichetta: 'Perché ti servono i soldi del fondo?', opzioni: [['sanitarie', 'Spese sanitarie gravi, mie o della famiglia'], ['casa', 'Comprare o ristrutturare la prima casa'], ['altro', 'Altre esigenze'], ['senza_lavoro', 'Ho perso il lavoro'], ['cassa_integrazione', 'Sono in cassa integrazione o in mobilità'], ['invalidita', 'Ho un\'invalidità permanente grave'], ['cambio', 'Ho cambiato lavoro e non posso restare in quel fondo'], ['pensione_vicina', 'Mi manca poco alla pensione (RITA)']], visibile: ob('soldi') },
  { id: 'anni_fondo', sezione: 'fatti', tipo: 'numero', segnaposto: 'es. 9', etichetta: 'Da quanti anni sei iscritto a un fondo pensione?', aiuto: 'Contano anche gli anni in altri fondi, se non hai riscattato tutto.', visibile: (r) => r.obiettivo === 'soldi' && Boolean(r.motivo) && r.motivo !== 'cambio' },
  { id: 'posizione', sezione: 'fatti', tipo: 'euro', segnaposto: 'es. 32.000', etichetta: 'Quanto hai nel fondo oggi?', visibile: (r) => r.obiettivo === 'soldi' && Boolean(r.motivo) },
  { id: 'data_fine_lavoro', sezione: 'fatti', tipo: 'data', etichetta: 'Quando è finito il lavoro?', visibile: senzaLavoro },
  { id: 'anni_alla_vecchiaia', sezione: 'fatti', tipo: 'numero', passo: '0.5', segnaposto: 'es. 4', etichetta: 'Quanti anni mancano alla pensione di vecchiaia?', aiuto: 'Per trovare la data usa «Quando vado in pensione?».', visibile: senzaLavoro },
  { id: 'anni_contributi', sezione: 'fatti', tipo: 'numero', segnaposto: 'es. 31', etichetta: 'Quanti anni di contributi hai?', visibile: senzaLavoro },

  // trasferimento
  { id: 'perche_trasferisci', sezione: 'fatti', tipo: 'scelta', etichetta: 'Perché vuoi cambiare fondo?', opzioni: [['volontario', 'Voglio un altro fondo'], ['cambio_lavoro', 'Ho cambiato lavoro e contratto']], visibile: ob('trasferimento') },
  { id: 'data_adesione', sezione: 'fatti', tipo: 'data', etichetta: 'Quando hai aderito al fondo?', visibile: (r) => r.obiettivo === 'trasferimento' && r.perche_trasferisci !== 'cambio_lavoro' },
  { id: 'data_richiesta', sezione: 'fatti', tipo: 'data', etichetta: 'Hai già chiesto il trasferimento? Quando?', aiuto: 'Il giorno in cui il vecchio fondo ha ricevuto la richiesta. Lascia vuoto se non l\'hai ancora fatta.', visibile: ob('trasferimento') },

  // problemi
  { id: 'problema', sezione: 'fatti', tipo: 'scelta', etichetta: 'Che problema hai?', opzioni: PROBLEMI, visibile: ob('problema') },
  { id: 'descrizione', sezione: 'fatti', tipo: 'area', etichetta: 'Racconta i fatti in breve (facoltativo)', segnaposto: 'Date, importi, cosa hai chiesto e cosa ti hanno risposto', visibile: (r) => r.obiettivo === 'problema' && Boolean(r.problema) },
  { id: 'data_reclamo', sezione: 'fatti', tipo: 'data', etichetta: 'Hai già mandato il reclamo? Quando è arrivato?', visibile: reclamo },
  { id: 'risposta', sezione: 'fatti', tipo: 'scelta', etichetta: 'Il fondo ha risposto?', opzioni: [['no', 'Non ancora'], ['insoddisfacente', 'Sì, ma la risposta non mi soddisfa'], ['soddisfacente', 'Sì, mi ha dato ragione']], visibile: (r) => reclamo(r) && Boolean(r.data_reclamo) },

  // i tuoi dati
  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome e cognome', visibile: lettera },
  { id: 'indirizzo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il tuo indirizzo', segnaposto: 'es. via Roma 10, 70121 Bari', visibile: lettera },
  { id: 'recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC o email dove ricevere la risposta', visibile: lettera },
  { id: 'datore', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il datore di lavoro', visibile: (r) => lettera(r) && !reclamo(r) },
  { id: 'pec_datore', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC o indirizzo del datore', visibile: (r) => privato(r) || (r.obiettivo === 'problema' && r.problema === 'datore_non_versa') },
  { id: 'fondo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il tuo fondo pensione', visibile: (r) => lettera(r) && r.obiettivo !== 'scelta' },
  { id: 'albo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Numero di iscrizione del fondo all\'Albo COVIP', aiuto: 'È nella nota informativa. Per l\'esposto è obbligatorio.', segnaposto: 'es. 1234', visibile: reclamo },
  { id: 'pec_fondo', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC o indirizzo del fondo', visibile: (r) => r.obiettivo === 'trasferimento' || reclamo(r) },
  { id: 'fondo_nuovo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il fondo dove vuoi andare', visibile: (r) => r.obiettivo === 'trasferimento' || (privato(r) && r.decisione === 'altro_fondo') },
  { id: 'comune_firma', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo in cui firmi', segnaposto: 'es. Bari', visibile: lettera },
];
