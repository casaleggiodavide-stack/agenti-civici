// Le domande di «Mi devono dei soldi». Compaiono solo quelle che servono per il tipo di credito.
// I dati personali (sezione «tuoi») restano nel browser.

import { TIPI, DEBITORI, NATURE, PROVE, ATTI, RIMANDO_TIPO } from './regole.js';

export const SEZIONI = [
  { id: 'credito', titolo: 'Il credito' },
  { id: 'date', titolo: 'Le date', aiuto: 'Servono a capire se il credito è ancora vivo e quanti interessi sono maturati.' },
  { id: 'prove', titolo: 'Le prove e il debitore' },
  { id: 'documento', titolo: 'Il documento' },
  { id: 'tuoi', titolo: 'I dati per il documento', aiuto: 'Restano su questo dispositivo e servono solo a riempire il documento.' },
];

const diQui = (r) => Boolean(r.tipo) && !RIMANDO_TIPO[r.tipo];
const tipo = (...t) => (r) => t.includes(r.tipo);
const senzaTitolo = (r) => diQui(r) && r.tipo !== 'sentenza';
const lavoro = tipo('fattura', 'occasionale');
const conDoc = (r) => diQui(r) && r.documento !== 'nessuno';
const doc = (...d) => (r) => conDoc(r) && d.includes(r.documento);

export const DOMANDE = [
  { id: 'tipo', sezione: 'credito', tipo: 'scelta', etichetta: 'Perché ti devono dei soldi?', opzioni: TIPI },
  { id: 'debitore', sezione: 'credito', tipo: 'scelta', etichetta: 'Chi ti deve i soldi?', opzioni: DEBITORI, visibile: diQui },
  { id: 'sanita', sezione: 'credito', tipo: 'si_no', etichetta: 'È un ente della sanità pubblica (ASL, ospedale)?', visibile: (r) => lavoro(r) && r.debitore === 'pa' },
  { id: 'natura', sezione: 'credito', tipo: 'scelta', etichetta: 'Per che cosa devi essere pagato?', opzioni: NATURE, visibile: lavoro },
  { id: 'io', sezione: 'credito', tipo: 'scelta', etichetta: 'Tu in questo rapporto sei', opzioni: [['privato', 'Un privato'], ['impresa', 'Un\'impresa o un professionista']], visibile: tipo('caparra', 'deposito', 'altro') },
  { id: 'importo', sezione: 'credito', tipo: 'euro', segnaposto: 'es. 900', etichetta: 'Quanto ti devono ancora, senza interessi?', aiuto: 'Togli quello che ti hanno già dato. Per una fattura conta il totale, IVA compresa.', visibile: diQui },
  { id: 'caparra_doppio', sezione: 'credito', tipo: 'si_no', etichetta: 'L\'accordo è saltato per colpa di chi ha preso la caparra?', aiuto: 'Vale solo per la caparra confirmatoria, quella scritta come «caparra». Un semplice acconto si restituisce, non si raddoppia.', visibile: tipo('caparra') },
  { id: 'estero', sezione: 'credito', tipo: 'scelta', etichetta: 'Dove vive o ha sede chi ti deve i soldi?', opzioni: [['italia', 'In Italia'], ['ue', 'In un altro Paese dell\'Unione europea'], ['fuori', 'Fuori dall\'Unione europea']], visibile: (r) => diQui(r) && r.debitore !== 'pa' },

  { id: 'termine', sezione: 'date', tipo: 'si_no', etichetta: 'C\'era un giorno fissato per pagare?', aiuto: 'Anche scritto in un messaggio o sulla fattura.', visibile: (r) => senzaTitolo(r) && r.tipo !== 'danno' },
  { id: 'data_scadenza', sezione: 'date', tipo: 'data', etichetta: 'Entro che giorno doveva pagarti?', aiuto: 'Se era a rate, scrivi la data della prima rata non pagata.', visibile: (r) => senzaTitolo(r) && r.termine === true },
  { id: 'data_inizio', sezione: 'date', tipo: 'data', etichetta: 'Quando è nato il credito?', aiuto: 'Il giorno in cui hai dato i soldi, l\'altro ha ricevuto la fattura, hai finito il lavoro o consegnato la cosa. Per un danno, il giorno del fatto.', visibile: (r) => senzaTitolo(r) && (r.tipo === 'danno' || r.termine === false) },
  { id: 'data_titolo', sezione: 'date', tipo: 'data', etichetta: 'Da quando la decisione è definitiva?', aiuto: 'Il giorno in cui non si poteva più impugnare. Se non lo sai, scrivi la data della sentenza o del decreto: il conto è più prudente.', visibile: tipo('sentenza') },
  { id: 'data_precetto', sezione: 'date', tipo: 'data', etichetta: 'Se hai già notificato un precetto, quando?', aiuto: 'Lascia vuoto se non l\'hai ancora fatto.', visibile: tipo('sentenza') },
  { id: 'ultimo_atto', sezione: 'date', tipo: 'scelta', etichetta: 'Qual è l\'ultima cosa successa su questo credito?', opzioni: ATTI, visibile: diQui },
  { id: 'data_atto', sezione: 'date', tipo: 'data', etichetta: 'Quando è successo?', aiuto: 'Per una lettera conta il giorno in cui l\'ha ricevuta.', visibile: (r) => diQui(r) && Boolean(r.ultimo_atto) && r.ultimo_atto !== 'nessuno' },
  { id: 'data_atto_prima', sezione: 'date', tipo: 'data', etichetta: 'C\'era stata un\'altra richiesta scritta o un pagamento prima? Quando?', aiuto: 'Serve solo per i crediti vecchi. Lascia vuoto se non c\'è.', visibile: (r) => diQui(r) && ['mora', 'riconoscimento', 'causa'].includes(r.ultimo_atto) },
  { id: 'legame', sezione: 'date', tipo: 'scelta', etichetta: 'Chi ti deve i soldi è', opzioni: [['nessuno', 'Una persona che non vive con te'], ['coniuge', 'Tuo marito o tua moglie'], ['convivente', 'La persona con cui convivi']], visibile: (r) => tipo('prestito', 'vendita', 'altro')(r) && r.debitore === 'privato' },

  { id: 'prova', sezione: 'prove', tipo: 'scelta', etichetta: 'Qual è la prova più forte che hai?', opzioni: PROVE, visibile: senzaTitolo },
  { id: 'beni', sezione: 'prove', tipo: 'si_no', nonSo: true, etichetta: 'Chi ti deve i soldi ha uno stipendio, una pensione, una casa o un conto?', aiuto: 'Se non ha niente, anche una sentenza resta un foglio di carta.', visibile: (r) => diQui(r) && r.debitore !== 'pa' },

  {
    id: 'documento', sezione: 'documento', tipo: 'scelta', etichetta: 'Quale documento ti serve?', visibile: diQui,
    opzioni: [['sollecito', 'Un sollecito gentile'], ['mora', 'La messa in mora, con gli interessi calcolati'], ['riconoscimento', 'Il riconoscimento di debito con le rate, da far firmare'], ['ricorso', 'La traccia del ricorso per decreto ingiuntivo al giudice di pace'], ['nessuno', 'Nessun documento']],
  },

  { id: 'descrizione', sezione: 'tuoi', tipo: 'area', etichetta: 'Per che cosa sono i soldi, in una frase', segnaposto: 'es. prestito di 900 euro con bonifico del 3 marzo 2025', visibile: conDoc },
  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il tuo nome e cognome', visibile: conDoc },
  { id: 'codice_fiscale', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il tuo codice fiscale', visibile: doc('mora', 'riconoscimento', 'ricorso') },
  { id: 'indirizzo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il tuo indirizzo', visibile: doc('mora', 'riconoscimento', 'ricorso') },
  { id: 'recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'La tua PEC o email', visibile: conDoc },
  { id: 'iban', sezione: 'tuoi', tipo: 'testo', etichetta: 'IBAN su cui farti pagare', visibile: conDoc },
  { id: 'debitore_nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome di chi ti deve i soldi', visibile: conDoc },
  { id: 'debitore_indirizzo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Indirizzo o PEC di chi ti deve i soldi', visibile: doc('mora', 'riconoscimento', 'ricorso') },
  { id: 'debitore_cf', sezione: 'tuoi', tipo: 'testo', etichetta: 'Codice fiscale o partita IVA di chi ti deve i soldi', visibile: doc('riconoscimento', 'ricorso') },
  { id: 'giorni', sezione: 'tuoi', tipo: 'numero', segnaposto: 'es. 15', etichetta: 'Quanti giorni gli dai per pagare?', aiuto: 'Di solito 15. La legge non fissa un numero per la messa in mora.', visibile: doc('sollecito', 'mora') },
  { id: 'rata', sezione: 'tuoi', tipo: 'euro', segnaposto: 'es. 150', etichetta: 'Rata mensile concordata', visibile: doc('riconoscimento') },
  { id: 'prima_rata', sezione: 'tuoi', tipo: 'data', etichetta: 'Data della prima rata', visibile: doc('riconoscimento') },
  { id: 'sede_giudice', sezione: 'tuoi', tipo: 'testo', etichetta: 'Sede del giudice di pace', segnaposto: 'es. Bari', visibile: doc('ricorso') },
  { id: 'comune_firma', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo in cui firmi', segnaposto: 'es. Bari', visibile: conDoc },
];
