// Le domande di «La bolletta dell'acqua». Il Comune si sceglie con una ricerca a parte (web/app.js), facoltativa.
// Servono all'interfaccia, allo sportello della home e all'assistente AI per sapere quali dati chiedere.

import { STANDARD, CIFRE } from './regole.js';

export const SEZIONI = [
  { id: 'caso', titolo: 'Che problema hai' },
  { id: 'bolletta', titolo: 'La bolletta', aiuto: 'I dati sono nella prima pagina, nel quadro di sintesi, e nel dettaglio dei consumi.' },
  { id: 'fatti', titolo: 'Cosa è successo' },
  { id: 'tariffe', titolo: 'Le tariffe', aiuto: 'Servono solo per il conto in euro. Sono nel dettaglio della bolletta, in euro al metro cubo. Senza, il conto resta in metri cubi.' },
  { id: 'casa', titolo: 'Chi abita la casa' },
  { id: 'reclamo', titolo: 'Hai già scritto al gestore?' },
  { id: 'comune', titolo: 'Il tuo Comune', sempre: true, aiuto: 'Facoltativo: ti mostriamo quanta acqua perde la rete e chi la gestisce.' },
  { id: 'tuoi', titolo: 'I tuoi dati per la lettera', aiuto: 'Restano su questo dispositivo e servono solo a riempire la lettera.' },
];

const caso = (...c) => (r) => c.includes(r.caso);
const conLettera = (r) => !!r.caso;

export const CASI = [
  ['alta', 'La bolletta è alta: è un consumo normale?'],
  ['perdita', 'Ho avuto una perdita nascosta'],
  ['prescrizione', 'Mi chiedono consumi vecchi'],
  ['non_pagata', 'Non ho pagato o non riesco a pagare'],
  ['bonus', 'Mi spetta il bonus acqua?'],
  ['depurazione', 'Pago la depurazione ma il depuratore non c\'è'],
  ['ritardo', 'Il gestore è in ritardo'],
  ['contatore', 'Il contatore è rotto o segna male'],
  ['contratto', 'Voltura, subentro, disdetta, deposito'],
  ['qualita', 'Acqua torbida, vietata o che manca'],
];

export const DOMANDE = [
  { id: 'caso', sezione: 'caso', tipo: 'scelta', etichetta: 'Che cosa è successo?', opzioni: CASI },

  { id: 'mc', sezione: 'bolletta', tipo: 'numero', passo: '0.1', segnaposto: 'es. 48', etichetta: 'Metri cubi fatturati',
    aiuto: 'La voce «consumi fatturati». Un metro cubo sono 1.000 litri.', visibile: caso('alta', 'perdita', 'prescrizione') },
  { id: 'periodo_dal', sezione: 'bolletta', tipo: 'data', etichetta: 'Periodo della bolletta: dal', visibile: caso('alta', 'perdita') },
  { id: 'periodo_al', sezione: 'bolletta', tipo: 'data', etichetta: 'Al', visibile: caso('alta', 'perdita') },
  { id: 'consumo_medio_annuo', sezione: 'bolletta', tipo: 'numero', segnaposto: 'es. 120', etichetta: 'Consumo medio annuo, in metri cubi',
    aiuto: 'È scritto in ogni bolletta, di solito vicino alle letture.', visibile: (r) => caso('alta', 'perdita', 'prescrizione')(r) || r.contratto === 'deposito' },
  { id: 'storico_mc', sezione: 'bolletta', tipo: 'numero', passo: '0.1', segnaposto: 'es. 40', etichetta: 'Quanto consumi di solito nello stesso periodo, in metri cubi',
    aiuto: 'La media degli stessi mesi nei due anni prima della perdita: è il riferimento della regola. Se non hai le vecchie bollette lascia vuoto.', visibile: caso('perdita') },
  { id: 'tipo_consumi', sezione: 'bolletta', tipo: 'scelta', etichetta: 'La bolletta è su consumi', visibile: caso('alta'), opzioni: [
    ['effettivi', 'Effettivi (lettura o autolettura)'], ['stimati', 'Stimati'], ['conguaglio', 'Di conguaglio']] },
  { id: 'data_emissione', sezione: 'bolletta', tipo: 'data', etichetta: 'Data di emissione della bolletta', visibile: caso('prescrizione') },
  { id: 'consumi_dal', sezione: 'bolletta', tipo: 'data', etichetta: 'I consumi fatturati partono dal', aiuto: 'Nelle bollette di conguaglio è la data della prima lettura.', visibile: caso('prescrizione') },
  { id: 'consumi_al', sezione: 'bolletta', tipo: 'data', etichetta: 'E arrivano al', visibile: caso('prescrizione') },
  { id: 'data_scadenza', sezione: 'bolletta', tipo: 'data', etichetta: 'Scadenza della bolletta', visibile: caso('alta', 'perdita', 'prescrizione', 'non_pagata') },
  { id: 'importo', sezione: 'bolletta', tipo: 'euro', segnaposto: 'es. 390', etichetta: 'Importo della bolletta', visibile: caso('alta', 'perdita', 'prescrizione', 'non_pagata') },
  { id: 'importo_medio', sezione: 'bolletta', tipo: 'euro', segnaposto: 'es. 130', etichetta: 'Importo medio delle bollette degli ultimi 12 mesi',
    aiuto: 'Serve per sapere se hai diritto a pagare a rate.', visibile: caso('alta', 'perdita', 'non_pagata') },

  { id: 'prova_minuti', sezione: 'fatti', tipo: 'numero', segnaposto: 'es. 30', etichetta: 'Prova a rubinetti chiusi: quanti minuti hai aspettato?',
    aiuto: 'Chiudi tutti i rubinetti e gli elettrodomestici, leggi il contatore, aspetta e rileggi.', visibile: caso('alta', 'perdita') },
  { id: 'prova_litri', sezione: 'fatti', tipo: 'numero', passo: '0.1', segnaposto: 'es. 6', etichetta: 'Quanti litri sono passati?',
    aiuto: 'Le cifre rosse, o la lancetta piccola, contano i litri. Se è fermo scrivi 0.', visibile: caso('alta', 'perdita') },
  { id: 'perdita_visibile', sezione: 'fatti', tipo: 'si_no', etichetta: 'La perdita si vedeva?', aiuto: 'Per esempio un rubinetto che gocciola, uno sciacquone o un tubo a vista.', visibile: caso('perdita') },
  { id: 'perdita_riparata', sezione: 'fatti', tipo: 'si_no', etichetta: 'L\'hai già riparata?', visibile: caso('perdita') },
  { id: 'data_riparazione', sezione: 'fatti', tipo: 'data', etichetta: 'In che giorno?', visibile: (r) => r.caso === 'perdita' && r.perdita_riparata === true },
  { id: 'tutela_gia_avuta', sezione: 'fatti', tipo: 'si_no', etichetta: 'Hai già avuto questa tutela negli ultimi tre anni?', visibile: caso('perdita') },

  { id: 'utente', sezione: 'fatti', tipo: 'scelta', etichetta: 'Di chi è il contratto?', visibile: caso('prescrizione'), opzioni: [
    ['famiglia', 'Di una famiglia'], ['micro', 'Di un professionista o di una microimpresa'], ['impresa', 'Di un\'impresa più grande']] },
  { id: 'avviso_prescrizione', sezione: 'fatti', tipo: 'si_no', etichetta: 'La bolletta avvisa che ci sono consumi di oltre due anni?', visibile: caso('prescrizione') },
  { id: 'gia_richiesti', sezione: 'fatti', tipo: 'si_no', etichetta: 'Quegli stessi consumi te li avevano già chiesti per iscritto?', aiuto: 'Per esempio con una bolletta precedente, un sollecito o una messa in mora.', visibile: caso('prescrizione') },
  { id: 'gia_pagata', sezione: 'fatti', tipo: 'si_no', etichetta: 'Hai già pagato questa bolletta?', visibile: caso('prescrizione') },

  { id: 'data_sollecito', sezione: 'fatti', tipo: 'data', etichetta: 'Se hai ricevuto il sollecito bonario, in che giorno?', aiuto: 'Raccomandata o PEC. Lascia vuoto se non è arrivato.', visibile: caso('non_pagata') },
  { id: 'termine_mora', sezione: 'fatti', tipo: 'data', etichetta: 'Se hai ricevuto la messa in mora, entro quando dice di pagare?', visibile: (r) => r.caso === 'non_pagata' && !!r.data_sollecito },
  { id: 'sospesa', sezione: 'fatti', tipo: 'elenco', etichetta: 'Ti hanno già ridotto o tolto l\'acqua?', visibile: caso('non_pagata'), opzioni: [
    ['no', 'No'], ['senza_mora', 'Sì, senza mandarmi la messa in mora'], ['pagato', 'Sì, anche se avevo comunicato il pagamento in tempo'],
    ['anticipo', 'Sì, prima del termine, senza sollecito o dopo la richiesta di rate'], ['bonus', 'Me l\'hanno tolta, e ho il bonus acqua']] },

  { id: 'depuratore', sezione: 'fatti', tipo: 'scelta', etichetta: 'Cosa dice la bolletta del depuratore?', aiuto: 'Nel quadro di sintesi, in prima pagina.', visibile: caso('depurazione'), opzioni: [
    ['attivo', 'C\'è e funziona'], ['assente', 'Non c\'è e non ci sono lavori'], ['lavori', 'Non c\'è, ma i lavori sono in corso'], ['fermo', 'È fermo'],
    ['pozzo', 'Non sono allacciato alla fognatura'], ['non_so', 'Non lo trovo']] },
  { id: 'depurazione_pagata', sezione: 'fatti', tipo: 'euro', segnaposto: 'es. 310', etichetta: 'Quanto hai pagato di depurazione in tutto?', aiuto: 'Somma la voce «depurazione» delle bollette del periodo senza depuratore.', visibile: (r) => r.caso === 'depurazione' && ['assente', 'fermo', 'lavori', 'pozzo'].includes(r.depuratore) },
  { id: 'depurazione_dal', sezione: 'fatti', tipo: 'data', etichetta: 'Da quando la paghi senza il servizio?', visibile: (r) => r.caso === 'depurazione' && ['assente', 'fermo', 'lavori', 'pozzo'].includes(r.depuratore) },

  { id: 'standard', sezione: 'fatti', tipo: 'elenco', etichetta: 'Che cosa doveva fare il gestore?', visibile: caso('ritardo'), opzioni: STANDARD.map((s) => [s.id, s.nome]) },
  { id: 'data_richiesta', sezione: 'fatti', tipo: 'data', etichetta: 'In che giorno ha ricevuto la richiesta?', aiuto: 'Per la bolletta emessa tardi: l\'ultimo giorno del periodo fatturato. Per l\'esito di una verifica: il giorno della verifica.', visibile: (r) => r.caso === 'ritardo' && !!r.standard && !['interruzione', 'sostitutivo', 'preavviso', 'appuntamento'].includes(r.standard) },
  { id: 'data_fatto', sezione: 'fatti', tipo: 'data', etichetta: 'In che giorno l\'ha fatto?', aiuto: 'Lascia vuoto se stai ancora aspettando.', visibile: (r) => r.caso === 'ritardo' && !!r.standard && !['interruzione', 'sostitutivo', 'preavviso', 'appuntamento'].includes(r.standard) },
  { id: 'ore', sezione: 'fatti', tipo: 'numero', segnaposto: 'es. 30', etichetta: 'Quante ore?', aiuto: 'Durata dell\'interruzione, ore prima che arrivassero le autobotti, oppure ore di preavviso.', visibile: (r) => r.caso === 'ritardo' && ['interruzione', 'sostitutivo', 'preavviso'].includes(r.standard) },

  { id: 'contratto', sezione: 'fatti', tipo: 'scelta', etichetta: 'Che cosa ti serve?', visibile: caso('contratto'), opzioni: [
    ['voltura', 'Voltura: l\'acqua è aperta, cambia l\'intestatario'], ['subentro', 'Subentro: riaprire un contatore chiuso'], ['decesso', 'L\'intestatario è morto'],
    ['debiti', 'Mi chiedono i debiti di chi c\'era prima'], ['deposito', 'Il deposito cauzionale'], ['disdetta', 'Chiudere il contratto']] },
  { id: 'domiciliazione', sezione: 'fatti', tipo: 'si_no', etichetta: 'Paghi con addebito sul conto o sulla carta?', visibile: (r) => r.caso === 'contratto' && r.contratto === 'deposito' },
  { id: 'qualita', sezione: 'fatti', tipo: 'scelta', etichetta: 'Che problema c\'è?', visibile: caso('qualita'), opzioni: [
    ['torbida', 'È torbida, colorata o ha un odore strano'], ['ordinanza', 'Un\'ordinanza vieta di berla'], ['manca', 'Manca o va e viene']] },

  { id: 'tariffa_agevolata', sezione: 'tariffe', tipo: 'numero', passo: '0.0001', segnaposto: 'es. 0,52', etichetta: 'Acquedotto, tariffa agevolata', visibile: caso('bonus') },
  { id: 'tariffa_base', sezione: 'tariffe', tipo: 'numero', passo: '0.0001', segnaposto: 'es. 0,95', etichetta: 'Acquedotto, tariffa base', visibile: caso('perdita') },
  { id: 'tariffa_fognatura', sezione: 'tariffe', tipo: 'numero', passo: '0.0001', segnaposto: 'es. 0,31', etichetta: 'Fognatura', visibile: caso('perdita', 'bonus') },
  { id: 'tariffa_depurazione', sezione: 'tariffe', tipo: 'numero', passo: '0.0001', segnaposto: 'es. 0,77', etichetta: 'Depurazione', aiuto: 'Se la bolletta non ha la voce scrivi 0.', visibile: caso('perdita', 'bonus') },

  { id: 'componenti', sezione: 'casa', tipo: 'numero', segnaposto: 'es. 3', etichetta: 'Quante persone ci vivono', visibile: caso('alta', 'perdita', 'bonus') },
  { id: 'contatore_tipo', sezione: 'casa', tipo: 'scelta', etichetta: 'Il contatore con il contratto del gestore è', visibile: conLettera, opzioni: [['mio', 'Solo della casa'], ['condominio', 'Del condominio']] },
  { id: 'isee', sezione: 'casa', tipo: 'euro', segnaposto: 'es. 9.000', etichetta: 'ISEE della famiglia', visibile: caso('bonus') },
  { id: 'figli4', sezione: 'casa', tipo: 'si_no', etichetta: 'Ci sono almeno quattro figli a carico?', visibile: (r) => r.caso === 'bonus' && Number(r.isee) > CIFRE.bonus.soglia && Number(r.isee) <= CIFRE.bonus.soglia_numerose },
  { id: 'intestatario', sezione: 'casa', tipo: 'scelta', etichetta: 'A chi è intestato il contratto dell\'acqua?', visibile: (r) => r.caso === 'bonus' && r.contatore_tipo !== 'condominio', opzioni: [
    ['famiglia', 'A uno della famiglia'], ['altri', 'Al proprietario di casa o ad altri']] },
  { id: 'luce_intestata', sezione: 'casa', tipo: 'si_no', etichetta: 'Uno della famiglia ha un contratto della luce a suo nome?', visibile: (r) => r.caso === 'bonus' && r.contatore_tipo === 'condominio' },
  { id: 'residente', sezione: 'casa', tipo: 'si_no', etichetta: 'È la casa dove hai la residenza?', visibile: caso('bonus', 'non_pagata') },
  { id: 'bonus_attivo', sezione: 'casa', tipo: 'si_no', etichetta: 'Ricevi già il bonus sociale per l\'acqua?', visibile: (r) => caso('bonus', 'non_pagata')(r) || (r.caso === 'contratto' && r.contratto === 'deposito') },

  { id: 'data_reclamo', sezione: 'reclamo', tipo: 'data', etichetta: 'Se hai mandato un reclamo scritto, in che giorno?', aiuto: 'Lascia vuoto se non l\'hai mandato.', visibile: conLettera },
  { id: 'risposta', sezione: 'reclamo', tipo: 'scelta', etichetta: 'Ti ha risposto?', visibile: (r) => !!r.data_reclamo, opzioni: [['nessuna', 'No'], ['insoddisfacente', 'Sì, ma non va bene'], ['risolto', 'Sì, risolto']] },

  { id: 'gestore', sezione: 'tuoi', tipo: 'testo', segnaposto: 'es. il nome scritto in alto nella bolletta', etichetta: 'Gestore dell\'acqua', visibile: conLettera },
  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome e cognome dell\'intestatario', visibile: conLettera },
  { id: 'indirizzo', sezione: 'tuoi', tipo: 'testo', segnaposto: 'es. via Roma 12, interno 4', etichetta: 'Indirizzo della casa', visibile: conLettera },
  { id: 'codice_fornitura', sezione: 'tuoi', tipo: 'testo', etichetta: 'Codice utente', aiuto: 'È in alto nella bolletta.', visibile: conLettera },
  { id: 'riferimento', sezione: 'tuoi', tipo: 'testo', etichetta: 'Numero della bolletta', visibile: conLettera },
  { id: 'recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC, email o indirizzo per la risposta', visibile: conLettera },
  { id: 'comune_firma', sezione: 'tuoi', tipo: 'testo', segnaposto: 'es. Bologna', etichetta: 'Luogo della firma', visibile: conLettera },
];

/** Gli esempi della pagina (i Comuni sono veri, le cifre di fantasia ma plausibili). */
export const ESEMPI = {
  perdita: { r: { caso: 'perdita', mc: 130, periodo_dal: '2026-05-01', periodo_al: '2026-08-31', storico_mc: 42, consumo_medio_annuo: 128, data_scadenza: '2026-12-28', importo: 468, importo_medio: 140, perdita_visibile: false, perdita_riparata: true, data_riparazione: '2026-11-20', tariffa_base: 0.95, tariffa_fognatura: 0.31, tariffa_depurazione: 0.77, componenti: 3, contatore_tipo: 'mio' }, istat: '048017' },
  alta: { r: { caso: 'alta', mc: 62, periodo_dal: '2026-05-01', periodo_al: '2026-08-31', consumo_medio_annuo: 140, componenti: 4, tipo_consumi: 'effettivi', data_scadenza: '2026-12-30', importo: 182, importo_medio: 139, contatore_tipo: 'mio' }, istat: '037006' },
  vecchi: { r: { caso: 'prescrizione', data_emissione: '2026-11-27', data_scadenza: '2026-12-22', consumi_dal: '2021-07-01', consumi_al: '2026-10-31', mc: 610, consumo_medio_annuo: 114, importo: 1580, utente: 'famiglia', avviso_prescrizione: false, gia_richiesti: false, gia_pagata: false, contatore_tipo: 'mio' }, istat: '058091' },
  mora: { r: { caso: 'non_pagata', data_scadenza: '2026-10-30', importo: 410, importo_medio: 160, data_sollecito: '2026-11-18', bonus_attivo: false, residente: true, sospesa: 'no', contatore_tipo: 'mio' }, istat: '082053' },
  bonus: { r: { caso: 'bonus', componenti: 4, isee: 8700, contatore_tipo: 'mio', intestatario: 'famiglia', residente: true, bonus_attivo: false, tariffa_agevolata: 0.52, tariffa_fognatura: 0.31, tariffa_depurazione: 0.77 }, istat: '072006' },
  voltura: { r: { caso: 'ritardo', standard: 'voltura', data_richiesta: '2026-11-24', contatore_tipo: 'mio' }, istat: '063049' },
};
