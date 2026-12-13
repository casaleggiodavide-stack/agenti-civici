// Le domande di «Troppi debiti: come uscirne». Compaiono solo quelle che servono.
// I dati personali (sezione «tuoi») restano nel browser e servono solo a riempire le lettere.

import { CHI, CATEGORIE_TASSO, DOCUMENTI, SIC, TIPI } from './regole.js';

export const SEZIONI = [
  { id: 'chi', titolo: 'Chi sei', aiuto: 'Le strade cambiano se i debiti li hai fatti da privato o per un\'attività.' },
  { id: 'mese', titolo: 'Il mese', aiuto: 'Cifre al netto, come arrivano sul conto. Se non sai la cifra esatta, metti una stima.' },
  { id: 'debiti', titolo: 'I debiti', aiuto: 'Per ogni tipo: quanto devi ancora in tutto e quanto paghi (o dovresti pagare) ogni mese. Lascia vuoto quello che non hai.' },
  { id: 'casa', titolo: 'Casa, beni e storia' },
  { id: 'dove', titolo: 'Dove abiti', aiuto: 'Serve per trovare il tribunale del tuo circondario: la domanda passa da un OCC della stessa zona.', sempre: true },
  { id: 'usura', titolo: 'Un tasso troppo alto?', aiuto: 'Facoltativo. Il TAEG è scritto nel contratto e nel foglio «Informazioni europee di base sul credito ai consumatori».' },
  { id: 'tuoi', titolo: 'I dati per le lettere', aiuto: 'Restano su questo dispositivo e servono solo a riempire le lettere.' },
];

const impresa = (r) => r.chi && r.chi !== 'consumatore';
const tipi = TIPI.flatMap(([t, nome]) => {
  const segni = { mutuo: ['es. 85.000', 'es. 520'], prestiti: ['es. 18.000', 'es. 390'], carte: ['es. 6.500', 'es. 220'], finanziarie: ['es. 3.200', 'es. 150'], fisco: ['es. 9.400', 'es. 180'], fornitori: ['es. 2.300', 'es. 100'] }[t];
  const aiuto = {
    mutuo: 'Il mutuo per la casa o per un altro immobile.',
    prestiti: 'Prestiti personali, cessione del quinto, prestiti tra privati.',
    carte: 'Le carte di credito che si rimborsano a rate con interessi (revolving).',
    finanziarie: 'I finanziamenti fatti in negozio o online per auto, mobili, elettrodomestici, telefoni, viaggi.',
    fisco: 'Cartelle, avvisi dell\'Agenzia delle Entrate o dell\'INPS, IMU, TARI, bollo.',
    fornitori: 'Fornitori dell\'attività, bollette arretrate, affitti non pagati, debiti con parenti o amici.',
  }[t];
  return [
    { id: `${t}_residuo`, sezione: 'debiti', tipo: 'euro', etichetta: `${nome}: quanto devi ancora`, aiuto, segnaposto: segni[0] },
    { id: `${t}_rata`, sezione: 'debiti', tipo: 'euro', etichetta: `${nome}: rata al mese`, segnaposto: segni[1] },
  ];
});

export const DOMANDE = [
  { id: 'chi', sezione: 'chi', tipo: 'scelta', etichetta: 'Da dove vengono i debiti?', opzioni: CHI },
  { id: 'sopra_soglie', sezione: 'chi', tipo: 'si_no', etichetta: 'Negli ultimi tre anni l\'impresa ha superato 300.000 € di attivo o 200.000 € di ricavi in un anno, o ha più di 500.000 € di debiti?', aiuto: 'L\'attivo è il totale dei beni e dei crediti dell\'impresa, come nel bilancio. Chiedi al commercialista se non lo sai.', visibile: (r) => r.chi === 'impresa' },
  { id: 'attivita_prosegue', sezione: 'chi', tipo: 'si_no', etichetta: 'L\'attività va avanti?', visibile: impresa },

  { id: 'reddito_mensile', sezione: 'mese', tipo: 'euro', etichetta: 'Quanto entra al mese, al netto', aiuto: 'Stipendio, pensione, guadagni dell\'attività, assegni: tutto quello che entra in famiglia per vivere.', segnaposto: 'es. 1.450' },
  { id: 'mensilita', sezione: 'mese', tipo: 'scelta', etichetta: 'Quante mensilità all\'anno?', aiuto: 'Con la tredicesima o la quattordicesima, il conto del mese le divide su dodici mesi.', opzioni: [['12', '12'], ['13', '13 (con la tredicesima)'], ['14', '14']] },
  { id: 'spese', sezione: 'mese', tipo: 'euro', etichetta: 'Quanto spendi al mese per vivere, senza le rate dei debiti', aiuto: 'Affitto, bollette, spesa, trasporti, salute, scuola dei figli. Non mettere le rate: quelle vanno sotto.', segnaposto: 'es. 1.100' },
  { id: 'persone', sezione: 'mese', tipo: 'numero', etichetta: 'Quante persone siete in famiglia, tu compreso?', aiuto: 'Chi vive con te ed è nello stesso stato di famiglia.', segnaposto: 'es. 3' },

  ...tipi,

  { id: 'casa', sezione: 'casa', tipo: 'scelta', etichetta: 'La casa dove vivi è', opzioni: [['proprieta_mutuo', 'Mia, con un mutuo ancora da pagare'], ['proprieta', 'Mia, senza mutuo'], ['affitto', 'In affitto'], ['altro', 'Di altri (genitori, comodato)']] },
  { id: 'mutuo_in_regola', sezione: 'casa', tipo: 'si_no', etichetta: 'Sei in pari con le rate del mutuo?', visibile: (r) => r.casa === 'proprieta_mutuo' },
  { id: 'beni', sezione: 'casa', tipo: 'si_no', etichetta: 'Hai altri beni di valore?', aiuto: 'Altre case o terreni, risparmi o investimenti, un\'auto di valore, quote di società.' },
  { id: 'pignoramenti', sezione: 'casa', tipo: 'si_no', etichetta: 'Hai già un pignoramento in corso (stipendio, conto, casa)?' },
  { id: 'debiti_esclusi', sezione: 'casa', tipo: 'si_no', etichetta: 'Tra i debiti ci sono assegni di mantenimento, risarcimenti per un fatto illecito o multe?' },
  { id: 'esdebitato_prima', sezione: 'casa', tipo: 'scelta', etichetta: 'Un giudice ti ha già liberato dai debiti (esdebitazione)?', opzioni: [['no', 'No, mai'], ['oltre5', 'Sì, più di cinque anni fa'], ['meno5', 'Sì, negli ultimi cinque anni'], ['due_volte', 'Sì, già due volte']] },

  { id: 'taeg', sezione: 'usura', tipo: 'numero', passo: '0.01', etichetta: 'Il TAEG del contratto (in %)', segnaposto: 'es. 21,5' },
  { id: 'categoria_taeg', sezione: 'usura', tipo: 'elenco', etichetta: 'Che tipo di finanziamento è?', opzioni: CATEGORIE_TASSO, visibile: (r) => r.taeg !== undefined && r.taeg !== null },
  { id: 'importo_finanziato', sezione: 'usura', tipo: 'euro', etichetta: 'Importo finanziato', aiuto: 'Per alcuni tipi la soglia cambia con l\'importo.', segnaposto: 'es. 12.000', visibile: (r) => ['fido', 'scoperto', 'quinto', 'leasing_auto', 'leasing_strum', 'anticipi', 'factoring'].includes(r.categoria_taeg) },
  { id: 'data_contratto', sezione: 'usura', tipo: 'data', etichetta: 'Quando hai firmato il contratto?', aiuto: 'Conta la soglia del trimestre della firma. Se lo lasci vuoto, usiamo quella di oggi.', visibile: (r) => r.taeg !== undefined && r.taeg !== null },

  { id: 'documento', sezione: 'tuoi', tipo: 'scelta', etichetta: 'Quale lettera ti serve?', opzioni: DOCUMENTI },
  { id: 'sic_scelto', sezione: 'tuoi', tipo: 'scelta', etichetta: 'A quale archivio scrivi?', aiuto: 'Puoi scrivere a tutti, una lettera per volta. Gli indirizzi sono sui loro siti.', opzioni: SIC, visibile: (r) => r.documento === 'sic' },
  { id: 'rientro_tipo', sezione: 'tuoi', tipo: 'scelta', etichetta: 'Per quale debito proponi il piano?', opzioni: TIPI, visibile: (r) => r.documento === 'rientro' },
  { id: 'creditore', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome del creditore', segnaposto: 'es. la banca o la finanziaria', visibile: (r) => r.documento === 'rientro' },
  { id: 'creditore_recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC o indirizzo del creditore', visibile: (r) => r.documento === 'rientro' },
  { id: 'numero_contratto', sezione: 'tuoi', tipo: 'testo', etichetta: 'Numero del contratto o della pratica', visibile: (r) => r.documento === 'rientro' },
  { id: 'rata_proposta', sezione: 'tuoi', tipo: 'euro', etichetta: 'Rata che proponi (facoltativa)', aiuto: 'Se la lasci vuota, la calcoliamo noi da quello che ti resta dopo le spese.', segnaposto: 'es. 120', visibile: (r) => r.documento === 'rientro' },
  { id: 'occ_nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome dell\'OCC a cui scrivi', aiuto: 'Lo trovi nel registro del Ministero della Giustizia o chiedendo alla Camera di commercio e agli Ordini professionali della tua provincia.', visibile: (r) => r.documento === 'occ' },
  { id: 'occ_recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC o email dell\'OCC', visibile: (r) => r.documento === 'occ' },
  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome e cognome' },
  { id: 'nascita', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo e data di nascita', segnaposto: 'es. Bari, 12/04/1978', visibile: (r) => r.documento === 'cr' || r.documento === 'sic' },
  { id: 'codice_fiscale', sezione: 'tuoi', tipo: 'testo', etichetta: 'Codice fiscale' },
  { id: 'indirizzo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Indirizzo di residenza', segnaposto: 'es. via Roma 10, 70121 Bari' },
  { id: 'recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC, email o telefono per la risposta' },
  { id: 'comune_firma', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo in cui firmi', segnaposto: 'es. Bari' },
];
