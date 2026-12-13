// Le domande di «Denuncia e querela». Compaiono solo quelle che servono.
// I dati per la traccia della querela (sezione «tuoi») restano nel browser e non entrano mai
// nell'indirizzo della pagina. Quando il fatto riguarda violenza o stalking, la pagina non salva nulla.

import { FATTI, MODI_FURTO, TIPI_TRUFFA, FERITE, COSE_DANNEGGIATE, DIFFAMAZIONI, INGRESSI, PERSONE, AUTORI, contestoViolenza, procedibilita } from './regole.js';

export const SEZIONI = [
  { id: 'fatto', titolo: 'Cosa è successo', aiuto: 'Bastano poche risposte per sapere se serve la querela e entro quando.' },
  { id: 'chi', titolo: 'Chi è coinvolto' },
  { id: 'seguito', titolo: 'Cosa hai già fatto' },
  { id: 'tuoi', titolo: 'I dati per la querela scritta', aiuto: 'Restano su questo dispositivo e servono solo a riempire la traccia da firmare.' },
];

const f = (...fatti) => (r) => fatti.includes(r.fatto);
const traccia = (r) => Boolean(r.fatto) && procedibilita(r).esito !== 'non_reato';

export const DOMANDE = [
  { id: 'fatto', sezione: 'fatto', tipo: 'elenco', etichetta: 'Cosa è successo?', opzioni: FATTI },
  { id: 'furto_modo', sezione: 'fatto', tipo: 'scelta', etichetta: 'Come è avvenuto il furto?', opzioni: MODI_FURTO, visibile: f('furto') },
  { id: 'truffa_tipo', sezione: 'fatto', tipo: 'scelta', etichetta: 'Che cosa è successo esattamente?', opzioni: TIPI_TRUFFA, visibile: f('truffa') },
  { id: 'truffa_pericolo', sezione: 'fatto', tipo: 'si_no', etichetta: 'Ti hanno fatto temere un pericolo o credere a un ordine di un\'autorità?', aiuto: 'Per esempio un finto carabiniere, un finto incidente di un parente, una finta multa da pagare subito.', visibile: (r) => r.fatto === 'truffa' && r.truffa_tipo !== 'accesso' },
  { id: 'accesso_soldi', sezione: 'fatto', tipo: 'si_no', etichetta: 'Sono spariti soldi o criptovalute?', visibile: (r) => r.fatto === 'truffa' && r.truffa_tipo === 'accesso' },
  { id: 'accesso_identita', sezione: 'fatto', tipo: 'si_no', nonSo: true, etichetta: 'Hanno usato la tua identità digitale?', aiuto: 'Per esempio SPID, le credenziali della banca o un tuo account per presentarsi come te.', visibile: (r) => r.fatto === 'truffa' && r.truffa_tipo === 'accesso' },
  { id: 'truffa_debolezza', sezione: 'fatto', tipo: 'si_no', nonSo: true, etichetta: 'Hanno approfittato della tua età o di un momento in cui non potevi difenderti?', visibile: f('truffa') },
  { id: 'minaccia_modo', sezione: 'fatto', tipo: 'si_no', etichetta: 'La minaccia è arrivata con un\'arma, da più persone insieme, da qualcuno con il volto coperto o con uno scritto anonimo?', visibile: f('minacce') },
  { id: 'minacce_gravi', sezione: 'fatto', tipo: 'si_no', etichetta: 'Ci sono state minacce gravi, per esempio di morte o di farti del male?', visibile: f('minacce', 'stalking') },
  { id: 'ferite', sezione: 'fatto', tipo: 'scelta', etichetta: 'Ci sono state ferite?', aiuto: 'La prognosi è scritta nel referto del pronto soccorso o del medico.', opzioni: FERITE, visibile: f('aggressione') },
  { id: 'aggressione_armi', sezione: 'fatto', tipo: 'si_no', etichetta: 'Hanno usato un\'arma, un oggetto o una sostanza corrosiva, oppure erano più persone o avevano il volto coperto?', visibile: (r) => r.fatto === 'aggressione' && r.ferite !== 'nessuna' && r.ferite !== 'gravi' },
  { id: 'sanitario', sezione: 'fatto', tipo: 'si_no', etichetta: 'Eri al lavoro come medico, infermiere, soccorritore o nella scuola?', visibile: (r) => r.fatto === 'aggressione' && r.ferite !== 'gravi' },
  { id: 'danno_cosa', sezione: 'fatto', tipo: 'scelta', etichetta: 'Che cosa hanno danneggiato?', opzioni: COSE_DANNEGGIATE, visibile: f('danneggiamento') },
  { id: 'danno_violenza', sezione: 'fatto', tipo: 'si_no', etichetta: 'Lo hanno fatto usando violenza contro qualcuno o minacciando?', visibile: (r) => r.fatto === 'danneggiamento' && r.danno_cosa !== 'pubblica' },
  { id: 'diffamazione_tipo', sezione: 'fatto', tipo: 'scelta', etichetta: 'A chi è stata detta o scritta l\'offesa?', opzioni: DIFFAMAZIONI, visibile: f('diffamazione') },
  { id: 'domicilio_violenza', sezione: 'fatto', tipo: 'scelta', etichetta: 'Come sono entrati?', opzioni: INGRESSI, visibile: f('domicilio') },
  { id: 'domicilio_furto', sezione: 'fatto', tipo: 'si_no', etichetta: 'Hanno anche portato via qualcosa?', visibile: f('domicilio') },
  { id: 'data_conoscenza', sezione: 'fatto', tipo: 'data', etichetta: 'Quando hai saputo del fatto?', aiuto: 'Il giorno in cui è successo, o in cui lo hai scoperto (per esempio quando hai visto l\'addebito o il post). Da qui partono i mesi per la querela. Per fatti ripetuti, il giorno dell\'ultimo episodio.', visibile: (r) => Boolean(r.fatto) },

  { id: 'persona', sezione: 'chi', tipo: 'scelta', etichetta: 'Chi ha subito il fatto?', opzioni: PERSONE, visibile: (r) => Boolean(r.fatto) },
  { id: 'autore', sezione: 'chi', tipo: 'scelta', etichetta: 'Chi è stato?', aiuto: 'Non serve sapere chi è: si può denunciare anche contro ignoti.', opzioni: AUTORI, visibile: (r) => Boolean(r.fatto) },
  { id: 'ammonito', sezione: 'chi', tipo: 'si_no', nonSo: true, etichetta: 'Questa persona è già stata ammonita dal questore?', visibile: (r) => ['stalking', 'immagini'].includes(r.fatto) || (['partner', 'famiglia'].includes(r.autore) && ['aggressione', 'minacce', 'domicilio', 'danneggiamento'].includes(r.fatto)) },
  { id: 'pericolo', sezione: 'chi', tipo: 'si_no', etichetta: 'Sei in pericolo adesso, o temi che possa succedere di nuovo?', visibile: contestoViolenza },

  { id: 'presentata', sezione: 'seguito', tipo: 'si_no', etichetta: 'Hai già presentato denuncia o querela?', visibile: (r) => Boolean(r.fatto) },
  { id: 'data_presentazione', sezione: 'seguito', tipo: 'data', etichetta: 'In che giorno l\'hai presentata?', visibile: (r) => r.presentata === true },
  { id: 'chiesto_avviso', sezione: 'seguito', tipo: 'si_no', nonSo: true, etichetta: 'Hai chiesto di essere avvisato se il pubblico ministero chiede l\'archiviazione?', aiuto: 'Di solito è una frase alla fine della querela. Se non l\'hai scritta, puoi chiederlo anche dopo con una dichiarazione in Procura.', visibile: (r) => r.presentata === true },
  { id: 'avviso', sezione: 'seguito', tipo: 'si_no', etichetta: 'Ti è arrivato l\'avviso che il pubblico ministero ha chiesto di archiviare?', visibile: (r) => r.presentata === true },
  { id: 'data_avviso', sezione: 'seguito', tipo: 'data', etichetta: 'In che giorno ti è stato notificato l\'avviso?', visibile: (r) => r.presentata === true && r.avviso === true },

  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome e cognome di chi presenta la querela', visibile: traccia },
  { id: 'nascita', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo e data di nascita', segnaposto: 'es. Napoli, 4 marzo 1985', visibile: traccia },
  { id: 'notifiche', sezione: 'tuoi', tipo: 'testo', etichetta: 'Dove vuoi ricevere gli atti del procedimento', segnaposto: 'es. un indirizzo di casa o una PEC', aiuto: 'È obbligatorio indicarlo (art. 153-bis c.p.p.). Se temi che qualcuno legga la posta di casa, indica un\'altra persona di fiducia o una PEC.', visibile: traccia },
  { id: 'luogo_fatto', sezione: 'tuoi', tipo: 'testo', etichetta: 'Dove e a che ora è successo', segnaposto: 'es. via Garibaldi, davanti al bar, verso le 21', visibile: traccia },
  { id: 'racconto', sezione: 'tuoi', tipo: 'area', etichetta: 'I fatti, in ordine di tempo', segnaposto: 'es. Il 3 dicembre verso le 21 ho parcheggiato l\'auto... Il giorno dopo ho visto che...', visibile: traccia },
  { id: 'presenti', sezione: 'tuoi', tipo: 'area', etichetta: 'Persone presenti e testimoni', segnaposto: 'es. il titolare del bar, che ha visto la scena', visibile: traccia },
  { id: 'autore_descrizione', sezione: 'tuoi', tipo: 'testo', etichetta: 'Chi ha commesso il fatto, se lo sai', segnaposto: 'es. nome, profilo social, targa, oppure una descrizione', visibile: (r) => traccia(r) && r.autore !== 'ignoto' },
  { id: 'danni', sezione: 'tuoi', tipo: 'area', etichetta: 'I danni che hai subito', segnaposto: 'es. telefono del valore di 300 euro, cure mediche, giorni di lavoro persi', visibile: traccia },
  { id: 'prove', sezione: 'tuoi', tipo: 'area', etichetta: 'Le prove che alleghi', segnaposto: 'es. referto del pronto soccorso, screenshot dei messaggi, scontrino', visibile: traccia },
  { id: 'luogo_firma', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo in cui firmi', segnaposto: 'es. Bologna', visibile: traccia },
];
