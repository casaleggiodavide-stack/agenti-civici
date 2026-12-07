// Le domande di «Un'eredità: cosa fare e entro quando». Compaiono solo quelle che servono.
// I dati personali (sezione «tuoi») restano sul dispositivo e servono solo alle lettere.

import { LEGAMI } from './regole.js';

export const SEZIONI = [
  { id: 'chi', titolo: 'Chi è morto e chi sei tu' },
  { id: 'famiglia', titolo: 'Testamento e famiglia', aiuto: 'Servono per capire chi eredita e con quali quote. Conta la famiglia di chi è morto.' },
  { id: 'beni', titolo: 'Beni e debiti', aiuto: 'Basta sapere se ci sono: i valori, se vuoi, dopo.' },
  { id: 'decisione', titolo: 'La tua decisione' },
  { id: 'valori', titolo: 'Per stimare le imposte (facoltativo)', aiuto: 'Le rendite catastali sono nella visura catastale; conti e titoli valgono alla data della morte. Il calcolo è indicativo.' },
  { id: 'tuoi', titolo: 'I dati per la lettera alla banca', aiuto: 'Restano su questo dispositivo e servono solo a riempire la lettera.' },
];

const SI_NO_NS = [['si', 'Sì'], ['no', 'No'], ['non_so', 'Non lo so']];
const senzaFigli = (r) => r.figli === 0;
const conTestamentoIncerto = (r) => r.testamento !== 'si';

/** Dalle risposte del questionario alla situazione per valutaEredita. */
export function situazione(r = {}) {
  const s = { ...r };
  if (r.debiti_ns === 'si') s.debiti = true;
  else if (r.debiti_ns === 'no') s.debiti = false;
  else if (r.debiti_ns === 'non_so') s.debiti = 'non_so';
  delete s.debiti_ns;
  if (r.genitori !== undefined) s.genitori = Number(r.genitori);
  return s;
}

export const DOMANDE = [
  { id: 'data_decesso', sezione: 'chi', tipo: 'data', etichetta: 'Quando è morta la persona?', aiuto: 'La data del certificato di morte. Da qui partono tutti i termini.' },
  { id: 'legame', sezione: 'chi', tipo: 'scelta', etichetta: 'Che legame avevi con chi è morto?', opzioni: Object.entries(LEGAMI) },
  { id: 'disabile_grave', sezione: 'chi', tipo: 'si_no', etichetta: 'Hai una disabilità grave riconosciuta (legge 104, art. 3, comma 3)?', aiuto: 'Cambia la franchigia dell\'imposta di successione: 1,5 milioni di euro.', visibile: (r) => Boolean(r.legame) },

  { id: 'testamento', sezione: 'famiglia', tipo: 'scelta', etichetta: 'C\'è un testamento?', opzioni: SI_NO_NS },
  { id: 'testamento_tipo', sezione: 'famiglia', tipo: 'scelta', etichetta: 'Che testamento è?', opzioni: [['olografo', 'Scritto a mano da chi è morto'], ['notaio', 'Fatto davanti a un notaio'], ['non_so', 'Non lo so']], visibile: (r) => r.testamento === 'si' },
  { id: 'coniuge', sezione: 'famiglia', tipo: 'si_no', etichetta: 'Chi è morto lascia un coniuge o una parte dell\'unione civile?' },
  { id: 'figli', sezione: 'famiglia', tipo: 'numero', segnaposto: 'es. 2', etichetta: 'Quanti figli vivi aveva? (compresi gli adottivi, e te se sei figlio)', aiuto: 'Scrivi 0 se non aveva figli.' },
  { id: 'figli_premorti', sezione: 'famiglia', tipo: 'si_no', etichetta: 'Un figlio è morto prima di lui o lei lasciando dei figli?', aiuto: 'I nipoti prendono il posto del genitore: il calcolo si complica.' },
  { id: 'genitori', sezione: 'famiglia', tipo: 'scelta', etichetta: 'Quanti genitori di chi è morto sono vivi?', opzioni: [['0', 'Nessuno'], ['1', 'Uno'], ['2', 'Tutti e due']], visibile: senzaFigli },
  { id: 'nonni', sezione: 'famiglia', tipo: 'si_no', etichetta: 'Sono vivi dei nonni di chi è morto?', visibile: (r) => senzaFigli(r) && r.genitori === '0' },
  { id: 'fratelli', sezione: 'famiglia', tipo: 'numero', segnaposto: 'es. 1', etichetta: 'Quanti fratelli e sorelle vivi aveva (con gli stessi genitori)?', aiuto: 'Compreso te, se sei fratello o sorella. Scrivi 0 se nessuno.', visibile: senzaFigli },
  { id: 'fratelli_unilaterali', sezione: 'famiglia', tipo: 'si_no', etichetta: 'Ci sono fratelli o sorelle con un solo genitore in comune?', visibile: senzaFigli },
  { id: 'rinunce', sezione: 'famiglia', tipo: 'si_no', etichetta: 'Qualcuno degli eredi ha già rinunciato?', visibile: conTestamentoIncerto },
  { id: 'minori', sezione: 'famiglia', tipo: 'si_no', etichetta: 'Tra gli eredi ci sono minori o persone sotto tutela, curatela o amministrazione di sostegno?' },

  { id: 'immobili', sezione: 'beni', tipo: 'si_no', etichetta: 'Ci sono case, terreni o altri immobili (anche in parte)?' },
  { id: 'conti', sezione: 'beni', tipo: 'si_no', etichetta: 'Ci sono conti, libretti, titoli o una cassetta di sicurezza?' },
  { id: 'veicoli', sezione: 'beni', tipo: 'si_no', etichetta: 'Ci sono auto o moto intestate a chi è morto?' },
  { id: 'debiti_ns', sezione: 'beni', tipo: 'scelta', etichetta: 'Ci sono debiti conosciuti?', aiuto: 'Mutui, prestiti, carte di credito, tasse o bollette non pagate, fideiussioni.', opzioni: SI_NO_NS },
  { id: 'impresa', sezione: 'beni', tipo: 'si_no', etichetta: 'C\'è un\'impresa, una ditta o quote di società?' },
  { id: 'estero', sezione: 'beni', tipo: 'si_no', etichetta: 'Ci sono beni all\'estero, o chi è morto viveva all\'estero?' },
  { id: 'possesso', sezione: 'beni', tipo: 'si_no', etichetta: 'Hai in mano beni dell\'eredità?', aiuto: 'Per esempio vivi nella sua casa, hai le chiavi, l\'auto, contanti o gioielli. Se sì, i tempi per decidere sono di tre mesi.' },

  { id: 'intenzione', sezione: 'decisione', tipo: 'scelta', etichetta: 'Cosa pensi di fare?', opzioni: [['accettare', 'Accettare l\'eredità'], ['rinunciare', 'Rinunciare'], ['non_so', 'Non lo so ancora']] },

  { id: 'prima_casa', sezione: 'valori', tipo: 'si_no', etichetta: 'Almeno un erede ha i requisiti «prima casa» per una delle case?', aiuto: 'Di solito: non avere già un\'altra casa comprata con l\'agevolazione e avere o portare la residenza nel Comune. Le imposte ipotecaria e catastale su quella casa diventano fisse.', visibile: (r) => r.immobili === true },
  { id: 'rendita_prima_casa', sezione: 'valori', tipo: 'euro', segnaposto: 'es. 650,00', etichetta: 'Rendita catastale di quella casa (con le sue pertinenze)', visibile: (r) => r.immobili === true && r.prima_casa === true },
  { id: 'rendita_abitazioni', sezione: 'valori', tipo: 'euro', segnaposto: 'es. 450,00', etichetta: 'Rendita catastale delle altre abitazioni, box e cantine (categorie A e C, tranne A/10 e C/1)', aiuto: 'Somma le rendite, per la parte di chi è morto.', visibile: (r) => r.immobili === true },
  { id: 'rendita_uffici', sezione: 'valori', tipo: 'euro', segnaposto: 'es. 2.000,00', etichetta: 'Rendita di uffici (A/10) e capannoni o alberghi (gruppo D)', visibile: (r) => r.immobili === true },
  { id: 'rendita_negozi', sezione: 'valori', tipo: 'euro', segnaposto: 'es. 1.200,00', etichetta: 'Rendita di negozi (C/1) e gruppo E', visibile: (r) => r.immobili === true },
  { id: 'rendita_b', sezione: 'valori', tipo: 'euro', segnaposto: 'es. 900,00', etichetta: 'Rendita di immobili del gruppo B', visibile: (r) => r.immobili === true },
  { id: 'reddito_dominicale', sezione: 'valori', tipo: 'euro', segnaposto: 'es. 120,00', etichetta: 'Reddito dominicale dei terreni non edificabili', visibile: (r) => r.immobili === true },
  { id: 'altri_beni', sezione: 'valori', tipo: 'euro', segnaposto: 'es. 40.000', etichetta: 'Valore di conti, libretti, titoli (esclusi i titoli di Stato), crediti e altri beni', aiuto: 'Alla data della morte. Titoli di Stato e veicoli non si contano.' },
  { id: 'debiti_importo', sezione: 'valori', tipo: 'euro', segnaposto: 'es. 5.000', etichetta: 'Debiti alla data della morte', visibile: (r) => r.debiti_ns === 'si' },
  { id: 'spese_funerarie', sezione: 'valori', tipo: 'euro', segnaposto: 'es. 3.500,00', etichetta: 'Spese del funerale con ricevuta', aiuto: 'Si deducono fino a 1.032,91 euro.' },
  { id: 'spese_mediche', sezione: 'valori', tipo: 'euro', segnaposto: 'es. 800,00', etichetta: 'Spese mediche degli ultimi sei mesi pagate dagli eredi' },
  { id: 'quota_percento', sezione: 'valori', tipo: 'numero', segnaposto: 'es. 50', passo: '0.01', etichetta: 'La tua quota in percentuale', aiuto: 'La dice il testamento, o un accordo tra gli eredi. Serve quando non la possiamo calcolare noi.', visibile: (r) => r.testamento === 'si' || ['nipote_retta', 'parente', 'altro'].includes(r.legame) || r.figli_premorti === true || r.fratelli_unilaterali === true || r.rinunce === true },

  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il tuo nome e cognome', visibile: (r) => r.conti === true },
  { id: 'codice_fiscale', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il tuo codice fiscale', visibile: (r) => r.conti === true },
  { id: 'indirizzo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il tuo indirizzo di residenza', visibile: (r) => r.conti === true },
  { id: 'recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'Email o PEC per la risposta', visibile: (r) => r.conti === true },
  { id: 'defunto', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome e cognome di chi è morto', visibile: (r) => r.conti === true },
  { id: 'defunto_cf', sezione: 'tuoi', tipo: 'testo', etichetta: 'Codice fiscale di chi è morto', visibile: (r) => r.conti === true },
  { id: 'banca', sezione: 'tuoi', tipo: 'testo', etichetta: 'Banca o Poste', segnaposto: 'es. nome della banca', visibile: (r) => r.conti === true },
  { id: 'banca_recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'Filiale, indirizzo o PEC della banca', visibile: (r) => r.conti === true },
  { id: 'comune_firma', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo in cui firmi', segnaposto: 'es. Bologna', visibile: (r) => r.conti === true },
];
