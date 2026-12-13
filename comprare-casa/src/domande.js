// Le domande di «Comprare casa: tasse e controlli». Nessun dato personale: solo importi, date,
// categoria catastale e situazione, salvati sul dispositivo.

import { VENDITORI, CATEGORIE_FONDO } from './regole.js';

export const SEZIONI = [
  { id: 'casa', titolo: 'La casa e chi la vende' },
  { id: 'requisiti', titolo: 'Prima casa: i requisiti', aiuto: 'Sono le dichiarazioni che fai nel rogito. Se una è falsa perdi l\'agevolazione e paghi una sanzione.' },
  { id: 'cambio', titolo: 'Se vendi una casa comprata con la prima casa' },
  { id: 'mutuo', titolo: 'Il mutuo (facoltativo)', aiuto: 'Serve per l\'imposta sul mutuo, la detrazione degli interessi e la garanzia del Fondo prima casa.' },
  { id: 'costi', titolo: 'Agenzia, notaio e preliminare (facoltativo)' },
];

const conRegistro = (r) => r.venditore !== 'impresa_iva';
const primaCasa = (r) => r.prima_casa === true || r.prima_casa === 'non_so';
const conMutuo = (r) => Number(r.mutuo) > 0;

export const DOMANDE = [
  { id: 'venditore', sezione: 'casa', tipo: 'scelta', etichetta: 'Chi vende la casa?', aiuto: 'Se vende un\'impresa, chiedi se la vendita è con IVA: di solito sì se l\'ha costruita o ristrutturata da meno di 5 anni.', opzioni: Object.entries(VENDITORI) },
  { id: 'prezzo', sezione: 'casa', tipo: 'euro', segnaposto: 'es. 220.000', etichetta: 'Prezzo della casa', aiuto: 'Se vende un\'impresa con IVA, il prezzo senza IVA.' },
  { id: 'categoria', sezione: 'casa', tipo: 'elenco', etichetta: 'Categoria catastale', aiuto: 'La trovi nella visura catastale o nel preliminare (per esempio A/2, A/3, A/7).', opzioni: [['A/2', 'A/2 abitazione civile'], ['A/3', 'A/3 abitazione economica'], ['A/4', 'A/4 abitazione popolare'], ['A/5', 'A/5 abitazione ultrapopolare'], ['A/6', 'A/6 abitazione rurale'], ['A/7', 'A/7 villino'], ['A/11', 'A/11 alloggio tipico dei luoghi'], ['A/1', 'A/1 abitazione signorile'], ['A/8', 'A/8 villa'], ['A/9', 'A/9 castello, palazzo storico'], ['non_so', 'Non lo so']] },
  { id: 'rendita', sezione: 'casa', tipo: 'euro', segnaposto: 'es. 650', etichetta: 'Rendita catastale della casa', aiuto: 'Nella visura catastale. Serve per il «prezzo-valore»: le imposte sul valore catastale invece che sul prezzo.', visibile: conRegistro },
  { id: 'pertinenza', sezione: 'casa', tipo: 'si_no', etichetta: 'Compri anche un box, una cantina o una tettoia?' },
  { id: 'rendita_pertinenze', sezione: 'casa', tipo: 'euro', segnaposto: 'es. 120', etichetta: 'Rendita catastale di box, cantina o tettoia', visibile: (r) => r.pertinenza === true && conRegistro(r) },
  { id: 'pertinenze_stessa_categoria', sezione: 'casa', tipo: 'si_no', etichetta: 'Sono due della stessa categoria (per esempio due box)?', visibile: (r) => r.pertinenza === true },
  { id: 'prezzo_valore', sezione: 'casa', tipo: 'si_no', etichetta: 'Chiedi al notaio di pagare sul valore catastale (prezzo-valore)?', aiuto: 'Vale se compri come persona fisica, non per un\'attività, e la vendita non è con IVA.', visibile: conRegistro },

  { id: 'prima_casa', sezione: 'requisiti', tipo: 'si_no', nonSo: true, etichetta: 'Vuoi comprarla come prima casa (con l\'agevolazione)?', aiuto: '«Prima casa» non vuol dire la prima che compri: vuol dire che hai i requisiti qui sotto.' },
  { id: 'residenza', sezione: 'requisiti', tipo: 'scelta', etichetta: 'Dove hai la residenza?', visibile: primaCasa, opzioni: [['gia', 'Già nel Comune della casa'], ['entro18', 'Altrove, ma la sposto lì entro 18 mesi'], ['lavoro', 'Altrove, ma lavoro o studio in quel Comune'], ['estero', 'All\'estero per lavoro, dopo almeno 5 anni in Italia'], ['no', 'Altrove, e non la sposto']] },
  { id: 'altra_casa_comune', sezione: 'requisiti', tipo: 'si_no', etichetta: 'Hai già un\'altra casa nello stesso Comune?', aiuto: 'Conta anche l\'usufrutto, l\'uso o l\'abitazione, e la casa in comunione con il coniuge. Non contano le quote ricevute in eredità con altri.', visibile: primaCasa },
  { id: 'altra_casa_agevolata', sezione: 'requisiti', tipo: 'si_no', etichetta: 'Hai in Italia una casa comprata con le agevolazioni prima casa?', aiuto: 'Anche solo una parte, o con il coniuge in comunione dei beni.', visibile: primaCasa },
  { id: 'vendo_vecchia', sezione: 'requisiti', tipo: 'si_no', etichetta: 'La vendi entro due anni dal nuovo rogito?', visibile: (r) => primaCasa(r) && r.altra_casa_agevolata === true },
  { id: 'data_rogito', sezione: 'requisiti', tipo: 'data', etichetta: 'Data del rogito (anche prevista)', aiuto: 'Da qui partono i 18 mesi per la residenza, i 2 anni per vendere la vecchia casa e i 5 anni da rispettare.' },

  { id: 'venduta_agevolata', sezione: 'cambio', tipo: 'si_no', etichetta: 'Hai venduto (o vendi) una casa comprata con le agevolazioni prima casa?', aiuto: 'Se ricompri entro un anno hai un credito d\'imposta.' },
  { id: 'data_vendita', sezione: 'cambio', tipo: 'data', etichetta: 'Quando l\'hai venduta (o la vendi)?', visibile: (r) => r.venduta_agevolata === true },
  { id: 'imposta_pagata_prima', sezione: 'cambio', tipo: 'euro', segnaposto: 'es. 3.000', etichetta: 'Imposta di registro o IVA pagata quando l\'hai comprata', aiuto: 'La trovi nel vecchio rogito o nella fattura del costruttore.', visibile: (r) => r.venduta_agevolata === true },

  { id: 'mutuo', sezione: 'mutuo', tipo: 'euro', segnaposto: 'es. 180.000', etichetta: 'Importo del mutuo' },
  { id: 'tasso', sezione: 'mutuo', tipo: 'numero', passo: '0.01', segnaposto: 'es. 3,2', etichetta: 'Tasso annuo (TAN), in percento', visibile: conMutuo },
  { id: 'durata', sezione: 'mutuo', tipo: 'numero', segnaposto: 'es. 25', etichetta: 'Durata in anni', visibile: conMutuo },
  { id: 'eta', sezione: 'mutuo', tipo: 'numero', segnaposto: 'es. 32', etichetta: 'La tua età' },
  { id: 'categoria_fondo', sezione: 'mutuo', tipo: 'scelta', etichetta: 'Fondo di garanzia prima casa: in quale situazione sei?', aiuto: 'Il Fondo (gestito da Consap) garantisce una parte del mutuo alla banca. È solo per queste situazioni.', visibile: conMutuo, opzioni: Object.entries(CATEGORIE_FONDO) },
  { id: 'figli_under21', sezione: 'mutuo', tipo: 'numero', segnaposto: 'es. 3', etichetta: 'Quanti figli sotto i 21 anni nel nucleo?', visibile: (r) => conMutuo(r) && r.categoria_fondo === 'numerosa' },
  { id: 'isee', sezione: 'mutuo', tipo: 'euro', segnaposto: 'es. 28.000', etichetta: 'Valore ISEE', aiuto: 'Con ISEE fino a 40.000 euro la garanzia può salire all\'80% (fino a 50.000 euro per le famiglie con 5 figli).', visibile: (r) => conMutuo(r) && r.categoria_fondo && r.categoria_fondo !== 'nessuna' },
  { id: 'proprietario_altri', sezione: 'mutuo', tipo: 'si_no', etichetta: 'Hai altri immobili a uso abitativo, anche all\'estero?', aiuto: 'Non contano quelli ricevuti in eredità e dati in uso gratuito a genitori o fratelli.', visibile: (r) => conMutuo(r) && r.categoria_fondo && r.categoria_fondo !== 'nessuna' },
  { id: 'oneri', sezione: 'mutuo', tipo: 'euro', segnaposto: 'es. 12.000', etichetta: 'Spese accessorie dell\'acquisto (imposte, notaio, agenzia, perizia)', aiuto: 'Si sommano al prezzo per capire se il mutuo supera l\'80%. Lascia vuoto se non lo sai.', visibile: (r) => conMutuo(r) && r.categoria_fondo && r.categoria_fondo !== 'nessuna' },

  { id: 'provvigione_percento', sezione: 'costi', tipo: 'numero', passo: '0.1', segnaposto: 'es. 3', etichetta: 'Provvigione dell\'agenzia, in percento del prezzo (senza IVA)', aiuto: 'Non c\'è una tariffa di legge: conta quello che hai firmato. Lascia vuoto se compri senza agenzia.' },
  { id: 'notaio_preventivo', sezione: 'costi', tipo: 'euro', segnaposto: 'es. 2.500', etichetta: 'Preventivo del notaio (onorario e spese, senza imposte)', aiuto: 'Il compenso del notaio è libero: chiedi un preventivo scritto, anche a più notai.' },
  { id: 'data_preliminare', sezione: 'costi', tipo: 'data', etichetta: 'Data del preliminare (compromesso)' },
  { id: 'caparra', sezione: 'costi', tipo: 'euro', segnaposto: 'es. 20.000', etichetta: 'Caparra e acconti versati al preliminare' },
  { id: 'tipo_caparra', sezione: 'costi', tipo: 'scelta', etichetta: 'Che caparra è?', visibile: (r) => Number(r.caparra) > 0, opzioni: [['confirmatoria', 'Confirmatoria'], ['penitenziale', 'Penitenziale (con diritto di recesso)'], ['acconto', 'Solo acconto sul prezzo'], ['non_so', 'Non lo so']] },
];
