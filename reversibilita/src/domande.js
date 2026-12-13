// Le domande di «Pensione di reversibilità». Compaiono solo quelle che servono.
// Nome, protocollo e Comune servono solo per la lettera di sollecito e restano nel browser.

import { DEFUNTI, CONIUGI, DIVORZIATI } from './regole.js';

export const SEZIONI = [
  { id: 'defunto', titolo: 'Chi è mancato', aiuto: 'Ci dispiace per la tua perdita. Servono pochi dati: la data e l\'importo della pensione, che trovi nel cedolino su MyINPS.' },
  { id: 'famiglia', titolo: 'Chi è rimasto', aiuto: 'Conta la situazione alla data della morte.' },
  { id: 'redditi', titolo: 'I redditi di chi riceve la pensione', aiuto: 'Servono solo se non ci sono figli minorenni, studenti o inabili.' },
  { id: 'domanda', titolo: 'La domanda all\'INPS', aiuto: 'Se l\'hai già fatta, calcoliamo entro quando l\'INPS deve rispondere.' },
  { id: 'lettera', titolo: 'Per la lettera di sollecito (facoltativo)', aiuto: 'Questi dati restano su questo dispositivo e servono solo a riempire la lettera.' },
];

const pensionato = (r) => r.defunto === 'pensionato';
const lavoratore = (r) => r.defunto === 'lavoratore';
const conDefunto = (r) => !!r.defunto;
const coniugeOk = (r) => r.coniuge === 'si' || r.coniuge === 'separato';
const figli = (r) => (Number(r.figli_minori) || 0) + (Number(r.figli_studenti) || 0) + (Number(r.figli_inabili) || 0);
const divAlPosto = (r) => r.divorziato === 'assegno' && r.divorziato_risposato !== true && r.divorziato_prima !== false;
const senzaConiugeEFigli = (r) => conDefunto(r) && r.coniuge && !coniugeOk(r) && !divAlPosto(r) && figli(r) === 0;
const domandaFatta = (r) => r.domanda_fatta === true;

export const DOMANDE = [
  { id: 'defunto', sezione: 'defunto', tipo: 'scelta', etichetta: 'La persona che è mancata', opzioni: DEFUNTI },
  { id: 'data_decesso', sezione: 'defunto', tipo: 'data', etichetta: 'Data della morte', aiuto: 'La pensione ai superstiti parte dal primo giorno del mese dopo.', visibile: conDefunto },
  { id: 'pensione_lorda', sezione: 'defunto', tipo: 'euro', segnaposto: 'es. 1.450', etichetta: 'Importo lordo mensile della pensione', aiuto: 'Il lordo del cedolino (prima delle tasse), con l\'eventuale integrazione al minimo. Su MyINPS: «Cedolino della pensione».', visibile: pensionato },
  { id: 'contributi_anni', sezione: 'defunto', tipo: 'numero', segnaposto: 'es. 22', etichetta: 'Anni di contributi in tutto', aiuto: 'Dall\'estratto conto contributivo. Ne servono 15, oppure 5 se almeno 3 sono negli ultimi cinque anni.', visibile: lavoratore },
  { id: 'contributi_ultimi5', sezione: 'defunto', tipo: 'numero', segnaposto: 'es. 3', etichetta: 'Di questi, quanti anni nei cinque anni prima della morte?', visibile: (r) => lavoratore(r) && Number(r.contributi_anni) >= 5 && Number(r.contributi_anni) < 15 },
  { id: 'pensione_lorda_ind', sezione: 'defunto', tipo: 'euro', segnaposto: 'es. 1.100', etichetta: 'Pensione lorda mensile che gli sarebbe spettata (se te l\'ha stimata l\'INPS o un patronato)', aiuto: 'Facoltativo: senza questo dato ti diciamo le percentuali ma non gli importi.', visibile: lavoratore },
  { id: 'cumulo_gestioni', sezione: 'defunto', tipo: 'si_no', etichetta: 'Aveva contributi in più gestioni o casse, sommati per la pensione (cumulo o totalizzazione)?', aiuto: 'In questo caso l\'INPS ha più tempo per decidere: 90 giorni.', visibile: conDefunto },

  { id: 'coniuge', sezione: 'famiglia', tipo: 'scelta', etichetta: 'Era sposato o in unione civile al momento della morte?', opzioni: CONIUGI, visibile: conDefunto },
  { id: 'divorziato', sezione: 'famiglia', tipo: 'scelta', etichetta: 'C\'è un ex coniuge divorziato?', opzioni: DIVORZIATI, visibile: conDefunto },
  { id: 'divorziato_risposato', sezione: 'famiglia', tipo: 'si_no', etichetta: 'L\'ex coniuge si è risposato?', visibile: (r) => r.divorziato === 'assegno' },
  { id: 'divorziato_prima', sezione: 'famiglia', tipo: 'si_no', etichetta: 'Il defunto lavorava già (o versava contributi) prima della sentenza di divorzio?', aiuto: 'Il rapporto da cui nasce la pensione deve essere cominciato prima della sentenza.', visibile: (r) => r.divorziato === 'assegno' && r.divorziato_risposato !== true },
  { id: 'figli_minori', sezione: 'famiglia', tipo: 'numero', segnaposto: 'es. 1', etichetta: 'Figli minorenni alla data della morte', aiuto: 'Anche adottivi o riconosciuti. Se non ce ne sono scrivi 0.', visibile: conDefunto },
  { id: 'figli_studenti', sezione: 'famiglia', tipo: 'numero', segnaposto: 'es. 1', etichetta: 'Figli maggiorenni studenti a carico, che non lavorano', aiuto: 'Fino a 21 anni se vanno a scuola o a un corso professionale, fino a 26 anni e per la durata legale del corso se vanno all\'università. Per l\'INPS possono avere piccoli redditi da lavoro.', visibile: conDefunto },
  { id: 'figli_inabili', sezione: 'famiglia', tipo: 'numero', segnaposto: 'es. 1', etichetta: 'Figli maggiorenni inabili al lavoro e a carico', aiuto: 'Di qualunque età. L\'inabilità la riconosce il medico dell\'INPS.', visibile: conDefunto },
  { id: 'genitori', sezione: 'famiglia', tipo: 'numero', segnaposto: 'es. 1', etichetta: 'Genitori del defunto con più di 65 anni, a suo carico e senza una pensione', aiuto: 'Contano solo se non ci sono coniuge né figli con diritto. Al massimo 2.', visibile: senzaConiugeEFigli },
  { id: 'fratelli', sezione: 'famiglia', tipo: 'numero', segnaposto: 'es. 1', etichetta: 'Fratelli o sorelle non sposati, inabili al lavoro, a suo carico e senza una pensione', aiuto: 'Contano solo se non ci sono nemmeno genitori con diritto.', visibile: (r) => senzaConiugeEFigli(r) && !(Number(r.genitori) > 0) },

  { id: 'reddito_superstite', sezione: 'redditi', tipo: 'euro', segnaposto: 'es. 18.000', etichetta: 'Reddito lordo annuo di chi riceve la pensione, senza la reversibilità', aiuto: 'Il reddito IRPEF dell\'anno: lavoro, altre pensioni, affitti. Per il coniuge (o il genitore, il fratello) che la chiede.', visibile: (r) => conDefunto(r) && figli(r) === 0 && (coniugeOk(r) || divAlPosto(r) || Number(r.genitori) > 0 || Number(r.fratelli) > 0) },

  { id: 'domanda_fatta', sezione: 'domanda', tipo: 'si_no', etichetta: 'Hai già fatto la domanda all\'INPS?', visibile: conDefunto },
  { id: 'data_domanda', sezione: 'domanda', tipo: 'data', etichetta: 'In che giorno?', aiuto: 'La data della ricevuta della domanda (completa di tutti i documenti).', visibile: domandaFatta },
  { id: 'risposta_inps', sezione: 'domanda', tipo: 'si_no', etichetta: 'L\'INPS ha già deciso (accolta o respinta)?', visibile: domandaFatta },

  { id: 'nome', sezione: 'lettera', tipo: 'testo', etichetta: 'Nome e cognome di chi ha fatto la domanda', visibile: domandaFatta },
  { id: 'protocollo', sezione: 'lettera', tipo: 'testo', etichetta: 'Numero di protocollo della domanda', aiuto: 'È nella ricevuta della domanda.', visibile: domandaFatta },
  { id: 'nome_defunto', sezione: 'lettera', tipo: 'testo', etichetta: 'Nome e cognome della persona mancata', visibile: domandaFatta },
  { id: 'sede_inps', sezione: 'lettera', tipo: 'testo', etichetta: 'Sede INPS a cui scrivi (e la sua PEC)', aiuto: 'La trovi su inps.it, «Sedi e contatti».', visibile: domandaFatta },
  { id: 'comune_firma', sezione: 'lettera', tipo: 'testo', etichetta: 'Comune in cui firmi', visibile: domandaFatta },
];
