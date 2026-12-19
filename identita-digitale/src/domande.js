// Le domande di «SPID, CIE e PEC: quale mi serve». Compaiono solo quelle che servono.
// I dati per le lettere (sezione «tuoi») restano nel browser e non entrano mai nell'indirizzo della pagina.

import { OBIETTIVI, DOVE, TELEFONI, SCOPI_PEC, COSE_PERSE, COSA_CLONATO, ENTI, ACCETTA, GESTORI_SCELTA, MOTIVI_RECLAMO, valutaIdentita } from './regole.js';

export const SEZIONI = [
  { id: 'bisogno', titolo: 'Cosa devi fare', aiuto: 'Bastano poche risposte.' },
  { id: 'hai', titolo: 'Cosa hai già' },
  { id: 'tuoi', titolo: 'I dati per la lettera', aiuto: 'Facoltativi. Restano su questo dispositivo e servono solo a riempire la lettera da firmare.' },
];

const ob = (...x) => (r) => x.includes(r.obiettivo);
const lettera = (...x) => (r) => { const l = valutaIdentita(r).lettere; return x.length ? x.some((k) => l.includes(k)) : l.length > 0; };
const spidAbusato = (r) => r.obiettivo === 'clonato' && r.clonato_cosa !== 'cie';

export const DOMANDE = [
  { id: 'obiettivo', sezione: 'bisogno', tipo: 'elenco', etichetta: 'Che cosa ti serve?', opzioni: OBIETTIVI },
  { id: 'scopo_pec', sezione: 'bisogno', tipo: 'scelta', etichetta: 'A cosa ti serve?', opzioni: SCOPI_PEC, visibile: ob('comunicare') },
  { id: 'controllo_pec', sezione: 'bisogno', tipo: 'si_no', etichetta: 'Guarderesti la casella quasi ogni giorno?', aiuto: 'Una multa o una cartella vale come consegnata quando arriva, anche se non la apri.', visibile: (r) => r.obiettivo === 'comunicare' && r.scopo_pec === 'sempre' },
  { id: 'perso', sezione: 'bisogno', tipo: 'scelta', etichetta: 'Che cosa hai perso?', opzioni: COSE_PERSE, visibile: ob('codici') },
  { id: 'contatti', sezione: 'bisogno', tipo: 'si_no', nonSo: true, etichetta: 'Quando hai chiesto la carta avevi dato email o cellulare al Comune?', visibile: (r) => r.obiettivo === 'codici' && r.perso === 'puk' },
  { id: 'eta_figlio', sezione: 'bisogno', tipo: 'numero', etichetta: 'Quanti anni ha tuo figlio?', segnaposto: 'es. 12', visibile: ob('figlio') },
  { id: 'eta_aiutato', sezione: 'bisogno', tipo: 'numero', etichetta: 'Quanti anni ha la persona da aiutare?', segnaposto: 'es. 78', visibile: ob('aiutare') },
  { id: 'ha_identita', sezione: 'bisogno', tipo: 'si_no', nonSo: true, etichetta: 'Ha già SPID o la CIE con il PIN?', visibile: ob('aiutare') },
  { id: 'si_muove', sezione: 'bisogno', tipo: 'si_no', etichetta: 'Può andare di persona a uno sportello?', visibile: ob('aiutare') },
  { id: 'vecchio_numero', sezione: 'bisogno', tipo: 'si_no', etichetta: 'Il vecchio numero funziona ancora?', visibile: ob('numero') },
  { id: 'clonato_cosa', sezione: 'bisogno', tipo: 'scelta', etichetta: 'Che cosa è successo?', opzioni: COSA_CLONATO, visibile: ob('clonato') },
  { id: 'data_sospensione', sezione: 'bisogno', tipo: 'data', etichetta: 'Se il gestore lo ha già sospeso: da che giorno?', aiuto: 'Da qui partono i 30 giorni per mandargli la denuncia.', visibile: spidAbusato },
  { id: 'data_lettera', sezione: 'bisogno', tipo: 'data', etichetta: 'Se hai già mandato la lettera: in che giorno il gestore l\'ha ricevuta?', visibile: spidAbusato },
  { id: 'ente_tipo', sezione: 'bisogno', tipo: 'scelta', etichetta: 'Chi non lo accetta?', opzioni: ENTI, visibile: ob('rifiuto') },
  { id: 'accetta', sezione: 'bisogno', tipo: 'scelta', etichetta: 'Che cosa accetta?', opzioni: ACCETTA, visibile: ob('rifiuto') },
  { id: 'data_chiusura', sezione: 'bisogno', tipo: 'data', etichetta: 'Da che giorno chiude?', visibile: (r) => r.obiettivo === 'chiude' && !['teamsystem', 'intesa'].includes(r.gestore) },

  { id: 'spid', sezione: 'hai', tipo: 'si_no', etichetta: 'Hai già SPID?', visibile: ob('servizi', 'figlio') },
  { id: 'gestore', sezione: 'hai', tipo: 'elenco', etichetta: 'Quale gestore SPID?', opzioni: GESTORI_SCELTA, visibile: (r) => ['numero', 'paga', 'chiude'].includes(r.obiettivo) || spidAbusato(r) || (r.obiettivo === 'codici' && r.perso === 'password_spid') || (r.obiettivo === 'servizi' && r.spid === true) },
  { id: 'cie', sezione: 'hai', tipo: 'si_no', etichetta: 'Hai la carta d\'identità elettronica?', aiuto: 'È grande come un bancomat. Quella di carta online non funziona.', visibile: ob('servizi', 'documenti', 'firmare', 'paga', 'chiude') },
  { id: 'documento', sezione: 'hai', tipo: 'si_no', etichetta: 'Hai un passaporto o una patente italiani ancora validi?', visibile: (r) => r.obiettivo === 'servizi' && r.cie === false },
  { id: 'telefono', sezione: 'hai', tipo: 'scelta', etichetta: 'Che telefono usi?', opzioni: TELEFONI, visibile: (r) => ['servizi', 'documenti', 'firmare', 'paga', 'chiude'].includes(r.obiettivo) || (r.obiettivo === 'codici' && ['pin', 'puk'].includes(r.perso)) },
  { id: 'lettore', sezione: 'hai', tipo: 'si_no', etichetta: 'Hai un computer con un lettore di carte contactless?', visibile: (r) => ['servizi', 'firmare'].includes(r.obiettivo) && Boolean(r.telefono) && r.telefono !== 'nfc' && r.cie === true },
  { id: 'dove', sezione: 'hai', tipo: 'scelta', etichetta: 'Qual è la tua situazione?', opzioni: DOVE, visibile: ob('servizi', 'paga') },
  { id: 'eta', sezione: 'hai', tipo: 'numero', etichetta: 'Quanti anni hai?', aiuto: 'Alcuni gestori non chiedono il canone da una certa età.', segnaposto: 'es. 68', visibile: ob('paga') },

  { id: 'motivo_reclamo', sezione: 'tuoi', tipo: 'elenco', etichetta: 'Se vuoi fare reclamo al gestore: per cosa?', opzioni: MOTIVI_RECLAMO, visibile: lettera('reclamo') },
  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome e cognome', visibile: lettera() },
  { id: 'nascita', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo e data di nascita', segnaposto: 'es. Bari, 4 marzo 1958', visibile: lettera() },
  { id: 'cf', sezione: 'tuoi', tipo: 'testo', etichetta: 'Codice fiscale', visibile: lettera('disconoscimento', 'reclamo') },
  { id: 'recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC, email o indirizzo per la risposta', visibile: lettera() },
  { id: 'ente', sezione: 'tuoi', tipo: 'testo', etichetta: 'Quale ente?', segnaposto: 'es. Comune di Lecce', visibile: lettera('difensore') },
  { id: 'servizio', sezione: 'tuoi', tipo: 'testo', etichetta: 'Quale servizio online?', segnaposto: 'es. iscrizione alla mensa scolastica', visibile: lettera('difensore') },
  { id: 'fatti', sezione: 'tuoi', tipo: 'area', etichetta: 'Cosa è successo, con le date', segnaposto: 'es. Il 10 dicembre ho ricevuto un\'email che mi dava il benvenuto in uno SPID che non ho chiesto.', visibile: lettera() },
  { id: 'luogo_firma', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo in cui firmi', segnaposto: 'es. Lecce', visibile: lettera() },
];
