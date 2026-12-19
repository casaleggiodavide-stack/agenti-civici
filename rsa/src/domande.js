// Le domande di «Un genitore non autosufficiente: casa o RSA». Compaiono solo quelle che servono.
// Nomi e recapiti (sezione «tuoi»), soldi e notizie sulla salute restano nel browser e non entrano mai nell'indirizzo.

import { MOMENTI, RUOLI, ACCOMPAGNAMENTO, UVM, STRUTTURE, DOMANDA_COMUNE, RICHIESTE, FIRME, PAGANTI } from './regole.js';

export const SEZIONI = [
  { id: 'persona', titolo: 'A che punto siete', aiuto: 'Bastano queste risposte per sapere da dove si parte.' },
  { id: 'casa', titolo: 'Gli aiuti a casa' },
  { id: 'retta', titolo: 'La retta e le entrate', aiuto: 'Guarda il listino o l\'ultima fattura. Le cifre restano su questo dispositivo.' },
  { id: 'comune', titolo: 'Il Comune e l\'ISEE' },
  { id: 'figli', titolo: 'Se chiedono soldi ai figli' },
  { id: 'fisco', titolo: 'Le spese nella dichiarazione dei redditi' },
  { id: 'tuoi', titolo: 'I dati per le lettere', aiuto: 'Restano su questo dispositivo e servono solo a riempire le lettere. Puoi anche lasciarli vuoti e scriverli a mano.' },
];

const pronto = (r) => Boolean(r.momento);
const casa = (r) => r.momento === 'inizio' || r.momento === 'casa' || r.momento === 'cerca';
const rsa = (r) => r.momento === 'cerca' || r.momento === 'dentro';
const dentro = (r) => r.momento === 'dentro';

export const DOMANDE = [
  { id: 'momento', sezione: 'persona', tipo: 'scelta', etichetta: 'Da dove partite?', opzioni: MOMENTI },
  { id: 'ruolo', sezione: 'persona', tipo: 'scelta', etichetta: 'Chi sei per la persona da assistere?', opzioni: RUOLI },
  { id: 'eta', sezione: 'persona', tipo: 'numero', segnaposto: 'es. 84', etichetta: 'Quanti anni ha la persona da assistere?', visibile: pronto },
  { id: 'uvm', sezione: 'persona', tipo: 'scelta', etichetta: 'La ASL ha già valutato la persona?', aiuto: 'È la visita con medico, infermiere e assistente sociale che decide gli aiuti (UVM o un nome simile). Non è la visita per l\'invalidità.', opzioni: UVM, visibile: pronto },
  { id: 'data_uvm', sezione: 'persona', tipo: 'data', etichetta: 'In che giorno avete chiesto la valutazione?', visibile: (r) => r.uvm === 'chiesta' },
  { id: 'data_uvm_no', sezione: 'persona', tipo: 'data', etichetta: 'In che giorno avete saputo del no della ASL?', visibile: (r) => r.uvm === 'negata' },
  { id: 'accompagnamento', sezione: 'persona', tipo: 'scelta', etichetta: 'Riceve l\'indennità di accompagnamento?', opzioni: ACCOMPAGNAMENTO, visibile: pronto },
  { id: 'demenza', sezione: 'persona', tipo: 'si_no', etichetta: 'Ha l\'Alzheimer, un\'altra demenza o una malattia neurologica grave?', aiuto: 'Serve solo per dirti se c\'è da controllare chi paga la retta.', visibile: rsa },

  { id: 'gravissimo', sezione: 'casa', tipo: 'si_no', etichetta: 'Ha bisogno di qualcuno 24 ore su 24, e lasciarla sola anche poco sarebbe pericoloso?', aiuto: 'È il bisogno «gravissimo» della prestazione universale INPS.', visibile: casa },
  { id: 'data_dimissione', sezione: 'casa', tipo: 'data', etichetta: 'È appena uscita dall\'ospedale con una dimissione protetta? In che giorno?', aiuto: 'Se non c\'è stato un ricovero, lascia vuoto.', visibile: casa },

  { id: 'struttura', sezione: 'retta', tipo: 'scelta', etichetta: 'Che posto è?', opzioni: STRUTTURE, visibile: rsa },
  { id: 'unita', sezione: 'retta', tipo: 'scelta', etichetta: 'La retta è scritta al giorno o al mese?', opzioni: [['giorno', 'Al giorno'], ['mese', 'Al mese']], visibile: rsa },
  { id: 'quota_ospite', sezione: 'retta', tipo: 'euro', segnaposto: 'es. 62', etichetta: 'Quanto chiede la struttura a voi?', aiuto: 'La quota sociale, senza la parte della ASL. Al giorno o al mese, come hai scelto sopra.', visibile: (r) => rsa(r) && Boolean(r.unita) },
  { id: 'quota_asl', sezione: 'retta', tipo: 'euro', segnaposto: 'es. 58', etichetta: 'Quanto paga la ASL alla struttura? (facoltativo)', aiuto: 'La quota sanitaria: a volte è in fattura, altrimenti chiedila alla struttura.', visibile: (r) => rsa(r) && Boolean(r.unita) && r.struttura === 'convenzionata' },
  { id: 'pensione', sezione: 'retta', tipo: 'euro', segnaposto: 'es. 1.150', etichetta: 'Pensione netta della persona al mese', aiuto: 'Senza l\'accompagnamento, che aggiungiamo noi.', visibile: rsa },
  { id: 'tredicesima', sezione: 'retta', tipo: 'si_no', etichetta: 'Riceve la tredicesima?', visibile: (r) => rsa(r) && Boolean(r.pensione) },
  { id: 'altri_redditi', sezione: 'retta', tipo: 'euro', segnaposto: 'es. 3.600', etichetta: 'Altre entrate della persona in un anno (facoltativo)', aiuto: 'Per esempio un affitto, al netto delle tasse.', visibile: rsa },
  { id: 'spese_personali', sezione: 'retta', tipo: 'euro', segnaposto: 'es. 100', etichetta: 'Quanto volete lasciarle ogni mese per le sue spese? (facoltativo)', aiuto: 'Parrucchiere, vestiti, telefono, medicine non passate.', visibile: rsa },
  { id: 'altri_aiuti', sezione: 'retta', tipo: 'euro', segnaposto: 'es. 200', etichetta: 'Altri aiuti al mese (facoltativo)', aiuto: 'Assegni della Regione, polizze per la non autosufficienza.', visibile: rsa },

  { id: 'isee', sezione: 'comune', tipo: 'euro', segnaposto: 'es. 9.500', etichetta: 'ISEE sociosanitario della persona, se c\'è', aiuto: 'Per la RSA è quello «per prestazioni residenziali».', visibile: pronto },
  { id: 'comune_domanda', sezione: 'comune', tipo: 'scelta', etichetta: 'Avete chiesto al Comune di pagare una parte della retta?', opzioni: DOMANDA_COMUNE, visibile: rsa },
  { id: 'data_comune', sezione: 'comune', tipo: 'data', etichetta: 'In che giorno avete fatto domanda al Comune?', visibile: (r) => r.comune_domanda === 'attesa' },
  { id: 'data_comune_no', sezione: 'comune', tipo: 'data', etichetta: 'In che giorno è arrivata la risposta del Comune?', visibile: (r) => r.comune_domanda === 'negata' },
  { id: 'contributo_comune', sezione: 'comune', tipo: 'euro', segnaposto: 'es. 350', etichetta: 'Quanto paga il Comune al mese?', visibile: (r) => rsa(r) && (r.comune_domanda === 'concessa' || r.comune_domanda === 'negata') },
  { id: 'coniuge', sezione: 'comune', tipo: 'si_no', etichetta: 'La persona ha un coniuge?', visibile: rsa },
  { id: 'figlio_ise', sezione: 'comune', tipo: 'euro', segnaposto: 'es. 28.000', etichetta: 'ISE di un figlio che vive per conto suo (facoltativo)', aiuto: 'Conta solo il figlio, non il coniuge: i suoi redditi più il 20% del suo patrimonio. Serve a stimare quanto sale l\'ISEE del genitore.', visibile: rsa },
  { id: 'figlio_nucleo', sezione: 'comune', tipo: 'numero', segnaposto: 'es. 3', etichetta: 'Quante persone ci sono nella famiglia di quel figlio, lui compreso?', visibile: (r) => rsa(r) && Boolean(r.figlio_ise) },

  { id: 'richiesta_figli', sezione: 'figli', tipo: 'scelta', etichetta: 'Qualcuno chiede ai figli o ad altri parenti di pagare?', opzioni: RICHIESTE, visibile: rsa },
  { id: 'firma', sezione: 'figli', tipo: 'scelta', etichetta: 'Che cosa hanno firmato i parenti all\'ingresso?', aiuto: 'Guarda il contratto e i moduli allegati. Se non li hai, chiedine copia.', opzioni: FIRME, visibile: (r) => r.richiesta_figli === 'struttura' },

  { id: 'chi_paga', sezione: 'fisco', tipo: 'scelta', etichetta: 'Chi paga la retta?', opzioni: PAGANTI, visibile: dentro },
  { id: 'a_carico', sezione: 'fisco', tipo: 'si_no', etichetta: 'La persona ricoverata è fiscalmente a carico di chi paga?', aiuto: 'Di regola sì se il suo reddito non supera 2.840,51 € l\'anno: con una pensione normale è no.', visibile: (r) => dentro(r) && r.chi_paga === 'familiare' },
  { id: 'disabilita_104', sezione: 'fisco', tipo: 'si_no', etichetta: 'Ha la disabilità riconosciuta con la legge 104?', nonSo: true, visibile: (r) => dentro(r) && Boolean(r.chi_paga) },
  { id: 'spesa_sanitaria', sezione: 'fisco', tipo: 'euro', segnaposto: 'es. 8.400', etichetta: 'Parte sanitaria e di assistenza certificata in un anno', aiuto: 'La trovi nella certificazione della struttura per il 730. Se non ce l\'hai, la lettera per chiederla è pronta.', visibile: (r) => dentro(r) && Boolean(r.chi_paga) },

  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il tuo nome e cognome', visibile: pronto },
  { id: 'recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'Indirizzo, PEC o email dove ricevere la risposta', visibile: pronto },
  { id: 'assistito', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome e cognome della persona da assistere', visibile: (r) => pronto(r) && r.ruolo !== 'persona' },
  { id: 'asl', sezione: 'tuoi', tipo: 'testo', etichetta: 'ASL e distretto, o Punto unico di accesso', segnaposto: 'es. ASL Roma 2, distretto 7', visibile: pronto },
  { id: 'comune_nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Comune di residenza della persona (prima del ricovero)', segnaposto: 'es. Comune di Viterbo', visibile: pronto },
  { id: 'nome_struttura', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome e indirizzo della struttura', visibile: rsa },
  { id: 'bisogni', sezione: 'tuoi', tipo: 'area', etichetta: 'Che cosa non riesce più a fare da sola', segnaposto: 'es. non si alza dal letto senza aiuto, va lavata e imboccata, di notte si alza e si perde', visibile: pronto },
  { id: 'anno', sezione: 'tuoi', tipo: 'numero', segnaposto: 'es. 2026', etichetta: 'Anno delle spese per la dichiarazione dei redditi', visibile: dentro },
  { id: 'luogo_firma', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo in cui firmi', segnaposto: 'es. Viterbo', visibile: pronto },
];
