// Le domande di «Disabilità: permessi e agevolazioni». Compaiono solo quelle che servono.
// Nessun dato personale (nome, codice fiscale, indirizzo): bastano età, provincia e quello che dice il verbale.
// Le risposte restano su questo dispositivo.

import { PROVINCE, PARENTELE } from './regole.js';

export const SEZIONI = [
  { id: 'chi', titolo: 'Chi sei' },
  { id: 'verbale', titolo: 'Il riconoscimento', aiuto: 'Le risposte le trovi nel verbale di invalidità o nel certificato della valutazione di base.' },
  { id: 'soldi', titolo: 'Reddito e ricovero', aiuto: 'Servono per pensione, assegno e indennità di frequenza. Conta il reddito personale ai fini IRPEF della persona con disabilità.' },
  { id: 'lavoro', titolo: 'Il lavoro della persona' },
  { id: 'familiare', titolo: 'Il familiare che assiste', aiuto: 'Per permessi e congedo di chi lavora e assiste.' },
  { id: 'auto', titolo: 'Auto e parcheggio' },
  { id: 'casa', titolo: 'Casa' },
  { id: 'scuola', titolo: 'Scuola' },
];

const ha = (r) => r.stato === 'ottenuto';
const minore = (r) => r.eta === undefined || r.eta === null || r.eta < 18;
const adulto = (r) => r.eta === undefined || r.eta === null || r.eta >= 18;
const lavoratore = (x) => x === 'dipendente_privato' || x === 'dipendente_pubblico';
const LAVORO = [['no', 'Non lavora'], ['dipendente_privato', 'Dipendente di un\'azienda privata'], ['dipendente_pubblico', 'Dipendente pubblico'], ['autonomo', 'Lavoratore autonomo o libero professionista']];

export const DOMANDE = [
  // chi
  { id: 'chi', sezione: 'chi', tipo: 'scelta', etichetta: 'Chi compila?', opzioni: [['persona', 'Sono io la persona con disabilità'], ['familiare', 'Sono un familiare che la assiste']] },
  { id: 'eta', sezione: 'chi', tipo: 'numero', etichetta: 'Età della persona con disabilità', segnaposto: 'es. 52' },
  { id: 'provincia', sezione: 'chi', tipo: 'elenco', etichetta: 'Provincia in cui vive', aiuto: 'Fino al 31 dicembre 2026 la procedura per il riconoscimento dipende dalla provincia.', opzioni: PROVINCE },

  // riconoscimento
  { id: 'stato', sezione: 'verbale', tipo: 'scelta', etichetta: 'A che punto è il riconoscimento?', opzioni: [['nessuno', 'Non ancora chiesto'], ['in_attesa', 'Chiesto, aspetto la visita o il verbale'], ['ottenuto', 'Ho il verbale o il certificato']] },
  { id: 'data_certificato', sezione: 'verbale', tipo: 'data', etichetta: 'Data del certificato medico introduttivo', aiuto: 'Serve per calcolare i 90 giorni per la domanda, dove vale ancora la procedura di prima.', visibile: (r) => r.stato === 'in_attesa' },
  { id: 'invalidita', sezione: 'verbale', tipo: 'numero', etichetta: 'Percentuale di invalidità civile', segnaposto: 'es. 75', aiuto: 'Se il verbale non indica una percentuale (per esempio per i minori), lascia vuoto.', visibile: ha },
  {
    id: 'handicap', sezione: 'verbale', tipo: 'scelta', etichetta: 'Legge 104: cosa dice il verbale?', visibile: ha,
    aiuto: 'Con la riforma il certificato parla di «sostegno»: lieve o medio corrisponde al comma 1, elevato o molto elevato al comma 3.',
    opzioni: [['no', 'Niente legge 104'], ['comma1', 'Articolo 3, comma 1 (o sostegno lieve o medio)'], ['comma3', 'Articolo 3, comma 3, situazione di gravità (o sostegno elevato o molto elevato)']],
  },
  { id: 'accompagnamento', sezione: 'verbale', tipo: 'si_no', etichetta: 'Il verbale riconosce l\'indennità di accompagnamento?', aiuto: 'Cioè l\'impossibilità di camminare senza un accompagnatore o il bisogno di assistenza continua.', visibile: ha },
  { id: 'cecita', sezione: 'verbale', tipo: 'scelta', etichetta: 'Cecità civile', visibile: ha, opzioni: [['no', 'No'], ['assoluta', 'Cieco assoluto'], ['parziale', 'Cieco parziale (fino a un ventesimo)'], ['ipovedente', 'Ipovedente grave (fino a un decimo)']] },
  { id: 'sordita', sezione: 'verbale', tipo: 'si_no', etichetta: 'Sordità civile riconosciuta?', visibile: ha },
  { id: 'difficolta_minore', sezione: 'verbale', tipo: 'si_no', etichetta: 'Il verbale riconosce difficoltà persistenti a svolgere i compiti dell\'età?', aiuto: 'È la formula usata per i minori. Vale anche una perdita uditiva oltre 60 decibel.', visibile: (r) => ha(r) && minore(r) },
  { id: 'deambulazione', sezione: 'verbale', tipo: 'si_no', nonSo: true, etichetta: 'La capacità di camminare è impedita o molto ridotta?', aiuto: 'Serve per il contrassegno di parcheggio: lo accerta l\'ufficio medico-legale dell\'ASL.' },
  { id: 'data_verbale', sezione: 'verbale', tipo: 'data', etichetta: 'Quando ti è stato comunicato il verbale?', aiuto: 'Dalla comunicazione partono i 6 mesi per il ricorso.', visibile: ha },
  { id: 'contesta', sezione: 'verbale', tipo: 'si_no', etichetta: 'Non sei d\'accordo con il verbale e vuoi capire come contestarlo?', visibile: ha },
  { id: 'data_revisione', sezione: 'verbale', tipo: 'data', etichetta: 'Data di revisione scritta nel verbale (se c\'è)', visibile: ha },

  // soldi
  { id: 'reddito', sezione: 'soldi', tipo: 'euro', segnaposto: 'es. 15.000', etichetta: 'Reddito personale annuo della persona con disabilità', aiuto: 'Il reddito ai fini IRPEF della sola persona, non della famiglia. Per un bambino di solito è zero.' },
  { id: 'coniugato', sezione: 'soldi', tipo: 'si_no', etichetta: 'La persona è sposata?', visibile: adulto },
  { id: 'reddito_coniuge', sezione: 'soldi', tipo: 'euro', segnaposto: 'es. 22.000', etichetta: 'Reddito annuo del coniuge', visibile: (r) => r.coniugato === true },
  { id: 'ricoverato', sezione: 'soldi', tipo: 'si_no', etichetta: 'È ricoverata a tempo pieno in una struttura, a carico pubblico?' },
  { id: 'frequenta', sezione: 'soldi', tipo: 'si_no', etichetta: 'Frequenta scuola, nido o centri di terapia e riabilitazione?', visibile: minore },

  // lavoro della persona
  { id: 'lavora', sezione: 'lavoro', tipo: 'scelta', etichetta: 'La persona con disabilità lavora?', opzioni: LAVORO, visibile: (r) => r.eta === undefined || r.eta === null || r.eta >= 15 },
  { id: 'malattia_cronica', sezione: 'lavoro', tipo: 'si_no', etichetta: 'L\'invalidità dipende da una malattia oncologica, invalidante o cronica?', visibile: (r) => lavoratore(r.lavora) && (r.invalidita === undefined || r.invalidita >= 74) },

  // familiare
  { id: 'fam_lavora', sezione: 'familiare', tipo: 'scelta', etichetta: 'Il familiare che assiste lavora?', opzioni: LAVORO, visibile: (r) => r.chi === 'familiare' },
  { id: 'fam_parentela', sezione: 'familiare', tipo: 'elenco', etichetta: 'Che rapporto ha con la persona?', opzioni: PARENTELE, visibile: (r) => r.chi === 'familiare' },
  { id: 'fam_altri_impediti', sezione: 'familiare', tipo: 'si_no', nonSo: true, etichetta: 'I genitori o il coniuge della persona mancano, sono morti, hanno almeno 65 anni o sono malati?', visibile: (r) => r.chi === 'familiare' && r.fam_parentela === 'terzo_grado' },
  { id: 'fam_convive', sezione: 'familiare', tipo: 'si_no', etichetta: 'Il familiare convive con la persona (o andrà a vivere con lei)?', aiuto: 'Per il congedo straordinario la convivenza serve, salvo per i genitori.', visibile: (r) => r.chi === 'familiare' && lavoratore(r.fam_lavora) && r.fam_parentela !== 'genitore' },
  { id: 'fam_prima_impediti', sezione: 'familiare', tipo: 'si_no', nonSo: true, etichetta: 'Chi viene prima nell\'ordine del congedo (coniuge o convivente, poi genitori, figli, fratelli) manca, è morto o è malato?', visibile: (r) => r.chi === 'familiare' && lavoratore(r.fam_lavora) && ['genitore', 'figlio', 'fratello', 'secondo_grado', 'terzo_grado'].includes(r.fam_parentela) },
  { id: 'fam_congedo_giorni', sezione: 'familiare', tipo: 'numero', etichetta: 'Giorni di congedo straordinario già usati per questa persona', segnaposto: '0', visibile: (r) => r.chi === 'familiare' && lavoratore(r.fam_lavora) },
  { id: 'fam_data_richiesta', sezione: 'familiare', tipo: 'data', etichetta: 'Se hai già chiesto il congedo straordinario: data della richiesta', visibile: (r) => r.chi === 'familiare' && lavoratore(r.fam_lavora) },

  // auto
  { id: 'auto', sezione: 'auto', tipo: 'scelta', etichetta: 'Auto', opzioni: [['no', 'Non c\'entra'], ['ha', 'C\'è già un\'auto (per il bollo)'], ['compra', 'Bisogna comprarla']] },
  {
    id: 'limitazione', sezione: 'auto', tipo: 'scelta', etichetta: 'Quale situazione descrive meglio la persona?', visibile: (r) => r.auto === 'ha' || r.auto === 'compra',
    aiuto: 'Non vedenti e sordi rientrano già con la risposta sul verbale.',
    opzioni: [['grave_deambulazione', 'Grave limitazione della capacità di camminare o pluriamputazioni'], ['motoria', 'Ridotte capacità motorie: serve un\'auto adattata'], ['psichica', 'Disabilità psichica o intellettiva con accompagnamento'], ['nessuna', 'Nessuna di queste']],
  },
  { id: 'adattata', sezione: 'auto', tipo: 'si_no', etichetta: 'L\'auto è (o sarà) adattata, anche solo con il cambio automatico prescritto?', visibile: (r) => (r.auto === 'ha' || r.auto === 'compra') && r.limitazione === 'motoria' },
  { id: 'alimentazione', sezione: 'auto', tipo: 'scelta', etichetta: 'Motore', visibile: (r) => r.auto === 'ha' || r.auto === 'compra', opzioni: [['benzina', 'Benzina'], ['ibrido_benzina', 'Ibrido a benzina'], ['diesel', 'Diesel'], ['ibrido_diesel', 'Ibrido diesel'], ['elettrico', 'Elettrico']] },
  { id: 'cilindrata', sezione: 'auto', tipo: 'numero', etichetta: 'Cilindrata (cc)', segnaposto: 'es. 1400', visibile: (r) => (r.auto === 'ha' || r.auto === 'compra') && r.alimentazione && r.alimentazione !== 'elettrico' },
  { id: 'kw', sezione: 'auto', tipo: 'numero', segnaposto: 'es. 70', etichetta: 'Potenza (kW)', visibile: (r) => (r.auto === 'ha' || r.auto === 'compra') && r.alimentazione === 'elettrico' },
  { id: 'intestatario', sezione: 'auto', tipo: 'scelta', etichetta: 'A chi è (o sarà) intestata?', visibile: (r) => r.auto === 'ha' || r.auto === 'compra', opzioni: [['persona', 'Alla persona con disabilità'], ['familiare_carico', 'A un familiare di cui la persona è fiscalmente a carico'], ['altro', 'A un\'altra persona']] },
  { id: 'data_ultimo_acquisto', sezione: 'auto', tipo: 'data', etichetta: 'Data dell\'ultimo acquisto di un\'auto con le agevolazioni (se c\'è)', visibile: (r) => r.auto === 'compra' },
  { id: 'cude', sezione: 'auto', tipo: 'si_no', etichetta: 'Ha già il contrassegno di parcheggio (CUDE)?' },
  { id: 'data_cude', sezione: 'auto', tipo: 'data', etichetta: 'Data di rilascio del contrassegno', visibile: (r) => r.cude === true },

  // casa
  { id: 'barriere', sezione: 'casa', tipo: 'si_no', etichetta: 'Servono lavori in casa o nel condominio per le barriere architettoniche?', aiuto: 'Rampe, ascensore, servoscala, bagno adattato.' },
  { id: 'abitazione_principale', sezione: 'casa', tipo: 'si_no', etichetta: 'Sono lavori sull\'abitazione principale di chi paga?', visibile: (r) => r.barriere === true },

  // scuola
  { id: 'scuola', sezione: 'scuola', tipo: 'scelta', etichetta: 'Va a scuola?', visibile: (r) => r.eta === undefined || r.eta === null || r.eta <= 21, opzioni: [['no', 'No'], ['nido_infanzia', 'Nido o scuola dell\'infanzia'], ['primo_ciclo', 'Primaria o media'], ['secondo_ciclo', 'Superiore o formazione professionale']] },
  { id: 'nuova_certificazione', sezione: 'scuola', tipo: 'si_no', etichetta: 'È nuova nella scuola o ha una nuova certificazione?', visibile: (r) => r.scuola && r.scuola !== 'no' },
];
